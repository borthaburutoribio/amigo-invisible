{
const $ = s => document.querySelector(s);
const espera = ms => new Promise(r => setTimeout(r, ms));
const azar = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- sonido (sin archivos) ---------- */
let ac = null, sonidoOn = true;
const ctx = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
/* iPhone: que suene aunque esté en silencio */
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
/* el navegador no deja sonar nada hasta que la persona toca algo: con el primer toque se destraba todo */
function wavSilencio(seg = 1, sr = 8000) {
  const n = seg * sr, b = new ArrayBuffer(44 + n), d = new DataView(b), w = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true);
  for (let i = 0; i < n; i++) d.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
const silencio = new Audio(wavSilencio()); silencio.loop = true; silencio.preload = 'auto'; silencio.setAttribute('playsinline', '');
let destrabado = false;
function destrabar() {
  try {
    const c = ctx(); if (c.state !== 'running') c.resume().catch(() => {});
    const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0);
  } catch {}
  if (silencio.paused) silencio.play().catch(() => {});
  if (!destrabado) {
    destrabado = true;
    /* cada audio real se arranca y se para una vez dentro del toque: después el celu los deja sonar solos */
    Object.values(pool).flat().forEach(a => { a.muted = true; const pr = a.play(); if (pr) pr.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); });
  }
}
['pointerdown', 'touchstart', 'touchend', 'mousedown', 'keydown', 'click'].forEach(ev => addEventListener(ev, destrabar, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => {}); });
function beep(f = 880, d = 0.04, tipo = 'square', vol = 0.06, cuando = 0) {
  if (!sonidoOn) return;
  try {
    ctx(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch {}
}
/* ruidos absurdos */
function glide(f1, f2, d, tipo = 'sine', vol = 0.08, cuando = 0, f3) {
  if (!sonidoOn) return;
  try {
    ctx(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f1, t);
    if (f3) { o.frequency.exponentialRampToValueAtTime(f2, t + d / 2); o.frequency.exponentialRampToValueAtTime(f3, t + d); }
    else o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch {}
}
function ruido(d = .3, vol = .08, cuando = 0, filtro = 1200, q = 1) {
  if (!sonidoOn) return;
  try {
    ctx(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t = ac.currentTime + cuando, n = ac.sampleRate * d, buf = ac.createBuffer(1, n, ac.sampleRate), x = buf.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = filtro; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f).connect(g).connect(ac.destination); src.start(t);
  } catch {}
}
const boing = (c = 0) => glide(180, 720, .45, 'sine', .1, c, 260);
const silbato = (c = 0) => { glide(400, 1800, .5, 'sine', .07, c); glide(1800, 300, .6, 'sine', .07, c + .5); };
const pedorreta = (c = 0) => { for (let i = 0; i < 9; i++) beep(70 + Math.random() * 40, .06, 'sawtooth', .09, c + i * .045); };
const pato = (c = 0) => { glide(900, 500, .12, 'square', .05, c); glide(850, 450, .14, 'square', .05, c + .16); };
const tambor = (d = 1.4, c = 0) => { for (let t = 0; t < d; t += .05) ruido(.05, .05 + t / d * .07, c + t, 200, .8); };
const aplausos = (c = 0) => { for (let i = 0; i < 40; i++) ruido(.03, .06, c + Math.random() * 1.6, 1500 + Math.random() * 1500, 2); };
const ohh = (c = 0) => { glide(220, 170, 1.1, 'triangle', .07, c); glide(277, 210, 1.1, 'triangle', .05, c); };
const sirena = (c = 0) => { for (let i = 0; i < 3; i++) glide(600, 1100, .35, 'sawtooth', .04, c + i * .7, 600); };
const resorte = (c = 0) => { for (let i = 0; i < 6; i++) glide(300 + i * 80, 900 + i * 80, .08, 'triangle', .05, c + i * .07); };
const caida = (c = 0) => glide(1400, 80, .9, 'sine', .08, c);
/* brainrot (todo sintetizado, sin archivos) */
const vineBoom = (c = 0) => { glide(160, 38, .9, 'sine', .22, c); ruido(.25, .12, c, 120, .7); };
const caño = (c = 0) => [523, 1187, 1641, 2390, 3307].forEach((f, i) => glide(f, f * .98, 1.4 - i * .2, 'sine', .06 - i * .008, c));
const bonk = (c = 0) => { glide(900, 300, .12, 'square', .07, c); ruido(.08, .1, c, 2500, 3); };
const bocinazo = (c = 0) => { for (let i = 0; i < 3; i++) [440, 554, 659].forEach(f => beep(f, .18, 'sawtooth', .035, c + i * .22)); };
const trombon = (c = 0) => { [392, 370, 349].forEach((f, i) => glide(f, f * .97, .45, 'sawtooth', .05, c + i * .45)); glide(330, 290, 1.1, 'sawtooth', .05, c + 1.35); };
const scratch = (c = 0) => { ruido(.12, .12, c, 900, 4); ruido(.1, .12, c + .13, 1600, 4); };
const pop = (c = 0) => glide(1500, 300, .07, 'sine', .1, c);
const grillos = (c = 0) => { for (let i = 0; i < 8; i++) beep(4200, .03, 'sine', .03, c + i * .09 + (i > 3 ? .4 : 0)); };
/* audios reales (sonidos/) */
const AUDIOS = { faaah: 'sonidos/faaah.mp3?v=1', gallina: 'sonidos/gallina.mp3?v=1', butterfly: 'sonidos/butterfly.mp3?v=1', gato: 'sonidos/gato.mp3?v=1', cafecito: 'sonidos/cafecito.mp3?v=1', pedo: 'sonidos/pedo.mp3?v=1', amongus: 'sonidos/amongus.mp3?v=1', cano: 'sonidos/cano.mp3?v=1', papoi: 'sonidos/papoi.mp3?v=1' };
const precarga = Object.fromEntries(Object.entries(AUDIOS).map(([k, u]) => { const a = new Audio(u); a.preload = 'auto'; return [k, a]; }));
var pool = Object.fromEntries(Object.entries(AUDIOS).map(([k, u]) => [k, [0, 1, 2].map(() => { const a = new Audio(u); a.preload = 'auto'; a.setAttribute('playsinline', ''); return a; })]));
const poolI = {};
function tocarPool(k, vol, max) {
  const lista = pool[k]; poolI[k] = ((poolI[k] || 0) + 1) % lista.length;
  const a = lista[poolI[k]]; a.pause(); a.currentTime = 0; a.volume = vol; a.muted = false; a.play().catch(() => {});
  if (max) setTimeout(() => a.pause(), max * 1000);
  return a;
}
const buffers = {};
Object.entries(AUDIOS).forEach(([k, u]) => {
  fetch(u).then(r => r.arrayBuffer()).then(ab => new Promise((ok, mal) => ctx().decodeAudioData(ab, ok, mal))).then(buf => { buffers[k] = buf; }).catch(() => {});
});
function tocarBuffer(k, c, vol, max) {
  const x = ctx(); if (x.state !== 'running') x.resume().catch(() => {});
  const src = x.createBufferSource(), g = x.createGain();
  src.buffer = buffers[k]; g.gain.value = vol; src.connect(g).connect(x.destination);
  const t = x.currentTime + c; src.start(t); if (max) src.stop(t + max);
  return src;
}
function suena(k, c = 0, vol = .9, max = 0) {
  if (!sonidoOn) return;
  if (buffers[k] && ac && ac.state === 'running') { try { tocarBuffer(k, c, vol, max); return; } catch {} }
  setTimeout(() => { try { tocarPool(k, vol, max); } catch {} }, c * 1000);
}
const faaah = (c = 0) => suena('faaah', c);
const gato = (c = 0) => suena('gato', c);
let cancion = null;
function butterfly() {
  if (!sonidoOn) return; parar();
  if (buffers.butterfly && ac && ac.state === 'running') { try { cancion = tocarBuffer('butterfly', 0, .9, 0); return; } catch {} }
  cancion = tocarPool('butterfly', .9, 0);
}
function parar() { if (cancion) { try { cancion.stop ? cancion.stop() : cancion.pause(); } catch {} cancion = null; } }
const gallina = (c = 0, max = 3.5) => suena('gallina', c, .8, max);
const ABSURDOS = [faaah, (c) => suena('gato', c), boing, silbato, pedorreta, pato, resorte, caida, ohh, vineBoom, caño, bonk, bocinazo, trombon, scratch, pop, grillos];
const REALES = [c => faaah(c), c => gallina(c, 2.5), c => suena('gato', c), c => suena('cafecito', c, .9, 3), c => suena('pedo', c), c => suena('cano', c), c => suena('papoi', c, .9, 3)];
let ultimoReal = -1;
const real = (c = 0) => { let i; do i = Math.floor(Math.random() * REALES.length); while (i === ultimoReal); ultimoReal = i; REALES[i](c); };
const absurdo = () => Math.random() < .6 ? real() : azar(ABSURDOS)();
const tick = () => beep(1200 + Math.random() * 300, 0.03);
const bocina = () => { beep(140, 0.35, 'sawtooth', 0.08); beep(110, 0.35, 'sawtooth', 0.08, 0.05); };
const fanfarria = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, 0.18, 'triangle', 0.09, i * 0.13));


/* tocás una foto (portada, perfil o final) y suena algo */
document.addEventListener('click', e => {
  const fv = e.target.closest('.rodea figure'); const vid = fv?.querySelector('video');
  if (vid) { document.querySelectorAll('.rodea video').forEach(x => { if (x !== vid) x.muted = true; }); vid.muted = !vid.muted; vid.play().catch(() => {}); if (!vid.muted) parar(); return; }
  if (e.target.closest('.meme, .rodea figure, .senora')) { real(); const p = GENTE.find(x => e.target.closest('figure, img')?.querySelector?.('img,video')?.getAttribute('alt') === x.nombre || e.target.getAttribute?.('alt') === x.nombre); if (p?.dichos) burbuja(p); } });
document.addEventListener('pointerdown', e => { if (e.target.closest('button,.btn')) azar([pop, bonk, vineBoom, boing, scratch])(); });

/* ---------- inicio ---------- */

const medio = (src, nombre, pronto) => src.endsWith('.mp4')
  ? `<video src="${src}" autoplay muted loop playsinline preload="metadata" aria-label="Video de ${esc(nombre)}"></video>`
  : `<img src="${src}" alt="${esc(nombre)}" loading="${pronto ? 'eager' : 'lazy'}">`;

/* portada: muro de fotos, siempre en el mismo orden (una de cada uno por vuelta) */
const vueltas = Math.max(...GENTE.map(p => (p.galeria || []).length));
const memes = [];
/* orden distinto en cada visita; las fotos más nuevas (números más altos) tienden a salir primero */
const mezclar = a => a.map(x => [x, Math.random()]).sort((u, v) => u[1] - v[1]).map(x => x[0]);
const nro = src => +(src.match(/-(\d+)\.jpg$/) || [0, 0])[1];
const ordenHero = p => {
  const g = p.galeria || [], vid = g.filter(x => x.endsWith('.mp4'));
  const fotos = g.filter(x => !x.endsWith('.mp4')).map(x => [x, Math.random() + nro(x) / g.length * .6]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return [...vid, ...fotos];
};
const galHero = new Map(GENTE.map(p => [p.id, ordenHero(p)]));
for (let v = 0; v < vueltas; v++) for (const p of mezclar(GENTE)) { const g = galHero.get(p.id); if (g[v]) memes.push({ src: g[v], p }); }
/* todas las fotos, en columnas que suben y bajan sin parar */
memes.splice(6, 0, { src: 'fotos/extra/senora.jpg', p: { nombre: 'Señora random' } });
memes.splice(2, 0, { src: 'fotos/extra/grupo-1.jpg', p: { nombre: 'Las chicas' } });
memes.splice(12, 0, { src: 'fotos/extra/grupo-2.jpg', p: { nombre: 'En la escalera' } });
const esCelu = matchMedia('(max-width:760px)').matches;
const nCols = 5;
const videos = memes.filter(m => m.src.endsWith('.mp4'));
for (let i = memes.length - 1; i >= 0; i--) if (memes[i].src.endsWith('.mp4')) memes.splice(i, 1);
const cols = Array.from({ length: nCols }, () => []);
memes.forEach((m, i) => cols[i % nCols].push({ ...m, i }));
/* los 3 videos arriba de todo, en columnas distintas: es lo primero que se ve al entrar */
const colVideo = [0, 2, 4];
/* las columnas pares suben (el video entra desde abajo), las impares bajan (entra desde arriba): así cruzan toda la pantalla */
videos.forEach((v, k) => cols[colVideo[k % colVideo.length]].unshift({ ...v, i: k }));
const mini = src => src.replace(/\/([^/]+\.jpg)$/, '/mini/$1');
const tile = (m, pronto) => `<figure class="meme" style="--r:${[-5, 3, -2, 6, -4, 2, -6, 4][m.i % 8]}deg">${medio(mini(m.src), m.p.nombre, pronto)}</figure>`;
$('#heroCaras').innerHTML = cols.map((c, k) => `
  <div class="muro-col${k % 2 ? ' baja' : ''}" style="--t:${70 + k * 9}s">
    <div class="muro-in">${c.map(m => tile(m, true)).join('')}${c.map(m => tile(m, true)).join('')}</div>
  </div>`).join('');
requestAnimationFrame(() => {
  const H = $('#heroCaras').clientHeight;
  document.querySelectorAll('#heroCaras .muro-col:not(.baja) .muro-in').forEach(col => {
    const tiles = [...col.children], n = tiles.length / 2;
    if (!tiles[0].querySelector('video')) return;
    let j = tiles.findIndex(f => f.offsetTop + f.offsetHeight > H * .92);
    if (j < 1 || j >= n) return;
    [0, n].forEach(o => col.insertBefore(col.children[o], col.children[o + j + 1] || null));
  });
});

const nada = t => `<span class="vacio">${t}</span>`;
$('#fichas').innerHTML = GENTE.map((p, i) => `
  <button type="button" class="ficha" data-perfil="${p.id}" style="--r:${[-2, 1.5, -1, 2, -1.5, 1, -2.5, 2, -1][i]}deg">
    ${cara(p)}
    <h3>${esc(p.nombre)}</h3>
    ${p.apodo ? `<p class="apodo">${esc(p.apodo)}</p>` : ''}
    <span class="ver">Ver fotos</span>
  </button>`).join('');

/* fotos alrededor de un centro: salen explotadas desde el medio y lo rodean */
function rodear(cont, fotos, nombre) {
  cont.innerHTML = '';
  if (!fotos.length) return;
  const W = cont.clientWidth, H = cont.clientHeight;
  const w = Math.round(Math.max(130, Math.min(300, W * .24, H * .3))), h = Math.round(w * 4 / 3);
  const cols = Math.max(2, Math.ceil(W / (w * .72))), filas = Math.max(2, Math.ceil(H / (h * .72)));
  const celdas = [];
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) celdas.push([c, f]);
  celdas.sort(() => Math.random() - .5);
  const fotosOrden = [...fotos].sort(() => Math.random() - .5), soloFotos = fotos.filter(x => !x.endsWith('.mp4'));
  /* primero todas una vez; después se repiten en orden, nunca la misma dos veces seguidas */
  let resto = [];
  const todo = celdas.map((_, i) => { if (i < fotosOrden.length) return fotosOrden[i]; if (!resto.length) resto = [...(soloFotos.length ? soloFotos : fotos)].sort(() => Math.random() - .5); return resto.pop(); });
  cont.innerHTML = celdas.map(([c, f], i) => {
    const x = c * (W - w) / Math.max(1, cols - 1) + (Math.random() - .5) * w * .45;
    const y = f * (H - h) / Math.max(1, filas - 1) + (Math.random() - .5) * h * .4;
    const dx = W / 2 - (x + w / 2), dy = H / 2 - (y + h / 2);
    return `<figure ${todo[i].endsWith('.mp4') ? 'class="con-video" ' : ''}style="left:${Math.round(x)}px;top:${Math.round(y)}px;width:${w}px;--r:${(Math.random() * 28 - 14).toFixed(1)}deg;--dx:${Math.round(dx)}px;--dy:${Math.round(dy)}px;--d:${(i * .035).toFixed(2)}s;z-index:${(i < fotosOrden.length ? 14 : 1) + Math.floor(Math.random() * 12)}">${medio(todo[i], nombre, true)}</figure>`;
  }).join('');
  requestAnimationFrame(() => cont.querySelectorAll('figure').forEach(f => f.classList.add('boom')));
}

/* perfil: tocás a uno de los 9 y aparecen todas sus fotos */
function abrirPerfil(id) {
  const p = POR_ID[id], el = $('#perfil');
  $('#perfilCara').innerHTML = cara(p); $('#perfilNombre').textContent = p.nombre;
  $('#perfilApodo').textContent = p.apodo || ''; $('#perfilApodo').hidden = !p.apodo;
  el.hidden = false; document.body.style.overflow = 'hidden';
  rodear($('#perfilFotos'), p.galeria || [], p.nombre);
  if (p.dichos) setTimeout(() => burbuja(p), 900);
  real(); $('#perfilCerrar').focus();
}
function cerrarPerfil() { if (!$('#perfil').hidden) azar([vineBoom, bonk, caida])(); $('#perfil').hidden = true; $('#perfilFotos').innerHTML = ''; document.body.style.overflow = ''; }
document.addEventListener('click', e => { const b = e.target.closest('[data-perfil]'); if (b) abrirPerfil(b.dataset.perfil); });
$('#perfilCerrar').addEventListener('click', cerrarPerfil);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#perfil').hidden) cerrarPerfil(); });

/* frases que van saliendo por los costados */
const HABLAN = GENTE.filter(p => p.dichos && p.dichos.length);
function burbuja(p = azar(HABLAN), conRuido = false) {
  if (!p) return;
  const b = document.createElement('div'), izq = Math.random() < .5;
  b.className = 'burbuja ' + (izq ? 'izq' : 'der');
  b.style.top = (14 + Math.random() * 68).toFixed(0) + 'vh';
  b.style.setProperty('--r', (Math.random() * 10 - 5).toFixed(1) + 'deg');
  b.innerHTML = `${cara(p)}<span>${esc(azar(p.dichos))}</span>`;
  $('#burbujas').appendChild(b); setTimeout(() => b.remove(), 3400);
  if (!conRuido && $('#v-show.activa')) azar([pop, boing, bonk, resorte, silbato, grillos, pato])();
  if (conRuido) real();
}
setInterval(() => { if (!document.hidden && $('#perfil').hidden && $('#v-login:not(.activa)') && $('#burbujas').childElementCount < 2) burbuja(); }, 2600);

$('#estado').textContent = !window.SORTEO ? 'Todavía no se sorteó.'
  : window.SORTEO.prueba ? 'Modo prueba: por ahora solo entra Toro.'
  : 'Ya se sorteó. Entrá con tu contraseña.';

/* ---------- navegación ---------- */
function ir(v) {
  document.querySelectorAll('.vista').forEach(x => x.classList.toggle('activa', x.id === 'v-' + v));
  scrollTo(0, 0);
  if (v === 'home') { corriendo++; parar(); teleOn = false; clearTimeout(teleTimer); tele(false); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir(b.dataset.ir); });

function selector(cont, onPick) {
  cont.innerHTML = GENTE.map(p => `<button type="button" data-id="${p.id}" aria-pressed="false">${cara(p)}${esc(p.nombre)}</button>`).join('');
  cont.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    cont.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    onPick(b.dataset.id);
  });
}

