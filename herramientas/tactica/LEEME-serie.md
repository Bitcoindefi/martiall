# Serie "Entrenar en casa"

Cuatro videos verticales (1080x1920, 30 fps) con el estilo de `entrenar-en-casa.mp4`.

| id | tema | de dónde sale la dosis |
| --- | --- | --- |
| `abdomen` | Abdomen de peleador | Lee y McGill 2016, semanas 1 y 2 |
| `cardio` | Cardio de peleador | estudio 5BX, 2021 |
| `pies` | Pies rápidos | Chottidao y otros 2022, series de las primeras semanas |
| `patada` | Patada alta | elongación: revisión de 2025; el resto es criterio general, sin fuente |

## Usar

    node herramientas/tactica/grabar-serie.mjs abdomen salida.mp4 --cuadros /tmp/c-abdomen
    node herramientas/tactica/grabar-serie.mjs abdomen --fotos 2,16 --a /tmp/fotos

Tarda unos 5 minutos por video. Con `--cuadros`, los cuadros que ya existen no se
vuelven a hacer: para retocar un tramo, borrá sus cuadros (30 por segundo) y corré de nuevo.

## Archivos

- `guion-serie.js`: textos, planos y placas de cada video. Los cortes salen de los tiempos de la voz.
- `ejercicios.js`: poses de los ejercicios.
- `escena-serie.js`, `serie.html`: escena y gráficos.
- `voces/<id>.mp3`, `.json`, `.js`: voz, tiempos por palabra y tiempos por frase.
- `tiempos.mjs`: arma `voces/<id>.js` a partir del mp3 y el json. Correlo si cambia una voz.

Usa también `casa3d.js`, `musica.mp3` y `fuentes/`, del primer video.
