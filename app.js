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
const TITULARES = [
  'La ruleta niega estar arreglada', 'Vlad pide que el presupuesto sea en rublos', 'Expertos recomiendan no regalar medias otra vez',
  'Se agotan los chocolates de último momento en todo el país', 'Toro jura que no sabe nada', 'La raspadita, investigada por mentir',
  'Récord: alguien compró el regalo con más de 2 horas de anticipación', 'Encuesta: el 100% de los participantes cree que le va a tocar el peor',
];
$('#ticker').innerHTML = [...TITULARES, ...TITULARES].map(t => `<span>ÚLTIMO MOMENTO: ${esc(t)}</span>`).join('');

const POS = [[2,4],[36,0],[68,6],[0,38],[35,34],[70,38],[4,70],[38,68],[69,70]];
$('#heroCaras').innerHTML = GENTE.map((p, i) =>
  cara(p).replace('class="cara ', `style="left:${POS[i][0]}%;top:${POS[i][1]}%;--r:${(i % 3 - 1) * 8}deg;--r2:${(i % 2 ? -1 : 1) * 7}deg;animation-delay:${-i * 0.6}s" class="cara `)
    .replace(/style="--c:([^"]+)"/, 'data-c="$1"')
).join('');
document.querySelectorAll('#heroCaras .cara').forEach(c => c.style.setProperty('--c', c.dataset.c));

const nada = t => `<span class="vacio">${t}</span>`;
$('#fichas').innerHTML = GENTE.map((p, i) => `
  <article class="ficha" style="--r:${[-2, 1.5, -1, 2, -1.5, 1, -2.5, 2, -1][i]}deg">
    ${cara(p)}
    <h3>${esc(p.nombre)}</h3>
    ${p.apodo ? `<p class="apodo">alias "${esc(p.apodo)}"</p>` : ''}
    <p>${p.frase ? '“' + esc(p.frase) + '”' : nada('Frase célebre: próximamente')}</p>
  </article>`).join('');

$('#datos').innerHTML = [['Presupuesto', EVENTO.presupuesto], ['Fecha', EVENTO.fecha], ['Lugar', EVENTO.lugar]]
  .map(([k, v]) => `<div class="dato"><small>${k}</small><strong>${esc(v)}</strong></div>`).join('');

$('#estado').textContent = window.SORTEO
  ? 'El sorteo ya se hizo. Entrá con tu contraseña.'
  : 'Todavía no se sorteó: primero cada uno crea su contraseña.';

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

/* ---------- registro ---------- */
let regId = null;
selector($('#elegirReg'), id => { regId = id; $('#errReg').textContent = ''; });
$('#fReg').addEventListener('submit', async e => {
  e.preventDefault();
  const p1 = $('#pass1').value, p2 = $('#pass2').value, err = $('#errReg');
  if (!regId) return err.textContent = 'Primero elegí quién sos.';
  if (p1.length < 4) return err.textContent = 'Mínimo 4 letras. Dale, un poquito de esfuerzo.';
  if (p1 !== p2) return err.textContent = 'Las dos contraseñas no coinciden.';
  err.textContent = 'Generando…';
  const k = await clavesDesde(regId, p1);
  const codigo = `${PREFIJO}:${regId}:${b64.enc(k.publicKey)}`;
  err.textContent = '';
  $('#fReg').hidden = true; $('#elegirReg').hidden = true;
  $('#regNombre').textContent = POR_ID[regId].nombre;
  $('#regCodigo').textContent = codigo;
  $('#regWa').href = 'https://wa.me/?text=' + encodeURIComponent(`Toro, este es mi código para el amigo invisible (no es mi contraseña): ${codigo}`);
  $('#regListo').hidden = false;
});
$('#regCopiar').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText($('#regCodigo').textContent); e.currentTarget.textContent = 'Copiado'; }
  catch { e.currentTarget.textContent = 'Copialo a mano'; }
});