/* ---------- login ---------- */
let yo = null, toca = null, loginId = null;
selector($('#elegirLogin'), id => { loginId = id; $('#errLogin').textContent = ''; });
$('#fLogin').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#errLogin'), btn = $('#btnLogin');
  if (!loginId) return err.textContent = 'Elegí quién sos.';
  if (!window.SORTEO || !window.SORTEO.sobres[loginId]) return err.textContent = 'Todavía no se hizo el sorteo.';
  btn.disabled = true; err.textContent = 'Entrando…';
  const k = await clavesDesde(loginId, $('#passL').value.trim().toLowerCase());
  const r = abrir(k.secretKey, window.SORTEO.sobres[loginId] || '');
  btn.disabled = false;
  if (!r || !POR_ID[r]) return err.textContent = 'Contraseña incorrecta.';
  err.textContent = ''; $('#passL').value = '';
  yo = loginId; toca = window.SORTEO.prueba ? azar(GENTE.filter(p => p.id !== yo)).id : r;
  ir('show'); show();
});

/* ---------- el show ---------- */
let corriendo = 0;
const MEMES_VIDEO = ['fotos/memes/meme-1.mp4', 'fotos/memes/meme-2.mp4'];
const TODOS_VIDEOS = [...MEMES_VIDEO, ...GENTE.flatMap(p => (p.galeria || []).filter(x => x.endsWith('.mp4')))];
let teleN = Math.floor(Math.random() * TODOS_VIDEOS.length);
function tele(on) {
  const t = $('#tele'), v = t.querySelector('video');
  if (!on) { t.hidden = true; v.pause(); v.muted = true; t.classList.remove('sonando'); return; }
  teleN = (teleN + 1) % TODOS_VIDEOS.length;
  v.muted = true; t.classList.remove('sonando');
  v.src = TODOS_VIDEOS[teleN]; t.hidden = false; v.play().catch(() => {}); azar([pop, scratch, boing])();
}
$('#tele').addEventListener('click', () => {
  const t = $('#tele'), v = t.querySelector('video'); v.muted = !v.muted; if (!v.muted) v.play().catch(() => {});
  t.classList.toggle('sonando', !v.muted);
});
/* la tele aparece de a ratos: 7 s sí, 9 s no (si le activaste el sonido, se queda) */
let teleOn = false, teleTimer = null;
function teleCiclo() {
  clearTimeout(teleTimer); if (!teleOn) return;
  const t = $('#tele');
  if (t.hidden) { tele(true); teleTimer = setTimeout(teleCiclo, 7000); }
  else if (t.classList.contains('sonando')) teleTimer = setTimeout(teleCiclo, 3000);
  else { tele(false); teleTimer = setTimeout(teleCiclo, 9000); }
}
const etapa = id => {
  document.querySelectorAll('.etapa').forEach(x => x.hidden = x.id !== 'e-' + id);
  const on = id !== 'final';
  if (on && !teleOn) { teleOn = true; tele(false); teleTimer = setTimeout(teleCiclo, 2500); }
  if (!on) { teleOn = false; clearTimeout(teleTimer); tele(false); }
};
const otros = (...no) => GENTE.filter(p => !no.includes(p.id));

