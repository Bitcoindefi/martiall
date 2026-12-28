# Martiall

App web (PWA) para aprender y entrenar artes marciales y preparación física con un coach animado. La cámara del teléfono sigue tu cuerpo y puntúa cada técnica, como un juego de baile pero peleando.

Publicada en https://martiall.vercel.app

## English summary

**Martiall** is a web app (PWA) that teaches martial arts and fitness with an animated coach. The phone camera tracks your body and scores every technique. It is for people who train at home, and the interface is in Spanish.

**Verifiable belts on Stellar.** The learning path has seven stages, and each one ends in a belt, from white to black. You earn it by passing a one-minute camera exam, and the app then anchors a certificate of that result on Stellar testnet. Anyone with the certificate link can check it against the chain. The certificate holds the belt, the score and the date, and no personal data.

**Live:** https://martiall.vercel.app

### How to run

Requires Node 22.

```
npm install
npm run stellar:testnet   # creates and funds a testnet issuer account and writes its key to .env
npm run dev               # http://localhost:8000
```

Without the second step the app still runs: belts are earned, but they are not anchored on Stellar. The camera needs `localhost` or HTTPS. Tests: `npm test`.

### Try it

1. On the home screen, scroll to **Tu camino** and press **Rendir** on the white belt.
2. Allow the camera, stand two or three metres back and follow the coach for one minute.
3. With 62 % average accuracy or more you get the belt, the transaction hash and a link to the certificate page, which re-checks it on Stellar.

### On Stellar (testnet)

- One transaction per belt, signed by Martiall's issuer account, with the SHA-256 of the certificate as its hash memo. The operation is a `bumpSequence` that changes nothing, so no funds move.
- The certificate page (`#certificado/...`) recomputes the hash in the browser and compares it with the memo and the source account that Horizon returns.

| On-chain proof | Value |
| --- | --- |
| Issuer account | Pending: added once the issuer key is set on the live site |
| White belt certificate | Pending: transaction hash and certificate link of the first real exam |
| Yellow belt certificate | Pending: transaction hash and certificate link of the second real exam |

### Built during Stellar Hacks: Full Orbit (since December 14, 2026)

- **Belts on Stellar:** the exams, the certificates, the signing function and the public page that checks them.
- **3D coach:** the animated coach, the video classes and the ring tutorials that make up the learning path.
- **Camera scoring:** strikes are read in 3D, the reader calibrates to each person, and standing still in guard no longer scores.
- **Fight mode:** techniques thrown to a rhythm against a rival with a health bar.

The base app (disciplines, first version of the camera game, workout builder, sharing editor) existed before that date.

### Unfinished, and limits

- Testnet only. There is no Soroban contract; these are classic Stellar transactions.
- Sending the belt to the learner's own wallet as a non-transferable token is planned and not built yet.
- The exam is scored on the device, so the server cannot prove a person really did it. A determined user could forge a result.
- There are no accounts: a certificate belongs to whoever holds its link. The per-connection limit on the server is best effort.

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

## Cinturones certificados en Stellar

Cada tramo de "Tu camino" termina en un cinturón: blanco, amarillo, naranja, verde, azul, marrón y negro. La idea es poder certificar lo que alguien aprendió con el cuerpo: la cámara mide la técnica y en Stellar queda una prueba que cualquiera puede comprobar.

- **Cómo se gana:** con el botón **Rendir** del tramo se hace un examen de un minuto con la cámara, con las técnicas de ese tramo. Se aprueba con 62 % de precisión media (3 estrellas) y con la mayoría de los golpes medidos. Van en orden, y se puede rendir sin haber visto todos los videos.
- **El certificado:** qué cinturón, con qué precisión, qué día y un número al azar. No lleva nombre ni mail. Se guarda en el teléfono junto con el progreso.
- **En Stellar:** `/api/cinturon` firma con la cuenta emisora de Martiall una transacción de testnet que lleva la huella del certificado (SHA-256) en el memo. No mueve fondos.
- **Comprobarlo:** el link `#certificado/...` lleva el certificado y la transacción. La página recalcula la huella y la compara con lo que devuelve Horizon, y mira que la haya firmado la cuenta de Martiall.
- **Sin conexión o sin cuenta emisora:** el cinturón se gana igual y queda "falta anotarlo en Stellar". Se vuelve a intentar al abrir la app, hasta un mes después.

