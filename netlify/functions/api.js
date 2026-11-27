// API del intercambio secreto de cartas navideñas — Cartas Secretas
// Grupos privados para amigos guardados en Netlify Blobs.
// Nadie ve nombres reales: solo nombres clave y temáticas al azar.
import { getStore } from "@netlify/blobs";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const CODENAME_SUBJECTS = [
  { label: "Papá Noel", g: "m" },
  { label: "Reno", g: "m" },
  { label: "Duende", g: "m" },
  { label: "Muñeco de Nieve", g: "m" },
  { label: "Pingüino", g: "m" },
  { label: "Oso Polar", g: "m" },
  { label: "Cascanueces", g: "m" },
  { label: "Elfo", g: "m" },
  { label: "Trineo", g: "m" },
  { label: "Pino Navideño", g: "m" },
  { label: "Bastón de Caramelo", g: "m" },
  { label: "Copo de Nieve", g: "m" },
  { label: "Cascabel", g: "m" },
  { label: "Ángel Navideño", g: "m" },
  { label: "Calcetín", g: "m" },
  { label: "Regalito", g: "m" },
  { label: "Buñuelo", g: "m" },
  { label: "Ponche", g: "m" },
  { label: "Rey Mago", g: "m" },
  { label: "Grinch", g: "m" },
  { label: "Galleta de Jengibre", g: "f" },
  { label: "Estrella Fugaz", g: "f" },
  { label: "Campanita", g: "f" },
  { label: "Esfera", g: "f" },
  { label: "Piñata", g: "f" },
  { label: "Nochebuena", g: "f" },
  { label: "Bota Navideña", g: "f" },
  { label: "Renita", g: "f" },
  { label: "Duendecilla", g: "f" },
  { label: "Chimenea", g: "f" },
];

const CODENAME_ADJECTIVES = [
  { m: "Dormilón", f: "Dormilona" },
  { m: "Chismoso", f: "Chismosa" },
  { m: "Apapachable", f: "Apapachable" },
  { m: "Dramático", f: "Dramática" },
  { m: "Tragón", f: "Tragona" },
  { m: "Friolento", f: "Friolenta" },
  { m: "Travieso", f: "Traviesa" },
  { m: "Pachoncito", f: "Pachoncita" },
  { m: "Bailador", f: "Bailadora" },
  { m: "Cantador", f: "Cantadora" },
  { m: "Consentido", f: "Consentida" },
  { m: "Torpecito", f: "Torpecita" },
  { m: "Despistado", f: "Despistada" },
  { m: "Coqueto", f: "Coqueta" },
  { m: "Mimoso", f: "Mimosa" },
  { m: "Risueño", f: "Risueña" },
  { m: "Curioso", f: "Curiosa" },
  { m: "Soñador", f: "Soñadora" },
  { m: "Abrazador", f: "Abrazadora" },
  { m: "Chistoso", f: "Chistosa" },
  { m: "Juguetón", f: "Juguetona" },
  { m: "Enredado", f: "Enredada" },
  { m: "Empiyamado", f: "Empiyamada" },
  { m: "Pispireto", f: "Pispireta" },
  { m: "Glotón", f: "Glotona" },
  { m: "Tierno", f: "Tierna" },
  { m: "Sonriente", f: "Sonriente" },
  { m: "Acurrucado", f: "Acurrucada" },
  { m: "Brilloso", f: "Brillosa" },
  { m: "Aventurero", f: "Aventurera" },
];

