import * as H from './hesap.js';
import { el, svg, resim, tr } from './arac.js';
import { kurulumAc, SORULAR } from './kurulum.js';

// Başka bir sitenin içine gömülüp kandırma amacıyla kullanılmasın
if (window.top !== window.self) { document.body.replaceChildren(); throw new Error('Kilo Takip başka bir sayfanın içinde açılmaz.'); }

const ANAHTAR = 'kilo-takip-v1';
const $ = (s, k = document) => k.querySelector(s);
const OGUN = { kahvalti: 'Kahvaltı', ogle: 'Öğle', aksam: 'Akşam', ara: 'Ara öğün' };

let d = oku();
let gun = H.gunAnahtari();
let sayfa = 'bugun';

function bosVeri() { return { surum: 1, profil: null, hedefler: [], ogunler: [], su: {}, kilo: {}, yedekGunu: null }; }
function oku() {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return bosVeri();
    const v = JSON.parse(ham);
    if (H.yedekGecerli(v)) return { ...bosVeri(), ...v };
    localStorage.setItem(`${ANAHTAR}-bozuk-${Date.now()}`, ham); // okunamayan kaydı ezme
  } catch (e) { console.error(e); }
  return bosVeri();
}
function yaz() {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); return true; }
  catch (e) { console.error(e); bildir('Kaydedilemedi: telefonun depolama alanı dolu ya da kapalı.'); return false; }
}

let bildirimZ;
function bildir(metin, geri) {
  const b = $('#bildirim'); clearTimeout(bildirimZ);
  b.replaceChildren(el('span', {}, metin), geri ? el('button', { type: 'button', onclick: () => { geri(); b.classList.remove('acik'); } }, 'Geri al') : el('span', { style: 'width:8px' }));
  b.classList.add('acik'); bildirimZ = setTimeout(() => b.classList.remove('acik'), geri ? 6000 : 3500);
}
function onayla(baslik, metin, dugme) {
  return new Promise((tamam) => {
    const k = $('#onay-d');
    k.replaceChildren(el('h2', {}, baslik), el('p', { style: 'margin:8px 0 18px' }, metin),
      el('div', { class: 'iki' }, el('button', { type: 'button', onclick: () => k.close('') }, 'Vazgeç'), el('button', { type: 'button', class: 'ana', onclick: () => k.close('evet') }, dugme)));
    k.returnValue = ''; k.onclose = () => tamam(k.returnValue === 'evet'); k.showModal();
  });
}

const hedefi = (g) => d.hedefler.filter((h) => h.gun <= g).at(-1) ?? d.hedefler[0];
const gununOgunleri = (g) => d.ogunler.filter((o) => o.gun === g).sort((a, b) => a.zaman - b.zaman);
const topla = (l, a) => l.reduce((t, o) => t + (o[a] || 0), 0);
function hedefKoy(yeni) {
  const g = H.gunAnahtari();
  d.hedefler = [...d.hedefler.filter((h) => h.gun !== g), { gun: g, ...yeni }].sort((a, b) => (a.gun < b.gun ? -1 : 1));
}
function gunAdi(g) {
  const fark = H.gunNo(g) - H.gunNo(H.gunAnahtari());
  const t = new Date(H.gunNo(g) * 86400000);
  const y = t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });
  return fark === 0 ? `Bugün, ${t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}` : fark === -1 ? `Dün, ${t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}` : y;
}