/* ---------- login ---------- */
let yo = null, toca = null, loginId = null;
selector($('#elegirLogin'), id => { loginId = id; $('#errLogin').textContent = ''; });
$('#fLogin').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#errLogin'), btn = $('#btnLogin');
  if (!loginId) return err.textContent = 'Elegí quién sos.';
  if (!window.SORTEO) return err.textContent = 'Todavía no se hizo el sorteo. Falta que todos manden su código a Toro.';
  btn.disabled = true; err.textContent = 'Verificando que seas vos…';
  const k = await clavesDesde(loginId, $('#passL').value);
  const r = abrir(k.secretKey, window.SORTEO.sobres[loginId] || '');
  btn.disabled = false;
  if (!r || !POR_ID[r]) return err.textContent = 'Contraseña incorrecta. ¿Seguro que sos ' + POR_ID[loginId].nombre + '?';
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
    [7, 'Despertando a la ruleta…'],
    [18, `Revisando el historial de regalos de ${me}… preocupante`],
    [33, `Descartando a ${a.nombre} por motivos legales…`],
    [49, 'Sobornando a la raspadita…'],
    [66, 'Calculando cuánto vas a gastar en serio (menos que el presupuesto)…'],
    [11, 'Uy. Se borró todo. Recalculando…'],
    [57, `Consultando con la mamá de ${b.nombre}…`],
    [99, 'Casi…'],
    [99, 'Casi…'],
    [99, '99% hace un rato largo, ya sé'],
    [100, 'Listo. Que empiece el show.'],
  ];
  $('#cargaTit').textContent = `Preparando el sorteo de ${me}`;
  $('#cargaCaras').innerHTML = GENTE.map((p, i) => cara(p).replace('class="cara ', `style="animation-delay:${i * .12}s" class="cara `)).join('');
  for (const [pct, msg] of pasos) {
    if (!vivo() || saltar.carga) break;
    $('#barra').style.width = pct + '%'; $('#barraPct').textContent = pct + '%'; $('#cargaMsg').textContent = msg;
    pct < 20 && msg.startsWith('Uy') ? bocina() : beep(500 + pct * 6, 0.06, 'triangle');
    await espera(msg.startsWith('99%') ? 1500 : 1000);
  }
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
    bocina(); await globo(`¿¿¿Te tocó ${POR_ID[yo].nombre}??? ¿Vos mismo?`, 1900);
    await globo('Perdón, me mareé.', 1300);
    await girar(adelante(toca, 0), 2600, suave);
  },
  async () => { // indecisa: va, vuelve, va
    const x = azar(otros(yo, toca));
    await girar(adelante(x.id, 4), 4500);
    await globo(`${x.nombre}… mmm…`, 1300);
    const y = azar(otros(yo, toca, x.id));
    await girar(adelante(y.id, 0), 1200, suave);
    await globo('No, esperá.', 1100);
    await girar(atras(toca), 1700, suave);
  },
  async () => { // fiaca
    await girar(R + 520, 1700);
    await globo('Uf. Me da fiaca girar.', 1800);
    await girar(R + 40, 1400, suave);
    await globo('Bueno, va.', 900);
    await girar(adelante(toca, 4), 3800);
  },
];
let dramaPrev = -1;
async function ruleta(vivo) {
  etapa('ruleta'); armarRuleta();
  $('#btnGirar').hidden = false; $('#btnRuletaSig').hidden = true; $('#globo').hidden = true;
  await new Promise(r => $('#btnGirar').onclick = r);
  if (!vivo()) return;
  $('#btnGirar').hidden = true;
  let d; do d = Math.floor(Math.random() * DRAMAS.length); while (d === dramaPrev); dramaPrev = d;
  await DRAMAS[d]();
  if (!vivo()) return;
  fanfarria(); await globo(`¡${POR_ID[toca].nombre}!`, 1500);
  $('#m1').textContent = POR_ID[toca].nombre;
  $('#btnRuletaSig').hidden = false;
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
  $('#raspMsg').innerHTML = `La ruleta dijo <b>${esc(POR_ID[toca].nombre)}</b>. La raspadita dice <b>${esc(falso.nombre)}</b>. Empate 1 a 1.`;
  $('#raspMsg').hidden = false; $('#btnRaspSig').hidden = false;
  await new Promise(r => $('#btnRaspSig').onclick = r);
}

/* 4. noticiero desempata */
async function noticiero(vivo) {
  etapa('noti'); saltar.noti = false;
  const t = POR_ID[toca], me = POR_ID[yo];
  const n = $('#e-noti'); n.classList.remove('on'); $('#notiSello').classList.remove('on');
  $('#notiFoto').innerHTML = cara(t); $('#zocalo').textContent = '';
  const tit = [`Investigan a la raspadita por decir ${azar(otros(yo, toca)).nombre}`, `${me.nombre} ya está pensando qué regalar (mentira)`, 'La ruleta pide disculpas por marearse', 'Se recomienda no abrir el regalo antes de tiempo'];
  $('#notiTicker').textContent = [...tit, ...tit].join('   ·   ');
  await espera(150); n.classList.add('on'); bocina();
  const txt = `URGENTE: A ${me.nombre.toUpperCase()} LE TOCÓ ${t.nombre.toUpperCase()}. LA RULETA TENÍA RAZÓN. LA RASPADITA, DETENIDA POR MENTIROSA.`;
  for (let i = 0; i <= txt.length; i++) {
    if (!vivo() || saltar.noti) break;
    $('#zocalo').textContent = txt.slice(0, i); if (i % 3 === 0) beep(900, 0.015, 'square', 0.025);
    if (i === 40) { $('#notiSello').classList.add('on'); bocina(); }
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
    <p><b>Le gusta:</b> ${t.leGusta ? esc(t.leGusta) : nada('todavía no se cargó')}</p>
    <p><b>Ni se te ocurra regalarle:</b> ${t.noRegalar ? esc(t.noRegalar) : nada('todavía no se cargó')}</p>
    <p><b>Presupuesto:</b> ${esc(EVENTO.presupuesto)} · <b>Fecha:</b> ${esc(EVENTO.fecha)}</p>`;
  $('#evidencia').innerHTML = (t.galeria || []).map((src, i) =>
    `<img src="${src}" alt="Foto de ${esc(t.nombre)}" loading="lazy" style="--r:${[-4, 3, -2, 5, -3, 2][i % 6]}deg">`).join('');
  $('#evidenciaTit').hidden = !(t.galeria || []).length;
  fanfarria(); confeti();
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
