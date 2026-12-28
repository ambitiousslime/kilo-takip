// Dokunma hissi: kısa sesler, titreşim ve düğmenin basılı görünmesi. Ses dosyası yok, hepsi burada üretilir.
let ac, cikis, ayar = { ses: true, titresim: true };
export function hisAyari(y) { ayar = { ses: y?.ses !== false, titresim: y?.titresim !== false }; }
export const titresimVar = () => 'vibrate' in navigator && matchMedia('(pointer:coarse)').matches; // iPhone'da web uygulamalarına kapalı

function ton(c, o, { t, f, f2 = f, sure, guc, tur = 'sine', atak = 0.004 }) {
  const s = c.createOscillator(), g = c.createGain(); s.type = tur;
  s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f2, t + sure);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(guc, t + atak); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  s.connect(g).connect(o); s.start(t); s.stop(t + sure + 0.02);
}
let gurultu;
function gurultuAl(c) {
  if (gurultu?.sampleRate !== c.sampleRate) { gurultu = c.createBuffer(1, c.sampleRate / 2, c.sampleRate); const v = gurultu.getChannelData(0); for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1; }
  return gurultu;
}
function hisirti(c, o, { t, f, f2 = f, q = 1, sure, guc, tur = 'bandpass', atak = 0.006 }) {
  const s = c.createBufferSource(), z = c.createBiquadFilter(), g = c.createGain(); s.buffer = gurultuAl(c); z.type = tur; z.Q.value = q;
  z.frequency.setValueAtTime(f, t); z.frequency.exponentialRampToValueAtTime(f2, t + sure);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(guc, t + atak); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  s.connect(z).connect(g).connect(o); s.start(t, Math.random() * 0.2); s.stop(t + sure + 0.02);
}
// Köpek havlaması: hafif pürüzlü gırtlak sesi ve nefes, açılıp kapanan ağız rezonansından geçer
function havla(c, o, t) {
  const kat = 0.85, sure = 0.17, s = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), n = c.createBufferSource(), ng = c.createGain(), g = c.createGain();
  s.type = 'sawtooth'; m.frequency.value = 70; mg.gain.value = 60 * kat; m.connect(mg).connect(s.frequency);
  s.frequency.setValueAtTime(260 * kat, t); s.frequency.exponentialRampToValueAtTime(520 * kat, t + 0.04); s.frequency.exponentialRampToValueAtTime(170 * kat, t + sure);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.012); g.gain.setValueAtTime(0.7, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  n.buffer = gurultuAl(c); ng.gain.value = 0.5; n.connect(ng);
  for (const [f, q, k] of [[800, 3, 0.9], [1680, 5, 0.45], [2880, 6, 0.14]]) {
    const z = c.createBiquadFilter(), a = c.createGain(); z.type = 'bandpass'; z.Q.value = q; a.gain.value = k;
    z.frequency.setValueAtTime(f * 0.7, t); z.frequency.exponentialRampToValueAtTime(f, t + 0.04); z.frequency.exponentialRampToValueAtTime(f * 0.6, t + sure);
    s.connect(z); ng.connect(z); z.connect(a).connect(g);
  }
  g.connect(o); for (const x of [s, m, n]) { x.start(t); x.stop(t + sure + 0.02); }
}
// Çizgi film lokması: seyrekleşen çıtırtı ve "nyam" diye açılıp kapanan ağız
function lokma(c, o, t, kat) {
  const L = Math.floor(c.sampleRate * 0.1), b = c.createBuffer(1, L, c.sampleRate), v = b.getChannelData(0);
  for (let i = 0; i < L; i++) { const k = 1 - i / L; if (Math.random() < 0.012 * k * k) { const a = (Math.random() * 2 - 1) * k; for (let j = 0; j < 60 && i + j < L; j++) v[i + j] += a * (Math.random() * 2 - 1) * Math.exp(-j / 14); } }
  const n = c.createBufferSource(), nz = c.createBiquadFilter(), ng = c.createGain(); n.buffer = b; nz.type = 'bandpass'; nz.frequency.value = 1900; nz.Q.value = 0.6; ng.gain.value = 0.8; n.connect(nz).connect(ng).connect(o); n.start(t);
  const s = c.createOscillator(), z = c.createBiquadFilter(), g = c.createGain(); s.type = 'sawtooth'; z.type = 'lowpass'; z.Q.value = 5;
  s.frequency.setValueAtTime(210 * kat, t); s.frequency.linearRampToValueAtTime(250 * kat, t + 0.06); s.frequency.linearRampToValueAtTime(180 * kat, t + 0.17);
  z.frequency.setValueAtTime(300, t); z.frequency.exponentialRampToValueAtTime(1300, t + 0.07); z.frequency.exponentialRampToValueAtTime(280, t + 0.17);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.03); g.gain.setValueAtTime(0.25, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  s.connect(z).connect(g).connect(o); s.start(t); s.stop(t + 0.2);
}
export const SESLER = {
  tik(c, o, t) { ton(c, o, { t, f: 720, f2: 430, sure: 0.07, guc: 0.25 }); hisirti(c, o, { t, f: 2600, f2: 1600, q: 0.8, sure: 0.018, guc: 0.07 }); },
  gecis(c, o, t) { hisirti(c, o, { t, f: 500, f2: 1900, q: 1.1, sure: 0.2, guc: 0.3, atak: 0.07 }); },
  su(c, o, t) { [[0, 300, 640], [0.12, 260, 560], [0.25, 340, 760]].forEach(([g, a, b]) => { ton(c, o, { t: t + g, f: a, f2: b, sure: 0.085, guc: 0.34, atak: 0.012 }); hisirti(c, o, { t: t + g, f: 900, f2: 1500, q: 3, sure: 0.05, guc: 0.04 }); }); },
  ham(c, o, t) { [0, 0.24, 0.48].forEach((g, i) => lokma(c, o, t + g, 1.3 - i * 0.05)); },
  hav(c, o, t) { havla(c, o, t); havla(c, o, t + 0.28); },
  seri(c, o, t) { [[0, 659], [0.09, 988]].forEach(([g, f]) => { ton(c, o, { t: t + g, f, sure: 0.28, guc: 0.2, tur: 'triangle' }); ton(c, o, { t: t + g, f: f * 2, sure: 0.18, guc: 0.06 }); }); },
  odul(c, o, t) { [[0, 523], [0.08, 659], [0.16, 784], [0.25, 1047]].forEach(([g, f], i) => { const s = i === 3 ? 0.5 : 0.26; ton(c, o, { t: t + g, f, sure: s, guc: 0.2, tur: 'triangle' }); ton(c, o, { t: t + g, f: f * 2, sure: s * 0.7, guc: 0.06 }); }); ton(c, o, { t: t + 0.33, f: 2093, sure: 0.3, guc: 0.04 }); },
  geri(c, o, t) { ton(c, o, { t, f: 460, f2: 250, sure: 0.12, guc: 0.25 }); },
};
export function cal(ad, gecikme = 0) {
  if (!ayar.ses || !SESLER[ad]) return;
  try {
    if (!ac) {
      // Arkada çalan müziği durdurmasın
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      ac = new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }); cikis = ac.createGain(); cikis.gain.value = 0.55; cikis.connect(ac.destination);
    }
    if (ac.state !== 'running') ac.resume();
    SESLER[ad](ac, cikis, ac.currentTime + 0.005 + gecikme);
  } catch (e) { console.error(e); } // ses çalmazsa uygulama çalışmaya devam eder
}
export function titret(desen) { if (ayar.titresim && titresimVar()) navigator.vibrate(desen); }

const BASILAN = 'button,a,summary,input[type=radio]';
export function hisKur() {
  let b = null, zaman = 0;
  const birak = (hemen) => { const x = b; b = null; if (x) setTimeout(() => x.classList.remove('basili'), hemen === true ? 0 : Math.max(0, 90 - (performance.now() - zaman))); };
  document.addEventListener('pointerdown', (e) => { birak(true); const x = e.target.closest?.(BASILAN); if (!x || x.disabled) return; b = x; zaman = performance.now(); x.classList.add('basili'); }, { passive: true });
  for (const o of ['pointerup', 'pointercancel']) document.addEventListener(o, birak, { passive: true });
  document.addEventListener('touchstart', () => {}, { passive: true }); // Safari :active'i ancak böyle uygular
  document.addEventListener('click', (e) => { const x = e.target.closest?.(BASILAN); if (!x || x.disabled || x.dataset.ses === 'yok') return; cal(x.dataset.ses ?? 'tik'); titret(8); }, true);
  return { birak: () => birak(true) };
}
