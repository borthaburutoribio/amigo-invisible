/* Núcleo compartido: participantes + criptografía.
   Nadie (ni Toro ni Claude) ve quién le toca a quién:
   - cada uno se crea su contraseña; de ella sale un par de claves (tweetnacl)
   - a Toro solo le llega la clave PÚBLICA (el "código")
   - el sorteo cifra el resultado de cada uno con su clave pública y tira la lista
   - solo la contraseña de cada uno abre su sobre */

const GENTE = [
  { id: 'toro', nombre: 'Toro', apodo: 'Toribio', color: '#2b3cff', foto: 'fotos/toro/perfil.jpg',
    datos: ['Estudia derecho', 'Insoportable (lo dice él)', 'Se pelea todo el tiempo con Cali', 'Lo ama Cristian'],
    ruleta: ['¿Toro? No, está en el gym.', '¿Toro? No, se está peleando con un árbitro.'], dichos: ['shutyourfuckingmouth'], carga: 'Esperando que Toro vuelva del gym…',
    galeria: Array.from({ length: 16 }, (_, i) => `fotos/toro/toro-${i + 2}.jpg`) },
  { id: 'athi', nombre: 'Athi', color: '#ff2e88', foto: 'fotos/athi/cara.jpg', frase: 'bruhhhh', dichos: ['bruhhhh'],
    datos: ['Hace mil deportes', 'La más chica del grupo', 'Sigue en el colegio'],
    ruleta: ['¿Athi? No, que Bastián se pone celoso.', '¿Athi? No, que está grabando todo lo que pasa.'], carga: 'Sacando a Athi. Bastián se ponía celoso…',
    galeria: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `fotos/athi/athi-${n}.jpg`) },
  { id: 'cali', nombre: 'Cali', color: '#00c2a8', foto: 'fotos/cali/perfil.jpg', dichos: ['GET OUT', 'Oh hell naaahh'], galeria: ['fotos/cali/cali-video.mp4', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `fotos/cali/cali-${n}.jpg`)], aparicion: 'fotos/cali/cali-8.jpg',
    datos: ['Tiene muchos autos', 'Se pelea todo el tiempo con Toro', 'Habla con mendocinos', 'Sigue en el colegio'],
    ruleta: '¿Cali? No, se está peleando con Toro.', carga: 'Cali se peleó con Toro. Esperando que terminen…' },
  { id: 'dani', nombre: 'Dani', apodo: 'Daniel', color: '#ff7a00', foto: 'fotos/dani/cara.jpg', frase: "I'm a chill guy", dichos: ['Más pasta', 'Battle Cats'],
    datos: ['Gigachad', 'Gamer', 'Grosso en esgrima', 'Callado, pero un cago de risa', 'Habla mucho en inglés: es de Irlanda, vivió en Inglaterra', 'Va a empezar ingeniería'],
    ruleta: '¿Dani? No, está comiendo fideos duros.', carga: 'Dani pide más pasta…',
    galeria: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `fotos/dani/dani-${n}.jpg`) },
  { id: 'emi', nombre: 'Emi', apodo: 'Emilia', color: '#9b2cff', foto: 'fotos/emi/cara.jpg', frase: 'carajianos', dichos: ['Carajianos', 'Un amigo fumó y tomó al mismo tiempo'],
    datos: ['Sigue en el colegio'],
    ruleta: ['¿Emi? No, que dice carajianos.', '¿Emi? No puede, está viendo Netflix. No la jodan.'], carga: 'Emi dice carajianos…',
    galeria: ['fotos/emi/emi-video.mp4', ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(n => `fotos/emi/emi-${n}.jpg`)] },
  { id: 'pitt', nombre: 'Pitt', apodo: 'Tomás', color: '#e8e000', foto: 'fotos/pitt/cara.jpg',
    datos: ['Estudia filosofía', 'Chad', 'Un incomprendido', 'El más alejado del grupo, pero aparece en los momentos importantes'],
    ruleta: ['¿Pitt? No, está leyendo a Nietzsche.', '¿Pitt? No, está inventando otro juego.'], carga: 'Pitt está leyendo a Schopenhauer…',
    galeria: ['fotos/pitt/pitt-video.mp4', ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => `fotos/pitt/pitt-${n}.jpg`)] },
  { id: 'uma', nombre: 'Uma', color: '#ff4d2e', foto: 'fotos/uma/cara.jpg',
    datos: ['Tiene un gato', 'Estudia turismo', 'Se cambió de carrera (antes iba a la UADE)'],
    ruleta: ['¿Uma? No, está con su gato.', '¿Uma? No puede, está hablando francés con la abuela.'], carga: 'Uma está con su gato, ya viene…',
    galeria: [1, 2, 3, 4, 5, 6, 7, 8].map(n => `fotos/uma/uma-${n}.jpg`) },
  { id: 'vika', nombre: 'Vika', apodo: 'Vicky', color: '#17b3ff', foto: 'fotos/vika/cara.jpg',
    datos: ['La más religiosa del grupo', 'Buena onda'],
    ruleta: ['¿Vicky? No, está en una misión.', '¿Vicky? No, que tiene que ir al Domingo de Ramos.'], carga: 'Vicky está en una misión…',
    galeria: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `fotos/vika/vika-${n}.jpg`) },
  { id: 'vlad', nombre: 'Vlad', apodo: 'Vladcito', color: '#7bd400', foto: 'fotos/vlad/perfil.jpg',
    datos: ['Estudia ciencias de la computación', 'Chad'],
    ruleta: ['¿Vladcito? No, está analizando asaltos.', '¿Vladcito? No, está pidiéndole a Cali que saque el pasaje.', '¿Vladcito? No, está hackeando kukas en la UNSAM.'], carga: 'Vlad está analizando asaltos…',
    galeria: [2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `fotos/vlad/vlad-${n}.jpg`) },
];
const POR_ID = Object.fromEntries(GENTE.map(p => [p.id, p]));