const DEFAULT_THEMES = [
  {
    id: "rogar-ex",
    icon: "💔",
    title: "Como si fueras a rogar a tu ex",
    prompt: "Felicita la Navidad con drama romántico, nostalgia exagerada y súplicas de «dame otra oportunidad».",
    examples: [
      "«Sé que cometí errores este año, pero bajo el muérdago todo puede volver a empezar… ¡Feliz Navidad, aún guardo tu suéter!»",
      "«No te escribo para molestar, solo para desearte Feliz Navidad y recordarte que nadie te va a recalentar el pavo como yo.»",
    ],
  },
  {
    id: "deben-dinero",
    icon: "💸",
    title: "Como si te debieran dinero",
    prompt: "Desea felices fiestas con cariño, pero lanzando indirectas clarísimas de que ya urge que te paguen.",
    examples: [
      "«¡Feliz Navidad! Que Santa te traiga mucha paz, salud y sobre todo solvencia económica para los $500 de agosto.»",
      "«Te deseo un próspero Año Nuevo… bien próspero, eh, a ver si con el aguinaldo ya nos ponemos a mano. ¡Abrazos!»",
    ],
  },
  {
    id: "villancico",
    icon: "🎶",
    title: "En forma de villancico",
    prompt: "Escribe tu felicitación con ritmo y rima de canción navideña clásica (¡que se pueda cantar!).",
    examples: [
      "«Campana sobre campana, y sobre campana una, ¡que tengas gran Navidad y el año sea una fortuna!»",
      "«Pero mira cómo brindan los amigos por allá, brindan y brindan y vuelven a brindar… ¡Feliz Navidad!»",
    ],
  },
  {
    id: "superheroe",
    icon: "🦸",
    title: "Con personalidad de superhéroe",
    prompt: "Habla con épica heroica, como si estuvieras salvando la Navidad desde la cima de un edificio.",
    examples: [
      "«¡Ciudadano ejemplar! Aunque el frío amenace la metrópoli, mi deber es asegurarte una Navidad invencible. ¡Hacia el brindis y más allá!»",
      "«Con gran espíritu navideño viene una gran responsabilidad: ¡disfruta el recalentado, héroe de la noche!»",
    ],
  },
  {
    id: "rimbombante",
    icon: "🪶",
    title: "Con palabras rimbombantes y aterciopeladas",
    prompt: "Usa vocabulario elegantísimo, poético, exageradamente culto y sedoso para desear Feliz Navidad.",
    examples: [
      "«Excelsa y luminosa alma: que el fulgor invernal colme tu morada de inefable júbilo y ventura perenne en esta efeméride decembrina.»",
      "«Recibe, oh distinguido ser, mis más aterciopelados parabienes bajo la bóveda celeste de la Nochebuena.»",
    ],
  },
  {
    id: "pedir-dinero",
    icon: "🙏",
    title: "Como si fueras a pedir dinero",
    prompt: "Felicita la Navidad halagando mucho al destinatario mientras tanteas terreno para pedir un préstamo.",
    examples: [
      "«¡Feliz Navidad a la persona más generosa, guapa y económicamente estable que conozco! Oye, por cierto, ¿te cayó bien el aguinaldo?»",
      "«Que Dios te bendiga en estas fiestas y te multiplique todo… y ya encarrerados, ¿no tendrás unos pesitos que te sobren hasta la quincena?»",
    ],
  },
  {
    id: "despedida-dramatica",
    icon: "🎭",
    title: "Como despedida dramática",
    prompt: "Escribe como si estuvieras partiendo en un tren bajo la lluvia hacia un destino incierto, deseando Feliz Navidad.",
    examples: [
      "«Cuando leas estas líneas, mi trineo ya habrá cruzado el horizonte… no llores por mí, solo brinda y ten una Feliz Navidad.»",
      "«El destino me llama lejos de la posada, pero recuerda siempre que, incluso en la distancia, te deseo un próspero Año Nuevo.»",
    ],
  },
  {
    id: "rrhh-despido",
    icon: "📋",
    title: "Como si fueras RRHH y despidieras a alguien",
    prompt: "Felicita la Navidad con la amabilidad fría y corporativa de Recursos Humanos anunciando una «reestructuración».",
    examples: [
      "«Agradecemos profundamente tus aportes durante el ejercicio 2026; a partir del 25 de diciembre te deseamos mucho éxito en tus futuros proyectos navideños.»",
      "«Tras una evaluación integral de tu espíritu festivo, hemos decidido desearte Feliz Navidad. Favor de entregar tus esferas al salir.»",
    ],
  },
  {
    id: "corporativo-legal",
    icon: "⚖️",
    title: "Como documento técnico, legal o corporativo",
    prompt: "Redacta la felicitación con cláusulas, incisos, anexos o especificaciones técnicas.",
    examples: [
      "«CLÁUSULA PRIMERA: La parte emisora otorga a la parte receptora el derecho irrevocable de gozar una Feliz Navidad y 365 días de prosperidad.»",
      "«Versión 2026.12 — Se notifica la liberación oficial del paquete “Felices Fiestas”, compatible con pavo, ponche y cero estrés.»",
    ],
  },
  {
    id: "nino-5",
    icon: "🖍️",
    title: "Como niño de 5 años",
    prompt: "Usa inocencia total, emoción desbordada, frases cortitas y ocurrencias de niño chiquito.",
    examples: [
      "«Hola!! Ya casi biene Santa y yo me porte casi bien!! Te deceo mucha nabidad y muchos dulces y que te traigan un dinosaurio!!»",
      "«Me gusta mucho la Navidad porque hay luces y piñata y espero que comas mucho pastel. ¡Feliz Navidad!»",
    ],
  },
  {
    id: "chilango-naco",
    icon: "🌮",
    title: "Como chilango naco",
    prompt: "Llena la felicitación de barrio, buena vibra y modismos chilangos súper callejeros y divertidos.",
    examples: [
      "«¡Qué transa, carnal! Ya se armó la pachanga navideña, pásala chido con tu banda y que no falte el ponchecito con piquete, ¿o qué?»",
      "«¡Cámara, mi rey! Te mando un abrazote bien machín en esta Navidad, que te caiga puro varo y cero broncas el año que viene.»",
    ],
  },
  {
    id: "fresa",
    icon: "💅",
    title: "Como persona fresa",
    prompt: "Escribe súper «o sea, mega bien», con tono fresa exagerado deseando una Navidad top.",
    examples: [
      "«¡O sea, jelou! Tipo que te deseo una Navidad súper mega top, cero estrés, full buena vibra y puro brillar este año, ¿sabes?»",
      "«Literal, eres lo máximo, qué oso si no te deseaba Felices Fiestas. ¡Pásala increíble en la cena, cero básico!»",
    ],
  },
  {
    id: "grinch",
    icon: "💚",
    title: "Como si fueras el Grinch",
    prompt: "Empieza quejándote del ruido, las luces y los villancicos, pero termina deseando Feliz Navidad a regañadientes.",
    examples: [
      "«Detesto los villancicos, detesto el brillo y detesto el ruido… pero supongo que tú me caes bien, así que ¡feliz lo-que-sea navideño!»",
      "«Mi corazón creció exactamente medio milímetro hoy solo para desearte una Feliz Navidad. No te acostumbres.»",
    ],
  },
  {
    id: "rap",
    icon: "🎤",
    title: "Escribe un rap (y elige una base)",
    prompt: "Compón una rima navideña con flow e indica arriba qué base o beat imaginar al leerla (ej. boom bap, trap, reggaetón viejo).",
    examples: [
      "«(Base: Boom Bap 90 BPM) Yo, llegó diciembre con frío en la ciudad / traigo este flow pa’ desearte Feliz Navidad / que suba la alegría y baje la ansiedad, ¡yeah!»",
      "«(Base: Trap navideño) Luces en el pino, ponche en el vaso / te deseo un año lleno de puro golazo, ¡prrr!»",
    ],
  },
  {
    id: "spanglish",
    icon: "🌎",
    title: "En spanglish",
    prompt: "Mezcla español e inglés en casi cada frase para dar una felicitación súper navideña.",
    examples: [
      "«OMG, happy Navidad! Espero que tengas un súper cozy December con mucho ponche, good vibes y zero drama en el New Year.»",
      "«Te mando un big abrazo para esta Christmas, ojalá Santa haga un upgrade a tus regalos. ¡Enjoy the fiesta!»",
    ],
  },
  {
    id: "lambiscon",
    icon: "👞",
    title: "Como empleado lambiscón",
    prompt: "Adula descaradamente al destinatario como si fuera el jefe supremo del universo y quisieras un aumento.",
    examples: [
      "«¡Feliz Navidad a la mente más brillante, líder indiscutible y luz que guía nuestras vidas! (Por cierto, qué impecable se ve hoy).»",
      "«Es un honor inmerecido desearle Felices Fiestas; si Santa tuviera la mitad de su visión y carisma, entregaría regalos en noviembre.»",
    ],
  },
  {
    id: "amiga-envidiosa",
    icon: "🐍",
    title: "Como amiga hipócrita y envidiosa",
    prompt: "Felicita la Navidad con dulzura falsa y cumplidos envenenados en tono de chiste.",
    examples: [
      "«¡Ay hermosa, Feliz Navidad! Qué padre que te atrevas a usar ese suéter navideño, yo jamás tendría tu valor… ¡te adoro, pásala divino!»",
      "«Te deseo un Año Nuevo increíble, ojalá por fin se te cumpla todo lo que presumes en historias. ¡Besos mil, reina!»",
    ],
  },
];

