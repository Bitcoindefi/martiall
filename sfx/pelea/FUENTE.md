# Sonidos de la pelea

Generados con ElevenLabs (Sound Effects v3, `eleven_text_to_sound_v3`) el 24/12/2026, en el flow «Martiall · sonidos de la pelea». De cada pedido salieron cuatro tomas; acá está la elegida, recortada desde el primer golpe, normalizada y pasada a mono.

| Archivo | Pedido (resumen) | Toma y proceso |
| --- | --- | --- |
| `campana.mp3` | Campana de ring, un solo golpe, seca | Toma 2 |
| `golpe-1.mp3`, `golpe-2.mp3`, `golpe-3.mp3` | Golpe fuerte de guante que llega limpio | Tomas 2, 4 y 1. El juego las alterna y cambia tono y volumen según la fuerza |
| `bloqueo.mp3` | Golpe frenado en los guantes | Toma 4 |
| `aire.mp3` | Golpe que pasa al aire | Toma 2, sin graves |
| `esquive.mp3` | Golpe que pasa al aire | Toma 3, sin graves. El pedido de «esquive» salió casi todo grave y no se usa |
| `recibido.mp3` | Golpe recibido en la cabeza, sordo y grave | Toma 4 mezclada con un golpe de guante más grave, para que se oiga en el parlante del teléfono |
| `publico.mp3` | Público de un estadio cerrado, parejo, en loop | Toma 3, subida de volumen |
| `ovacion.mp3` | Público que estalla después de un nocaut | Toma 1 |

El pedido de «jab suave» salió en silencio en las cuatro tomas: el golpe flojo se hace con los mismos `golpe-*` más agudos y bajos.

Los avisos (cartel, apertura, cuenta de los últimos segundos) siguen sintetizados en `pelea.js`. Si un archivo no carga, suena la versión sintetizada.
