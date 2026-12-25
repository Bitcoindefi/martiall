# Rivales y escenarios 3D

Cómo se hacen los personajes de `3d/rivales/` y los escenarios de `3d/escenarios/`.

1. Imagen del personaje con ElevenLabs: cuerpo entero, de frente, brazos separados a 45 grados, guantes puestos con el puño cerrado, colores planos, sin sombras y fondo gris liso.
2. Modelo 3D con Tripo a partir de esa imagen (HD, 20.000 caras, textura de 1024), rig "biped" con la convención "unreal" y exportación a GLB.
3. Sacarle la compresión meshopt: `gltf-transform copy tripo.glb plano.glb`.
4. Pasarlo al esqueleto del coach con Blender: se gira y se escala el personaje hasta la altura de cadera del coach, se llevan brazos y piernas a la dirección de reposo del coach, se hornea la malla en esa pose, se mueven los huesos del coach a las articulaciones del personaje sin cambiarles la orientación y se pasan los pesos a los nombres del coach (los dedos y el guante van enteros a la mano). Al final se escriben en el gltf las rotaciones de reposo exactas de `3d/coach/coach.gltf`.
5. Anotarlo en `3d/rivales/manifest.json` con el id del rival.

El resultado tiene los 65 huesos del coach, con los mismos nombres y las mismas rotaciones de reposo, y las medidas del personaje. Se carga con `createCoach(T, { dir: 'rivales/<nombre>', gear: 'none' })`. Los guantes son parte de la malla: no usar `setGear('box')`, `setGear('wraps')` ni `setMask` con estos modelos.

Escenarios: imagen isométrica del lugar, modelo con Tripo (30.000 caras, textura de 2048) y después se normaliza en Blender: una sola malla, piso en y = 0, centrado en el origen, 9 metros de ancho y la pared del fondo hacia -Z.

Los scripts de conversión no están en el repo: son herramientas de trabajo que se corren a mano sobre archivos locales.