| Variable | Para qué |
| --- | --- |
| `STELLAR_ISSUER_SECRET` | Clave de la cuenta emisora en testnet (`S...`). La crea `npm run stellar:testnet` y la deja en `.env`, que no se sube. En Vercel va como variable sensible. Sin ella los cinturones no se anotan. |
| `HORIZON_URL` | Opcional, para usar otro Horizon de testnet. |

- Los cinturones van por orden de tramo: si se suma o se mueve un tramo de `CAMINO` en `app.js`, hay que tocar `CINTURONES` y `COMBOS` en `cinturones.js`. Las pruebas leen `CAMINO` y avisan si no coinciden.
- `cinturones.js` tiene las reglas, el certificado y la comprobación, sin tocar el DOM. `cinturon.js` es lo que se ve. `servidor/certificar.js` arma y firma la transacción, y `api/cinturon.js` es la función de Vercel.
- Lo que falta y los límites están en el resumen en inglés de arriba: es testnet, la nota la pone el teléfono y todavía no se manda el cinturón a una wallet.
- Pruebas: `tests/cinturones.test.mjs` (reglas y servidor, con un Horizon de mentira) y `tests/cinturon-pantalla.test.mjs`.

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
| `cinturones.js`, `cinturon.js`, `servidor/`, `api/` | Cinturones: reglas y certificado, pantallas, y la función que anota la huella en Stellar testnet. |
| `sfx.js`, `sfx/` | Efectos de sonido del juego y de la pelea, generados con ElevenLabs. De dónde sale cada uno: `sfx/FUENTE.md`. |
| `instalar.js` | Instalar en la pantalla de inicio: cartel del navegador en Android, pasos con dibujos en iPhone y pase del progreso de Safari a la app (no comparten datos). |
| `pantalla.js` | Mantiene la pantalla encendida mientras se entrena. Instalada en iPhone hace falta iOS 18.4. |
| `voice.js`, `voice.json` | Reproducción de la voz del coach y tiempos de cada orden. |
| `build.mjs` | Build de Vercel: copia la app a `dist/` y descarga los audios del coach. |

## Desarrollo local

La app es estática. Para verla alcanza con servir la carpeta con cualquier servidor:

```
python3 -m http.server 8000
```

y abre http://localhost:8000. La cámara necesita `localhost` o HTTPS.

Para probar también los cinturones en Stellar hace falta el servidor propio, que además atiende `/api/cinturon`: `npm install`, `npm run stellar:testnet` y `npm run dev`.

## Voces

Los MP3 del coach no están en el repositorio. Al publicar, `build.mjs` los descarga de los enlaces firmados de la variable de entorno `VOICE_SRC` (sensible, en Vercel) y, si un enlace ya venció, los copia de la versión publicada en martiall.vercel.app.

Las voces nuevas (`voz/`) sí están en el repositorio: el build las copia tal cual.

## Tutoriales del ring

Los videos de "Tu camino" (`ring/<id>.mp4`) los graba `herramientas/tutoriales/grabar.mjs` con el mismo coach 3D de la app. Para sumar un golpe: el movimiento va en `MOVES3D` (`coach3d.js`), el guion con textos y cámaras en `guiones.js`, la voz en `voz/<id>.mp3` con los tiempos de cada frase en `tiempos.json`, y la técnica en `moves2.js`.

Las combinaciones de tres golpes (`combo4` a `combo9`) se arman en `combos.js` con golpes que ya existen: qué golpes, dónde pega cada uno, el error y las trece frases de la voz.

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
