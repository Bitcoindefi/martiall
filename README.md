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

## Modo Pelea (en prueba)

`#pelea`, o el botón Pelea del inicio. Se juega como un juego de baile, pero enfrente hay un rival con barra de vida.

- **Tu turno:** las técnicas llegan por un carril y se hacen cuando el dibujo entra en el círculo. Perfecto saca 10 de vida, Bien 7, OK 4 y Fallo 0. El combo multiplica el daño (x1,5, x2, x3), igual que los puntos del juego.
- **Turno del rival:** avisa el golpe antes de tirarlo, con un cartel y un color: azul es cubrirse, amarillo esquivar y violeta levantar la rodilla (bloqueo de patada). Si lo frenás no perdés vida y tu próximo golpe pega un 50 % más. Si no, baja tu barra y se corta el combo.
- **Rounds:** 3 de 60 segundos con 15 de descanso. Gana quien deja al otro en 0; si se acaba el tiempo, quien conserva más vida (en proporción).
- **Rivales:** Beto (Principiante, 100 de vida, lento: jab, directo y guardia), Ramos (Boxeador, 150, medio: ganchos, uppercut y esquiva) y Niran (Muay Thai, 200, rápido: patadas, rodillas, codos y bloqueo de patada). Ganarle a uno abre el siguiente; el progreso queda en el teléfono (`mt-pelea`).
- Sin cámara la pelea corre igual para practicar, sin notas ni daño, y la pantalla lo dice. Si la cámara te pierde, la pelea espera.
- `pelea-motor.js` tiene las reglas y los rivales, `pelea-gestos.js` lee la esquiva y el bloqueo, y `pelea.js` es la pantalla, el rival 3D y el sonido. Los dos primeros no tocan el DOM. Las técnicas se puntúan con los mismos criterios de `moves.js` y `track.js` que el juego de siempre.
- Un rival puede tener modelo propio: `3d/rivales/manifest.json` con `{ "principiante": { "dir": "rivales/beto" } }` carga esa carpeta, con el mismo formato que `3d/coach`. Si no está, pelea el personaje que la app ya tiene, con otro pantalón.
- Sonido: golpes, avisos, campana y público generados con ElevenLabs (`sfx/`). Si un archivo no carga suena la versión sintetizada.

```
npm test
```

corre las pruebas de reglas, de gestos y de lectura de golpes, sin cámara, con peleas simuladas por rival y por habilidad y con posturas que devolvió MediaPipe mirando al coach 3D (`tests/datos/posturas.json`). `tests/gestos-video.html` pasa un video por el detector de postura real; no se publica.

Falta: probarlo personas en un teléfono real (demora de la cámara, notas de cada técnica, esquiva y bloqueo de patada), ajustar los números jugando, y la voz del coach para la pelea.

## Modo Versus (en prueba)

Botón **Contra un amigo** en Pelea. Dos personas, cada una con su teléfono y su cámara, y la pantalla dividida: de un lado vos, del otro tu amigo.

- Quien invita elige el nivel y manda un link (`#versus/<código>`) o el código de 8 letras. Cuando los dos están en guardia, la canción arranca a la vez en los dos teléfonos.
- A los dos les caen los mismos golpes por su pista, al ritmo de la música, y se tiran cuando llegan al círculo. La mano izquierda cae a la izquierda, la derecha a la derecha y la rodilla al medio.
- Perfecto suma 100, Bien 70, OK 40 y Fallo 0, por el combo (x1,5, x2, x3). En el último cuarto todo vale doble. Gana quien suma más; la barra de arriba muestra quién va ganando.
- Niveles: Fácil (jab y directo, 80 pulsos por minuto), Medio (gancho y uppercut, 100) y Difícil (codo y rodilla, 120). La canción dura unos 75 segundos y se arma al azar en cada partida.
- Si alguien pausa, sale de la app o se va del cuadro, la canción frena en los dos teléfonos.
- **Conexión** (`sala.js`): los datos van de teléfono a teléfono por WebRTC. El servidor público de PeerJS presenta a los dos y, si la red no deja conectarlos directo, el suyo hace de puente. Viajan el nombre, los puntos y la postura (13 puntos); el video de la cámara nunca. Es un servicio gratuito sin garantía: si Versus queda, conviene un servidor propio o Supabase Realtime.
- Cada teléfono puntúa a su persona y le manda la nota al otro. La canción sale de una semilla compartida y los relojes se ponen en hora al conectarse.
- El nombre, la guardia y el nivel quedan en el teléfono (`mt-versus`). La demo muestra una partida simulada, sin cámara.

