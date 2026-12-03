{
const $ = s => document.querySelector(s);
const espera = ms => new Promise(r => setTimeout(r, ms));
const azar = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- sonido (sin archivos) ---------- */
let ac = null, sonidoOn = true;
function beep(f = 880, d = 0.04, tipo = 'square', vol = 0.06, cuando = 0) {
  if (!sonidoOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime + cuando, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  } catch {}
}
const tick = () => beep(1200 + Math.random() * 300, 0.03);
const bocina = () => { beep(140, 0.35, 'sawtooth', 0.08); beep(110, 0.35, 'sawtooth', 0.08, 0.05); };
const fanfarria = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, 0.18, 'triangle', 0.09, i * 0.13));
$('#sonido').addEventListener('click', e => {
  sonidoOn = !sonidoOn; e.currentTarget.setAttribute('aria-pressed', sonidoOn); e.currentTarget.textContent = 'Sonido: ' + (sonidoOn ? 'sí' : 'no');
});

/* ---------- inicio ---------- */

const medio = (src, nombre, pronto) => src.endsWith('.mp4')
  ? `<video src="${src}" autoplay muted loop playsinline preload="metadata" aria-label="Video de ${esc(nombre)}"></video>`
  : `<img src="${src}" alt="${esc(nombre)}" loading="${pronto ? 'eager' : 'lazy'}">`;

/* portada: muro de fotos, siempre en el mismo orden (una de cada uno por vuelta) */
const vueltas = Math.max(...GENTE.map(p => (p.galeria || []).length));
const memes = [];
for (let v = 0; v < vueltas; v++) for (const p of GENTE) if (p.galeria?.[v]) memes.push({ src: p.galeria[v], p });
$('#heroCaras').innerHTML = memes.slice(0, 32).map((m, i) => `
  <figure class="meme" style="--r:${[-5, 3, -2, 6, -4, 2, -6, 4][i % 8]}deg">
    ${medio(m.src, m.p.nombre, i < 10)}
  </figure>`).join('');

const nada = t => `<span class="vacio">${t}</span>`;
$('#fichas').innerHTML = GENTE.map((p, i) => `
  <article class="ficha" style="--r:${[-2, 1.5, -1, 2, -1.5, 1, -2.5, 2, -1][i]}deg">
    ${cara(p)}
    <h3>${esc(p.nombre)}</h3>
    ${p.apodo ? `<p class="apodo">${esc(p.apodo)}</p>` : ''}
  </article>`).join('');

$('#estado').textContent = !window.SORTEO ? 'Todavía no se sorteó.'
  : window.SORTEO.prueba ? 'Modo prueba: por ahora solo entra Toro.'
  : 'Ya se sorteó. Entrá con tu contraseña.';

/* ---------- navegación ---------- */
function ir(v) {
  document.querySelectorAll('.vista').forEach(x => x.classList.toggle('activa', x.id === 'v-' + v));
  scrollTo(0, 0);
  if (v === 'home') { corriendo++; }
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
  yo = loginId; toca = r;
  ir('show'); show();
});

/* ---------- el show ---------- */
let corriendo = 0;
const etapa = id => document.querySelectorAll('.etapa').forEach(x => x.hidden = x.id !== 'e-' + id);
const otros = (...no) => GENTE.filter(p => !no.includes(p.id));

async function show() {
  const run = ++corriendo;
  const vivo = () => run === corriendo;
  $('#marcador').hidden = true; ['m1', 'm2', 'm3'].forEach(m => $('#' + m).textContent = '–');
  await carga(vivo); if (!vivo()) return;
  await reglas(vivo); if (!vivo()) return;
  $('#marcador').hidden = false;
  await ruleta(vivo); if (!vivo()) return;
  await raspadita(vivo); if (!vivo()) return;
  await noticiero(vivo); if (!vivo()) return;
  final();
}