async function show() {
  parar(); const run = ++corriendo;
  const vivo = () => run === corriendo;
  $('#marcador').hidden = true; ['m1', 'm2', 'm3'].forEach(m => $('#' + m).textContent = '–');
  await carga(vivo); if (!vivo()) return;
  await reglas(vivo); if (!vivo()) return;
  $('#marcador').hidden = false;
  await ruleta(vivo); if (!vivo()) return;
  await raspadita(vivo); if (!vivo()) return;
  await tiroAlPato(vivo); if (!vivo()) return;
  final();
}

let saltar = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-saltar]'); if (b) saltar[b.dataset.saltar] = true; });

/* 1. carga absurda */
async function carga(vivo) {
  etapa('carga'); saltar.carga = false;
  const me = POR_ID[yo].nombre, [a, b, c, d] = otros(yo, toca).sort(() => Math.random() - .5);
  const pasos = [
    [9, 'Mezclando nombres…'],
    [27, a.carga || `Sacando a ${a.nombre}…`],
    [46, `Volviendo a meter a ${a.nombre}…`],
    [68, b.carga || `Preguntándole a ${b.nombre}…`],
    [57, c.carga || `Esperando a ${c.nombre}…`],
    [12, 'Se trabó. De nuevo.'],
    [33, d.carga || `Buscando a ${d.nombre}…`],
    [61, 'Calculando cosas importantes…'],
    [74, 'Ahora sí…'],
    [99, 'Casi…'],
    [99, 'Casi…'],
    [100, 'Listo.'],
  ];
  $('#cargaTit').textContent = `Hola, ${me}`; suena('cafecito', .2, .9);
  $('#cargaCaras').innerHTML = GENTE.map((p, i) => cara(p).replace('class="cara ', `style="animation-delay:${i * .12}s" class="cara `)).join('');
  for (const [pct, msg] of pasos) {
    if (!vivo() || saltar.carga) break;
    $('#barra').style.width = pct + '%'; $('#barraPct').textContent = pct + '%'; $('#cargaMsg').textContent = msg;
    const quien = [a, b, c, d].find(x => x.carga === msg); if (quien?.aparicion) aparecer(quien.aparicion);
    pct < 20 && msg.startsWith('Se trabó') ? gallina(0, 2.5) : absurdo();
    await espera(Math.max(1900, 900 + msg.length * 55));
  }
}

