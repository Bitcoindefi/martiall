// Guion del reel «3 combos»: todo se mide en pulsos de la música (a 140 por minuto, un pulso son 0,43 s).
// Para otro reel: copiar este archivo, cambiar combos y textos, y grabarlo con `node reels/grabar.mjs <nombre>`.
export default {
  id: 'combos',
  // desde: el segundo de la canción que cae en el primer cuadro del video (ahí entra el primer bombo fuerte)
  musica: { archivo: 'musica/combos-140.mp3', bpm: 140, desde: 1.23, volumen: 0.75 },
  largo: 56,
  gancho: { titulo: '3 COMBOS', sub: [[['¿HASTA', 0], ['CUÁL', 0]], [['LLEGÁS?', 1]]], golpes: [[2, 'jab'], [3, 'cross'], [5, 'hook'], [6, 'upper']] },
  // lento: pulso del primer golpe en la pasada lenta (uno cada dos pulsos). rapido: lo mismo a velocidad real (uno por pulso)
  niveles: [
    { desde: 8, nombre: 'NIVEL 1', tag: '3 GOLPES', combo: ['jab', 'cross', 'hook'], lento: 10, rapido: 16 },
    { desde: 20, nombre: 'NIVEL 2', tag: '4 GOLPES', combo: ['jab', 'cross', 'hook', 'baja'], lento: 22, rapido: 32 },
    { desde: 36, nombre: 'NIVEL 3', tag: '6 SIN FRENAR', combo: ['jab', 'cross', 'upper', 'codo', 'rodilla', 'alta'], rapido: 40 },
  ],
  cierre: { desde: 48, pregunta: [[['¿HASTA', 0], ['CUÁL', 0]], [['LLEGASTE?', 1]]], marca: 51, lema: 'Entrená con tu coach', link: 'martiall.vercel.app' },
  // voz del coach (ElevenLabs, en voz/combos/): [pulso en que arranca, archivo]. Los golpes de la pasada lenta se cantan justo sobre el golpe
  voz: [[0.5, 'gancho'], [7, 'nivel-1'], [9.85, 'jab'], [11.85, 'directo'], [13.85, 'gancho-golpe'], [15.6, 'rapido'],
    [19, 'nivel-2'], [21.85, 'jab'], [23.85, 'directo'], [25.85, 'gancho-golpe'], [27.85, 'patada-baja'], [30, 'ahora-rapido'],
    [35, 'nivel-3'], [45.9, 'te-salio'], [47.7, 'llegaste'], [50.5, 'cierre']],
  // cámara: [pulso, giro en grados (0 = de frente), distancia, altura de la cámara, altura a la que mira, y lo mismo al final del plano]
  camaras: [
    [0, 28, 2.5, 1.5, 1.28, 14, 2.15, 1.5, 1.3],
    [8, -32, 4.6, 1.25, 0.95, -24, 4.3, 1.25, 0.95],
    [16, 40, 4.4, 1.0, 0.95, 28, 4.0, 1.0, 0.95],
    [20, -34, 5.4, 1.3, 0.95, -16, 5.0, 1.25, 0.95],
    [30, 8, 5.8, 0.85, 1.0, 20, 5.4, 0.9, 1.0],
    [36, -18, 3.0, 1.5, 1.25, -30, 4.4, 1.3, 0.98],
    [40, -40, 4.9, 1.2, 0.95, -20, 4.5, 1.1, 0.95],
    [43, 8, 5.9, 1.0, 1.05, 20, 5.7, 1.0, 1.05],
    [46, 10, 3.2, 1.45, 1.2, 4, 2.9, 1.45, 1.22],
    [48, -14, 5.2, 1.35, 0.6, -6, 4.3, 1.3, 0.55],
  ],
};
