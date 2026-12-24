# Martiall

App web (PWA) para aprender y entrenar artes marciales y preparación física con un coach animado. La cámara del teléfono sigue tu cuerpo y puntúa cada técnica, como un juego de baile pero peleando.

Publicada en https://martiall.vercel.app

## Qué incluye

- 17 disciplinas: yoga, kung fu, boxeo, Muay Thai, kickboxing, MMA, wrestling, lucha grecorromana, sambo, karate, judo, Jiu-Jitsu, Krav Maga, Systema, calistenia, funcional y correr y caminar.
- Boxeo con trabajo de pies: paso y arrastre, rolido bajo la cuerda, escalera de agilidad, salto en un pie y progresión de combos (jab, jab-cross, ... hasta seis golpes).
- Tutoriales por fases con la voz del coach (ElevenLabs) sincronizada con la animación.
- Juego con cámara: puntuación Perfecto / Bien / OK / Fallo por golpe, combos, estrellas y grabación de video.
- Arma tu entrenamiento: combina módulos de cualquier disciplina (rutinas, sombra libre, cardio, técnicas sueltas) con descansos.
- Funciona sin conexión una vez instalada (service worker) y se instala como app.

## Pelea de boxeo (en prueba)

`#pelea`: tres rounds de 45 segundos contra un rival que ataca. La cámara lee jab, directo, esquive, cubrirse y la guardia; también se juega con botones o teclado (J, K, A, S).

- El rival avisa cada golpe: cartel amarillo se esquiva, azul se cubre. Una buena defensa lo deja abierto y ahí los golpes valen el doble.
- La técnica es el daño: velocidad, altura del golpe y la otra mano arriba. Pegar sin parar gasta el aguante y se pega la mitad.
- Si repetís siempre el mismo golpe, el rival lo lee y contesta. Si la cámara te pierde, la pelea espera.
- Sonido: golpes, avisos, campana y público generados con ElevenLabs (`sfx/pelea/`). Si un archivo no carga suena la versión sintetizada.
- `pelea-motor.js` tiene las reglas, `pelea-gestos.js` pasa la postura a gestos y `pelea.js` es la pantalla. Los dos primeros no tocan el DOM.

```
npm test
```

corre las 16 pruebas de reglas y de gestos, con 200 peleas simuladas por nivel y por habilidad. `tests/gestos-video.html` pasa un video por el detector de postura real; no se publica.

Falta: probarlo personas en un teléfono real (demora de la cámara, golpes de frente a la cámara, esquive), escuchar la mezcla de sonido, más rivales y la voz del coach.

## Estructura

| Archivo | Qué hace |
| --- | --- |
| `index.html` | Interfaz, estilos y pantallas fijas (juego, resultados). |
| `app.js` | Rutas, portada, armador, tutoriales, progreso y motor del juego. |
| `coach.js` | Coach 2.5D low-poly: cinemática directa, contacto con el suelo, dibujo en SVG.  Cuerpo en volumen con cámara 2.5D: tutorial y juego en pantalla dividida (diagonal + de frente). |
| `fx.js` | Detalles de animación: rebote, inercia, estela, impacto y compañero (uke). |
| `moves.js`, `moves2.js` | Biblioteca de técnicas: poses, tiempos, criterios de la cámara, rutinas y combos. |
| `scenes.js` | Fondos por disciplina (ring, dojo, parque, pista, ruinas, bosque, jaula, colchoneta, Daguestán, templo Shaolin) y logo. |
| `duo.js` | Técnicas en pareja: agarres pegados al cuerpo del compañero en cada fase (derribos y proyecciones). |
| `track.js` | Cámara, detector de postura (MediaPipe) y puntuación. |
| `pelea.js`, `pelea-motor.js`, `pelea-gestos.js` | Pelea de boxeo: pantalla y rival 3D, reglas, y lectura de gestos con la cámara. |
| `sfx.js`, `sfx/` | Efectos de sonido del juego y de la pelea, generados con ElevenLabs. De dónde sale cada uno: `sfx/FUENTE.md`. |
| `voice.js`, `voice.json` | Reproducción de la voz del coach y tiempos de cada orden. |
| `build.mjs` | Build de Vercel: copia la app a `dist/` y descarga los audios del coach. |

## Desarrollo local

Es una app estática sin dependencias. Sirve la carpeta con cualquier servidor:

```
python3 -m http.server 8000
```

y abre http://localhost:8000. La cámara necesita `localhost` o HTTPS.

## Voces

Los MP3 del coach no están en el repositorio. Al publicar, `build.mjs` los descarga de los enlaces firmados de la variable de entorno `VOICE_SRC` (sensible, en Vercel) y, si un enlace ya venció, los copia de la versión publicada en martiall.vercel.app.

## Compartir en redes

- **Crear video** (`studio.js`): elegir o grabar un video, recortarlo, formato historia 9:16, cuadrado u horizontal, plantilla con los datos del entreno o la corrida (con el recorrido), título, filtro, velocidad y sonido. Exporta un MP4 (o una imagen si no hay video) y lo comparte con la hoja de compartir del teléfono (Instagram, TikTok, WhatsApp).
- **Correr con GPS** (`run.js`): distancia, tiempo, ritmo, recorrido y aviso por voz en cada kilómetro; la pantalla queda encendida. Las corridas se guardan en el teléfono y se pasan al estudio.

## Comunidad (amigos y feed)

- Pestaña **Comunidad**: login con Google o con link al mail, @usuario, invitar amigos con un link o buscarlos, solicitudes de amistad, feed de amigos y público, videos visibles para amigos, público o solo yo, likes, comentarios y denuncias (con 3 denuncias el video se oculta).
- Backend: Supabase (Auth, Postgres con RLS y un bucket privado `videos`; máx. 50 MB y 3 min por video).
- El build escribe `config.js` con la URL y la clave pública de Supabase y aplica `supabase/schema.sql` (idempotente) si encuentra `POSTGRES_URL_NON_POOLING`.
- Configuración única en Supabase → Authentication → URL Configuration: Site URL `https://martiall.vercel.app` y Redirect URL `https://martiall.vercel.app/**`. Para Google: Authentication → Providers → Google, con un cliente OAuth de Google Cloud.