/* aviso: es al mejor de 3 */
async function reglas(vivo) {
  etapa('reglas'); sirena(); vineBoom(.1); bocinazo(2.1);
  await new Promise(r => $('#btnReglas').onclick = r);
}

/* 2. ruleta arreglada */
const N = GENTE.length, S = 360 / N;
let R = 0;
function armarRuleta() {
  const P = (t, r) => [r * Math.sin(t * Math.PI / 180), -r * Math.cos(t * Math.PI / 180)];
  let h = '<g id="rg">';
  GENTE.forEach((p, i) => {
    const [x1, y1] = P(i * S, 200), [x2, y2] = P((i + 1) * S, 200), [cx, cy] = P((i + .5) * S, 140), [tx, ty] = P((i + .5) * S, 66);
    h += `<path d="M0 0L${x1} ${y1}A200 200 0 0 1 ${x2} ${y2}Z" fill="${i % 2 ? '#fffdf5' : p.color}" stroke="#111" stroke-width="4"/>`;
    h += `<clipPath id="cl${i}"><circle cx="${cx}" cy="${cy}" r="40"/></clipPath>`;
    h += p.foto
      ? `<image href="${p.foto}" x="${cx - 40}" y="${cy - 40}" width="80" height="80" clip-path="url(#cl${i})" preserveAspectRatio="xMidYMid slice"/>`
      : `<circle cx="${cx}" cy="${cy}" r="40" fill="${p.color}"/><circle cx="${cx - 12}" cy="${cy - 6}" r="8" fill="#fff"/><circle cx="${cx + 13}" cy="${cy - 8}" r="10" fill="#fff"/><circle cx="${cx - 10}" cy="${cy - 4}" r="4" fill="#111"/><circle cx="${cx + 11}" cy="${cy - 5}" r="4.5" fill="#111"/><path d="M${cx - 15} ${cy + 14}Q${cx} ${cy + 25} ${cx + 16} ${cy + 10}" stroke="#111" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    h += `<circle cx="${cx}" cy="${cy}" r="40" fill="none" stroke="#111" stroke-width="4"/>`;
    h += `<text x="${tx}" y="${ty}" transform="rotate(${(i + .5) * S - 90} ${tx} ${ty})" text-anchor="middle" dominant-baseline="middle" font-family="Bowlby One" font-size="15" fill="#111">${esc(p.nombre)}</text>`;
  });
  h += '</g><circle r="26" fill="#ffe600" stroke="#111" stroke-width="5"/><circle r="200" fill="none" stroke="#111" stroke-width="8"/>';
  $('#ruleta').innerHTML = h;
  pintar();
}
const pintar = () => $('#rg').setAttribute('transform', `rotate(${R})`);
const enPuntero = r => GENTE[Math.floor((((-r % 360) + 360) % 360) / S)];
const idx = id => GENTE.findIndex(p => p.id === id);
function adelante(id, vueltas) { let t = -(idx(id) + .5) * S + (Math.random() - .5) * S * .5; while (t < R + vueltas * 360) t += 360; return t; }
function atras(id) { let t = -(idx(id) + .5) * S + (Math.random() - .5) * S * .4; while (t > R - 4) t -= 360; while (t < R - 360) t += 360; return t; }
const sale = t => 1 - Math.pow(1 - t, 3), suave = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function girar(hasta, ms, ease = sale) {
  const desde = R;
  return new Promise(res => {
    const t0 = performance.now(); let k = Math.floor(R / S);
    (function f(now) {
      const t = Math.min(1, (now - t0) / ms);
      R = desde + (hasta - desde) * ease(t); pintar();
      const k2 = Math.floor(R / S); if (k2 !== k) { k = k2; tick(); }
      t < 1 ? requestAnimationFrame(f) : res();
    })(t0);
  });
}
async function globo(txt, ms = 1600) {
  const g = $('#globo'); g.textContent = txt; g.hidden = false; g.style.animation = 'none'; g.offsetWidth; g.style.animation = '';
  boing(); await espera(ms); g.hidden = true;
}

const DRAMAS = [
  async () => { // se marea y te pone a vos
    await girar(adelante(yo, 5), 4800);
    gallina(0, 3); await globo(`¿Vos mismo?`, 1900);
    silbato(); await globo('Perdón, me mareé.', 1300);
    await girar(adelante(toca, 0), 2600, suave);
  },
  async () => { // indecisa: va, vuelve, va
    const x = azar(otros(yo, toca));
    await girar(adelante(x.id, 4), 4500);
    await globo(dichoRuleta(x) || `¿${x.nombre}?`, 1900);
    const y = azar(otros(yo, toca, x.id));
    await girar(adelante(y.id, 0), 1200, suave);
    gato(); await globo('No, esperá.', 1100);
    await girar(atras(toca), 1700, suave);
  },
  async () => { // descarta a tres, uno por uno
    const tres = otros(yo, toca).sort(() => Math.random() - .5).slice(0, 3);
    for (const x of tres) {
      await girar(adelante(x.id, 2), 3000);
      real(); await globo(dichoRuleta(x) || `¿${x.nombre}? No.`, 2000);
    }
    await girar(adelante(toca, 4), 4200);
  },
  async () => { // se traba y hay que empujarla
    const x = azar(otros(yo, toca));
    await girar(adelante(x.id, 3), 4200);
    suena('cano'); await globo('Se trabó.', 1500);
    for (let i = 0; i < 3; i++) { await girar(R + 6, 500, suave); tick(); await globo(['Empujá…', 'Más…', 'Un poquito más…'][i], 900); }
    await globo('Ahí va.', 800);
    await girar(adelante(toca, 5), 5200);
  },
  async () => { // le pregunta a dos y ninguno sirve
    const [a, b] = otros(yo, toca).sort(() => Math.random() - .5);
    await girar(adelante(a.id, 3), 4000);
    await globo(dichoRuleta(a) || `¿${a.nombre}?`, 1900);
    await girar(adelante(b.id, 2), 3200);
    await globo(dichoRuleta(b) || `¿${b.nombre}?`, 1900);
    await globo('Bueno, ninguno. Otra.', 1200);
    await girar(adelante(toca, 4), 4600);
  },
];
const INTERLUDIOS = ['Mmm, no me convence.', 'Otra vuelta, por las dudas.', 'Esperá, no estaba mirando.', 'Una más y listo.', 'La última, lo juro.'];
let dramaPrev = -1;
async function ruleta(vivo) {
  etapa('ruleta'); armarRuleta();
  $('#btnGirar').hidden = false; $('#btnRuletaSig').hidden = true; $('#ruletaAviso').hidden = true; $('#globo').hidden = true;
  await new Promise(r => $('#btnGirar').onclick = r);
  if (!vivo()) return;
  $('#btnGirar').hidden = true;
  /* la ruleta hace lo que quiere: va, vuelve, tiembla, se pasa, se arrepiente */
  const [a, b, c, d, e] = otros(yo, toca).sort(() => Math.random() - .5);
  const di = x => { if (x.aparicion) aparecer(x.aparicion); return globo(dichoRuleta(x) || `¿${x.nombre}? No.`, x.aparicion ? 2600 : 1900); };
  const pasos = [
    async () => { await girar(adelante(a.id, 3), 4200); real(); await di(a); },
    async () => { await girar(atras(b.id), 1800, suave); await di(b); },
    async () => { // tiembla sin decidirse
      const base = R;
      for (let i = 0; i < 7; i++) await girar(base + (i % 2 ? -1 : 1) * S * (.4 + Math.random() * .5), 170, suave);
      await girar(base, 200, suave); gato(); await globo('Mmm…', 1100);
    },
    async () => { await girar(adelante(c.id, 2), 3000); real(); await di(c); },
    async () => { // cae en el que es y se va
      await girar(adelante(toca, 1), 2600); await espera(500);
      silbato(); await globo('Ah, no. Muy fácil.', 1500);
    },
    async () => { await girar(atras(d.id), 2000, suave); real(); await di(d); },
    async () => { // se pasa de rosca a toda velocidad
      await girar(adelante(e.id, 7), 2200); suena('cano'); await di(e);
    },
    async () => { // sin ganas, de a una porción
      for (let i = 0; i < 3; i++) await girar(R - S, 900, suave);
      await globo('Bueno, ya fue.', 1200);
    },
    async () => { await girar(adelante(toca, 4), 5200); },
  ];
  for (const p of pasos) { if (!vivo()) return; await p(); }
  if (!vivo()) return;
  fanfarria(); aplausos(.3); await globo(`¡${POR_ID[toca].nombre}!`, 1500);
  $('#m1').textContent = POR_ID[toca].nombre;
  $('#ruletaAviso').innerHTML = `Va 1 a 0 para <b>${esc(POR_ID[toca].nombre)}</b>. Todavía no es oficial: quedan 2 rondas.`;
  $('#ruletaAviso').hidden = false; $('#btnRuletaSig').hidden = false;
  await new Promise(r => $('#btnRuletaSig').onclick = r);
}

const dichoRuleta = x => Array.isArray(x.ruleta) ? azar(x.ruleta) : x.ruleta;

/* una foto que aparece de golpe en el medio de la pantalla */
function aparecer(src) {
  const f = document.createElement('img'); f.src = src; f.alt = ''; f.className = 'aparicion';
  document.body.appendChild(f); vineBoom(); suena('cano', .15);
  setTimeout(() => f.remove(), 2600);
}

/* 3. raspadita mentirosa */
let raspFalso = null;
async function raspadita(vivo) {
  etapa('rasp');
  const falso = raspFalso = azar(otros(yo, toca));
  $('#raspPremio').innerHTML = `${cara(falso)}<p>${esc(falso.nombre)}</p>`;
  $('#raspMsg').hidden = true; $('#btnRaspSig').hidden = true;
  const cv = $('#raspCanvas'), c = cv.getContext('2d');
  cv.style.opacity = 1; cv.style.pointerEvents = '';
  const g = c.createLinearGradient(0, 0, 300, 360); g.addColorStop(0, '#c9c9c9'); g.addColorStop(.5, '#f1f1f1'); g.addColorStop(1, '#a9a9a9');
  c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(0, 0, 300, 360);
  c.fillStyle = '#8a8a8a'; c.font = '28px "Bowlby One"'; c.textAlign = 'center';
  for (let y = 50; y < 360; y += 62) c.fillText(y % 124 === 50 ? 'RASPÁ ACÁ' : '$ $ $ $', 150, y);
  c.globalCompositeOperation = 'destination-out';
  let n = 0, listo = false;
  await new Promise(res => {
    const raspar = e => {
      if (listo || !(e.buttons & 1 || e.pointerType === 'touch')) return;
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 360 / r.height;
      c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill();
      if (++n % 6 === 0) { n % 30 === 0 ? scratch() : beep(300 + Math.random() * 200, 0.02, 'sawtooth', 0.03); if (limpio() > .5) { listo = true; res(); } }
    };
    const limpio = () => { const d = c.getImageData(0, 0, 300, 360).data; let v = 0, t = 0; for (let i = 3; i < d.length; i += 40) { t++; if (!d[i]) v++; } return v / t; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); raspar(e); };
    cv.onpointermove = raspar;
  });
  if (!vivo()) return;
  cv.style.opacity = 0; cv.style.pointerEvents = 'none';
  faaah(); gato(1.4);
  $('#m2').textContent = falso.nombre;
  $('#raspMsg').innerHTML = `Ruleta: <b>${esc(POR_ID[toca].nombre)}</b>. Raspadita: <b>${esc(falso.nombre)}</b>. 1 a 1.`;
  $('#raspMsg').hidden = false; $('#btnRaspSig').hidden = false;
  await new Promise(r => $('#btnRaspSig').onclick = r);
}

/* 4. tiro al pato (arreglado: al que te toca no lo podés bajar) */
async function tiroAlPato(vivo) {
  etapa('tiro'); saltar.tiro = false;
  const t = POR_ID[toca], feria = $('#feria'), cont = $('#patos');
  $('#tiroFin').hidden = true; $('#btnTiroSig').hidden = true; $('#tiroNota').hidden = false;
  const blancos = GENTE.filter(p => p.id !== yo);
  cont.innerHTML = blancos.map(p => `<button type="button" class="pato" data-id="${p.id}" aria-label="Dispararle a ${esc(p.nombre)}">${cara(p)}<span class="pico"></span><span class="palo"></span></button>`).join('');
  const W = () => feria.clientWidth;
  const patos = [...cont.children].map((el, i) => ({ el, id: el.dataset.id, carril: i % 3, x: (i * 137) % 600, v: (55 + Math.random() * 60) * (i % 3 === 1 ? -1 : 1), vivo: true, esquiva: 0 }));
  const ubicar = p => { p.el.style.left = p.x + 'px'; p.el.style.top = [22, 50, 78][p.carril] + '%'; };
  patos.forEach(ubicar);
  let bajados = 0, fin = false, last = performance.now();
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const w = W(), pw = patos[0].el.offsetWidth;
    for (const p of patos) {
      if (!p.vivo) continue;
      const vel = p.id === toca && p.esquiva > now ? p.v * 4 : p.v;
      p.x += vel * dt;
      if (p.x > w) p.x = -pw; if (p.x < -pw) p.x = w;
      ubicar(p);
    }
    if (!fin) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const FRASES_ESQUIVA = ['¡Ni en pedo!', 'Jaja no', 'Erraste', '¿Eso es todo?', 'Mirá cómo esquivo', 'Casi'];
  cont.onclick = e => {
    const b = e.target.closest('.pato'); if (!b || fin) return;
    const p = patos.find(x => x.el === b); if (!p.vivo) return;
    tiro();
    if (p.id === toca) { // esquiva
      p.carril = (p.carril + 1 + Math.floor(Math.random() * 2)) % 3; p.v = -p.v; p.esquiva = performance.now() + 700;
      b.classList.remove('burla'); b.offsetWidth; b.classList.add('burla');
      b.dataset.dice = azar(FRASES_ESQUIVA); azar([() => suena('gato'), () => suena('papoi', 0, .9, 2), boing])();
      return;
    }
    p.vivo = false; b.classList.add('cae'); bajados++;
    $('#tiroBajados').textContent = bajados + (bajados === 1 ? ' bajado' : ' bajados');
    azar([() => faaah(), () => gallina(0, 1.6), () => suena('pedo'), () => suena('cano'), () => suena('cano'), () => suena('gato')])();
    if (bajados === patos.length - 1) terminar();
  };
  feria.onpointerdown = e => { if (!e.target.closest('.pato')) { tiro(); } };
  let terminar;
  const termino = new Promise(r => terminar = r);
  for (let s = 20; s >= 0 && !fin; s--) {
    $('#tiroTiempo').textContent = s;
    if (!vivo() || saltar.tiro) break;
    const r = await Promise.race([espera(1000).then(() => 0), termino.then(() => 1)]);
    if (r) break;
  }
  fin = true; if (!vivo()) return;
  // los que quedaron se caen solos; queda el que te toca
  patos.forEach(p => { if (p.vivo && p.id !== toca) { p.vivo = false; p.el.classList.add('cae'); } });
  const g = patos.find(p => p.id === toca); g.el.classList.add('escapa');
  $('#tiroNota').hidden = true;
  $('#tiroFin').innerHTML = `<b>Uno se te escapó.</b><span>El resultado, en la próxima pantalla.</span>`;
  $('#tiroFin').hidden = false; suena('amongus');
  $('#m3').textContent = '?';
  $('#btnTiroSig').hidden = false;
  await Promise.race([new Promise(r => $('#btnTiroSig').onclick = r), new Promise(r => { const i = setInterval(() => { if (!vivo()) { clearInterval(i); r(); } }, 300); })]);
}
const tiro = () => { ruido(.08, .2, 0, 600, .6); glide(180, 60, .12, 'square', .08); };

/* 5. final */
function final() {
  etapa('final'); $('#marcador').hidden = true; scrollTo(0, 0);
  const t = POR_ID[toca];
  $('#finalCara').innerHTML = cara(t);
  $('#finalNombre').textContent = t.nombre;
  $('#finalFicha').innerHTML = `
    ${t.leGusta ? `<p><b>Le gusta:</b> ${esc(t.leGusta)}</p>` : ''}
    ${t.noRegalar ? `<p><b>No le regales:</b> ${esc(t.noRegalar)}</p>` : ''}`;
  $('#finalFicha').hidden = !$('#finalFicha').textContent.trim();
  rodear($('#evidencia'), [...(t.galeria || []), ...TODOS_VIDEOS.filter(v => !(t.galeria || []).includes(v))], t.nombre);
  fanfarria(); confeti(); aplausos(.4); bocinazo(.2); faaah(.8); 
  setTimeout(butterfly, 1500);
}
function confeti() {
  const cols = ['#ffe600', '#c6ff00', '#2b3cff', '#ff2e88', '#fff'];
  for (let i = 0; i < 90; i++) {
    const d = document.createElement('i'); d.className = 'confeti';
    d.style.cssText = `left:${Math.random() * 100}vw;background:${azar(cols)};animation-duration:${1.8 + Math.random() * 2.2}s;animation-delay:${Math.random() * .6}s;border:2px solid #111`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 5000);
  }
}
$('#btnRepetir').addEventListener('click', () => show());
}