let saltar = {};
document.addEventListener('click', e => { const b = e.target.closest('[data-saltar]'); if (b) saltar[b.dataset.saltar] = true; });

/* 1. carga absurda */
async function carga(vivo) {
  etapa('carga'); saltar.carga = false;
  const me = POR_ID[yo].nombre, [a, b] = otros(yo, toca).sort(() => Math.random() - .5);
  const pasos = [
    [9, 'Mezclando nombres…'],
    [27, a.carga || `Sacando a ${a.nombre}…`],
    [46, `Volviendo a meter a ${a.nombre}…`],
    [68, b.carga || `Preguntándole a ${b.nombre}…`],
    [12, 'Se trabó. De nuevo.'],
    [74, 'Ahora sí…'],
    [99, 'Casi…'],
    [99, 'Casi…'],
    [100, 'Listo.'],
  ];
  $('#cargaTit').textContent = `Hola, ${me}`;
  $('#cargaCaras').innerHTML = GENTE.map((p, i) => cara(p).replace('class="cara ', `style="animation-delay:${i * .12}s" class="cara `)).join('');
  for (const [pct, msg] of pasos) {
    if (!vivo() || saltar.carga) break;
    $('#barra').style.width = pct + '%'; $('#barraPct').textContent = pct + '%'; $('#cargaMsg').textContent = msg;
    pct < 20 && msg.startsWith('Se trabó') ? bocina() : beep(500 + pct * 6, 0.06, 'triangle');
    await espera(1000);
  }
}

/* aviso: es al mejor de 3 */
async function reglas(vivo) {
  etapa('reglas'); bocina();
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
  await espera(ms); g.hidden = true;
}

const DRAMAS = [
  async () => { // se marea y te pone a vos
    await girar(adelante(yo, 5), 4800);
    bocina(); await globo(`¿Vos mismo?`, 1900);
    await globo('Perdón, me mareé.', 1300);
    await girar(adelante(toca, 0), 2600, suave);
  },
  async () => { // indecisa: va, vuelve, va
    const x = azar(otros(yo, toca));
    await girar(adelante(x.id, 4), 4500);
    await globo(x.ruleta || `¿${x.nombre}?`, 1900);
    const y = azar(otros(yo, toca, x.id));
    await girar(adelante(y.id, 0), 1200, suave);
    await globo('No, esperá.', 1100);
    await girar(atras(toca), 1700, suave);
  },
  async () => { // fiaca
    await girar(R + 520, 1700);
    await globo('Uf. Fiaca.', 1800);
    await girar(R + 40, 1400, suave);
    await globo('Bueno, va.', 900);
    await girar(adelante(toca, 4), 3800);
  },
];
let dramaPrev = -1;
async function ruleta(vivo) {
  etapa('ruleta'); armarRuleta();
  $('#btnGirar').hidden = false; $('#btnRuletaSig').hidden = true; $('#ruletaAviso').hidden = true; $('#globo').hidden = true;
  await new Promise(r => $('#btnGirar').onclick = r);
  if (!vivo()) return;
  $('#btnGirar').hidden = true;
  let d; do d = Math.floor(Math.random() * DRAMAS.length); while (d === dramaPrev); dramaPrev = d;
  await DRAMAS[d]();
  if (!vivo()) return;
  fanfarria(); await globo(`¡${POR_ID[toca].nombre}!`, 1500);
  $('#m1').textContent = POR_ID[toca].nombre;
  $('#ruletaAviso').innerHTML = `Va 1 a 0 para <b>${esc(POR_ID[toca].nombre)}</b>. Todavía no es oficial: quedan 2 rondas.`;
  $('#ruletaAviso').hidden = false; $('#btnRuletaSig').hidden = false;
  await new Promise(r => $('#btnRuletaSig').onclick = r);
}

