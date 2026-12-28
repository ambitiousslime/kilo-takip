// Seri kartı, seri sayfasının parçaları, haftalık özet ve kutlama penceresi
import * as H from './hesap.js?v=d6cc1f7e76';
import { el, svg, resim, tr } from './arac.js?v=d6cc1f7e76';
import { kopekBasi } from './dolap.js?v=d6cc1f7e76';

const tarih = (gun, secenek) => new Date(`${gun}T00:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'UTC', ...secenek });
const HAFTA = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

/* ---------- Bugün sayfasındaki kart ---------- */
export function seriSozu({ s, bugunku, bugun, ust }) {
  const dun = H.gunKaydir(bugun, -1), geriGelir = s.kirilan?.gun === dun && s.kirilan.seri >= 2 && s.seri <= 1;
  if (bugunku?.yazildi) {
    if (geriGelir) return `Dünü de tamamlarsan ${s.kirilan.seri} günlük serin geri gelir.`;
    return bugunku.tam ? 'Tam gün! Kalorin hedefte.' : bugunku.oran > ust ? 'Bugün sayıldı. Kalori hedefini geçtin, seri bozulmaz.' : 'Bugün sayıldı. Kalorin de tutarsa tam gün olur.';
  }
  if (geriGelir) return `Dünü tamamlarsan ${s.kirilan.seri} günlük serin geri gelir.`;
  const kalan = bugunku?.say === 1 ? 'Bir öğün daha yaz' : 'Bugün iki öğün yaz';
  if (s.kurtarilan.at(-1) === dun) return `Yedek kemik dünü kurtardı. ${kalan}, sürsün.`;
  if (s.seri) return `${kalan}, seri sürsün.`;
  return s.enUzun ? `${kalan}, yeni serin başlasın. En uzunun ${s.enUzun} gün.` : `${kalan}, ilk alevin yansın.`;
}
export function haftaNoktalari({ gunler, s, bugun }) {
  const bas = H.haftaBasi(bugun);
  return el('span', { class: 'noktalar', 'aria-hidden': 'true' }, HAFTA.map((ad, i) => {
    const g = H.gunKaydir(bas, i), x = gunler[g], hal = x?.tam ? 'i-altin' : x?.yazildi ? 'i-ates' : s.kurtarilan.includes(g) ? 'i-kemik' : null;
    return el('span', { class: g === bugun ? 'simdi' : '' }, el('i', { class: hal ? 'dolu' : g > bugun ? 'gelecek' : '' }, hal && resim(hal)), ad);
  }));
}
export function seriKarti(v) {
  const { s, bugunku } = v;
  return [el('span', { class: 'seri-ust' }, resim(bugunku?.tam ? 'i-altin' : 'i-ates', bugunku?.yazildi ? 'alev' : 'alev sonuk'),
    el('span', {}, el('b', {}, s.seri ? `${tr(s.seri)} günlük seri` : 'Serini başlat'), el('small', {}, seriSozu(v))),
    s.kemik ? el('span', { class: 'kemikler', 'aria-label': `${s.kemik} yedek kemik` }, Array.from({ length: s.kemik }, () => resim('i-kemik'))) : ''), haftaNoktalari(v)];
}

/* ---------- Seri sayfası ---------- */
export function seriUst(v) {
  const { s, bugunku } = v, kalan = H.KEMIK_GUNU - s.birikim;
  return el('div', { class: 'kutu seri-buyuk' }, resim(bugunku?.tam ? 'i-altin' : 'i-ates', bugunku?.yazildi ? '' : 'sonuk'),
    el('p', { class: 'buyuk' }, tr(s.seri), el('small', {}, ' gün üst üste')), el('p', {}, seriSozu(v)),
    el('div', { class: 'uclu' }, [[s.enUzun, 'en uzun seri'], [s.tam, 'tam gün'], [s.kemik, 'yedek kemik']].map(([n, m]) => el('div', {}, el('b', {}, tr(n)), el('small', {}, m)))),
    el('p', { class: 'ikincil' }, s.kemik >= H.EN_COK_KEMIK ? 'Yedek kemiklerin dolu. Yazmayı unuttuğun günü kendiliğinden kurtarırlar.' : `${kalan} gün daha yazınca bir yedek kemik kazanırsın. Unuttuğun günü o kurtarır.`));
}

export function haftaGrafigi({ ozet, bugun }) {
  const G = 350, Y = 196, sol = 42, sag = 4, ust = 26, alt = 26, g = ozet.gunler, enCok = Math.max(...g.map((x) => Math.max(x.kcal, x.hedef * 1.12)));
  const adim = enCok > 4000 ? 2000 : 1000, tepe = Math.max(enCok, adim * 2), dilim = (G - sol - sag) / 7, en = 24, Yk = (d) => Y - alt - (d / tepe) * (Y - ust - alt), X = (i) => sol + dilim * (i + 0.5);
  const s = svg('svg', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': `Haftanın kalorileri. ${g.filter((x) => x.kcal).map((x) => `${tarih(x.gun, { weekday: 'long' })} ${tr(x.kcal)}${x.tam ? ', tam gün' : ''}`).join('; ') || 'Kayıt yok'}.` });
  g.forEach((x, i) => s.append(svg('rect', { class: 'hedef-bandi', x: sol + dilim * i, width: dilim + 0.5, y: Yk(x.hedef * H.TAM_UST), height: Yk(x.hedef * H.TAM_ALT) - Yk(x.hedef * H.TAM_UST) })));
  for (let d = 0; d <= tepe; d += adim) s.append(svg('line', { class: d ? 'izgara' : 'taban', x1: sol, x2: G - sag, y1: Yk(d), y2: Yk(d) }), svg('text', { x: sol - 8, y: Yk(d) + 4, 'text-anchor': 'end' }, tr(d)));
  g.forEach((x, i) => {
    s.append(svg('text', { class: x.gun === bugun ? 'bugun' : '', x: X(i), y: Y - 7, 'text-anchor': 'middle' }, HAFTA[i]));
    if (x.kcal) {
      const y = Yk(x.kcal), h = Y - alt - y, r = Math.min(4, h), k = X(i) - en / 2;
      s.append(svg('path', { class: `cubuk-h${x.tam ? ' tam' : ''}${x.bitti ? '' : ' yarim'}`, 'data-i': i, d: `M${k} ${y + h}V${y + r}Q${k} ${y} ${k + r} ${y}H${k + en - r}Q${k + en} ${y} ${k + en} ${y + r}V${y + h}Z` }));
      if (x.tam) s.append(svg('image', { href: 'gorsel/i-altin.webp', x: X(i) - 9, y: y - 23, width: 18, height: 21 }));
    } else if (x.kemik) s.append(svg('image', { href: 'gorsel/i-kemik.webp', x: X(i) - 11, y: Y - alt - 24, width: 22, height: 20 }));
  });
  const ipucu = el('div', { class: 'ipucu', hidden: true });
  const goster = (ev) => {
    const r = s.getBoundingClientRect(), i = Math.min(6, Math.max(0, Math.floor((((ev.clientX - r.left) / r.width) * G - sol) / dilim))), x = g[i];
    ipucu.textContent = `${tarih(x.gun, { day: 'numeric', month: 'short' })}: ${x.kcal ? `${tr(x.kcal)} kalori, hedef ${tr(x.hedef)}` : x.kemik ? 'yedek kemik kurtardı' : 'kayıt yok'}`; ipucu.hidden = false;
    ipucu.style.left = `${Math.max(0, Math.min(r.width - ipucu.offsetWidth, (X(i) / G) * r.width - ipucu.offsetWidth / 2))}px`;
  };
  return el('div', { class: 'grafik', onpointerdown: goster, onpointermove: goster, onpointerleave: () => { ipucu.hidden = true; } }, s, ipucu);
}
export const KARAR = {
  az: (o) => (o.sayilan ? 'Haftayı değerlendirmem için en az 3 tamamlanmış gün gerekiyor.' : 'Bu haftada tamamlanmış gün yok.'),
  yolunda: (o) => (o.asan ? 'Haftan yolunda. Fazla yediğin gün ortalamanı bozmadı.' : 'Haftan yolunda, ortalaman hedefte.'),
  fazla: (o) => `Günde ortalama ${tr(Math.round((o.ort - o.hedefOrt) / 10) * 10)} kalori fazla yedin. Tek bir öğünü küçültmek bile farkı kapatabilir.`,
  eksik: (o) => `Günde ortalama ${tr(Math.round((o.hedefOrt - o.ort) / 10) * 10)} kalori eksik kaldı. Yazmadığın bir şey yoksa biraz daha ye, hedefin zaten kilona göre hesaplandı.`,
};
function iyiGun(x) {
  const f = Math.round((x.kcal - x.hedef) / 10) * 10, ad = tarih(x.gun, { weekday: 'long' });
  return `${ad}, ${f ? `${tr(Math.abs(f))} kalori ${f > 0 ? 'fazla' : 'eksik'}` : 'tam hedefte'}`;
}
export function haftaKutusu({ ozet: o, bugun, kaydir, kayma, ad }) {
  const satir = (a, b) => el('div', { class: 'ayar-satir' }, el('span', {}, a), el('b', {}, b)), h = o.hedefOrt, k = o.kilo && o.kilo.son - o.kilo.once;
  return el('div', { class: 'kutu' }, el('div', { class: 'donem', style: 'margin-top:-8px' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Önceki hafta', onclick: () => kaydir(-1) }, '‹'), el('b', {}, ad), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sonraki hafta', disabled: kayma >= 0, onclick: () => kaydir(1) }, '›')),
    el('p', { class: 'karar' }, KARAR[o.karar](o)), haftaGrafigi({ ozet: o, bugun }),
    el('div', { class: 'anahtar' }, el('span', {}, el('i', { class: 'i-bandi' }), `Hedef aralığı ${tr(Math.round((h * H.TAM_ALT) / 10) * 10)}–${tr(Math.round((h * H.TAM_UST) / 10) * 10)}`), el('span', {}, resim('i-altin'), 'Tam gün')),
    el('div', { class: 'ozet-satirlar' }, satir('Ortalama kalori', o.sayilan ? tr(Math.round(o.ort)) : '–'), satir('Tam gün', `${o.tamSay} / 7`), satir('En iyi gün', o.enIyi ? iyiGun(o.enIyi) : '–'),
      satir('Kilo gidişi', o.kilo ? (Math.abs(k) < 0.05 ? 'Aynı kaldı' : `${tr(Math.abs(k), 1)} kg ${k < 0 ? 'azaldı' : 'arttı'}`) : 'İki hafta tartılınca görünür')));
}

const kosul = (o) => (o.tur === 'seri' ? `${o.esik} gün üst üste` : o.esik === 1 ? 'İlk tam gün' : `${o.esik} tam gün`);
export const kosulCumlesi = (o, s) => (o.tur === 'seri' ? `${o.ad}: ${o.esik} gün üst üste yazınca açılır, ${o.esik - s.seri} gün kaldı.` : `${o.ad}: ${o.esik === 1 ? 'kalorini ilk tutturduğun gün' : `${o.esik} tam günde`} açılır${o.esik === 1 ? '' : `, ${o.esik - s.tam} gün kaldı`}.`);
export function dolapKutusu({ s, alinan, taki, sec }) {
  return el('div', { class: 'kutu dolap' }, kopekBasi(taki),
    el('div', { class: 'dolap-raf' }, H.ODULLER.map((o) => {
      const var_ = Object.hasOwn(alinan, o.id);
      return el('button', { type: 'button', class: var_ ? '' : 'kilitli', 'aria-pressed': var_ ? String(taki?.[o.yer] === o.id) : null, 'aria-label': var_ ? o.ad : `${o.ad}, kilitli`, onclick: () => sec(o, var_) }, resim(o.id === 'gozluk' ? 'i-gozluk' : `t-${o.id}`), el('b', {}, o.ad), el('small', {}, var_ ? (taki?.[o.yer] === o.id ? 'Takılı' : 'Tak') : kosul(o)));
    })));
}
export function tasKutusu({ taslar, alinan }) {
  return el('div', { class: 'kutu taslar' }, taslar.map((t) => { const v = alinan[t.id]; return el('div', { class: v ? '' : 'kilitli' }, resim('i-rozet'), el('b', {}, t.hedef ? 'Hedef' : `${t.kg} kg`), el('small', {}, v ? tarih(v, { day: 'numeric', month: 'short' }) : t.hedef ? `${tr(t.kg, 1)} kg` : '')); }));
}
export function seriBilgi() {
  return el('details', { class: 'kutu kaynak', style: 'margin-top:14px' }, el('summary', {}, 'Seri nasıl işliyor?'),
    el('p', {}, 'En az iki farklı öğün yazdığın gün sayılır. Unuttuğun günü Bugün sayfasındaki oklarla sonradan da yazabilirsin.'),
    el('p', {}, 'Seriyi kaloriye bağlamadım, çünkü tek bir kaçamak bütün emeğini silmesin. Bir araştırmada kilo kaybıyla en ilişkili kayıt ölçüsü de en az iki öğün yazılan gün sayısıydı.'),
    el('p', {}, 'Tam gün, kalorin hedefinin yüzde 92 ile 105\'i arasındaysa sayılır. Çok az yemek tam gün değildir. 600 kaloriden fazla yaktığın günlerde üst sınır yüzde 115 olur.'),
    el('p', {}, 'Her 7 günde bir yedek kemik kazanırsın, en çok 2 tane birikir. Kazandığın takılar seri bozulsa da sende kalır.'));
}

/* ---------- Kutlama ---------- */
const RENK = ['#E94B35', '#2A86DB', '#FFFFFF', '#1F8A57', '#5B45B0'];
export function konfeti() {
  return el('div', { class: 'konfeti', 'aria-hidden': 'true' }, Array.from({ length: 26 }, (_, i) => el('i', { style: `left:${(i * 37) % 100}%;background:${RENK[i % RENK.length]};animation-delay:${((i * 53) % 90) / 100}s;animation-duration:${1.8 + ((i * 29) % 12) / 10}s;width:${7 + (i % 4) * 2}px;height:${11 + (i % 3) * 4}px` })));
}
export function kutla(k, { gorsel, baslik, metin, dugme, ikinci, tamam }) {
  k.replaceChildren(konfeti(), gorsel, el('h2', { tabindex: '-1', autofocus: true }, baslik), el('p', {}, metin), el('button', { type: 'button', class: 'ana', onclick: () => k.close('evet') }, dugme), ikinci ? el('button', { type: 'button', class: 'sade', onclick: () => k.close('') }, ikinci) : '');
  k.returnValue = ''; k.onclose = () => tamam(k.returnValue === 'evet'); k.showModal();
}