const LETTER_RULES = [
  "La carta debe tener el tono de felicitación navideña",
  "Debe ser divertida",
  "Debe ser llevada en físico, escrita a mano o impresa",
  "Se sugiere añadir un dibujito",
];

const VALID_STYLES = ["classic", "candy", "snow", "vintage", "pine", "starlight", "ginger", "gala"];
const SESSION_DAYS = 90;

// Almacenes: en producción Netlify Blobs; en pruebas locales, memoria.
const memoryStores = new Map();
function store(name = "regalo-clave-groups") {
  if (process.env.BLOBS_TEST === "memory") {
    if (!memoryStores.has(name)) memoryStores.set(name, new Map());
    const map = memoryStores.get(name);
    return {
      get: async (k) => map.get(k) ?? null,
      setJSON: async (k, v) => { map.set(k, v); },
      delete: async (k) => { map.delete(k); },
      list: async () => ({ blobs: [...map.keys()].map((key) => ({ key })) }),
    };
  }
  return getStore(name);
}

async function getJSON(s, key) {
  const v = await s.get(key, { type: "json" }).catch(() => null);
  if (v !== null && v !== undefined) return v;
  const raw = await s.get(key).catch(() => null);
  if (typeof raw === "string") { try { return JSON.parse(raw); } catch { return null; } }
  return raw ?? null;
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const bad = (message, status = 400) => json({ ok: false, error: message }, status);

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function groupCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function cloneDefaultThemes() {
  return DEFAULT_THEMES.map((t) => ({ ...t, examples: [...(t.examples || [])] }));
}

function defaultLetter() {
  return {
    style: "classic",
    title: "",
    greeting: "",
    body: "",
    closing: "",
    signature: "",
    showTheme: false,
    showRecipient: true,
    updatedAt: null,
  };
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatCodename(subject, adj) {
  return `${subject.label} ${subject.g === "f" ? adj.f : adj.m}`;
}

function pickCodename(used) {
  const usedSubjects = new Set();
  const usedAdjs = new Set();
  for (const existing of used) {
    for (const s of CODENAME_SUBJECTS) {
      if (existing.startsWith(s.label + " ")) usedSubjects.add(s.label);
    }
    for (const a of CODENAME_ADJECTIVES) {
      if (existing.endsWith(" " + a.m) || existing.endsWith(" " + a.f)) usedAdjs.add(a.m);
    }
  }

  // 1) Prioriza sujeto y adjetivo que aún no han salido en el grupo
  const freshSubjects = shuffle(CODENAME_SUBJECTS.filter((s) => !usedSubjects.has(s.label)));
  const freshAdjs = shuffle(CODENAME_ADJECTIVES.filter((a) => !usedAdjs.has(a.m)));
  for (const s of freshSubjects) {
    for (const a of freshAdjs) {
      const candidate = formatCodename(s, a);
      if (!used.has(candidate)) return candidate;
    }
  }

  // 2) Cualquier combinación única aleatoria entre todos los pares (30 x 30 = 900)
  for (const s of shuffle(CODENAME_SUBJECTS)) {
    for (const a of shuffle(CODENAME_ADJECTIVES)) {
      const candidate = formatCodename(s, a);
      if (!used.has(candidate)) return candidate;
    }
  }

  // 3) Respaldo solo si hubiera más de 900 participantes
  const base = formatCodename(
    CODENAME_SUBJECTS[Math.floor(Math.random() * CODENAME_SUBJECTS.length)],
    CODENAME_ADJECTIVES[Math.floor(Math.random() * CODENAME_ADJECTIVES.length)]
  );
  let n = 2;
  while (used.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  try {
    const [, salt, hash] = String(stored).split("$");
    const mine = scryptSync(String(password), salt, 64);
    const theirs = Buffer.from(hash, "hex");
    return mine.length === theirs.length && timingSafeEqual(mine, theirs);
  } catch {
    return false;
  }
}

async function createSession(sessions, groupCodeVal, participantId) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const s = {
    token,
    groupCode: groupCodeVal,
    participantId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_DAYS * 864e5).toISOString(),
  };
  await sessions.setJSON(token, s);
  return s;
}

async function resolveSession(sessions, token) {
  if (!token) return null;
  const s = await getJSON(sessions, String(token));
  if (!s || !s.token || !s.groupCode || !s.participantId) return null;
  if (s.expiresAt && Date.parse(s.expiresAt) < Date.now()) return null;
  return s;
}

// Límite de intentos (ventana fija en Blobs) para reentrada con PIN.
async function limitCheck(limits, key, max, windowMs) {
  const now = Date.now();
  const rec = await getJSON(limits, key);
  if (!rec || now - rec.start > windowMs) return { allowed: true, count: 0 };
  return { allowed: rec.count < max, count: rec.count };
}

async function limitHit(limits, key, windowMs) {
  const now = Date.now();
  let rec = await getJSON(limits, key);
  if (!rec || now - rec.start > windowMs) rec = { count: 0, start: now };
  rec.count++;
  await limits.setJSON(key, rec);
  return rec.count;
}

async function limitReset(limits, key) {
  await limits.delete(key).catch(() => {});
}

// Escritura guardada de un grupo: re-lee antes de escribir y reintenta si hubo carrera.
async function withGroup(groups, code, fn) {
  const key = String(code || "").trim().toUpperCase();
  for (let attempt = 0; attempt < 5; attempt++) {
    const group = await getJSON(groups, key);
    if (!group) return { group: null };
    const readRev = group.rev || 0;
    const result = fn(group);
    if (result && result.abort) return { group, result };
    const fresh = await getJSON(groups, key);
    if (fresh && (fresh.rev || 0) !== readRev) {
      await new Promise((r) => setTimeout(r, 10 + Math.random() * 40));
      continue;
    }
    group.rev = readRev + 1;
    await groups.setJSON(key, group);
    return { group, result };
  }
  return { conflict: true };
}

function getClientIpKey(req) {
  const nf = req.headers.get("x-nf-client-connection-ip");
  const xff = req.headers.get("x-forwarded-for");
  const clientIp = req.headers.get("client-ip");
  const raw = nf || (xff ? xff.split(",")[0] : "") || clientIp || "";
  const ip = String(raw).trim();
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex");
}

async function saveIpSession(ipSessions, req, session) {
  const ipKey = getClientIpKey(req);
  if (!ipKey || !session) return;
  await ipSessions.setJSON(ipKey, {
    token: session.token,
    groupCode: session.groupCode,
    participantId: session.participantId,
    updatedAt: new Date().toISOString(),
  });
}

function cleanPin(pin) {
  return String(pin || "").trim();
}

function addParticipant(group, name, pin) {
  const cleanName = String(name || "").trim().slice(0, 40);
  if (!cleanName) return null;
  if (group.participants.some((p) => p.name.toLowerCase() === cleanName.toLowerCase())) return null;
  const usedNames = new Set(group.participants.map((p) => p.codeName));
  const p = {
    id: uid(),
    name: cleanName,
    codeName: pickCodename(usedNames),
    pinHash: hashPassword(pin),
    letter: defaultLetter(),
  };
  group.participants.push(p);
  return p;
}

function isOrganizer(group, session) {
  return Boolean(session && session.groupCode === group.code && session.participantId === group.organizerId);
}

function isDemoEnabled() {
  return process.env.BLOBS_TEST === "memory" || process.env.ALLOW_DEMO_DRAW === "1";
}

function publicMe(p) {
  return {
    id: p.id,
    codeName: p.codeName,
  };
}

function publicGroup(group, session) {
  const org = isOrganizer(group, session);
  const themes = Array.isArray(group.themes) ? group.themes : [];
  return {
    code: group.code,
    name: group.name,
    date: group.date || "",
    drawn: Boolean(group.drawn),
    drawVersion: group.drawVersion || (group.drawn ? 1 : 0),
    isOrganizer: org,
    ...(org ? { demoEnabled: isDemoEnabled() } : {}),
    themesCount: themes.length,
    ...(org ? { themes } : {}),
    participants: group.participants.map((p) => ({
      id: p.id,
      codeName: p.codeName,
      hasLetterDraft: Boolean(p.letter && p.letter.body && p.letter.body.trim()),
    })),
  };
}

function countFreeThemes(group) {
  const usedIds = new Set(
    Object.values(group.themeAssignments || {})
      .map((t) => t?.id)
      .filter(Boolean)
  );
  return (group.themes || []).filter((t) => !usedIds.has(t.id));
}

function drawAssignments(ids) {
  // Derangement: nadie se escribe a sí mismo y se evitan parejas mutuas de 2.
  for (let attempt = 0; attempt < 500; attempt++) {
    const shuffled = shuffle(ids);
    const map = {};
    let ok = true;
    for (let i = 0; i < ids.length; i++) {
      if (shuffled[i] === ids[i]) { ok = false; break; }
      map[ids[i]] = shuffled[i];
    }
    if (!ok) continue;
    for (let i = 0; i < ids.length; i++) {
      if (map[map[ids[i]]] === ids[i]) { ok = false; break; }
    }
    if (ok) return map;
  }
  // Respaldo: ciclo aleatorio completo (nunca auto-asignación).
  const cycle = shuffle(ids);
  const map = {};
  for (let i = 0; i < cycle.length; i++) {
    map[cycle[i]] = cycle[(i + 1) % cycle.length];
  }
  return map;
}

function assignRandomThemes(ids, themes) {
  const result = {};
  let pool = [];
  for (const id of ids) {
    if (pool.length === 0) pool = shuffle(themes);
    const picked = pool.pop();
    result[id] = {
      id: picked.id,
      icon: picked.icon || "🎄",
      title: picked.title,
      prompt: picked.prompt || "",
      examples: Array.isArray(picked.examples) ? [...picked.examples] : [],
    };
  }
  return result;
}

function cleanExamples(raw) {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x || "").trim().slice(0, 200)).filter(Boolean).slice(0, 2);
  }
  if (typeof raw === "string") {
    return raw.split(/\r?\n/).map((x) => x.trim().slice(0, 200)).filter(Boolean).slice(0, 2);
  }
  return [];
}

