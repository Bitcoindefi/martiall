// Sala del Versus: une dos teléfonos con un código. Los datos van directo de un teléfono al otro (WebRTC); PeerJS solo los presenta, con su servidor público.
// Viajan los puntos de cada golpe, la postura y el nombre. El video de la cámara no se manda nunca.
const LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
  FIRMA = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  LARGO = 8,
  PREFIJO = 'martiall-vs-'; // sin letras que se confundan: I, L, O, 0, 1
export const CODIGO = new RegExp(`^[${LETRAS}]{${LARGO}}$`);
export function nuevoCodigo() {
  const a = crypto.getRandomValues(new Uint32Array(LARGO));
  return [...a].map(n => LETRAS[n % LETRAS.length]).join('');
}
export function limpiaCodigo(t) {
  const c = String(t || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return CODIGO.test(c) ? c : null;
}

// Los relojes de dos teléfonos no coinciden: se manda la hora, el otro contesta con la suya, y vale la respuesta que menos tardó.
export function crearReloj(hora = () => performance.now()) {
  let mejor = Infinity,
    corrimiento = 0;
  return {
    get corrimiento() {
      return corrimiento;
    },
    get demora() {
      return mejor;
    },
    anota(salio, suya, llego) {
      const ida = llego - salio;
      if (!Number.isFinite(ida) || !Number.isFinite(suya) || ida < 0 || ida > mejor) return;
      mejor = ida;
      corrimiento = suya - (salio + llego) / 2;
    },
    ahora: () => hora() + corrimiento
  };
}

let cargando = null;
function libreria() {
  if (globalThis.Peer) return Promise.resolve(globalThis.Peer);
  if (!cargando)
    cargando = new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = LIB;
      s.integrity = FIRMA;
      s.crossOrigin = 'anonymous';
      s.onload = () => ok(globalThis.Peer);
      s.onerror = () => {
        cargando = null;
        s.remove();
        ko(new Error('red'));
      };
      document.head.appendChild(s);
    });
  return cargando;
}

const REINTENTO = 2500,
  SILENCIO = 12e3,
  SILENCIO_PAUSA = 60e3;
// crea: true en el teléfono que invita (también lleva el reloj y decide cuándo arranca). alEstado('espera' | 'unida' | 'corte' | 'llena' | 'red')
export async function abrirSala({ codigo, crea, alMensaje, alEstado }) {
  const Peer = await libreria(),
    reloj = crearReloj();
  let peer = null,
    con = null,
    cerrada = false,
    unida = false,
    oido = 0,
    pausado = false,
    reintento = 0;
  const latido = setInterval(late, 1000);
  const manda = (k, x = {}) => {
    if (con?.open)
      try {
        con.send({ k, ...x });
      } catch (e) {
        /* la conexión se está cayendo: lo avisa late() */
      }
  };
  function late() {
    if (!unida) return;
    manda('late', crea ? {} : { a: performance.now() });
    if (performance.now() - oido > (pausado ? SILENCIO_PAUSA : SILENCIO)) corta();
  }
  function corta() {
    if (!unida) return;
    unida = false;
    const c = con;
    con = null;
    try {
      c.close();
    } catch (e) {
      /* ya estaba cerrada */
    }
    if (cerrada) return;
    alEstado('corte');
    if (!crea) {
      clearTimeout(reintento);
      reintento = setTimeout(busca, 1000);
    }
  }
  function recibe(c, d) {
    if (c !== con || !d || typeof d !== 'object') return;
    oido = performance.now();
    if (d.k === 'late') {
      if (crea && Number.isFinite(d.a)) manda('hora', { a: d.a, b: performance.now() });
    } else if (d.k === 'hora') reloj.anota(d.a, d.b, performance.now());
    else if (d.k === 'llena') {
      con = null;
      cierra();
      alEstado('llena');
    } else {
      if (d.k === 'pausa') pausado = !!d.v;
      alMensaje(d);
    }
  }
  function usa(c) {
    con = c;
    c.on('data', d => recibe(c, d));
    c.on('close', () => {
      if (c === con) corta();
    });
    c.on('error', () => {
      if (c === con) corta();
    });
    c.on('open', () => {
      if (c !== con) return;
      clearTimeout(reintento);
      unida = true;
      pausado = false;
      oido = performance.now();
      if (!crea) for (let i = 0; i < 6; i++) setTimeout(() => manda('late', { a: performance.now() }), i * 150);
      alEstado('unida');
    });
  }
  // quien entra insiste: el que invitó puede estar todavía en WhatsApp mandando el link
  function busca() {
    clearTimeout(reintento);
    if (cerrada || unida || crea) return;
    if (peer.disconnected && !peer.destroyed) peer.reconnect();
    else if (peer.open) usa(peer.connect(PREFIJO + codigo, { reliable: true, serialization: 'json' }));
    reintento = setTimeout(busca, REINTENTO * 2);
  }
  function nace() {
    peer = crea ? new Peer(PREFIJO + codigo) : new Peer(PREFIJO + 'i' + nuevoCodigo() + nuevoCodigo());
    peer.on('open', () => {
      if (crea) {
        if (!unida) alEstado('espera');
      } else busca();
    });
    peer.on('connection', c => {
      if (!crea) return c.close();
      if (unida && performance.now() - oido < 4000) {
        c.on('open', () => {
          c.send({ k: 'llena' });
          setTimeout(() => c.close(), 500);
        });
        return;
      }
      corta();
      usa(c); // si la otra conexión ya no contestaba, es el amigo que vuelve
    });
    peer.on('error', e => {
      if (cerrada || unida) return;
      if (e.type === 'peer-unavailable') {
        clearTimeout(reintento);
        reintento = setTimeout(busca, REINTENTO);
        return;
      }
      alEstado('red');
      if (peer.destroyed) {
        clearTimeout(reintento);
        reintento = setTimeout(() => {
          if (!cerrada && !unida) nace();
        }, REINTENTO);
      }
    });
    peer.on('disconnected', () => {
      if (!cerrada && !unida) setTimeout(revive, 1000);
    });
  }
  function revive() {
    if (cerrada || unida || document.hidden) return;
    if (peer.destroyed) nace();
    else if (peer.disconnected) peer.reconnect();
  }
  function cierra() {
    if (cerrada) return;
    cerrada = true;
    unida = false;
    clearInterval(latido);
    clearTimeout(reintento);
    document.removeEventListener('visibilitychange', revive);
    if (peer) setTimeout(() => peer.destroy(), 200);
  }
  document.addEventListener('visibilitychange', revive);
  nace();
  return {
    codigo,
    manda,
    reloj,
    cierra,
    get unida() {
      return unida;
    }
  };
}
