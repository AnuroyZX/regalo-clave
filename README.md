# ✉️ Cartas Secretas — Intercambio navideño entre amigos

Web privada para hacer un **intercambio secreto de cartas navideñas** entre amigos. Nadie conoce el nombre real de los demás: cada persona recibe un **nombre clave secreto** (Papá Noel, Gatito Mimado...) y, al hacer el sorteo, descubre a qué nombre clave le escribe junto con una **temática al azar**.

- **Nombres clave secretos combinables**: cada amigo recibe un nombre clave único combinando al azar un personaje/sujeto navideño con un adjetivo tierno y gracioso (sin repetir combinaciones), y nunca se muestran los nombres reales.
- **Acceso sencillo sin correos + recuperación por IP**: entras con el código del grupo, tu nombre y una clave corta (4 a 20 caracteres). Tu navegador recuerda tu sesión y además se guarda un respaldo por IP para retomarla con un toque.
- **Respaldo para el organizador**: tras el sorteo, el organizador puede consultar quién le escribe a quién y qué temática le tocó (usando únicamente nombres clave) por si algún amigo olvida su clave.
- **Temáticas al azar editables**: el grupo arranca con 17 temáticas navideñas y divertidas (cada una con ejemplos cortos) que el organizador puede editar, agregar o quitar antes del sorteo.
- **Reglas claras**: felicitación navideña, divertida, entregada en físico (a mano o impresa) y con sugerencia de añadir un dibujito.
- **Sorteo secreto doble**: mínimo 3 amigos; nadie se escribe a sí mismo y cada carta recibe una temática al azar (sin repetir mientras haya suficientes).
- **Carta navideña imprimible**: 8 estilos distintos (*Clásica*, *Caramelo*, *Noche Nevada*, *Postal Vintage*, *Bosque Pino*, *Estrellas*, *Jengibre* y *Gala Dorada*), cada uno con marco festivo, título y marca de agua, listos para imprimir o guardar en PDF tanto **tu carta ya escrita** como una **hoja en blanco con renglones** para escribir a mano (mostrando siempre `Para:` y ocultando la temática para mantener la sorpresa).

## Cómo funciona por dentro

- Frontend estático: `index.html`, `styles.css`, `app.js`
- Servidor: una Netlify Function (`netlify/functions/api.js`) con los grupos, sesiones y borradores guardados en Netlify Blobs. Las parejas, los nombres reales y las asignaciones nunca salen en la vista pública del grupo.

## Despliegue

Conecta este repo en Netlify (importar desde GitHub). No necesita comando de build: Netlify detecta `netlify/functions` y `netlify.toml` automáticamente.

## Pruebas locales

```bash
npm install
node test-api.mjs
```