/* 3. raspadita mentirosa */
async function raspadita(vivo) {
  etapa('rasp');
  const falso = azar(otros(yo, toca));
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
      if (++n % 6 === 0) { beep(300 + Math.random() * 200, 0.02, 'sawtooth', 0.03); if (limpio() > .5) { listo = true; res(); } }
    };
    const limpio = () => { const d = c.getImageData(0, 0, 300, 360).data; let v = 0, t = 0; for (let i = 3; i < d.length; i += 40) { t++; if (!d[i]) v++; } return v / t; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); raspar(e); };
    cv.onpointermove = raspar;
  });
  if (!vivo()) return;
  cv.style.opacity = 0; cv.style.pointerEvents = 'none';
  bocina();
  $('#m2').textContent = falso.nombre;
  $('#raspMsg').innerHTML = `Ruleta: <b>${esc(POR_ID[toca].nombre)}</b>. Raspadita: <b>${esc(falso.nombre)}</b>. 1 a 1.`;
  $('#raspMsg').hidden = false; $('#btnRaspSig').hidden = false;
  await new Promise(r => $('#btnRaspSig').onclick = r);
}

/* 4. noticiero desempata */
async function noticiero(vivo) {
  etapa('noti'); saltar.noti = false;
  const t = POR_ID[toca], me = POR_ID[yo];
  const n = $('#e-noti'); n.classList.remove('on'); $('#notiSello').classList.remove('on');
  $('#notiFoto').innerHTML = cara(t); $('#zocalo').textContent = '';
  const tit = ['Desempate en vivo', 'La raspadita se equivocó', `${me.nombre} ya sabe a quién le regala`];
  $('#notiTicker').textContent = [...tit, ...tit].join('   ·   ');
  await espera(150); n.classList.add('on'); bocina();
  const txt = `A ${me.nombre.toUpperCase()} LE TOCÓ ${t.nombre.toUpperCase()}. GANÓ LA RULETA.`;
  for (let i = 0; i <= txt.length; i++) {
    if (!vivo() || saltar.noti) break;
    $('#zocalo').textContent = txt.slice(0, i); if (i % 3 === 0) beep(900, 0.015, 'square', 0.025);
    if (i === 12) { $('#notiSello').classList.add('on'); bocina(); }
    await espera(55);
  }
  $('#zocalo').textContent = txt; $('#notiSello').classList.add('on'); $('#m3').textContent = t.nombre;
  for (let i = 0; i < 30 && vivo() && !saltar.noti; i++) await espera(100);
}

/* 5. final */
function final() {
  etapa('final');
  const t = POR_ID[toca];
  $('#finalCara').innerHTML = cara(t);
  $('#finalNombre').textContent = t.nombre;
  $('#finalFicha').innerHTML = `
    ${t.leGusta ? `<p><b>Le gusta:</b> ${esc(t.leGusta)}</p>` : ''}
    ${t.noRegalar ? `<p><b>No le regales:</b> ${esc(t.noRegalar)}</p>` : ''}`;
  $('#finalFicha').hidden = !$('#finalFicha').textContent.trim();
  explotar(t);
  fanfarria(); confeti();
}
/* todas sus fotos explotan desde la cara y quedan desparramadas por la pantalla */
function explotar(t) {
  const fotos = t.galeria || [], ev = $('#evidencia');
  ev.hidden = !fotos.length;
  ev.innerHTML = fotos.map((src, i) => `<figure style="--r:${(Math.random() * 16 - 8).toFixed(1)}deg;--d:${(i * .06).toFixed(2)}s;z-index:${1 + Math.floor(Math.random() * 9)}">${medio(src, t.nombre, true)}</figure>`).join('');
  requestAnimationFrame(() => {
    const c = $('#finalCara').getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    ev.querySelectorAll('figure').forEach(f => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--dx', (cx - r.left - r.width / 2).toFixed(0) + 'px');
      f.style.setProperty('--dy', (cy - r.top - r.height / 2).toFixed(0) + 'px');
      f.classList.add('boom');
    });
  });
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
