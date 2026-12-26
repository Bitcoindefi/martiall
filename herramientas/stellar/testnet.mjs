// Crea la cuenta emisora de los cinturones en Stellar testnet, la fondea con friendbot y deja la clave en .env (que no se sube al repo).
// Solo testnet: es una cuenta de pruebas, sin valor. Para publicar, la misma clave va en Vercel como STELLAR_ISSUER_SECRET.
//   npm run stellar:testnet
import { readFile, writeFile } from 'node:fs/promises';
import { Keypair } from '@stellar/stellar-sdk';

const ENV = new URL('../../.env', import.meta.url);
let actual = '';
try {
  actual = await readFile(ENV, 'utf8');
} catch {
  // todavía no hay .env: se crea más abajo
}
const ya = actual.match(/^STELLAR_ISSUER_SECRET=(S[A-Z2-7]{55})\s*$/m);
const par = ya ? Keypair.fromSecret(ya[1]) : Keypair.random();
if (ya) console.log('Ya hay una cuenta emisora en .env:', par.publicKey());
process.stdout.write('Pidiéndole fondos de prueba a friendbot… ');
const r = await fetch(`https://friendbot.stellar.org/?addr=${par.publicKey()}`);
if (!r.ok && !ya) {
  console.error(`falló (${r.status}). Probá de nuevo en un rato.`);
  process.exit(1);
}
console.log(r.ok ? 'listo.' : 'ya tenía.');
if (!ya) await writeFile(ENV, (actual ? actual.trimEnd() + '\n' : '') + `STELLAR_ISSUER_SECRET=${par.secret()}\n`, { mode: 0o600 });
console.log(`Cuenta emisora en testnet: ${par.publicKey()}`);
console.log('La clave quedó en .env. No la subas al repo ni la pegues en ningún lado que no sea la variable de Vercel.');
