# Sonidos de Martiall

Generados con ElevenLabs (Sound Effects v3, `eleven_text_to_sound_v3`) el 24/12/2026, en el flow «Martiall · sonidos de la pelea». De cada pedido salieron cuatro tomas; acá está la elegida, recortada desde el primer golpe, normalizada y pasada a mono. `sfx.js` los carga; si un archivo no está, la app usa el tono sintetizado de antes.

Las tomas se eligieron midiendo arranque, volumen y espectro. Falta escucharlas en un teléfono y ajustar la mezcla.

## Pelea (`sfx/pelea`)

| Archivo | Pedido (resumen) | Toma y proceso |
| --- | --- | --- |
| `campana.mp3` | Campana de ring, un solo golpe, seca | Toma 2 |
| `golpe-1.mp3` a `golpe-3.mp3` | Golpe fuerte de guante que llega limpio | Tomas 2, 4 y 1. Para los golpes con fuerza; se alternan y bajan de tono cuanto más fuerte |
| `jab-1.mp3` a `jab-3.mp3` | Jab rápido, guante que chasquea, seco | Tomas 1, 3 y 4. Para los golpes flojos |
| `bloqueo.mp3` | Golpe frenado en los guantes | Toma 4 |
| `aire.mp3` | Golpe que pasa al aire | Toma 2, sin graves |
| `esquive.mp3` | Aire que pasa muy cerca, con roce de tela | Toma 1, sin graves |
| `recibido.mp3` | Golpe recibido en la cabeza, sordo y grave | Toma 4 mezclada con un golpe de guante más grave, para que se oiga en el parlante del teléfono |
| `publico.mp3` | Público de un estadio cerrado, parejo, en loop | Toma 3, subida de volumen |
| `ovacion.mp3` | Público que estalla después de un nocaut | Toma 1 |
| `aviso.mp3` | Golpe corto de tambor grave con un clic metálico: viene un ataque | Toma 3 |
| `abre.mp3` | Campanita brillante: el rival quedó abierto | Toma 3 |
| `tac.mp3` | Claqueta de madera: cuenta de inicio y últimos segundos | Toma 1 |

## Juego (`sfx/ui`)

| Archivo | Pedido (resumen) | Toma y proceso |
| --- | --- | --- |
| `ritmo.mp3` | Marca el momento del golpe | Golpe de guante (toma 3 de «golpe fuerte») con un bombo por debajo |
| `perfecto.mp3` | Tres notas de campana que suben, con brillo | Toma 4 |
| `bien.mp3` | Dos notas de marimba que suben | Toma 2 |
| `ok.mp3` | Una nota de marimba, neutra | Toma 2 |
| `fallo.mp3` | Zumbido grave que cae | Toma 3 |
| `cuenta.mp3` | Bip de cuenta regresiva | Toma 1. El «1» suena una cuarta más arriba |
| `tic.mp3` | Tic de bloque de madera: metrónomo y ejercicios en loop | Toma 1 |

## Lo que no sirvió

- «Jab suave» y «tom de batería», a medio segundo: las cuatro tomas de cada uno salieron casi en silencio.
- «Bombo electrónico»: todo subgrave, no se oye en un teléfono. Por eso `ritmo.mp3` es una mezcla.
- El primer «esquive» (roce de tela, grave): se reemplazó por el pedido nuevo.