/* ---------- Bugün ---------- */
let pozZ;
function pozGoster(ad, sure = 1900) {
  const p = $('#poz'), park = p.parentElement; clearTimeout(pozZ);
  p.src = `gorsel/${ad}.webp`; p.hidden = false; park.classList.add('pozda');
  pozZ = setTimeout(() => { p.hidden = true; park.classList.remove('pozda'); }, sure);
}
function pozKapat() { clearTimeout(pozZ); $('#poz').hidden = true; $('.park').classList.remove('pozda'); }
// Gövdenin uzayacağı pay: iki ucun genişliği ekrana göre ölçülür
function uclariOlc() { const g = $('.u-arka').offsetWidth + $('.u-on').offsetWidth; if (g) $('#uzun').style.setProperty('--uclar', `${g}px`); }
function saatSimdi() { const t = new Date(); return t.getHours() + t.getMinutes() / 60; }
// Köpeğin hâline göre üç parçalı gövde görselini değiştirir
function halKoy(hal) {
  const u = $('#uzun'); if (u.dataset.hal === hal) return; u.dataset.hal = hal;
  $('.u-arka').src = `gorsel/${hal}-arka.webp`; $('.u-on').src = `gorsel/${hal}-on.webp`;
}
const HAL_SOZU = {
  istah: ['Burnuma güzel kokular geliyor, kaseye az kaldı!', 'Karnım guruldamaya başladı. Akşam yemeğinde ne var?'],
  bitkin: ['Uzayacak hâlim kalmadı... Yediğin bir şeyi yazmayı mı unuttun?', 'Bugün kaseye yetişemedim. Az yediysen kendini aç bırakma, olur mu?'],
};
function sozSec() {
  const o = gununOgunleri(gun), h = hedefi(gun), oran = topla(o, 'kcal') / h.kcal, su = d.su[gun] || 0, { ad, isim } = d.profil;
  if (gun !== H.gunAnahtari()) return o.length ? 'Unuttuğun bir şey varsa buraya ekleyebilirsin.' : 'Bu gün boş. Hatırladığını ekleyebilirsin.';
  if (!d.ogunler.length) return `Merhaba${isim ? ` ${isim}` : ''}, ben ${ad}! Sen yedikçe kaseye doğru uzayacağım.`;
  const hal = H.kopekHali(saatSimdi(), oran);
  if (hal === 'bitkin') return HAL_SOZU.bitkin[o.length ? 1 : 0];
  if (hal === 'istah') return HAL_SOZU.istah[oran >= 0.6 ? 0 : 1];
  if (!o.length) return isim ? `${isim}, bugün ne yedin?` : 'Bugün ne yedin?';
  if (oran > 1.03) return 'Bugün hedefi geçtik. Yarın yeniden başlarız.';
  if (oran > 0.92) return 'Kaseye ulaştım! Bugünün hedefi tamam.';
  if (su < h.su / 2 && new Date().getHours() >= 15) return 'Bir bardak su da iyi gider.';
  return oran < 0.35 ? 'Kaseye daha çok yolum var.' : oran < 0.7 ? 'Yarı yoldayım, güzel gidiyoruz.' : 'Kasenin kokusunu alıyorum!';
}
function bugunCiz(soz) {
  const o = gununOgunleri(gun), h = hedefi(gun), yenen = topla(o, 'kcal'), kalan = h.kcal - yenen, su = d.su[gun] || 0, pr = topla(o, 'protein');
  $('#gun-ad').textContent = gunAdi(gun);
  $('#gun-ileri').disabled = gun >= H.gunAnahtari();
  const oran = Math.min(1, yenen / h.kcal);
  halKoy(gun === H.gunAnahtari() && d.ogunler.length ? H.kopekHali(saatSimdi(), oran) : 'normal');
  uclariOlc(); $('#uzun').style.setProperty('--oran', oran.toFixed(3));
  $('#uzun').setAttribute('aria-label', `${d.profil.ad}, günlük hedefin yüzde ${Math.round((yenen / h.kcal) * 100)} kadarına uzandı.`);
  $('#soz').textContent = soz ?? sozSec();
  $('#kalan').textContent = tr(Math.abs(kalan));
  $('#kalan-ad').textContent = kalan >= 0 ? 'kalori kaldı' : 'kalori fazla';
  $('#yenen').textContent = `${tr(h.kcal)} kalorinin ${tr(yenen)} kadarını yedin`;
  $('#protein').textContent = `Protein ${tr(pr)} / ${tr(h.protein)} g`;
  $('#pr-olcek i').style.width = `${Math.min(100, (pr / h.protein) * 100)}%`;
  $('#pr-olcek').setAttribute('aria-valuemax', h.protein); $('#pr-olcek').setAttribute('aria-valuenow', Math.min(pr, h.protein));
  $('#su-yazi').textContent = `${tr(su / 1000, 1)} / ${tr(h.su / 1000, 1)} litre`;
  $('#su-dolgu').style.height = su ? `${Math.min(100, (su / h.su) * 100)}%` : '0';
  $('#su-dolgu').style.visibility = su ? 'visible' : 'hidden';
  $('#su-geri').hidden = !su;
  $('#ogunler').replaceChildren(...(o.length ? o.map((x) => el('button', { type: 'button', class: 'satir', onclick: () => ogunAc(x) }, resim(`i-${x.ogun}`),
    el('span', {}, el('b', {}, x.ad), el('small', { class: 'ikincil' }, OGUN[x.ogun] + (x.protein != null ? `, ${tr(x.protein)} g protein` : ''))),
    el('span', { class: 'deger' }, tr(x.kcal)))) : [el('p', { class: 'bos-yazi' }, 'Henüz öğün yok. İlkini yukarıdan ekle.')]));
}
const suYigini = [];
function suEkle(ml) {
  const once = d.su[gun] || 0, h = hedefi(gun).su;
  d.su[gun] = once + ml; suYigini.push([gun, ml]); if (!yaz()) return;
  const doldu = once < h && d.su[gun] >= h;
  pozGoster(doldu ? 'k-sevinc' : 'k-su', doldu ? 2600 : 1500);
  bugunCiz(doldu ? 'Bugünün suyu tamam!' : 'Ben de içtim, afiyet olsun.');
}
function suGeri() {
  const i = suYigini.findLastIndex(([g]) => g === gun);
  const ml = i >= 0 ? suYigini.splice(i, 1)[0][1] : 200;
  d.su[gun] = Math.max(0, (d.su[gun] || 0) - ml); if (!d.su[gun]) delete d.su[gun];
  pozKapat(); yaz(); bugunCiz();
}