Falta: probarlo con dos teléfonos reales y en redes distintas.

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
| `track.js` | Cámara, detector de postura (MediaPipe) y puntuación. `crearLector()` se calibra con cada persona y exige que el brazo o la pierna del golpe se haya movido: quedarse en guardia no suma. |
| `pelea.js`, `pelea-motor.js`, `pelea-gestos.js` | Modo Pelea: pantalla y rival 3D, reglas y rivales, y lectura de la esquiva y el bloqueo con la cámara. |
| `versus.js`, `versus-motor.js`, `sala.js` | Modo Versus: pantalla dividida, pistas y música; reglas y canción (sin DOM); y conexión entre los dos teléfonos. |
| `sfx.js`, `sfx/` | Efectos de sonido del juego y de la pelea, generados con ElevenLabs. De dónde sale cada uno: `sfx/FUENTE.md`. |
| `instalar.js` | Instalar en la pantalla de inicio: cartel del navegador en Android, pasos con dibujos en iPhone y pase del progreso de Safari a la app (no comparten datos). |
| `pantalla.js` | Mantiene la pantalla encendida mientras se entrena. Instalada en iPhone hace falta iOS 18.4. |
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

Las voces nuevas (`voz/`) sí están en el repositorio: el build las copia tal cual.

## Tutoriales del ring

Los videos de "Tu camino" (`ring/<id>.mp4`) los graba `herramientas/tutoriales/grabar.mjs` con el mismo coach 3D de la app. Para sumar un golpe: el movimiento va en `MOVES3D` (`coach3d.js`), el guion con textos y cámaras en `guiones.js`, la voz en `voz/<id>.mp3` con los tiempos de cada frase en `tiempos.json`, y la técnica en `moves2.js`.

```
node herramientas/tutoriales/grabar.mjs hook2,liver --obreros 8   # ring/<id>.mp4 y .jpg
node herramientas/tutoriales/fotos.mjs hook2,liver                # fotos/<id>*.webp y su entrada en fotos.js
```

Hacen falta Playwright y ffmpeg (si no está en `/usr/bin/ffmpeg`, se pasa con `--ffmpeg <ruta>`). Cada video de un minuto tarda unos cinco minutos en grabarse.

## Compartir en redes

- **Crear video** (`studio.js`): elegir o grabar un video, recortarlo, formato historia 9:16, cuadrado u horizontal, plantilla con los datos del entreno o la corrida (con el recorrido), título, filtro, velocidad y sonido. Exporta un MP4 (o una imagen si no hay video) y lo comparte con la hoja de compartir del teléfono (Instagram, TikTok, WhatsApp).
- **Correr con GPS** (`run.js`): distancia, tiempo, ritmo, recorrido y aviso por voz en cada kilómetro; la pantalla queda encendida. Las corridas se guardan en el teléfono y se pasan al estudio.

## Comunidad (amigos y feed)

- Pestaña **Comunidad**: login con Google o con link al mail, @usuario, invitar amigos con un link o buscarlos, solicitudes de amistad, feed de amigos y público, videos visibles para amigos, público o solo yo, likes, comentarios y denuncias (con 3 denuncias el video se oculta).
- Backend: Supabase (Auth, Postgres con RLS y un bucket privado `videos`; máx. 50 MB y 3 min por video).
- El build escribe `config.js` con la URL y la clave pública de Supabase y aplica `supabase/schema.sql` (idempotente) si encuentra `POSTGRES_URL_NON_POOLING`.
- Configuración única en Supabase → Authentication → URL Configuration: Site URL `https://martiall.vercel.app` y Redirect URL `https://martiall.vercel.app/**`. Para Google: Authentication → Providers → Google, con un cliente OAuth de Google Cloud.