function cleanThemeInput(input) {
  const title = String(input?.title || "").trim().slice(0, 60);
  if (!title) return null;
  const icon = String(input?.icon || "🎄").trim().slice(0, 8) || "🎄";
  const prompt = String(input?.prompt || "").trim().slice(0, 180);
  const examples = cleanExamples(input?.examples);
  return { icon, title, prompt, examples };
}

export default async (req) => {
  try {
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    const action = parts[parts.length - 1];
    const groups = store("regalo-clave-groups");
    const sessions = store("regalo-clave-sessions");
    const ipSessions = store("regalo-clave-ip-sessions");
    const limits = store("regalo-clave-ratelimit");

    const loadGroup = async (code) =>
      await getJSON(groups, String(code || "").trim().toUpperCase());

    // --- Crear grupo ---
    if (req.method === "POST" && action === "create") {
      const b = await req.json();
      const name = String(b.name || "").trim().slice(0, 60);
      const organizerName = String(b.organizerName || "").trim().slice(0, 40);
      const pin = cleanPin(b.pin);
      if (!name || !organizerName) return bad("Falta el nombre del grupo o tu nombre.");
      if (pin.length < 4 || pin.length > 20) return bad("Tu clave secreta debe tener entre 4 y 20 caracteres.");

      let code = groupCode();
      while (await loadGroup(code)) code = groupCode();

      const group = {
        code,
        name,
        date: String(b.date || "").slice(0, 20),
        organizerId: null,
        themes: cloneDefaultThemes(),
        participants: [],
        assignments: {},
        themeAssignments: {},
        drawn: false,
        rev: 0,
        createdAt: new Date().toISOString(),
      };

      const me = addParticipant(group, organizerName, pin);
      group.organizerId = me.id;
      await groups.setJSON(group.code, group);
      const s = await createSession(sessions, group.code, me.id);
      await saveIpSession(ipSessions, req, s);
      return json({ ok: true, group: publicGroup(group, s), me: publicMe(me), sessionToken: s.token });
    }

    // --- Unirse a un grupo ---
    if (req.method === "POST" && action === "join") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const name = String(b.name || "").trim().slice(0, 40);
      const pin = cleanPin(b.pin);
      if (!code || !name) return bad("Escribe el código del grupo y tu nombre.");
      if (pin.length < 4 || pin.length > 20) return bad("Tu clave secreta debe tener entre 4 y 20 caracteres.");

      let newMe = null;
      const done = await withGroup(groups, code, (group) => {
        if (group.drawn) return { abort: true, error: "El sorteo ya se hizo, ya no se puede unir nadie.", status: 400 };
        const p = addParticipant(group, name, pin);
        if (!p) return { abort: true, error: "Ese nombre ya está en el grupo. Si ya entraste antes, usa 'Ya estoy en el grupo'.", status: 409 };
        newMe = p;
        return { me: p };
      });
      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("No encontré un grupo con ese código.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);

      const s = await createSession(sessions, done.group.code, newMe.id);
      await saveIpSession(ipSessions, req, s);
      return json({ ok: true, group: publicGroup(done.group, s), me: publicMe(newMe), sessionToken: s.token });
    }

    // --- Reentrar desde cualquier dispositivo con código + nombre + PIN ---
    if (req.method === "POST" && action === "reenter") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const name = String(b.name || "").trim();
      const pin = cleanPin(b.pin);
      if (!code || !name || !pin) return bad("Escribe el código, tu nombre y tu clave secreta.");

      const limitKey = `reenter:${code}:${name.toLowerCase()}`;
      const limited = await limitCheck(limits, limitKey, 8, 15 * 60e3);
      if (!limited.allowed) return bad("Demasiados intentos fallidos. Espera 15 minutos.", 429);

      const group = await loadGroup(code);
      const p = group?.participants?.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!group || !p || !verifyPassword(pin, p.pinHash)) {
        await limitHit(limits, limitKey, 15 * 60e3);
        return bad("Código, nombre o clave incorrectos.", 401);
      }

      await limitReset(limits, limitKey);
      const s = await createSession(sessions, group.code, p.id);
      await saveIpSession(ipSessions, req, s);
      return json({ ok: true, group: publicGroup(group, s), me: publicMe(p), sessionToken: s.token });
    }

    // --- Recuperar sesión por IP ---
    if (req.method === "GET" && action === "auto-session") {
      const ipKey = getClientIpKey(req);
      if (!ipKey) return json({ ok: true, found: false });
      const rec = await getJSON(ipSessions, ipKey);
      if (!rec?.token) return json({ ok: true, found: false });
      const s = await resolveSession(sessions, rec.token);
      if (!s) {
        await ipSessions.delete(ipKey).catch(() => {});
        return json({ ok: true, found: false });
      }
      const group = await loadGroup(s.groupCode);
      const me = group?.participants?.find((p) => p.id === s.participantId);
      if (!group || !me) {
        await ipSessions.delete(ipKey).catch(() => {});
        return json({ ok: true, found: false });
      }
      return json({
        ok: true,
        found: true,
        group: publicGroup(group, s),
        me: publicMe(me),
        sessionToken: s.token,
      });
    }

    // --- Estado del grupo ---
    if (req.method === "GET" && action === "group") {
      const code = (url.searchParams.get("code") || "").trim().toUpperCase();
      const group = await loadGroup(code);
      if (!group) return bad("No encontré un grupo con ese código.", 404);
      const s = await resolveSession(sessions, url.searchParams.get("token") || "");
      const validForGroup = s && s.groupCode === group.code ? s : null;
      const me = validForGroup ? group.participants.find((p) => p.id === validForGroup.participantId) : null;
      return json({ ok: true, group: publicGroup(group, validForGroup), me: me ? publicMe(me) : null });
    }

    // --- Gestionar temáticas del grupo (solo organizador, antes del sorteo) ---
    if (req.method === "POST" && action === "themes") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);
      const op = String(b.op || "");
      if (!["add", "remove", "update", "reset"].includes(op)) return bad("Operación de temática no válida.");

      const done = await withGroup(groups, code, (group) => {
        if (!isOrganizer(group, s)) return { abort: true, error: "Solo el organizador puede editar las temáticas.", status: 403 };
        if (group.drawn) return { abort: true, error: "El sorteo ya se hizo; las temáticas ya quedaron asignadas.", status: 400 };
        if (!Array.isArray(group.themes)) group.themes = cloneDefaultThemes();

        if (op === "add") {
          if (group.themes.length >= 50) return { abort: true, error: "Máximo 50 temáticas por grupo.", status: 400 };
          const cleaned = cleanThemeInput(b.theme);
          if (!cleaned) return { abort: true, error: "Escribe el título de la temática.", status: 400 };
          group.themes.push({ id: uid(), ...cleaned });
        } else if (op === "remove") {
          if (group.themes.length <= 1) return { abort: true, error: "Debe quedar al menos 1 temática en la lista.", status: 400 };
          const idx = group.themes.findIndex((t) => t.id === b.themeId);
          if (idx === -1) return { abort: true, error: "No encontré esa temática.", status: 404 };
          group.themes.splice(idx, 1);
        } else if (op === "update") {
          const target = group.themes.find((t) => t.id === b.themeId);
          if (!target) return { abort: true, error: "No encontré esa temática.", status: 404 };
          const cleaned = cleanThemeInput(b.theme);
          if (!cleaned) return { abort: true, error: "Escribe el título de la temática.", status: 400 };
          target.icon = cleaned.icon;
          target.title = cleaned.title;
          target.prompt = cleaned.prompt;
          target.examples = cleaned.examples;
        } else if (op === "reset") {
          group.themes = cloneDefaultThemes();
        }
        return {};
      });

      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("Grupo no encontrado.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);
      return json({ ok: true, group: publicGroup(done.group, s) });
    }

    // --- Realizar el sorteo secreto (destinatario + temática al azar) ---
    if (req.method === "POST" && action === "draw") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);

      const done = await withGroup(groups, code, (g) => {
        if (!isOrganizer(g, s)) return { abort: true, error: "Solo el organizador puede hacer el sorteo.", status: 403 };
        const wasDrawn = Boolean(g.drawn);
        if (wasDrawn && b.redraw !== true) return { abort: true, error: "El sorteo ya se hizo.", status: 400 };
        if (b.demo === true) {
          if (!isDemoEnabled()) return { abort: true, error: "El modo de prueba solo está habilitado en entorno local.", status: 403 };
          let n = 1;
          while (g.participants.length < 4) {
            addParticipant(g, `Prueba ${n}`, "demo1234");
            n++;
          }
        }
        if (g.participants.length < 3) return { abort: true, error: "Se necesitan al menos 3 amigos para el sorteo.", status: 400 };
        if (!Array.isArray(g.themes) || g.themes.length < 1) return { abort: true, error: "Debe haber al menos 1 temática configurada.", status: 400 };
        const ids = g.participants.map((p) => p.id);
        g.participants.forEach((p) => { p.rejectedThemeIds = []; });
        g.assignments = drawAssignments(ids);
        g.themeAssignments = assignRandomThemes(ids, g.themes);
        g.drawn = true;
        g.drawVersion = (g.drawVersion || (wasDrawn ? 1 : 0)) + 1;
        return {};
      });
      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("Grupo no encontrado.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);
      return json({ ok: true, group: publicGroup(done.group, s) });
    }

    // --- Reabrir grupo para editar temáticas o admitir más amigos (solo organizador) ---
    if (req.method === "POST" && action === "reopen") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);

      const done = await withGroup(groups, code, (g) => {
        if (!isOrganizer(g, s)) return { abort: true, error: "Solo el organizador puede reabrir el grupo.", status: 403 };
        if (!g.drawn) return { abort: true, error: "El grupo ya está abierto.", status: 400 };
        g.drawn = false;
        g.assignments = {};
        g.themeAssignments = {};
        g.participants.forEach((p) => { p.rejectedThemeIds = []; });
        return {};
      });
      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("Grupo no encontrado.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);
      return json({ ok: true, group: publicGroup(done.group, s) });
    }

    // --- Cambiar temática (reroll) usando solo temáticas libres en el grupo ---
    if (req.method === "POST" && action === "reroll-theme") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);
      if (!s || s.groupCode !== code) return bad("Sesión no válida. Vuelve a entrar al grupo.", 403);

      let pickedTheme = null;
      const done = await withGroup(groups, code, (g) => {
        if (!g.drawn) return { abort: true, error: "El sorteo aún no se hace.", status: 400 };
        const p = g.participants.find((x) => x.id === s.participantId);
        if (!p) return { abort: true, error: "Participante no encontrado.", status: 404 };

        const free = countFreeThemes(g);
        if (free.length === 0) {
          return { abort: true, error: "Ya no quedan temáticas libres sin usar en el grupo.", status: 400 };
        }

        const rejected = new Set(Array.isArray(p.rejectedThemeIds) ? p.rejectedThemeIds : []);
        const current = g.themeAssignments?.[p.id];
        if (current?.id) rejected.add(current.id);

        const unseen = free.filter((t) => !rejected.has(t.id));
        const pool = unseen.length > 0 ? unseen : free;
        const chosen = pool[Math.floor(Math.random() * pool.length)];

        pickedTheme = {
          id: chosen.id,
          icon: chosen.icon || "🎄",
          title: chosen.title,
          prompt: chosen.prompt || "",
          examples: Array.isArray(chosen.examples) ? [...chosen.examples] : [],
        };
        if (!g.themeAssignments) g.themeAssignments = {};
        g.themeAssignments[p.id] = pickedTheme;
        p.rejectedThemeIds = [...rejected].slice(-50);
        return {};
      });
      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("Grupo no encontrado.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);
      return json({
        ok: true,
        theme: pickedTheme,
        availableThemesCount: countFreeThemes(done.group).length,
      });
    }

    // --- Revelación privada (destinatario, temática al azar y borrador de carta) ---
    if (req.method === "POST" && action === "reveal") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);
      const group = await loadGroup(code);
      if (!group) return bad("Grupo no encontrado.", 404);
      if (!group.drawn) return bad("El sorteo aún no se hace.", 400);
      if (!s || s.groupCode !== group.code) return bad("Sesión no válida. Vuelve a entrar al grupo.", 403);
      const me = group.participants.find((p) => p.id === s.participantId);
      if (!me) return bad("Sesión no válida. Vuelve a entrar al grupo.", 403);
      const recipient = group.participants.find((x) => x.id === group.assignments?.[me.id]);
      if (!recipient) return bad("No tienes asignación.", 404);
      const theme = group.themeAssignments?.[me.id] || { id: "libre", icon: "🎄", title: "Carta navideña", prompt: "" };

      return json({
        ok: true,
        me: publicMe(me),
        recipient: {
          codeName: recipient.codeName,
        },
        theme,
        availableThemesCount: countFreeThemes(group).length,
        drawVersion: group.drawVersion || 1,
        rules: LETTER_RULES,
        letter: me.letter || defaultLetter(),
        date: group.date || "",
        groupName: group.name,
      });
    }

    // --- Resumen de respaldo para el organizador (solo nombres clave y temáticas) ---
    if (req.method === "POST" && action === "organizer-summary") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);
      const group = await loadGroup(code);
      if (!group) return bad("Grupo no encontrado.", 404);
      if (!isOrganizer(group, s)) return bad("Solo el organizador puede ver este respaldo.", 403);
      if (!group.drawn) return bad("El sorteo aún no se hace.", 400);

      const byId = new Map(group.participants.map((p) => [p.id, p]));
      const pairings = group.participants.map((giver) => {
        const recipient = byId.get(group.assignments?.[giver.id]);
        const t = group.themeAssignments?.[giver.id] || { icon: "🎄", title: "Carta navideña", prompt: "" };
        return {
          giverCodeName: giver.codeName,
          recipientCodeName: recipient ? recipient.codeName : "···",
          theme: {
            icon: t.icon || "🎄",
            title: t.title,
            prompt: t.prompt || "",
          },
        };
      });
      return json({ ok: true, pairings });
    }

    // --- Lista alfabética de nombres reales para el organizador (sin nombres clave ni asignaciones) ---
    if (req.method === "POST" && action === "organizer-members") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);
      const group = await loadGroup(code);
      if (!group) return bad("Grupo no encontrado.", 404);
      if (!isOrganizer(group, s)) return bad("Solo el organizador puede ver esta lista.", 403);

      const members = group.participants
        .map((p) => ({ id: p.id, name: p.name }))
        .sort((a, b2) => a.name.localeCompare(b2.name, "es", { sensitivity: "base" }));
      return json({ ok: true, members });
    }

    // --- Restablecer clave de un amigo (solo organizador, sin spoilers) ---
    if (req.method === "POST" && action === "organizer-reset-pin") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const participantId = String(b.participantId || "").trim();
      const newPin = cleanPin(b.newPin);
      const s = await resolveSession(sessions, b.token);
      if (!participantId) return bad("Elige a un amigo de la lista.");
      if (newPin.length < 4 || newPin.length > 20) return bad("La nueva clave debe tener entre 4 y 20 caracteres.");

      let memberName = "";
      const done = await withGroup(groups, code, (group) => {
        if (!isOrganizer(group, s)) return { abort: true, error: "Solo el organizador puede restablecer claves.", status: 403 };
        const p = group.participants.find((x) => x.id === participantId);
        if (!p) return { abort: true, error: "Participante no encontrado.", status: 404 };
        p.pinHash = hashPassword(newPin);
        memberName = p.name;
        return {};
      });
      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("Grupo no encontrado.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);

      await limitReset(limits, `reenter:${done.group.code}:${memberName.toLowerCase()}`);
      return json({ ok: true, memberName });
    }

    // --- Guardar borrador de carta ---
    if (req.method === "POST" && action === "letter") {
      const b = await req.json();
      const code = String(b.code || "").trim().toUpperCase();
      const s = await resolveSession(sessions, b.token);
      if (!s || s.groupCode !== code) return bad("Sesión no válida. Vuelve a entrar al grupo.", 403);

      let savedLetter = null;
      const done = await withGroup(groups, code, (g) => {
        if (!g.drawn) return { abort: true, error: "Primero debe hacerse el sorteo.", status: 400 };
        const p = g.participants.find((x) => x.id === s.participantId);
        if (!p) return { abort: true, error: "Participante no encontrado.", status: 404 };
        const style = VALID_STYLES.includes(b.style) ? b.style : "classic";
        p.letter = {
          style,
          title: String(b.title || "").slice(0, 80),
          greeting: String(b.greeting || "").slice(0, 120),
          body: String(b.body || "").slice(0, 4000),
          closing: String(b.closing || "").slice(0, 120),
          signature: String(b.signature || "").slice(0, 80),
          showTheme: false,
          showRecipient: true,
          updatedAt: new Date().toISOString(),
        };
        savedLetter = p.letter;
        return {};
      });
      if (done.conflict) return bad("El grupo cambió justo ahora. Inténtalo de nuevo.", 409);
      if (!done.group) return bad("Grupo no encontrado.", 404);
      if (done.result?.abort) return bad(done.result.error, done.result.status || 400);
      return json({ ok: true, letter: savedLetter });
    }

    // --- Cerrar sesión en este dispositivo ---
    if (req.method === "POST" && action === "logout") {
      const b = await req.json().catch(() => ({}));
      if (b.token) await sessions.delete(String(b.token)).catch(() => {});
      const ipKey = getClientIpKey(req);
      if (ipKey) {
        const rec = await getJSON(ipSessions, ipKey);
        if (!b.token || !rec || rec.token === b.token) {
          await ipSessions.delete(ipKey).catch(() => {});
        }
      }
      return json({ ok: true });
    }

    return bad("Acción no válida.", 404);
  } catch (e) {
    return bad("Error del servidor: " + (e?.message || "desconocido"), 500);
  }
};
