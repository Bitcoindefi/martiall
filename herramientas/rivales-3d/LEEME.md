# Rivales y escenarios 3D

Cómo se hacen los personajes de `3d/rivales/` y los escenarios de `3d/escenarios/`.

1. Imagen del personaje con ElevenLabs: cuerpo entero, de frente, brazos separados a 45 grados, guantes puestos con el puño cerrado, colores planos, sin sombras y fondo gris liso.
2. Modelo 3D con Tripo a partir de esa imagen (HD, 20.000 caras, textura de 1024), rig "biped" con la convención "unreal" y exportación a GLB.
3. Sacarle la compresión meshopt: `gltf-transform copy tripo.glb plano.glb`.
4. Pasarlo al esqueleto del coach (necesita el módulo `bpy` de Blender):
   `python3 convert.py plano.glb 3d/coach/coach.gltf 3d/rivales/<nombre>`
   `python3 fixrest.py 3d/rivales/<nombre> 3d/coach/coach.gltf`
5. Anotarlo en `3d/rivales/manifest.json` con el id del rival.

El resultado tiene los 65 huesos del coach, con los mismos nombres y las mismas rotaciones de reposo, y las medidas del personaje. Se carga con `createCoach(T, { dir: 'rivales/<nombre>', gear: 'none' })`. Los guantes son parte de la malla: no usar `setGear('box')`, `setGear('wraps')` ni `setMask` con estos modelos.

Escenarios: imagen isométrica del lugar, modelo con Tripo (30.000 caras, textura de 2048) y después
`python3 stage.py plano.glb 3d/escenarios/<nombre>/escenario.glb <ancho en metros> <giro en grados>`.
Queda con el piso en y = 0, centrado en el origen y con la pared del fondo hacia -Z.
