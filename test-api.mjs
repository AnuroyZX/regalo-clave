import assert from "node:assert/strict";

process.env.BLOBS_TEST = "memory";
const { default: handler } = await import("./netlify/functions/api.js");

async function call(action, { method = "POST", body, query, ip } = {}) {
  const qs = query ? `?${new URLSearchParams(query)}` : "";
  const headers = { "Content-Type": "application/json" };
  if (ip) headers["x-forwarded-for"] = ip;
  const req = new Request(`https://example.test/.netlify/functions/api/${action}${qs}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const res = await handler(req);
  const data = await res.json();
  return { status: res.status, data };
}

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`✓ ${name}`);
}

// 1. Validación al crear grupo y temáticas iniciales
let orgSession = "";
let groupCode = "";
await test("crear grupo valida campos y crea 17 temáticas por defecto con ejemplos", async () => {
  const badPin = await call("create", {
    body: { name: "Amigos", organizerName: "Ana", pin: "12" },
  });
  assert.equal(badPin.status, 400);

  const ok = await call("create", {
    ip: "10.0.0.1",
    body: {
      name: "Navidad Secreta",
      date: "2026-12-24",
      organizerName: "Ana",
      pin: "pino24",
    },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.ok, true);
  assert.equal(ok.data.group.isOrganizer, true);
  assert.equal(ok.data.group.themes.length, 17);
  assert.equal(ok.data.group.themesCount, 17);
  assert.ok(ok.data.group.themes.every((t) => Array.isArray(t.examples) && t.examples.length >= 1));
  assert.ok(ok.data.me.codeName);
  assert.equal(ok.data.me.name, undefined);
  assert.equal(ok.data.group.participants[0].name, undefined);
  assert.equal(ok.data.group.participants[0].pinHash, undefined);
  orgSession = ok.data.sessionToken;
  groupCode = ok.data.group.code;
});

// 2. Unirse al grupo + unicidad de nombres reales y nombres clave + secreto público
let carlosSession = "";
let luciaSession = "";
await test("amigos se unen con nombre clave único y nunca se filtran nombres reales", async () => {
  const dup = await call("join", {
    body: { code: groupCode, name: "ana", pin: "clave1" },
  });
  assert.equal(dup.status, 409);

  const p2 = await call("join", {
    ip: "10.0.0.2",
    body: { code: groupCode, name: "Carlos", pin: "carlos99" },
  });
  assert.equal(p2.status, 200);
  assert.equal(p2.data.group.isOrganizer, false);
  assert.equal(p2.data.group.themes, undefined);
  carlosSession = p2.data.sessionToken;

  const p3 = await call("join", {
    ip: "10.0.0.3",
    body: { code: groupCode, name: "Lucía", pin: "lucia77" },
  });
  assert.equal(p3.status, 200);
  luciaSession = p3.data.sessionToken;

  const names = p3.data.group.participants.map((p) => p.codeName);
  assert.equal(new Set(names).size, 3);

  const pub = await call("group", { method: "GET", query: { code: groupCode } });
  assert.equal(pub.status, 200);
  assert.equal(pub.data.group.isOrganizer, false);
  assert.equal(pub.data.me, null);
  const raw = JSON.stringify(pub.data);
  assert.ok(!raw.includes("Carlos"));
  assert.ok(!raw.includes("Lucía"));
  assert.ok(!raw.includes("pinHash"));
  assert.ok(!raw.includes("assignments"));
});

// 3. Recuperación automática de sesión por IP
await test("auto-session recupera sesión por IP y se limpia al cerrar sesión", async () => {
  const hit = await call("auto-session", { method: "GET", ip: "10.0.0.2" });
  assert.equal(hit.status, 200);
  assert.equal(hit.data.found, true);
  assert.equal(hit.data.group.code, groupCode);
  assert.equal(hit.data.sessionToken, carlosSession);

  const miss = await call("auto-session", { method: "GET", ip: "10.0.0.99" });
  assert.equal(miss.status, 200);
  assert.equal(miss.data.found, false);
});

// 4. Gestión de temáticas del organizador
let customThemeId = "";
await test("organizador puede agregar, editar, eliminar y restaurar temáticas; participantes no", async () => {
  const denied = await call("themes", {
    body: { code: groupCode, token: carlosSession, op: "add", theme: { title: "Hack" } },
  });
  assert.equal(denied.status, 403);

  const added = await call("themes", {
    body: {
      code: groupCode,
      token: orgSession,
      op: "add",
      theme: { icon: "🐧", title: "Pingüino friolento", prompt: "Escribe desde la Antártida" },
    },
  });
  assert.equal(added.status, 200);
  assert.equal(added.data.group.themes.length, 18);
  customThemeId = added.data.group.themes[17].id;

  const updated = await call("themes", {
    body: {
      code: groupCode,
      token: orgSession,
      op: "update",
      themeId: customThemeId,
      theme: { icon: "❄️", title: "Pingüino navideño", prompt: "Con bufanda", examples: ["¡Feliz Navidad congelada!"] },
    },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.group.themes[17].title, "Pingüino navideño");
  assert.deepEqual(updated.data.group.themes[17].examples, ["¡Feliz Navidad congelada!"]);

  const removed = await call("themes", {
    body: { code: groupCode, token: orgSession, op: "remove", themeId: customThemeId },
  });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.group.themes.length, 17);

  const reset = await call("themes", {
    body: { code: groupCode, token: orgSession, op: "reset" },
  });
  assert.equal(reset.status, 200);
  assert.equal(reset.data.group.themes.length, 17);
});

// 5. Sorteo secreto + respaldo del organizador
await test("solo el organizador hace el sorteo y puede consultar el respaldo de nombres clave", async () => {
  const preBackup = await call("organizer-summary", {
    body: { code: groupCode, token: orgSession },
  });
  assert.equal(preBackup.status, 400);

  const small = await call("create", {
    body: { name: "Dos", organizerName: "Uno", pin: "1234" },
  });
  await call("join", { body: { code: small.data.group.code, name: "Dos", pin: "1234" } });
  const tooFew = await call("draw", { body: { code: small.data.group.code, token: small.data.sessionToken } });
  assert.equal(tooFew.status, 400);

  const forbidden = await call("draw", { body: { code: groupCode, token: carlosSession } });
  assert.equal(forbidden.status, 403);

  const drawOk = await call("draw", { body: { code: groupCode, token: orgSession } });
  assert.equal(drawOk.status, 200);
  assert.equal(drawOk.data.group.drawn, true);

  const deniedBackup = await call("organizer-summary", {
    body: { code: groupCode, token: carlosSession },
  });
  assert.equal(deniedBackup.status, 403);

  const backup = await call("organizer-summary", {
    body: { code: groupCode, token: orgSession },
  });
  assert.equal(backup.status, 200);
  assert.equal(backup.data.pairings.length, 3);
  const rawBackup = JSON.stringify(backup.data);
  assert.ok(!rawBackup.includes("Ana"));
  assert.ok(!rawBackup.includes("Carlos"));
  assert.ok(!rawBackup.includes("Lucía"));
  assert.ok(backup.data.pairings.every((p) => p.giverCodeName && p.recipientCodeName && p.theme?.title));

  const redraw = await call("draw", { body: { code: groupCode, token: orgSession } });
  assert.equal(redraw.status, 400);

  const lateJoin = await call("join", { body: { code: groupCode, name: "Tarde", pin: "1234" } });
  assert.equal(lateJoin.status, 400);

  const lateTheme = await call("themes", { body: { code: groupCode, token: orgSession, op: "reset" } });
  assert.equal(lateTheme.status, 400);
});

// 6. Revelación privada + borrador de carta + reentrada + logout limpia IP
await test("revelación privada sincroniza borrador y logout limpia sesión por IP", async () => {
  const tokens = [orgSession, carlosSession, luciaSession];
  const reveals = [];
  for (const tok of tokens) {
    const r = await call("reveal", { body: { code: groupCode, token: tok } });
    assert.equal(r.status, 200);
    assert.notEqual(r.data.recipient.codeName, r.data.me.codeName);
    assert.ok(r.data.theme?.title);
    assert.ok(Array.isArray(r.data.theme?.examples) && r.data.theme.examples.length >= 1);
    assert.equal(r.data.rules?.length, 4);
    reveals.push(r.data);
  }
  assert.equal(new Set(reveals.map((r) => r.recipient.codeName)).size, 3);
  assert.equal(new Set(reveals.map((r) => r.theme.id)).size, 3);

  const saved = await call("letter", {
    body: {
      code: groupCode,
      token: carlosSession,
      style: "candy",
      title: "Dulce carta secreta",
      greeting: "Querido amigo,",
      body: "Esta es mi carta secreta desde otra galaxia.",
      closing: "Abrazos,",
      signature: "El Reno",
      showTheme: true,
      showRecipient: true,
    },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.letter.style, "candy");
  assert.equal(saved.data.letter.title, "Dulce carta secreta");
  assert.equal(saved.data.letter.showTheme, false);
  assert.equal(saved.data.letter.showRecipient, true);

  const fallbackStyle = await call("letter", {
    body: {
      code: groupCode,
      token: luciaSession,
      style: "estilo-inexistente",
      body: "Prueba",
    },
  });
  assert.equal(fallbackStyle.status, 200);
  assert.equal(fallbackStyle.data.letter.style, "classic");

  const re = await call("reenter", {
    ip: "10.0.0.22",
    body: { code: groupCode, name: "CARLOS", pin: "carlos99" },
  });
  assert.equal(re.status, 200);
  assert.equal(re.data.group.isOrganizer, false);

  const rev2 = await call("reveal", { body: { code: groupCode, token: re.data.sessionToken } });
  assert.equal(rev2.status, 200);
  assert.equal(rev2.data.letter.body, "Esta es mi carta secreta desde otra galaxia.");
  assert.equal(rev2.data.letter.style, "candy");
  assert.equal(rev2.data.letter.title, "Dulce carta secreta");

  const out = await call("logout", { ip: "10.0.0.22", body: { token: re.data.sessionToken } });
  assert.equal(out.status, 200);
  const afterOut = await call("reveal", { body: { code: groupCode, token: re.data.sessionToken } });
  assert.equal(afterOut.status, 403);
  const afterIpOut = await call("auto-session", { method: "GET", ip: "10.0.0.22" });
  assert.equal(afterIpOut.data.found, false);
});

// 7. Límite de intentos en reentrada con clave incorrecta
await test("reenter bloquea tras 8 intentos fallidos", async () => {
  for (let i = 0; i < 8; i++) {
    const badAttempt = await call("reenter", {
      body: { code: groupCode, name: "Lucía", pin: "malapin" },
    });
    assert.equal(badAttempt.status, 401);
  }
  const locked = await call("reenter", {
    body: { code: groupCode, name: "Lucía", pin: "lucia77" },
  });
  assert.equal(locked.status, 429);
});

// 8. Prueba de estrés del sorteo para 5 y 20 amigos
await test("sorteo mantiene cero auto-asignaciones y temáticas únicas hasta agotar la lista", async () => {
  for (const count of [5, 20]) {
    const c = await call("create", {
      body: { name: `Grupo ${count}`, organizerName: "P1", pin: "1234" },
    });
    const code = c.data.group.code;
    const tokens = [c.data.sessionToken];
    for (let i = 2; i <= count; i++) {
      const j = await call("join", { body: { code, name: `P${i}`, pin: "1234" } });
      tokens.push(j.data.sessionToken);
    }
    const d = await call("draw", { body: { code, token: tokens[0] } });
    assert.equal(d.status, 200);

    const recipients = new Set();
    const themeIds = new Set();
    for (const tok of tokens) {
      const r = await call("reveal", { body: { code, token: tok } });
      assert.notEqual(r.data.recipient.codeName, r.data.me.codeName);
      recipients.add(r.data.recipient.codeName);
      themeIds.add(r.data.theme.id);
    }
    assert.equal(recipients.size, count);
    if (count <= 17) assert.equal(themeIds.size, count);
    else assert.equal(themeIds.size, 17);
  }
});

// 9. Nombres clave combinables (sujeto navideño + adjetivo gracioso/tierno sin repeticiones)
await test("nombres clave combinan sujeto y adjetivo con concordancia y cero repeticiones en 30 amigos", async () => {
  const c = await call("create", {
    body: { name: "Combinaciones", organizerName: "Amigo 1", pin: "1234" },
  });
  const code = c.data.group.code;
  for (let i = 2; i <= 30; i++) {
    const j = await call("join", { body: { code, name: `Amigo ${i}`, pin: "1234" } });
    assert.equal(j.status, 200);
  }
  const g = await call("group", { method: "GET", query: { code } });
  const codenames = g.data.group.participants.map((p) => p.codeName);
  assert.equal(codenames.length, 30);
  assert.equal(new Set(codenames).size, 30);
  // Todos tienen al menos dos palabras (Sujeto + Adjetivo) y ninguno lleva sufijo numérico
  assert.ok(codenames.every((cn) => cn.split(" ").length >= 2 && !/\d+$/.test(cn)));
  // Concordancia de género básica en sujetos femeninos conocidos
  for (const cn of codenames) {
    if (cn.startsWith("Galleta de Jengibre ") || cn.startsWith("Campanita ") || cn.startsWith("Nochebuena ")) {
      assert.ok(!/o$/.test(cn), `Adjetivo masculino en sujeto femenino: ${cn}`);
    }
  }
});

// 10. Sorteo de prueba local (rellena amigos ficticios para probar sin esperar)
await test("sorteo de prueba funciona solo en entorno local con 1 participante real", async () => {
  const c = await call("create", {
    body: { name: "Demo Local", organizerName: "Yo", pin: "1234" },
  });
  assert.equal(c.data.group.demoEnabled, true);
  const code = c.data.group.code;
  const tok = c.data.sessionToken;

  const d = await call("draw", { body: { code, token: tok, demo: true } });
  assert.equal(d.status, 200);
  assert.equal(d.data.group.drawn, true);
  assert.equal(d.data.group.participants.length, 4);
  assert.equal(new Set(d.data.group.participants.map((p) => p.codeName)).size, 4);

  const rev = await call("reveal", { body: { code, token: tok } });
  assert.equal(rev.status, 200);
  assert.ok(rev.data.recipient.codeName);
  assert.ok(rev.data.theme.title);

  const sum = await call("organizer-summary", { body: { code, token: tok } });
  assert.equal(sum.status, 200);
  assert.equal(sum.data.pairings.length, 4);
});

// 11. Organizador puede listar nombres reales sin spoilers y restablecer claves (y desbloquear 429)
await test("organizador lista miembros sin spoilers y restablece la clave de Lucía tras bloqueo", async () => {
  const deniedList = await call("organizer-members", {
    body: { code: groupCode, token: carlosSession },
  });
  assert.equal(deniedList.status, 403);

  const list = await call("organizer-members", {
    body: { code: groupCode, token: orgSession },
  });
  assert.equal(list.status, 200);
  assert.deepEqual(list.data.members.map((m) => m.name), ["Ana", "Carlos", "Lucía"]);
  const rawList = JSON.stringify(list.data);
  assert.ok(!rawList.includes("codeName"));
  assert.ok(!rawList.includes("pinHash"));
  assert.ok(!rawList.includes("assignments"));

  const lucia = list.data.members.find((m) => m.name === "Lucía");
  const deniedReset = await call("organizer-reset-pin", {
    body: { code: groupCode, token: carlosSession, participantId: lucia.id, newPin: "nueva12" },
  });
  assert.equal(deniedReset.status, 403);

  const shortReset = await call("organizer-reset-pin", {
    body: { code: groupCode, token: orgSession, participantId: lucia.id, newPin: "12" },
  });
  assert.equal(shortReset.status, 400);

  const okReset = await call("organizer-reset-pin", {
    body: { code: groupCode, token: orgSession, participantId: lucia.id, newPin: "reno42" },
  });
  assert.equal(okReset.status, 200);
  assert.equal(okReset.data.memberName, "Lucía");

  const re = await call("reenter", {
    body: { code: groupCode, name: "Lucía", pin: "reno42" },
  });
  assert.equal(re.status, 200);
});

// 12. Reroll de temática libre, reabrir grupo y rehacer sorteo
await test("reroll asigna temática libre única, y organizador puede reabrir grupo o rehacer sorteo", async () => {
  // Reroll en el grupo de 3 amigos (17 temáticas -> 14 libres)
  const before = await call("reveal", { body: { code: groupCode, token: carlosSession } });
  assert.equal(before.status, 200);
  assert.equal(before.data.availableThemesCount, 14);

  const reroll = await call("reroll-theme", { body: { code: groupCode, token: carlosSession } });
  assert.equal(reroll.status, 200);
  assert.notEqual(reroll.data.theme.id, before.data.theme.id);
  assert.equal(reroll.data.availableThemesCount, 14);

  const after = await call("reveal", { body: { code: groupCode, token: carlosSession } });
  assert.equal(after.data.recipient.codeName, before.data.recipient.codeName);
  assert.equal(after.data.theme.id, reroll.data.theme.id);

  // Todas las temáticas asignadas siguen siendo únicas entre los 3 amigos
  const sumAfterReroll = await call("organizer-summary", { body: { code: groupCode, token: orgSession } });
  assert.equal(new Set(sumAfterReroll.data.pairings.map((p) => p.theme.title)).size, 3);

  // Grupo con exactamente 3 temáticas para 3 amigos -> no quedan libres (400)
  const tight = await call("create", { body: { name: "Exacto", organizerName: "U1", pin: "1234" } });
  const tc = tight.data.group.code;
  const tt = tight.data.sessionToken;
  await call("join", { body: { code: tc, name: "U2", pin: "1234" } });
  await call("join", { body: { code: tc, name: "U3", pin: "1234" } });
  for (const t of tight.data.group.themes.slice(3)) {
    await call("themes", { body: { code: tc, token: tt, op: "remove", themeId: t.id } });
  }
  await call("draw", { body: { code: tc, token: tt } });
  const noFree = await call("reroll-theme", { body: { code: tc, token: tt } });
  assert.equal(noFree.status, 400);

  // Reabrir grupo: participante no puede (403); organizador sí puede y admite a un amigo nuevo
  const reopenDenied = await call("reopen", { body: { code: groupCode, token: carlosSession } });
  assert.equal(reopenDenied.status, 403);

  const reopened = await call("reopen", { body: { code: groupCode, token: orgSession } });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.data.group.drawn, false);

  const p4 = await call("join", { body: { code: groupCode, name: "Sofía", pin: "sofia88" } });
  assert.equal(p4.status, 200);

  const redrawn1 = await call("draw", { body: { code: groupCode, token: orgSession } });
  assert.equal(redrawn1.status, 200);
  assert.equal(redrawn1.data.group.drawVersion, 2);

  // Rehacer sorteo directo mientras está sorteado
  const redrawDenied = await call("draw", { body: { code: groupCode, token: carlosSession, redraw: true } });
  assert.equal(redrawDenied.status, 403);

  const redrawn2 = await call("draw", { body: { code: groupCode, token: orgSession, redraw: true } });
  assert.equal(redrawn2.status, 200);
  assert.equal(redrawn2.data.group.drawVersion, 3);
  assert.equal(redrawn2.data.group.participants.length, 4);
});

console.log(`\nTodas las pruebas pasaron (${passed}/12).`);