/* ---------- Öğün ekleme ---------- */
function vakit() { const s = new Date().getHours(); return s >= 4 && s < 11 ? 'kahvalti' : s >= 11 && s < 16 ? 'ogle' : s >= 18 && s < 22 ? 'aksam' : 'ara'; }
function sikYenenler() {
  const m = new Map();
  for (const o of d.ogunler) {
    const k = o.ad.toLocaleLowerCase('tr'); const e = m.get(k);
    if (!e) m.set(k, { o, n: 1 }); else { e.n += 1; if (o.zaman > e.o.zaman) e.o = o; }
  }
  return [...m.values()].filter((e) => e.o.ad !== 'Öğün').sort((a, b) => b.n - a.n || b.o.zaman - a.o.zaman).slice(0, 8).map((e) => e.o);
}
const kimlik = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
function ogunKaydet(o, eski) {
  if (eski) d.ogunler = d.ogunler.map((x) => (x.id === eski.id ? { ...eski, ...o } : x));
  else d.ogunler.push({ id: kimlik(), gun, zaman: Date.now(), ...o });
  if (!yaz()) return;
  if (eski) { bugunCiz(); return; }
  const id = d.ogunler.at(-1).id, u = $('#uzun');
  pozKapat(); window.scrollTo({ top: 0, behavior: 'smooth' });
  u.classList.remove('yiyor'); void u.offsetWidth; u.classList.add('yiyor'); setTimeout(() => u.classList.remove('yiyor'), 1500);
  bugunCiz(`${o.ad}, afiyet olsun!`);
  bildir(`${tr(o.kcal)} kalori eklendi`, () => { d.ogunler = d.ogunler.filter((x) => x.id !== id); yaz(); bugunCiz(); });
}
async function kopyala(metin) {
  try { await navigator.clipboard.writeText(metin); return true; } catch {
    const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = metin; ($('dialog[open]') ?? document.body).append(t); t.select();
    const oldu = document.execCommand('copy'); t.remove(); return oldu;
  }
}
function ogunAc(eski) {
  const k = $('#ogun-d'), sik = eski ? [] : sikYenenler();
  const ad = el('input', { type: 'text', name: 'ad', maxlength: 60, autocomplete: 'off', value: eski?.ad ?? '' });
  const kcal = el('input', { type: 'text', name: 'kcal', inputmode: 'numeric', autocomplete: 'off', value: eski ? String(eski.kcal) : '' });
  const protein = el('input', { type: 'text', name: 'protein', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Boş kalabilir', value: eski?.protein ?? '' });
  const hata = el('p', { class: 'hata', role: 'alert' }), bulundu = el('p', { class: 'bulundu', role: 'status' });
  const cevap = el('textarea', { rows: 2, placeholder: 'Cevabı buraya yapıştır', 'aria-label': "Gemini'nin cevabı", oninput: () => {
    if (!cevap.value.trim()) { bulundu.textContent = ''; return; }
    const s = H.cevabiOku(cevap.value);
    if (!s) { bulundu.textContent = 'Toplam kaloriyi bulamadım. Aşağıya kendin yaz.'; return; }
    kcal.value = s.kcal; if (s.ad) ad.value = s.ad; if (s.protein != null) protein.value = s.protein;
    bulundu.textContent = s.kesin ? `${tr(s.kcal)} kalori okundu.` : `${tr(s.kcal)} kalori okudum, doğru mu bak.`;
    hata.textContent = '';
  } });
  const form = el('form', { class: 'dizi', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const c = H.sayi(kcal.value), p = protein.value.trim() ? H.sayi(protein.value) : null;
    kcal.setAttribute('aria-invalid', !(c >= 1 && c <= 6000)); protein.setAttribute('aria-invalid', p !== null && !(p <= 500));
    if (!(c >= 1 && c <= 6000)) { hata.textContent = 'Kaloriyi 1 ile 6.000 arasında bir sayı olarak yaz.'; kcal.focus(); return; }
    if (p !== null && !(p <= 500)) { hata.textContent = 'Proteini gram olarak yaz ya da boş bırak.'; protein.focus(); return; }
    k.close();
    ogunKaydet({ ad: ad.value.trim() || 'Öğün', kcal: Math.round(c), protein: p === null ? null : Math.round(p), ogun: new FormData(form).get('ogun') }, eski);
  } },
    !eski && el('div', { class: 'gemini' },
      el('p', {}, 'Yemeğin fotoğrafını bu soruyla Gemini\'ye gönder.'),
      el('div', { class: 'iki' },
        el('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.textContent = (await kopyala(H.GEMINI_SORUSU)) ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => { b.textContent = 'Soruyu kopyala'; }, 2000); } }, 'Soruyu kopyala'),
        el('a', { href: 'https://gemini.google.com/app', target: '_blank', rel: 'noopener noreferrer' }, 'Gemini\'yi aç')),
      cevap, bulundu),
    el('div', { class: 'iki' }, el('label', {}, 'Kalori', kcal), el('label', {}, 'Protein (gram)', protein)),
    el('label', {}, 'Ne yedin?', ad),
    el('div', { class: 'vakit', role: 'radiogroup', 'aria-label': 'Hangi öğün?' }, Object.entries(OGUN).map(([v, m]) => el('label', {}, el('input', { type: 'radio', name: 'ogun', value: v, checked: v === (eski?.ogun ?? vakit()) }), el('span', {}, resim(`i-${v}`), m)))),
    hata,
    el('button', { class: 'ana' }, eski ? 'Kaydet' : 'Ekle'),
    eski && el('button', { type: 'button', class: 'sade tehlike', onclick: () => {
      k.close(); const yedek = d.ogunler; d.ogunler = d.ogunler.filter((x) => x.id !== eski.id); yaz(); bugunCiz();
      bildir('Öğün silindi', () => { d.ogunler = yedek; yaz(); bugunCiz(); });
    } }, 'Öğünü sil'));
  k.replaceChildren(
    el('div', { class: 'd-ust' }, el('h2', { id: 'ogun-baslik' }, eski ? 'Öğünü düzenle' : gun === H.gunAnahtari() ? 'Öğün ekle' : `Öğün ekle: ${gunAdi(gun)}`), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')),
    sik.length ? el('div', {}, el('p', { class: 'ikincil' }, 'Daha önce yediklerin'), el('div', { class: 'cipler' }, sik.map((o) => el('button', { type: 'button', onclick: () => { k.close(); ogunKaydet({ ad: o.ad, kcal: o.kcal, protein: o.protein ?? null, ogun: vakit() }); } }, resim(`i-${o.ogun}`), el('span', {}, el('b', {}, o.ad), el('small', {}, `${tr(o.kcal)} kalori`)))))) : '',
    form);
  k.showModal(); k.scrollTop = 0;
}

/* ---------- Kilo ---------- */
function grafik(e, hedefKilo) {
  const G = 350, Y = 210, sol = 34, sag = 40, ust = 12, alt = 26;
  const x0 = H.gunNo(e[0].gun), x1 = Math.max(x0 + 6, H.gunNo(e.at(-1).gun));
  const deger = e.flatMap((n) => [n.kg, n.ortalama]); let a = Math.min(...deger), b = Math.max(...deger);
  const hedefGorunur = hedefKilo >= a - 4; if (hedefGorunur) a = Math.min(a, hedefKilo);
  const adim = [0.5, 1, 2, 5, 10, 20].find((s) => (b - a + s) / s <= 5) ?? 50;
  a = Math.floor((a - 0.2) / adim) * adim; b = Math.ceil((b + 0.2) / adim) * adim;
  const X = (g) => sol + ((H.gunNo(g) - x0) / (x1 - x0)) * (G - sol - sag), Yk = (k) => ust + ((b - k) / (b - a)) * (Y - ust - alt);
  const s = svg('svg', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': `Kilo grafiği. ${e.length} tartım, son 7 günlük ortalama ${tr(e.at(-1).ortalama, 1)} kilo. Değerler aşağıdaki listede.` });
  for (let k = a; k <= b + 1e-6; k += adim) s.append(svg('line', { class: 'izgara', x1: sol, x2: G - sag, y1: Yk(k), y2: Yk(k) }), svg('text', { x: sol - 8, y: Yk(k) + 4, 'text-anchor': 'end' }, tr(k, adim < 1 ? 1 : 0)));
  const kisa = (g) => new Date(H.gunNo(g) * 86400000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  s.append(svg('text', { x: sol, y: Y - 6 }, kisa(e[0].gun))); if (e.length > 1 && X(e.at(-1).gun) > sol + 90) s.append(svg('text', { x: X(e.at(-1).gun), y: Y - 6, 'text-anchor': 'end' }, kisa(e.at(-1).gun)));
  if (hedefGorunur) s.append(svg('line', { class: 'hedef-cizgi', x1: sol, x2: G - sag, y1: Yk(hedefKilo), y2: Yk(hedefKilo) }));
  e.forEach((n) => s.append(svg('circle', { class: 'ham', cx: X(n.gun), cy: Yk(n.kg), r: 4 })));
  s.append(svg('path', { class: 'ort', d: e.map((n, i) => `${i ? 'L' : 'M'}${X(n.gun).toFixed(1)} ${Yk(n.ortalama).toFixed(1)}`).join('') }));
  s.append(svg('circle', { class: 'uc', cx: X(e.at(-1).gun), cy: Yk(e.at(-1).ortalama), r: 5 }));
  const imlec = svg('line', { class: 'imlec', y1: ust, y2: Y - alt, visibility: 'hidden' }); s.prepend(imlec);
  const ipucu = el('div', { class: 'ipucu', hidden: true });
  const kap = el('div', { class: 'grafik', onpointermove: goster, onpointerdown: goster, onpointerleave: gizle }, s, ipucu);
  function goster(ev) {
    const r = s.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * G;
    const n = e.reduce((p, q) => (Math.abs(X(q.gun) - px) < Math.abs(X(p.gun) - px) ? q : p));
    imlec.setAttribute('x1', X(n.gun)); imlec.setAttribute('x2', X(n.gun)); imlec.setAttribute('visibility', 'visible');
    ipucu.textContent = `${kisa(n.gun)}: ${tr(n.kg, 1)} kg, ortalama ${tr(n.ortalama, 1)}`; ipucu.hidden = false;
    ipucu.style.left = `${Math.max(0, Math.min(r.width - ipucu.offsetWidth, (X(n.gun) / G) * r.width - ipucu.offsetWidth / 2))}px`;
  }
  function gizle() { ipucu.hidden = true; imlec.setAttribute('visibility', 'hidden'); }
  return el('div', {}, kap, el('div', { class: 'anahtar' }, el('span', {}, el('i', { class: 'i-ort' }), '7 günlük ortalama'), el('span', {}, el('i', { class: 'i-ham' }), 'Tartım'), hedefGorunur && el('span', {}, el('i', { class: 'i-hedef' }), 'Hedef')));
}
function kiloCiz() {
  const e = H.kiloEgilimi(d.kilo), bg = H.gunAnahtari(), p = d.profil;
  const giris = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Örneğin 84,3', value: d.kilo[bg] ? tr(d.kilo[bg], 1) : '' }), hata = el('p', { class: 'hata', role: 'alert' });
  const form = el('form', { class: 'kilo-form', novalidate: true, onsubmit: (ev) => {
    ev.preventDefault(); const k = H.sayi(giris.value); const son = e.at(-1)?.kg;
    giris.setAttribute('aria-invalid', !(k >= 35 && k <= 300));
    if (!(k >= 35 && k <= 300)) { hata.textContent = 'Kilonu 35 ile 300 arasında yaz.'; return; }
    const kaydet = () => { d.kilo[bg] = Math.round(k * 10) / 10; if (yaz()) { kiloCiz(); bildir(`${tr(k, 1)} kilo kaydedildi`); } };
    if (son && Math.abs(k - son) > 5) onayla('Bu sayı doğru mu?', `Son tartımın ${tr(son, 1)} kiloydu, şimdi ${tr(k, 1)} yazdın.`, 'Doğru').then((o) => o && kaydet()); else kaydet();
  } }, el('label', {}, 'Bugünkü kilon', giris), el('button', { class: 'ana' }, 'Kaydet'), hata);
  const o = e.at(-1)?.ortalama, fark = e.length ? o - e[0].kg : 0, kalan = e.length ? o - p.hedefKilo : 0;
  const parca = [el('h1', {}, 'Kilo'),
    el('div', { class: 'kutu kilo-ust' }, el('div', {}, e.length ? [el('p', { class: 'buyuk' }, tr(o, 1), el('small', {}, ' kg')), el('p', {}, 'Son 7 günün ortalaması'),
      el('p', { style: 'margin-top:8px;font-weight:700' }, kalan > 0.05 ? `Hedefine ${tr(kalan, 1)} kg var` : 'Hedef kilondasın!')] : el('p', {}, 'İlk tartımını yaz, gidişini buradan izle.')), resim('k-tarti')),
    el('div', { class: 'kutu' }, form)];
  if (e.length) parca.push(el('div', { class: 'kutu' }, grafik(e, p.hedefKilo), e.length > 1 && el('p', { style: 'margin-top:12px' }, `Başladığından beri ${tr(Math.abs(fark), 1)} kg ${fark <= 0 ? 'azaldı' : 'arttı'}. Tek günlük iniş çıkışlar çoğunlukla sudur, koyu çizgiye bak.`)));
  parca.push(el('h2', {}, 'Kalori hedefin'), ayarKutusu());
  if (e.length) parca.push(el('h2', {}, 'Tartımların'), el('div', { class: 'kutu liste-kutu' }, [...e].reverse().slice(0, 60).map((n) => el('div', { class: 'tarti-satir' }, el('span', {}, gunAdi(n.gun)), el('b', {}, `${tr(n.kg, 1)} kg`), el('button', { type: 'button', class: 'sade', 'aria-label': `${gunAdi(n.gun)} tartımını sil`, onclick: () => { const v = d.kilo[n.gun]; delete d.kilo[n.gun]; yaz(); kiloCiz(); bildir('Tartım silindi', () => { d.kilo[n.gun] = v; yaz(); kiloCiz(); }); } }, 'Sil')))));
  $('#g-kilo').replaceChildren(...parca);
}
function ayarKutusu() {
  const h = d.hedefler.at(-1), gk = {};
  for (const o of d.ogunler) gk[o.gun] = (gk[o.gun] || 0) + o.kcal;
  const s = H.hedefOnerisi({ gunlukKcal: gk, kilolar: d.kilo, profil: d.profil, hedefKcal: h.kcal, sonAyar: h.gun, bugun: H.gunAnahtari() });
  const hiz = (k) => (Math.abs(k) < 0.05 ? 'Kilon son haftalarda yerinde sayıyor' : `Haftada ${tr(Math.abs(k), 2)} kg ${k < 0 ? 'veriyorsun' : 'alıyorsun'}`);
  const simdi = el('p', { class: 'buyuk' }, tr(h.kcal), el('small', {}, ' kalori'));
  if (s.durum === 'oneri') return el('div', { class: 'kutu oneri-kutu' }, simdi, el('p', { style: 'margin-top:8px' }, `${hiz(s.haftalikKg)}. Seçtiğin hıza yaklaşmak için hedefini ${tr(s.yeni)} kaloriye ${s.yeni < h.kcal ? 'indirmeni' : 'çıkarmanı'} öneririm.`), el('button', { type: 'button', class: 'ana', onclick: () => { hedefKoy({ kcal: s.yeni, su: h.su, protein: h.protein }); if (yaz()) { kiloCiz(); bildir(`Yeni hedefin ${tr(s.yeni)} kalori`); } } }, `Hedefi ${tr(s.yeni)} yap`));
  const m = s.durum === 'belirsiz' ? 'Tartımların henüz net bir yön göstermiyor, o yüzden hedefine dokunmuyorum. Haftada birkaç sabah aç karnına tartılırsan daha çabuk anlarım.'
    : s.durum === 'uygun' && s.haftalikKg > -0.05 && h.kcal <= H.TABAN[d.profil.cinsiyet] ? `${hiz(s.haftalikKg)}, ama hedefin zaten güvenli alt sınırda. Daha azı yerine hareketini artır ya da bir diyetisyene danış.`
    : s.durum === 'uygun' ? `${hiz(s.haftalikKg)}. Hedefin yerinde, değiştirmene gerek yok.`
    : s.neden === 'gun' ? `Gemini'nin tahminleri sana göre şaşabilir. ${s.kalan} gün daha kayıt girince hedefini gerçek kilona göre düzelteceğim.`
    : s.neden === 'ogun' ? `Hedefini kilona göre düzeltmem için ${s.kalan} gün daha tam öğün kaydı gerekiyor.`
    : 'Hedefini kilona göre düzeltmem için iki haftaya yayılmış en az 4 tartım gerekiyor.';
  return el('div', { class: 'kutu' }, simdi, el('p', { class: 'ikincil', style: 'margin-top:8px' }, m));
}

/* ---------- Kurulum ve ayarlar ---------- */
function kurulumCiz(tek) {
  // Hedef, güncel kiloyla hesaplanır. Hedef kilonun altına inildiyse diğer sorular takılmasın.
  let son = d.profil && Object.keys(d.kilo).length ? Math.round(H.kiloEgilimi(d.kilo).at(-1).ortalama * 10) / 10 : null;
  if (son && tek !== 'hedefKilo') son = Math.max(son, d.profil.hedefKilo);
  kurulumAc($('#g-kurulum'), { profil: d.profil, simdiki: d.hedefler.at(-1), sonKilo: son, tek, vazgec: d.profil ? () => git('ayar') : null, bitti: (y, hedef) => {
    const ilk = !d.profil; d.profil = y; if (hedef) hedefKoy(hedef);
    if (ilk) d.kilo[H.gunAnahtari()] = y.kilo;
    if (!yaz()) return; navigator.storage?.persist?.().catch(() => {});
    gun = H.gunAnahtari();
    if (ilk) { git('bugun'); pozGoster('k-sevinc', 2200); } else { git('ayar'); bildir('Kaydedildi'); }
  } });
}
function ayarCiz() {
  const h = d.hedefler.at(-1), hata = el('p', { class: 'hata', role: 'alert' });
  const g = (ad, x) => el('input', { type: 'text', name: ad, inputmode: 'numeric', autocomplete: 'off', value: String(x) });
  const taban = H.TABAN[d.profil.cinsiyet];
  const form = el('form', { class: 'dizi', novalidate: true, onsubmit: (e) => {
    e.preventDefault(); const f = new FormData(form), k = H.sayi(f.get('kcal')), s = H.sayi(f.get('su')), p = H.sayi(f.get('protein'));
    if (!(k >= taban && k <= 6000)) hata.textContent = `Kaloriyi ${tr(taban)} ile 6.000 arasında yaz. Daha azı doktor kontrolü ister.`;
    else if (!(s >= 500 && s <= 6000)) hata.textContent = 'Suyu mililitre olarak 500 ile 6.000 arasında yaz.';
    else if (!(p >= 20 && p <= 400)) hata.textContent = 'Proteini 20 ile 400 gram arasında yaz.';
    else { hedefKoy({ kcal: Math.round(k), su: Math.round(s), protein: Math.round(p) }); if (yaz()) { ayarCiz(); bildir('Hedeflerin kaydedildi'); } }
  } }, el('label', {}, 'Kalori', g('kcal', h.kcal)), el('div', { class: 'iki' }, el('label', {}, 'Su (ml)', g('su', h.su)), el('label', {}, 'Protein (gram)', g('protein', h.protein))), hata, el('button', { class: 'ana' }, 'Hedefleri kaydet'));
  const dosya = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: () => yedekYukle(dosya) });
  $('#g-ayar').replaceChildren(el('h1', {}, 'Ayarlar'),
    el('div', { class: 'kutu liste-kutu' }, SORULAR.filter((s) => s.alan !== 'kilo').map((s) => el('button', { type: 'button', class: 'ayar-satir', onclick: () => git('kurulum', s.alan) }, el('span', {}, s.etiket), el('b', {}, s.yaz(d.profil))))),
    el('h2', {}, 'Günlük hedeflerin'), el('div', { class: 'kutu' }, form),
    el('h2', {}, 'Yedek'), el('div', { class: 'kutu' }, el('p', {}, d.yedekGunu ? `Son yedek: ${gunAdi(d.yedekGunu)}.` : 'Kayıtların yalnız bu telefonda. Uygulamayı silersen onlar da gider, ayda bir yedek al.'),
      el('div', { class: 'yigin' }, el('button', { type: 'button', onclick: yedekAl }, 'Yedeği dışa aktar'), el('button', { type: 'button', onclick: () => dosya.click() }, 'Yedekten geri yükle'), dosya)),
    el('p', { class: 'ikincil', style: 'margin:22px 6px 0' }, 'Gece 04.00\'e kadar eklediklerin önceki güne yazılır. Geçmiş bir güne öğün eklemek için Bugün sayfasındaki oklarla o güne git.'),
    el('button', { type: 'button', class: 'sade tehlike', style: 'margin-top:14px;width:100%', onclick: async () => { if (await onayla('Bütün kayıtlar silinsin mi?', 'Öğünlerin, suyun ve tartımların bu telefondan silinir. Yedeğin yoksa geri getiremezsin.', 'Hepsini sil')) { d = bosVeri(); yaz(); git('kurulum'); } } }, 'Bütün kayıtları sil'));
}
async function yedekAl() {
  const ad = `kilo-takip-yedek-${H.gunAnahtari()}.json`, icerik = JSON.stringify(d, null, 1), f = new File([icerik], ad, { type: 'application/json' });
  const bitti = () => { d.yedekGunu = H.gunAnahtari(); yaz(); ayarCiz(); };
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); bitti(); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const u = URL.createObjectURL(f); el('a', { href: u, download: ad }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000); bitti();
}
async function yedekYukle(girdi) {
  const f = girdi.files[0]; girdi.value = ''; if (!f) return;
  let y = null; if (f.size < 5e6) try { y = JSON.parse(await f.text()); } catch { /* aşağıda bildirilir */ }
  if (!H.yedekGecerli(y)) { bildir('Bu dosya Kilo Takip yedeği değil ya da bozulmuş.'); return; }
  if (!(await onayla('Yedek yüklensin mi?', `Yedekte ${tr(y.ogunler.length)} öğün ve ${tr(Object.keys(y.kilo).length)} tartım var. Şimdiki kayıtların bunlarla değişir.`, 'Yükle'))) return;
  const eski = d; d = { ...bosVeri(), ...y }; if (yaz()) { gun = H.gunAnahtari(); git('bugun'); bildir('Yedek yüklendi', () => { d = eski; yaz(); git(d.profil ? 'bugun' : 'kurulum'); }); }
}

/* ---------- Gezinme ---------- */
function git(s, tek) {
  if (!d.profil) s = 'kurulum';
  sayfa = s;
  for (const x of ['bugun', 'kilo', 'ayar', 'kurulum']) $(`#g-${x}`).hidden = x !== s;
  $('#menu').hidden = s === 'kurulum';
  document.querySelectorAll('#menu button').forEach((b) => (b.dataset.git === s ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  ciz(tek); window.scrollTo(0, 0);
}
function ciz(tek) {
  const st = new Date().getHours(), gece = st >= 20 || st < 6;
  document.body.classList.toggle('gece', gece);
  $('meta[name=theme-color]').content = sayfa === 'bugun' ? (gece ? '#4F4B9A' : '#FFD25A') : sayfa === 'kurulum' ? '#FFD25A' : '#F6F2F8';
  if (sayfa === 'bugun') bugunCiz(); else if (sayfa === 'kilo') kiloCiz(); else if (sayfa === 'ayar') ayarCiz(); else kurulumCiz(tek);
}
$('#gun-geri').onclick = () => { pozKapat(); gun = H.gunKaydir(gun, -1); bugunCiz(); };
$('#gun-ileri').onclick = () => { if (gun < H.gunAnahtari()) { gun = H.gunKaydir(gun, 1); bugunCiz(); } };
document.querySelectorAll('[data-su]').forEach((b) => { b.onclick = () => suEkle(Number(b.dataset.su)); });
$('#su-geri').onclick = suGeri;
$('#ekle').onclick = () => ogunAc();
$('#menu').onclick = (e) => { const b = e.target.closest('[data-git]'); if (b) { if (b.dataset.git === 'bugun') gun = H.gunAnahtari(); git(b.dataset.git); } };
$('#ogun-d').addEventListener('click', (e) => { if (e.target === e.currentTarget && !$('#ogun-d input[name=kcal]').value) e.currentTarget.close(); });
// Uygulama gece açık kalırsa yeni güne geç
let sonGun = H.gunAnahtari();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !d.profil) return;
  const s = H.gunAnahtari(); if (s !== sonGun) { if (gun === sonGun) gun = s; sonGun = s; if (!$('dialog[open]') && sayfa !== 'kurulum') ciz(); }
});
setInterval(() => { if (sayfa === 'bugun' && d.profil && document.visibilityState === 'visible' && $('#poz').hidden && !$('dialog[open]')) ciz(); }, 5 * 60 * 1000);
document.querySelectorAll('#uzun img').forEach((i) => i.addEventListener('load', uclariOlc));
window.addEventListener('resize', uclariOlc);
// 28 Aralık 2026 düzeltmesi: hareket çarpanları düşüktü, eski hesapla konan hedef yenilenir
const sonHedef = d.profil && d.hedefler.at(-1), yeniKcal = sonHedef && H.hedefiYenile(d.profil, sonHedef);
if (yeniKcal) { const eskiKcal = sonHedef.kcal; sonHedef.kcal = yeniKcal; if (yaz()) setTimeout(() => bildir(`Hesap düzeltildi: hedefin ${tr(eskiKcal)} yerine ${tr(yeniKcal)} kalori`), 600); }
git('bugun');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