const EVENTO = { presupuesto: 'A definir', fecha: 'A definir', lugar: 'A definir' };

const PREFIJO = 'AI26';

const b64 = {
  enc: u8 => btoa(String.fromCharCode(...u8)),
  dec: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
};

async function clavesDesde(id, pass) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('amigo-invisible-2026|' + id), iterations: 250000 },
    base, 256);
  return nacl.box.keyPair.fromSecretKey(new Uint8Array(bits));
}

function sellar(pubB64, texto) {
  const eph = nacl.box.keyPair();
  const nonce = nacl.randomBytes(24);
  const ct = nacl.box(new TextEncoder().encode(texto), nonce, b64.dec(pubB64), eph.secretKey);
  const out = new Uint8Array(32 + 24 + ct.length);
  out.set(eph.publicKey, 0); out.set(nonce, 32); out.set(ct, 56);
  return b64.enc(out);
}

function abrir(secretKey, sobreB64) {
  try {
    const u = b64.dec(sobreB64);
    const m = nacl.box.open(u.slice(56), u.slice(32, 56), u.slice(0, 32), secretKey);
    return m ? new TextDecoder().decode(m).trim() : null;
  } catch { return null; }
}

/* Un solo círculo que pasa por los 9: nadie se toca a sí mismo y no quedan parejitas cerradas */
function sortear(pubs) {
  const ids = Object.keys(pubs);
  for (let i = ids.length - 1; i > 0; i--) {
    const r = new Uint32Array(1); crypto.getRandomValues(r);
    const j = r[0] % (i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const destino = {};
  ids.forEach((id, i) => { destino[id] = ids[(i + 1) % ids.length]; });
  const sobres = {};
  for (const id of Object.keys(pubs).sort()) sobres[id] = sellar(pubs[id], destino[id].padEnd(8)); // orden alfabético: no delata la ronda
  return sobres; // la lista "ids" se pierde acá
}

function cara(p, extra = '') {
  if (p.foto) return `<span class="cara ${extra}" style="--c:${p.color}"><img src="${p.foto}" alt="${p.nombre}"></span>`;
  return `<span class="cara ${extra}" style="--c:${p.color}" aria-label="${p.nombre}">
    <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="34" cy="40" r="11" fill="#fff"/><circle cx="68" cy="38" r="14" fill="#fff"/>
    <circle cx="37" cy="43" r="5" fill="#111"/><circle cx="64" cy="42" r="6" fill="#111"/>
    <path d="M30 68 Q52 84 74 64" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/></svg>
    <b>${p.nombre[0]}</b></span>`;
}
