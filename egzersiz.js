// Egzersiz ve harcama sayfalarının çubuk grafiği
import { el, svg, tr } from './arac.js?v=e78d71de7e';

const tarih = (gun, secenek) => new Date(`${gun}T00:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'UTC', ...secenek });
export function donemAdi(tur, { bas, bit }) {
  if (tur === 'ay') return tarih(bas, { month: 'long', year: 'numeric' });
  if (tur === '6ay') return `${tarih(bas, { month: 'long' })} – ${tarih(bit, { month: 'long', year: 'numeric' })}`;
  return `${tarih(bas, { day: 'numeric', month: 'short' })} – ${tarih(bit, { day: 'numeric', month: 'short' })}`;
}
const adimSec = (enCok) => [5, 10, 20, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000].find((s) => enCok / s <= 4) ?? 50000;

// veri: [{ bas, bit, adet, ... }], olcu: çubuğun boyunu veren alan, bosTepe: veri yokken eksenin boyu, yaz(v): dokununca çıkan yazı
export function cubukGrafik({ tur, veri, olcu, bugun, birim, bosTepe, yaz, bos }) {
  const G = 350, Y = 200, sol = 40, sag = 4, ust = 22, alt = 26;
  const enCok = Math.max(...veri.map((v) => v[olcu])), adim = adimSec(enCok || bosTepe), tepe = Math.max(adim * 2, Math.ceil(enCok / adim) * adim);
  const dilim = (G - sol - sag) / veri.length, en = Math.min(24, Math.max(4, dilim * 0.62)), Yk = (d) => Y - alt - (d / tepe) * (Y - ust - alt), X = (i) => sol + dilim * (i + 0.5);
  const toplam = veri.reduce((t, v) => t + v[olcu], 0);
  const s = svg('svg', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': `Çubuk grafik, toplam ${tr(toplam)} ${birim}. Ayrıntılar aşağıdaki listede.` });
  for (let d = 0; d <= tepe; d += adim) s.append(svg('line', { class: d ? 'izgara' : 'taban', x1: sol, x2: G - sag, y1: Yk(d), y2: Yk(d) }), svg('text', { x: sol - 8, y: Yk(d) + 4, 'text-anchor': 'end' }, tr(d)));
  veri.forEach((v, i) => {
    const e = tur === 'hafta' ? tarih(v.bas, { weekday: 'short' }) : tur === '6ay' ? tarih(v.bas, { month: 'short' }) : i % 7 === 0 ? String(i + 1) : '';
    if (e) s.append(svg('text', { class: v.bas <= bugun && bugun <= v.bit ? 'bugun' : '', x: X(i), y: Y - 7, 'text-anchor': 'middle' }, e));
    if (!v[olcu]) return;
    const y = Yk(v[olcu]), h = Y - alt - y, r = Math.min(4, h, en / 2), x = X(i) - en / 2;
    s.append(svg('path', { class: 'cubuk-e', 'data-i': i, d: `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + en - r}Q${x + en} ${y} ${x + en} ${y + r}V${y + h}Z` }));
  });
  if (enCok) { const i = veri.findIndex((v) => v[olcu] === enCok); s.append(svg('text', { class: 'deger-e', x: Math.min(G - 18, Math.max(sol + 14, X(i))), y: Yk(enCok) - 7, 'text-anchor': 'middle' }, tr(enCok))); }
  const ipucu = el('div', { class: 'ipucu', hidden: true });
  const goster = (ev) => {
    const r = s.getBoundingClientRect(); let i = Math.min(veri.length - 1, Math.max(0, Math.floor((((ev.clientX - r.left) / r.width) * G - sol) / dilim)));
    // İnce çubuklarda hemen yandaki güne dokunuş da sayılsın
    if (!veri[i].adet && veri.length > 7) i = [i - 1, i + 1].find((k) => veri[k]?.adet) ?? i;
    const v = veri[i];
    s.querySelectorAll('.cubuk-e').forEach((c) => c.classList.toggle('soluk', Boolean(v.adet) && Number(c.dataset.i) !== i));
    ipucu.textContent = `${tur === '6ay' ? tarih(v.bas, { month: 'long' }) : tarih(v.bas, { day: 'numeric', month: 'short' })}: ${v.adet ? yaz(v) : bos}`; ipucu.hidden = false;
    ipucu.style.left = `${Math.max(0, Math.min(r.width - ipucu.offsetWidth, (X(i) / G) * r.width - ipucu.offsetWidth / 2))}px`;
  };
  const gizle = () => { ipucu.hidden = true; s.querySelectorAll('.soluk').forEach((c) => c.classList.remove('soluk')); };
  return el('div', { class: 'grafik', onpointerdown: goster, onpointermove: goster, onpointerleave: gizle }, s, ipucu);
}
