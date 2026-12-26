// Anota en Stellar testnet la huella de un certificado de cinturón.
// La transacción la firma la cuenta emisora de Martiall y lleva la huella (SHA-256) en el memo: cualquiera puede leerla en Horizon
// y compararla con la del certificado. No mueve fondos ni guarda datos de nadie: la operación es un bumpSequence que no cambia nada.
import { Keypair, TransactionBuilder, Networks, Operation, Memo, Horizon, BASE_FEE } from '@stellar/stellar-sdk';
import { certValido, huella, HORIZON, RED, C } from '../cinturones.js';

export class Rechazo extends Error { constructor(status, por) { super(por); this.status = status; this.por = por; } }
const DIA = 864e5;

// secret: la clave de la cuenta emisora (S...), solo de testnet. server: para las pruebas, un Horizon de mentira
export function crearCertificador({ secret, horizonUrl = HORIZON, server, ahora = () => Date.now(), tope = 6, ventana = 3600e3 } = {}) {
  let par = null; try { par = secret ? Keypair.fromSecret(String(secret).trim()) : null; } catch (e) { par = null; }
  const hz = server || (par ? new Horizon.Server(horizonUrl) : null), vistos = new Map();
  const info = () => ({ ok: true, red: RED, activo: !!par, emisor: par ? par.publicKey() : null });
  // tope por conexión, lo mejor que se puede sin base de datos: cada copia de la función lleva su propia cuenta
  function frena(quien) {
    const t = ahora(), l = (vistos.get(quien) || []).filter(x => t - x < ventana);
    if (l.length >= tope) { vistos.set(quien, l); return true; }
    l.push(t); vistos.set(quien, l); if (vistos.size > 5000) vistos.clear();
    return false;
  }
  async function certificar(cert, quien = 'x') {
    if (!par) throw new Rechazo(503, 'sin-emisor');
    if (!certValido(cert)) throw new Rechazo(400, 'certificado-invalido');
    // ni del futuro (un día de margen por los husos horarios) ni viejo: un cinturón ganado sin conexión se puede anotar hasta un mes después
    const hace = ahora() - Date.parse(cert.fecha + 'T12:00:00Z');
    if (hace < -1.5 * DIA || hace > 30 * DIA) throw new Rechazo(400, 'fecha');
    if (frena(quien)) throw new Rechazo(429, 'muchos');
    const h = await huella(cert);
    let ultimo;
    for (let i = 0; i < 2; i++) {
      try {
        const cuenta = await hz.loadAccount(par.publicKey());
        const tx = new TransactionBuilder(cuenta, { fee: String(Number(BASE_FEE) * 10), networkPassphrase: Networks.TESTNET })
          .addOperation(Operation.bumpSequence({ bumpTo: '0' })).addMemo(Memo.hash(h)).setTimeout(60).build();
        tx.sign(par);
        const r = await hz.submitTransaction(tx);
        return { ok: true, red: RED, emisor: par.publicKey(), tx: r.hash, huella: h, activo: C[cert.cinturon].activo };
      } catch (e) {
        ultimo = e;
        // dos pedidos a la vez pueden pisarse el número de secuencia: se prueba una vez más con la cuenta recién leída
        if (e?.response?.data?.extras?.result_codes?.transaction !== 'tx_bad_seq') break;
      }
    }
    throw new Rechazo(502, ultimo?.response?.status === 404 ? 'emisor-sin-fondos' : 'stellar');
  }
  return { info, certificar };
}

// ---------- la función web: GET dice si está prendida y quién firma; POST certifica ----------
let propio = null;
function delEntorno() {
  propio = propio || crearCertificador({ secret: process.env.STELLAR_ISSUER_SECRET, horizonUrl: process.env.HORIZON_URL || HORIZON });
  return propio;
}
// el pedido: Vercel ya lo entrega leído (req.body); el servidor local lo lee acá, con un tope de tamaño
async function cuerpo(req) {
  let b = req.body;
  if (b === undefined) {
    b = '';
    for await (const ch of req) {
      b += ch;
      if (b.length > 2000) throw new Rechazo(413, 'grande');
    }
  }
  if (typeof b !== 'string') return b;
  try {
    return JSON.parse(b || '{}');
  } catch {
    throw new Rechazo(400, 'json');
  }
}
const quienEs = req => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
function manda(res, st, o) {
  res.statusCode = st;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(o));
}
export async function atender(req, res, cert = delEntorno()) {
  try {
    if (req.method === 'GET') manda(res, 200, cert.info());
    else if (req.method === 'POST') manda(res, 200, await cert.certificar((await cuerpo(req))?.cert, quienEs(req)));
    else manda(res, 405, { ok: false, por: 'metodo' });
  } catch (e) {
    if (e instanceof Rechazo) {
      manda(res, e.status, { ok: false, por: e.por });
      return;
    }
    console.error('[cinturon] no se pudo atender el pedido:', e instanceof Error ? e.name : 'error');
    manda(res, 500, { ok: false, por: 'error' });
  }
}
