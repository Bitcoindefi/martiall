// Función de Vercel: /api/cinturon. La lógica está en servidor/certificar.js (se prueba sin red en tests/cinturones.test.mjs).
import { atender } from '../servidor/certificar.js';
export default function handler(req, res) { return atender(req, res); }
