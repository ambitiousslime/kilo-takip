import * as H from './hesap.js?v=e78d71de7e';
import { el, svg, resim, tr } from './arac.js?v=e78d71de7e';
import { kurulumAc, SORULAR } from './kurulum.js?v=e78d71de7e';
import { cubukGrafik, donemAdi } from './egzersiz.js?v=e78d71de7e';
import { planAc, halka, saatGrafigi, sureYaz, sureUzun, pencere } from './oruc.js?v=e78d71de7e';
import { cal, titret, hisAyari, hisKur, titresimVar } from './his.js?v=e78d71de7e';
import { kaydirKur, kayiyor } from './kaydir.js?v=e78d71de7e';
import { hazir as zilHazir, hatirlatmaKutusu, durumOzeti, durumYaz, adresKontrol } from './bildirim.js?v=e78d71de7e';
import { giydir, kopekBasi } from './dolap.js?v=e78d71de7e';
import { seriKarti, seriUst, haftaKutusu, dolapKutusu, tasKutusu, seriBilgi, kosulCumlesi, kutla, KARAR } from './seri.js?v=e78d71de7e';

// Başka bir sitenin içine gömülüp kandırma amacıyla kullanılmasın
if (window.top !== window.self) { document.body.replaceChildren(); throw new Error('Kilo Takip başka bir sayfanın içinde açılmaz.'); }

const ANAHTAR = 'kilo-takip-v1';
const $ = (s, k = document) => k.querySelector(s);
const OGUN = { kahvalti: 'Kahvaltı', ogle: 'Öğle', aksam: 'Akşam', ara: 'Ara öğün' };

let d = oku();
let gun = H.gunAnahtari();
let sayfa = 'bugun';

function bosVeri() { return { surum: 1, profil: null, hedefler: [], ogunler: [], egzersiz: [], su: {}, kilo: {}, plan: null, ayar: { ses: true, titresim: true }, oduller: {}, taki: {}, ozetGoruldu: null, yedekGunu: null, hesapSurumu: H.HESAP_SURUMU }; }
function oku() {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return bosVeri();
    const v = JSON.parse(ham);
    if (H.yedekGecerli(v)) return { ...bosVeri(), hesapSurumu: 1, ...v };
    localStorage.setItem(`${ANAHTAR}-bozuk-${Date.now()}`, ham); // okunamayan kaydı ezme
  } catch (e) { console.error(e); }
  return bosVeri();
}
function yaz() {
  try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); ozetYaz(); return true; }
  catch (e) { console.error(e); bildir('Kaydedilemedi: telefonun depolama alanı dolu ya da kapalı.'); return false; }
}

// Hatırlatma açıksa zil çalınca okunacak özet güncellenir
let ozetZ;
const ozetGuncelle = () => durumYaz(d.profil ? durumOzeti({ ad: d.profil.ad, v: seriVerisi(), hedef: hedefi(H.gunAnahtari()), plan: d.plan, ogunler: d.ogunler }) : null);
function ozetYaz() { clearTimeout(ozetZ); ozetZ = setTimeout(ozetGuncelle, 200); }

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
const gununOgunleri = (g) => d.ogunler.filter((o) => o.gun === g).sort((a, b) => ((H.ogunAni(a) ?? 1e15) - (H.ogunAni(b) ?? 1e15)) || a.zaman - b.zaman);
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
  $('img', p).src = `gorsel/${ad}.webp`; giydir(p, ad, d.taki); p.hidden = false; park.classList.add('pozda');
  pozZ = setTimeout(() => { p.hidden = true; park.classList.remove('pozda'); }, sure);
}
function pozKapat() { clearTimeout(pozZ); $('#poz').hidden = true; $('.park').classList.remove('pozda'); }
// Gövdenin uzayacağı pay: iki ucun genişliği ekrana göre ölçülür
function uclariOlc() { const g = $('.u-arka').offsetWidth + $('.u-on').offsetWidth; if (g) $('#uzun').style.setProperty('--uclar', `${g}px`); }
function saatSimdi() { const t = new Date(); return t.getHours() + t.getMinutes() / 60; }
// Köpeğin hâline göre üç parçalı gövde görselini değiştirir
function halKoy(hal) {
  const u = $('#uzun'); giydir($('.u-bas'), hal, d.taki); if (u.dataset.hal === hal) return; u.dataset.hal = hal;
  $('.u-arka').src = `gorsel/${hal}-arka.webp`; $('.u-on').src = `gorsel/${hal}-on.webp`;
}
const HAL_SOZU = {
  istah: ['Burnuma güzel kokular geliyor, kaseye az kaldı!', 'Karnım guruldamaya başladı. Akşam yemeğinde ne var?'],
  bitkin: ['Uzayacak hâlim kalmadı... Yediğin bir şeyi yazmayı mı unuttun?', 'Bugün kaseye yetişemedim. Az yediysen kendini aç bırakma, olur mu?'],
};
function sozSec() {
  const o = gununOgunleri(gun), h = hedefi(gun), oran = topla(o, 'kcal') / h.kcal, su = d.su[gun] || 0, { ad, isim } = d.profil;
  if (gun === H.gunAnahtari() && gunEgzersizi(gun).kcal >= 600) return 'Bugün çok hareket ettin! Acıkırsan hedefi biraz geçmen sorun değil.';
  if (gun !== H.gunAnahtari()) return o.length ? 'Unuttuğun bir şey varsa buraya ekleyebilirsin.' : 'Bu gün boş. Hatırladığını ekleyebilirsin.';
  if (!d.ogunler.length) return `Merhaba${isim ? ` ${isim}` : ''}, ben ${ad}! Sen yedikçe kaseye doğru uzayacağım.`;
  const hal = H.kopekHali(saatSimdi(), oran);
  if (hal === 'bitkin') return HAL_SOZU.bitkin[o.length ? 1 : 0];
  if (hal === 'istah' && d.plan?.oruc && o.length && H.orucDurumu({ ogunler: d.ogunler, plan: d.plan, simdi: H.simdiDk() }).evre === 'oruc') return 'Yemek penceremiz kapandı. Çok açsan yine de bir şeyler ye.';
  if (hal === 'istah') return HAL_SOZU.istah[oran >= 0.6 ? 0 : 1];
  if (!o.length) return isim ? `${isim}, bugün ne yedin?` : 'Bugün ne yedin?';
  if (oran > H.tamUst(gunEgzersizi(gun).kcal)) return 'Bugün hedefi geçtik. Yarın yeniden başlarız.';
  if (oran >= H.TAM_ALT) return 'Kaseye ulaştım! Bugünün hedefi tamam.';
  if (su < suHedefi(gun) / 2 && new Date().getHours() >= 15) return 'Bir bardak su da iyi gider.';
  return oran < 0.35 ? 'Kaseye daha çok yolum var.' : oran < 0.7 ? 'Yarı yoldayım, güzel gidiyoruz.' : 'Kasenin kokusunu alıyorum!';
}
const gunEgzersizi = (g) => H.egzersizOzeti(d.egzersiz, g, g);
const suHedefi = (g) => hedefi(g).su + H.egzersizSuyu(gunEgzersizi(g).dk);
function makroSutun(ikon, ad, deger, hedef, renk) {
  const i = el('i', { style: `width:${Math.min(100, (deger / hedef) * 100)}%;background:${renk}` });
  return el('div', {}, resim(ikon), el('b', {}, ad), el('span', {}, `${tr(deger)} / ${tr(hedef)} g`), el('div', { class: 'cubuk', role: 'progressbar', 'aria-label': ad, 'aria-valuemin': 0, 'aria-valuemax': hedef, 'aria-valuenow': Math.min(deger, hedef) }, i));
}
function bugunCiz(soz) {
  const o = gununOgunleri(gun), h = hedefi(gun), yenen = topla(o, 'kcal'), kalan = h.kcal - yenen, su = d.su[gun] || 0, m = H.makrolar(h), eg = gunEgzersizi(gun), suH = suHedefi(gun);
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
  $('#makro').replaceChildren(makroSutun('i-tavuk', 'Protein', topla(o, 'protein'), h.protein, '#E94B35'), makroSutun('i-ekmek', 'Karbonhidrat', topla(o, 'karb'), m.karb, '#E09112'), makroSutun('i-avokado', 'Yağ', topla(o, 'yag'), m.yag, '#4F9A3A'));
  $('#egz-serit').hidden = !eg.adet;
  $('#egz-serit').replaceChildren(resim('i-ates'), el('span', {}, `${tr(eg.dk)} dakika egzersiz`), el('b', {}, `${tr(eg.kcal)} kalori`));
  seriKartCiz(); orucKartCiz();
  $('#su-yazi').textContent = `${tr(su / 1000, 1)} / ${tr(suH / 1000, 1)} litre`;
  $('#su-dolgu').style.height = su ? `${Math.min(100, (su / suH) * 100)}%` : '0';
  $('#su-dolgu').style.visibility = su ? 'visible' : 'hidden';
  $('#su-geri').hidden = !su;
  $('#ogunler').replaceChildren(...(o.length ? o.map((x) => el('button', { type: 'button', class: 'satir', onclick: () => ogunAc(x) }, resim(`i-${x.ogun}`),
    el('span', {}, el('b', {}, x.ad), el('small', { class: 'ikincil' }, [H.ogunAni(x) !== null && H.saateYaz(H.ogunAni(x)), OGUN[x.ogun], x.protein != null && `protein ${tr(x.protein)} g`, x.karb != null && `karb. ${tr(x.karb)} g`, x.yag != null && `yağ ${tr(x.yag)} g`, x.tutar && para(x.tutar)].filter(Boolean).join(', '))),
    el('span', { class: 'deger' }, tr(x.kcal)))) : [el('p', { class: 'bos-yazi' }, 'Henüz öğün yok. İlkini yukarıdan ekle.')]));
  paraKartCiz();
}
const suYigini = [];
function suEkle(ml) {
  const once = d.su[gun] || 0, h = suHedefi(gun);
  d.su[gun] = once + ml; suYigini.push([gun, ml]); if (!yaz()) return;
  const doldu = once < h && d.su[gun] >= h;
  pozGoster(doldu ? 'k-sevinc' : 'k-su', doldu ? 2600 : 1500); if (doldu) { cal('hav', 0.45); titret([30, 60, 30]); }
  bugunCiz(doldu ? 'Bugünün suyu tamam!' : 'Ben de içtim, afiyet olsun.');
}
function suGeri() {
  const i = suYigini.findLastIndex(([g]) => g === gun);
  const ml = i >= 0 ? suYigini.splice(i, 1)[0][1] : 200;
  d.su[gun] = Math.max(0, (d.su[gun] || 0) - ml); if (!d.su[gun]) delete d.su[gun];
  pozKapat(); yaz(); bugunCiz();
}

/* ---------- Öğün ekleme ---------- */
function vakit(s = new Date().getHours()) { return s >= 4 && s < 11 ? 'kahvalti' : s >= 11 && s < 16 ? 'ogle' : s >= 18 && s < 22 ? 'aksam' : 'ara'; }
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
  const once = seriVerisi(), gunOnce = once.gunler[gun];
  if (eski) d.ogunler = d.ogunler.map((x) => (x.id === eski.id ? { ...eski, ...o } : x));
  else d.ogunler.push({ id: kimlik(), gun, zaman: Date.now(), ...o });
  if (!yaz()) return;
  if (eski) { ogunSonrasi(); odulKontrol(700); return; }
  const sonra = seriVerisi(), tamOldu = sonra.gunler[gun].tam && !gunOnce?.tam, artti = sonra.s.seri > once.s.seri; clearTimeout(kutlamaZ);
  cal('ham', 0.06); if (artti) { cal('seri', 0.75); setTimeout(() => $('#seri-kart').classList.add('parla'), 700); setTimeout(() => $('#seri-kart').classList.remove('parla'), 2200); }
  if (tamOldu) kutlamaZ = setTimeout(() => { if ($('dialog[open]') || sayfa !== 'bugun') return; pozGoster('k-sevinc', 2400); cal('hav'); titret([30, 60, 30]); $('#soz').textContent = gun === H.gunAnahtari() ? 'Tam gün! Kalorimiz hedefte.' : 'O gün de tam gün oldu!'; }, 1600);
  odulKontrol(tamOldu ? 4300 : 2300);
  const id = d.ogunler.at(-1).id, u = $('#uzun');
  pozKapat(); window.scrollTo({ top: 0, behavior: 'smooth' });
  u.classList.remove('yiyor'); void u.offsetWidth; u.classList.add('yiyor'); setTimeout(() => u.classList.remove('yiyor'), 1500);
  bugunCiz(`${o.ad}, afiyet olsun!`);
  bildir(`${tr(o.kcal)} kalori${o.tutar ? ` ve ${para(o.tutar)}` : ''} eklendi`, () => { clearTimeout(kutlamaZ); d.ogunler = d.ogunler.filter((x) => x.id !== id); yaz(); bugunCiz(); });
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
  const gram = Object.fromEntries(['protein', 'karb', 'yag'].map((a) => [a, el('input', { type: 'text', name: a, inputmode: 'numeric', autocomplete: 'off', placeholder: 'g', value: eski?.[a] ?? '' })]));
  const tutar = el('input', { type: 'text', name: 'tutar', inputmode: 'decimal', autocomplete: 'off', placeholder: 'TL, ödemediysen boş bırak', value: eski?.tutar ? paraYazi(eski.tutar) : '' });
  // Bugüne eklenen öğünün saati şimdidir; geçmiş güne eklenende bilinmiyorsa boş kalır
  const an = eski ? H.ogunAni(eski) : gun === H.gunAnahtari() ? H.simdiDk() : null; let turElle = Boolean(eski);
  const saat = el('input', { type: 'time', value: an === null ? '' : H.saateYaz(an, ':'), oninput: () => { if (turElle || !H.SAAT.test(saat.value)) return; form.querySelector(`[name=ogun][value=${vakit(Number(saat.value.slice(0, 2)))}]`).checked = true; } });
  const hata = el('p', { class: 'hata', role: 'alert' }), bulundu = el('p', { class: 'bulundu', role: 'status' });
  const cevap = el('textarea', { rows: 2, placeholder: 'Cevabı buraya yapıştır', 'aria-label': "Gemini'nin cevabı", oninput: () => {
    if (!cevap.value.trim()) { bulundu.textContent = ''; return; }
    const s = H.cevabiOku(cevap.value);
    if (!s) { bulundu.textContent = 'Toplam kaloriyi bulamadım. Aşağıya kendin yaz.'; return; }
    kcal.value = s.kcal; if (s.ad) ad.value = s.ad; for (const a in gram) gram[a].value = s[a] ?? '';
    const u = H.uyusmazlik(s);
    bulundu.textContent = u ? `${tr(s.kcal)} kalori okudum, ama protein, karbonhidrat ve yağdan ${tr(u)} kalori çıkıyor. Gemini'ye bir daha sor.` : s.kesin ? `${tr(s.kcal)} kalori okundu.` : `${tr(s.kcal)} kalori okudum, doğru mu bak.`;
    hata.textContent = '';
  } });
  const form = el('form', { class: 'dizi', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const c = H.sayi(kcal.value), g = {};
    kcal.setAttribute('aria-invalid', !(c >= 1 && c <= 6000));
    if (!(c >= 1 && c <= 6000)) { hata.textContent = 'Kaloriyi 1 ile 6.000 arasında bir sayı olarak yaz.'; kcal.focus(); return; }
    for (const a in gram) {
      const n = gram[a].value.trim() ? H.sayi(gram[a].value) : null, kotu = n !== null && !(n <= 1000); gram[a].setAttribute('aria-invalid', kotu);
      if (kotu) { hata.textContent = 'Protein, karbonhidrat ve yağı gram olarak yaz ya da boş bırak.'; gram[a].focus(); return; }
      g[a] = n === null ? null : Math.round(n);
    }
    const t = tutar.value.trim() ? H.tutarOku(tutar.value) : 0, tKotu = !(t >= 0 && t <= H.EN_COK_TUTAR); tutar.setAttribute('aria-invalid', tKotu);
    if (tKotu) { hata.textContent = 'Ödediğin tutarı lira olarak yaz ya da boş bırak.'; tutar.focus(); return; }
    k.close();
    ogunKaydet({ ad: ad.value.trim() || 'Öğün', kcal: Math.round(c), ...g, tutar: t || null, saat: H.SAAT.test(saat.value) ? saat.value : null, ogun: new FormData(form).get('ogun') }, eski);
  } },
    !eski && el('div', { class: 'gemini' },
      el('p', {}, 'Yemeğin fotoğrafını bu soruyla Gemini\'ye gönder.'),
      el('div', { class: 'iki' },
        el('button', { type: 'button', onclick: async (e) => { const b = e.currentTarget; b.textContent = (await kopyala(H.GEMINI_SORUSU)) ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => { b.textContent = 'Soruyu kopyala'; }, 2000); } }, 'Soruyu kopyala'),
        el('a', { href: 'https://gemini.google.com/app', target: '_blank', rel: 'noopener noreferrer' }, 'Gemini\'yi aç')),
      cevap, bulundu),
    el('div', { class: 'iki' }, el('label', {}, 'Kalori', kcal), el('label', {}, 'Kaçta yedin?', saat)),
    el('div', { class: 'uc-sutun' }, el('label', {}, 'Protein', gram.protein), el('label', {}, 'Karbonhidrat', gram.karb), el('label', {}, 'Yağ', gram.yag)),
    el('label', {}, 'Ne yedin?', ad),
    el('label', {}, 'Ne kadar ödedin?', tutar),
    el('div', { class: 'vakit', role: 'radiogroup', 'aria-label': 'Hangi öğün?' }, Object.entries(OGUN).map(([v, m]) => el('label', {}, el('input', { type: 'radio', name: 'ogun', value: v, checked: v === (eski?.ogun ?? vakit()), onchange: () => { turElle = true; } }), el('span', {}, resim(`i-${v}`), m)))),
    hata,
    el('button', { class: 'ana' }, eski ? 'Kaydet' : 'Ekle'),
    eski && el('button', { type: 'button', class: 'sade tehlike', 'data-ses': 'geri', onclick: () => {
      k.close(); const yedek = d.ogunler; d.ogunler = d.ogunler.filter((x) => x.id !== eski.id); yaz(); ogunSonrasi();
      bildir('Öğün silindi', () => { d.ogunler = yedek; yaz(); ogunSonrasi(); });
    } }, 'Öğünü sil'));
  k.replaceChildren(
    el('div', { class: 'd-ust' }, el('h2', { id: 'ogun-baslik' }, eski ? 'Öğünü düzenle' : gun === H.gunAnahtari() ? 'Öğün ekle' : `Öğün ekle: ${gunAdi(gun)}`), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')),
    sik.length ? el('div', {}, el('p', { class: 'ikincil' }, 'Daha önce yediklerin'), el('div', { class: 'cipler' }, sik.map((o) => el('button', { type: 'button', onclick: () => { k.close(); ogunKaydet({ ad: o.ad, kcal: o.kcal, protein: o.protein ?? null, karb: o.karb ?? null, yag: o.yag ?? null, tutar: o.tutar ?? null, saat: gun === H.gunAnahtari() ? H.saateYaz(H.simdiDk(), ':') : null, ogun: vakit() }); } }, resim(`i-${o.ogun}`), el('span', {}, el('b', {}, o.ad), el('small', {}, `${tr(o.kcal)} kalori${o.tutar ? `, ${para(o.tutar)}` : ''}`)))))) : '',
    form);
  k.showModal(); k.scrollTop = 0;
}

// Hesap düzeltilince eski hedefleri bir kez yeniler; elle konan değerlere dokunmaz. Değişenleri yazı olarak döner.
function hesapGuncelle() {
  if (!d.profil || d.hesapSurumu >= H.HESAP_SURUMU) return '';
  d.hesapSurumu = H.HESAP_SURUMU; const e = d.hedefler.at(-1), y = H.hedefiYenile(d.profil, e); if (!y) return '';
  d.hedefler = [...d.hedefler.slice(0, -1), y];
  return [y.kcal !== e.kcal && `${tr(y.kcal)} kalori`, y.su !== e.su && `${tr(y.su / 1000, 1)} litre su`, y.protein !== e.protein && `${tr(y.protein)} g protein`].filter(Boolean).join(', ');
}

/* ---------- Seri, takılar, hafta özeti ---------- */
let kutlamaZ, odulZ, haftaKayma = 0;
function seriVerisi() {
  const g = {}, egz = {}, gunler = {}; for (const o of d.ogunler) (g[o.gun] ??= []).push(o); for (const e of d.egzersiz) egz[e.gun] = (egz[e.gun] || 0) + e.kcal;
  for (const k in g) gunler[k] = H.gunDurumu(g[k], hedefi(k).kcal, egz[k]);
  const bugun = H.gunAnahtari(); return { gunler, bugun, s: H.seriHesapla(gunler, bugun), bugunku: gunler[bugun], ust: H.tamUst(egz[bugun]) };
}
const haftaVerisi = (v, kayma) => H.haftaOzeti({ bas: H.gunKaydir(H.haftaBasi(v.bugun), kayma * 7), bugun: v.bugun, gunler: v.gunler, hedef: (g) => hedefi(g).kcal, kilolar: d.kilo, kurtarilan: v.s.kurtarilan });
function seriKartCiz() {
  const k = $('#seri-kart'), o = $('#ozet-kart'); k.hidden = gun !== H.gunAnahtari(); o.hidden = true; if (k.hidden) return;
  const v = seriVerisi(); k.replaceChildren(...seriKarti(v));
  // Hafta bitince özeti bir kez öne çıkar
  const h = haftaVerisi(v, -1); if (h.sayilan < 3 || d.ozetGoruldu === h.bas) return;
  o.hidden = false; o.replaceChildren(resim('i-takvim'), el('span', {}, el('b', {}, 'Geçen haftanın özeti hazır'), el('small', {}, KARAR[h.karar](h))));
}
function seriCiz() {
  const v = seriVerisi(), h = haftaVerisi(v, haftaKayma), taslar = H.kiloTaslari(d.kilo, d.profil.hedefKilo);
  if (haftaKayma === -1 && d.ozetGoruldu !== h.bas) { d.ozetGoruldu = h.bas; yaz(); }
  $('#g-seri').replaceChildren(el('div', { class: 'geri-bas' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Bugün sayfasına dön', onclick: () => git('bugun') }, '‹'), el('h1', {}, 'Serin')),
    seriUst(v), el('h2', {}, 'Haftan'), haftaKutusu({ ozet: h, bugun: v.bugun, kayma: haftaKayma, ad: donemAdi('hafta', h), kaydir: (n) => { haftaKayma += n; seriCiz(); } }),
    el('h2', {}, 'Dolap'), dolapKutusu({ s: v.s, alinan: d.oduller, taki: d.taki, sec: (o, acik) => {
      if (!acik) { bildir(kosulCumlesi(o, v.s)); return; }
      d.taki = { ...d.taki, [o.yer]: d.taki[o.yer] === o.id ? null : o.id }; if (yaz()) { const y = window.scrollY; seriCiz(); window.scrollTo(0, y); }
    } }),
    ...(taslar.length ? [el('h2', {}, 'Kilometre taşları'), tasKutusu({ taslar, alinan: d.oduller })] : []), seriBilgi());
}
// Yeni kazanılan takı ve kilometre taşlarını sırayla kutlar; pencere açıkken ya da kaydırırken bekler
function odulKontrol(gecikme) {
  clearTimeout(odulZ);
  odulZ = setTimeout(() => {
    if (!d.profil || sayfa === 'kurulum' || sayfa === 'plan') return; if ($('dialog[open]') || kayiyor()) { odulKontrol(1500); return; }
    const v = seriVerisi(), id = H.yeniOduller({ seri: v.s, kilolar: d.kilo, hedefKilo: d.profil.hedefKilo, alinan: d.oduller })[0]; if (!id) return;
    d.oduller = { ...d.oduller, [id]: v.bugun }; if (!yaz()) return;
    const o = H.ODULLER.find((x) => x.id === id), devam = () => { if (sayfa === 'seri') seriCiz(); else if (sayfa === 'bugun') bugunCiz(); odulKontrol(400); };
    pozKapat(); cal('odul'); titret([40, 70, 40, 70, 90]);
    if (o) { kutla($('#kutla-d'), { gorsel: kopekBasi({ ...d.taki, [o.yer]: id }), baslik: `${o.ad} kazandın!`, metin: o.tur === 'seri' ? `${o.esik} gün üst üste yazdın.` : o.esik === 1 ? 'Kalorini ilk kez tam tutturdun.' : `${o.esik} tam güne ulaştın.`, dugme: 'Tak', ikinci: 'Sonra', tamam: (tak) => { if (tak) { d.taki = { ...d.taki, [o.yer]: id }; yaz(); } devam(); } }); return; }
    const e = H.kiloEgilimi(d.kilo), t = H.kiloTaslari(d.kilo, d.profil.hedefKilo).find((x) => x.id === id);
    kutla($('#kutla-d'), { gorsel: resim('k-madalya', 'kutla-poz'), baslik: t.hedef ? 'Hedef kilondasın!' : `${t.kg} kilo gitti!`, metin: `${tr(e[0].kg, 1)} kilodan 7 günlük ortalaman ${tr(e.at(-1).ortalama, 1)} kiloya indi.`, dugme: 'Harika', tamam: devam });
  }, gecikme);
}

/* ---------- Harcama ---------- */
const paraYazi = (n) => tr(n, Number.isInteger(n) ? 0 : 2), para = (n) => `${paraYazi(n)}\u00a0TL`; // sayı ile TL ayrı satıra düşmesin
const hr = { tur: 'ay', kayma: 0 };
const ogunSonrasi = () => (sayfa === 'harcama' ? harcamaCiz() : bugunCiz()); // öğün iki sayfadan da düzenlenebilir
const ayAdi = (g) => new Date(H.gunNo(g) * 86400000).toLocaleDateString('tr-TR', { month: 'long', timeZone: 'UTC' });
// Hiç tutar girilmediyse kart görünmez, harcama takibi isteğe bağlı kalır
function paraKartCiz() {
  const k = $('#para-kart'); k.hidden = !d.ogunler.some((o) => o.tutar > 0); if (k.hidden) return;
  const p = H.donem('ay', gun), ay = H.harcamaOzeti(d.ogunler, p.bas, p.bit), g = H.harcamaOzeti(d.ogunler, gun, gun);
  k.replaceChildren(resim('i-cuzdan'), el('span', {}, el('b', {}, `${ayAdi(gun)} harcaman ${para(ay.tutar)}`), el('small', {}, g.adet ? `${gun === H.gunAnahtari() ? 'Bugün' : 'O gün'} ${para(g.tutar)}` : gun === H.gunAnahtari() ? 'Bugün yemeğe para ödemedin' : 'O gün yemeğe para ödemedin')));
}
function harcamaCiz() {
  const bg = H.gunAnahtari(), p = H.donem(hr.tur, bg, hr.kayma), s = H.harcamaOzeti(d.ogunler, p.bas, p.bit), ay = hr.tur === 'ay', o = H.donem(hr.tur, bg, hr.kayma - 1), once = H.harcamaOzeti(d.ogunler, o.bas, o.bit);
  const degis = (y) => { Object.assign(hr, y); harcamaCiz(); };
  // Ay bitmediyse geçen ayın aynı gününe kadar olan kısmıyla karşılaştırılır
  const ayniGun = H.gunKaydir(o.bas, H.gunNo(bg) - H.gunNo(p.bas)), kadar = H.harcamaOzeti(d.ogunler, o.bas, ayniGun < o.bit ? ayniGun : o.bit);
  const kiyas = !once.adet ? '' : !ay ? `Önceki 6 ayda ${para(once.tutar)} harcamıştın.` : hr.kayma ? `Önceki ay ${para(once.tutar)} harcamıştın.` : kadar.tutar === once.tutar ? `Geçen ay toplam ${para(once.tutar)} harcamıştın.` : `Geçen ay bugüne kadar ${para(kadar.tutar)}, ay sonunda ${para(once.tutar)} olmuştu.`;
  const liste = d.ogunler.filter((x) => x.tutar > 0 && x.gun >= p.bas && x.gun <= p.bit).sort((a, b) => (a.gun === b.gun ? b.zaman - a.zaman : a.gun < b.gun ? 1 : -1));
  $('#g-harcama').replaceChildren(el('div', { class: 'geri-bas' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Bugün sayfasına dön', onclick: () => git('bugun') }, '‹'), el('h1', {}, 'Harcaman')),
    el('div', { class: 'kutu' }, dilimli('Dönem', { ay: 'Ay', '6ay': '6 ay' }, hr.tur, (k) => degis({ tur: k, kayma: 0 })),
      el('div', { class: 'donem' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Önceki dönem', onclick: () => degis({ kayma: hr.kayma - 1 }) }, '‹'), el('b', {}, donemAdi(hr.tur, p)), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sonraki dönem', disabled: hr.kayma >= 0, onclick: () => degis({ kayma: hr.kayma + 1 }) }, '›')),
      el('div', { class: 'para-ust' }, el('p', { class: 'buyuk' }, paraYazi(s.tutar), el('small', {}, ' TL')), el('p', { class: 'ikincil' }, s.adet ? `${tr(s.adet)} öğün, öğün başına ${para(Math.round(s.tutar / s.adet))}` : 'Bu dönemde para ödediğin öğün yok')),
      cubukGrafik({ tur: hr.tur, olcu: 'tutar', bugun: bg, birim: 'lira', bosTepe: 400, bos: 'harcama yok', yaz: (v) => `${para(v.tutar)}, ${tr(v.adet)} öğün`, veri: p.cubuklar.map((c) => ({ ...c, ...H.harcamaOzeti(d.ogunler, c.bas, c.bit) })) }),
      kiyas && el('p', { class: 'ikincil', style: 'margin-top:12px' }, kiyas)),
    el('h2', {}, 'Para ödediğin öğünler'),
    el('div', { class: 'liste' }, liste.length ? liste.map((x) => el('button', { type: 'button', class: 'satir', onclick: () => ogunAc(x) }, resim(`i-${x.ogun}`), el('span', {}, el('b', {}, x.ad), el('small', { class: 'ikincil' }, gunAdi(x.gun))), el('span', { class: 'deger' }, para(x.tutar)))) : el('p', { class: 'bos-yazi' }, 'Öğün eklerken ne kadar ödediğini yazarsan burada görünür.')));
}

/* ---------- Oruç ve öğün planı ---------- */
const orucHali = () => (d.plan?.oruc ? H.orucDurumu({ ogunler: d.ogunler, plan: d.plan, simdi: H.simdiDk() }) : null);
// Günün öğünleri: ilk öğün yendiyse saatler ona göre kayar, kalan kalori kalan öğünlere bölünür
function gununPlani() {
  const g = H.gunAnahtari(), o = gununOgunleri(g), h = hedefi(g), ilk = o.map(H.ogunAni).find((x) => x !== null), kume = H.ogunKumeleri(o), yenen = kume.length, n = d.plan.ogun, kalanOgun = Math.max(0, n - yenen);
  const kapandi = Boolean(d.plan.oruc && o.length && ['oruc', 'tamam'].includes(orucHali().evre)); // bugünkü pencere kapandı
  const saatler = H.ogunPlani({ ...d.plan, bas: ilk === undefined ? d.plan.bas : H.saateYaz(ilk, ':') }), kalanKcal = Math.max(0, h.kcal - topla(o, 'kcal')), kalanPr = Math.max(0, h.protein - topla(o, 'protein'));
  const pay = kalanOgun ? { kcal: Math.round(kalanKcal / kalanOgun / 10) * 10, protein: Math.round(kalanPr / kalanOgun / 5) * 5 } : null;
  return { satirlar: saatler.map((s, i) => ({ saat: H.saateYaz(s), kume: kume[i], pay })), kapandi, siradaki: !kapandi && kalanOgun && pay.kcal >= 100 ? { saat: H.saateYaz(saatler[yenen]), ...pay } : null, kalanKcal, kalanOgun };
}
const ORUC_YAZI = {
  yemek: (s) => ({ poz: 'k-yemek', renk: '#E94B35', zemin: 'sari', baslik: 'Yemek penceren açık', buyuk: sureYaz(s.kalan), ek: 'kaldı', alt: `Kapanış ${H.saateYaz(s.bit)}. Son lokmanı ondan önce ye.` }),
  oruc: (s) => { const t = new Date().getHours(); return { poz: t >= 22 || t < 8 ? 'k-uyku' : 'k-saat', renk: '#5B45B0', zemin: 'mor', baslik: 'Oruçtasın', buyuk: sureYaz(s.gecen), ek: 'oldu', alt: `${d.plan.oruc} saat dolmasına ${sureYaz(s.kalan)} var. Bitiş ${H.saateYaz(s.bit)}, sıradaki öğün ${H.saateYaz(s.siradaki)}.` }; },
  tamam: (s) => ({ poz: 'k-madalya', renk: '#1F8A57', zemin: 'yesil', baslik: `${d.plan.oruc} saat tamam!`, buyuk: sureYaz(s.gecen), ek: 'oldu', alt: s.siradaki > H.simdiDk() ? `Planında ilk öğün ${H.saateYaz(s.siradaki)}. Acıktıysan şimdi de yiyebilirsin.` : 'Yiyebilirsin. İlk öğününü yazınca yemek penceren açılır.' }),
  uzun: (s) => ({ poz: 'k-merak', renk: '#B3201A', zemin: 'sari', baslik: 'Çok uzun sürdü', buyuk: sureYaz(s.gecen), ek: 'oldu', alt: 'Artık bir şeyler ye. Yediysen öğününü yaz, sayaç düzelsin.' }),
  bilinmiyor: () => ({ poz: 'k-merak', renk: '#5B45B0', zemin: 'mor', baslik: 'Son öğününü yaz', buyuk: '', ek: '', alt: 'Orucu son öğününün saatinden sayıyorum. Öğün ekleyince sayaç başlar.' }),
};
function orucKartCiz() {
  const k = $('#oruc-kart'); k.hidden = !d.plan || gun !== H.gunAnahtari(); if (k.hidden) return;
  const s = orucHali(), sonraki = gununPlani().siradaki, sy = sonraki && `Sıradaki öğün ${sonraki.saat}, yaklaşık ${tr(sonraki.kcal)} kalori`;
  const y = s && ORUC_YAZI[s.evre](s), alt = !s || s.evre === 'yemek' ? sy || 'Bugünkü öğünlerin tamam' : s.evre === 'oruc' ? `Bitiş ${H.saateYaz(s.bit)}, ${sureYaz(s.kalan)} kaldı`  : s.evre === 'tamam' ? 'Yiyebilirsin' : s.evre === 'uzun' ? 'Bir şeyler ye ya da öğününü yaz' : 'Öğün ekleyince sayaç başlar';
  k.replaceChildren(s ? halka(s.toplam ? s.gecen / s.toplam : 0, null, y.renk) : resim('i-sure'), el('span', {}, el('b', {}, !s ? 'Öğün planın' : s.evre === 'yemek' ? `Pencere açık, ${sureYaz(s.kalan)} kaldı` : s.evre === 'bilinmiyor' ? y.baslik : `${y.baslik}${s.evre === 'oruc' ? `, ${sureYaz(s.gecen)}` : ''}`), el('small', {}, alt)));
}
function orucUst() {
  const s = orucHali(), y = s ? ORUC_YAZI[s.evre](s) : { poz: 'k-yemek', zemin: 'sari', baslik: 'Öğün planın', alt: 'Oruç kapalı. Öğünlerini saatlerine göre planlıyorum.' };
  return el('div', { id: 'oruc-ust', class: `kutu oruc-ust ${y.zemin}` }, el('h2', {}, y.baslik), s ? halka(s.toplam ? s.gecen / s.toplam : 0, y.poz, y.renk) : resim(y.poz), y.buyuk ? el('p', { class: 'buyuk' }, y.buyuk, el('small', {}, ` ${y.ek}`)) : '', el('p', {}, y.alt));
}
let orucKayma = 0;
function orucCiz() {
  const bas = el('h1', {}, 'Oruç ve öğün'), kok = $('#g-oruc');
  if (!d.plan) {
    kok.replaceChildren(bas, el('div', { class: 'kutu oruc-ust mor' }, resim('k-saat'), el('h2', {}, 'Kaç saat oruç tutmalısın?'), el('p', {}, 'Dört kısa soruya cevap ver. Sana uygun süreyi, yemek pencereni ve öğün saatlerini çıkarayım.'), el('button', { type: 'button', class: 'ana', onclick: () => git('plan') }, 'Planımı çıkar')),
      orucBilgi()); return;
  }
  const bg = H.gunAnahtari(), p = gununPlani(), g = H.gunlukSaatler(d.ogunler), hb = H.gunKaydir(H.haftaBasi(bg), orucKayma * 7), gunler = Array.from({ length: 7 }, (_, i) => { const x = H.gunKaydir(hb, i); return { gun: x, veri: g[x] }; });
  const olculen = gunler.filter((x) => x.veri?.oruc), ort = olculen.length ? olculen.reduce((t, x) => t + x.veri.oruc, 0) / olculen.length : 0, tutan = olculen.filter((x) => H.orucTuttu(x.veri.oruc, d.plan.oruc)).length;
  const k = H.orucKademesi({ plan: d.plan, ogunler: d.ogunler, bugun: bg }), kay = (n) => { orucKayma += n; orucCiz(); };
  kok.replaceChildren(bas, orucUst(),
    el('button', { type: 'button', class: 'ana', style: 'margin:14px 0 5px', onclick: () => { gun = bg; ogunAc(); } }, resim('i-dolukase'), 'Öğün ekle'),
    k ? el('div', { class: 'kutu oneri-kutu', style: 'margin-top:14px' }, el('p', {}, k.yon === 'yukari' ? `Son iki haftada ${k.gun} günün ${k.tuttu} gününde ${d.plan.oruc} saati tutturdun. İstersen ${k.saat} saate geçebilirsin, geçmen şart değil.` : `${d.plan.oruc} saat zor geliyor gibi: ${k.gun} günün ${k.tuttu} gününde tuttu. ${k.saat} saat daha sürdürülebilir olur.`), el('button', { type: 'button', class: 'ana', onclick: () => { d.plan = { ...d.plan, oruc: k.saat, bas: H.pencereBasi(d.plan.bas, k.saat), kuruldu: bg }; if (yaz()) { orucCiz(); bildir(`Yeni planın ${k.saat} saat`); } } }, `${k.saat} saate geç`)) : '',
    el('h2', {}, 'Bugünkü öğünlerin'),
    el('div', { class: 'kutu liste-kutu' }, p.satirlar.map((x, i) => el('div', { class: `plan-ogun${x.kume ? ' yendi' : p.kapandi ? ' gecti' : ''}` }, el('b', {}, x.kume ? '✓' : p.kapandi ? '–' : x.saat), el('span', {}, `${i + 1}. öğün`), el('span', { class: 'deger' }, x.kume ? `${x.kume.an === null ? '' : `${H.saateYaz(x.kume.an)}, `}${tr(x.kume.kcal)} kalori` : p.kapandi ? 'yenmedi' : `${tr(x.pay.kcal)} kalori, ${tr(x.pay.protein)} g protein`))),
      p.kapandi && p.kalanOgun && p.kalanKcal > 150 ? el('p', { class: 'ikincil', style: 'padding:8px 4px' }, `Yemek penceren kapandı, bugün ${tr(p.kalanKcal)} kalori eksik kaldı. Çok açsan küçük bir öğün ye, yarın planına dönersin.`) : '',
      !p.kalanOgun && p.kalanKcal > 150 ? el('p', { class: 'ikincil', style: 'padding:8px 4px' }, `${tr(p.kalanKcal)} kalorin daha var. Açsan küçük bir öğün ekleyebilirsin.`) : ''),
    el('h2', {}, 'Hangi saatte yedin?'),
    el('div', { class: 'kutu' }, el('div', { class: 'donem', style: 'margin-top:-8px' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Önceki hafta', onclick: () => kay(-1) }, '‹'), el('b', {}, donemAdi('hafta', { bas: hb, bit: H.gunKaydir(hb, 6) })), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sonraki hafta', disabled: orucKayma >= 0, onclick: () => kay(1) }, '›')),
      saatGrafigi({ gunler, plan: d.plan, bugun: bg }), el('div', { class: 'anahtar' }, el('span', {}, el('i', { class: 'i-nokta' }), 'Öğün'), d.plan.oruc && el('span', {}, el('i', { class: 'i-bant' }), 'Yemek penceren')),
      el('p', { style: 'margin-top:10px' }, olculen.length ? `Ortalama oruç ${sureUzun(ort)}.${d.plan.oruc ? ` ${olculen.length} günün ${tutan} gününde hedefi tutturdun.` : ''} Günlerin altındaki sayı, o sabaha kadar kaç saat aç kaldığın.` : 'Üst üste iki gün saatli öğün yazınca oruç süren burada görünür.')),
    el('h2', {}, 'Planın'),
    el('div', { class: 'kutu' }, el('p', { class: 'buyuk' }, d.plan.oruc ? `${d.plan.oruc} saat` : 'Oruç yok', d.plan.oruc ? el('small', {}, ' oruç') : ''), el('p', { style: 'margin-top:6px' }, `${d.plan.oruc ? `Yemek penceresi ${pencere(d.plan)}, ` : `İlk öğün ${H.saateYaz(H.dakikaya(d.plan.bas))}, `}günde ${d.plan.ogun} öğün.`),
      el('div', { class: 'yigin' }, el('button', { type: 'button', onclick: () => git('plan', 'duzenle') }, 'Planı düzenle'), el('button', { type: 'button', class: 'sade', onclick: () => git('plan') }, 'Soruları yeniden cevapla'))),
    orucBilgi());
}
function orucBilgi() {
  return el('details', { class: 'kutu kaynak', style: 'margin-top:14px' }, el('summary', {}, 'Oruç gerçekten işe yarıyor mu?'),
    el('p', {}, 'Asıl kilo verdiren kalori açığı, oruç buna küçük bir katkı yapıyor. 30 deneyin toplu sonucunda aynı kaloriyi yiyenlerde bile ortalama 1,5 kilo fark çıktı. Bunun bir kısmı kas olduğu için proteinini ihmal etme.'),
    el('p', {}, 'Su, sade çay ve sade kahve orucu bozmaz. Süt, şeker ve kalorili içecekler bozar.'),
    el('p', {}, 'Başın dönerse, titrersen ya da çok halsiz kalırsan orucu bırak ve bir şeyler ye. Süreyi tutturmak bundan önemli değil.'));
}
function planCiz(tek) {
  planAc($('#g-plan'), { plan: tek === 'duzenle' ? d.plan : null, vazgec: () => git('oruc'), bitti: (y) => { d.plan = { ...y, kuruldu: d.plan?.oruc === y.oruc ? d.plan.kuruldu : H.gunAnahtari() }; if (yaz()) { orucKayma = 0; git('oruc'); bildir('Planın hazır'); } } });
}

/* ---------- Egzersiz ---------- */
const EGZ_IKON = { yuruyus: 'e-yuruyus', kosu: 'e-kosu', bisiklet: 'i-bisiklet', eliptik: 'e-eliptik', kurek: 'e-kurek', yuzme: 'e-yuzme', ip: 'e-ip', futbol: 'e-futbol', agirlik: 'i-halter', diger: 'i-ates' };
const eg = { tur: 'hafta', kayma: 0, olcu: 'kcal' };
const sonKilo = () => (Object.keys(d.kilo).length ? H.kiloEgilimi(d.kilo).at(-1).ortalama : d.profil.kilo);
function dilimli(ad, secenek, secili, sec) {
  return el('div', { class: 'dilimli', role: 'group', 'aria-label': ad }, Object.entries(secenek).map(([k, m]) => el('button', { type: 'button', 'aria-pressed': String(k === secili), onclick: () => sec(k) }, m)));
}
function egzersizCiz() {
  const bg = H.gunAnahtari(), hb = H.haftaBasi(bg), hafta = H.egzersizOzeti(d.egzersiz, hb, H.gunKaydir(hb, 6)), kalan = H.HAFTALIK_DAKIKA - hafta.esdeger;
  const p = H.donem(eg.tur, bg, eg.kayma), s = H.egzersizOzeti(d.egzersiz, p.bas, p.bit), o = H.donem(eg.tur, bg, eg.kayma - 1), once = H.egzersizOzeti(d.egzersiz, o.bas, o.bit);
  const degis = (y) => { Object.assign(eg, y); egzersizCiz(); };
  const liste = d.egzersiz.filter((e) => e.gun >= p.bas && e.gun <= p.bit).sort((a, b) => (a.gun === b.gun ? b.zaman - a.zaman : a.gun < b.gun ? 1 : -1));
  const oncekiAd = { hafta: 'Önceki hafta', ay: 'Önceki ay', '6ay': 'Önceki 6 ay' }[eg.tur];
  $('#g-egzersiz').replaceChildren(el('h1', {}, 'Egzersiz'),
    el('div', { class: 'kutu egz-ust' }, el('div', { class: 'egz-yazi' }, el('p', {}, 'Bu hafta'), el('p', { class: 'buyuk' }, tr(hafta.dk), el('small', {}, ' dakika')), el('p', {}, `${tr(hafta.kcal)} kalori yaktın`)), resim('k-kos'),
      el('div', { class: 'egz-hedef' }, el('div', { class: 'cubuk', role: 'progressbar', 'aria-label': 'Haftalık 150 dakika', 'aria-valuemin': 0, 'aria-valuemax': H.HAFTALIK_DAKIKA, 'aria-valuenow': Math.min(hafta.esdeger, H.HAFTALIK_DAKIKA) }, el('i', { style: `width:${Math.min(100, (hafta.esdeger / H.HAFTALIK_DAKIKA) * 100)}%` })),
        el('p', {}, kalan > 0 ? `Haftalık 150 dakikaya ${tr(kalan)} kaldı. Koşu gibi yoğun dakikalar iki sayılır, ağırlık bu hedefe girmez.` : 'Haftalık 150 dakikayı doldurdun!'))),
    el('button', { type: 'button', class: 'ana', style: 'margin:14px 0 5px', onclick: () => egzersizAc() }, 'Egzersiz ekle'),
    el('div', { class: 'kutu', style: 'margin-top:14px' }, dilimli('Dönem', { hafta: 'Hafta', ay: 'Ay', '6ay': '6 ay' }, eg.tur, (k) => degis({ tur: k, kayma: 0 })),
      el('div', { class: 'donem' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Önceki dönem', onclick: () => degis({ kayma: eg.kayma - 1 }) }, '‹'), el('b', {}, donemAdi(eg.tur, p)), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Sonraki dönem', disabled: eg.kayma >= 0, onclick: () => degis({ kayma: eg.kayma + 1 }) }, '›')),
      el('div', { class: 'uclu' }, [[s.adet, 'egzersiz'], [s.dk, 'dakika'], [s.kcal, 'kalori']].map(([n, m]) => el('div', {}, el('b', {}, tr(n)), el('small', {}, m)))),
      cubukGrafik({ tur: eg.tur, olcu: eg.olcu, bugun: bg, birim: eg.olcu === 'kcal' ? 'kalori' : 'dakika', bosTepe: eg.olcu === 'kcal' ? 400 : 60, bos: 'egzersiz yok', yaz: (v) => `${tr(v.dk)} dakika, ${tr(v.kcal)} kalori`, veri: p.cubuklar.map((c) => ({ ...c, ...H.egzersizOzeti(d.egzersiz, c.bas, c.bit) })) }),
      dilimli('Grafikte göster', { kcal: 'Kalori', dk: 'Dakika' }, eg.olcu, (k) => degis({ olcu: k })),
      once.adet ? el('p', { class: 'ikincil', style: 'margin-top:12px' }, `${oncekiAd} ${tr(once.dk)} dakika, ${tr(once.kcal)} kaloriydi.`) : ''),
    el('h2', {}, 'Yaptıkların'),
    el('div', { class: 'liste' }, liste.length ? liste.map((e) => el('button', { type: 'button', class: 'satir', onclick: () => egzersizAc(e) }, resim(EGZ_IKON[e.tur]), el('span', {}, el('b', {}, H.EGZERSIZ[e.tur].ad), el('small', { class: 'ikincil' }, `${gunAdi(e.gun)}, ${tr(e.dk)} dakika`)), el('span', { class: 'deger' }, tr(e.kcal)))) : el('p', { class: 'bos-yazi' }, 'Bu dönemde egzersiz yok.')),
    el('p', { class: 'ikincil', style: 'margin:20px 6px 0' }, 'Yaktığın kalori günlük kalori hedefine eklenmez. Hedefin seçtiğin hareket düzeyindeki sporu zaten içeriyor, eklersek iki kez sayılırdı. O günün su hedefi ise saat başına yarım litre artar.'));
}
function egzersizAc(eski) {
  const k = $('#ogun-d'), bg = H.gunAnahtari(); let elle = Boolean(eski);
  const dk = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: eski ? String(eski.dk) : '' }), kcal = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: eski ? String(eski.kcal) : '' });
  const tarih = el('input', { type: 'date', max: bg, value: eski?.gun ?? bg }), hata = el('p', { class: 'hata', role: 'alert' }), not = el('p', { class: 'ikincil', role: 'status' });
  const tur = () => form.querySelector('[name=tur]:checked').value;
  const tahmin = () => {
    hata.textContent = ''; dk.removeAttribute('aria-invalid');
    const n = H.sayi(dk.value), t = n >= 1 && n <= 600 ? H.egzersizKalorisi(tur(), n, sonKilo()) : null;
    if (!elle) kcal.value = t ?? '';
    not.textContent = t === null ? 'Dakikayı yazınca kaloriyi kilona göre tahmin ederim.' : `Kilona göre tahminim ${tr(t)} kalori. Makinede ya da saatinde yazanı da girebilirsin, ama makineler gerçekten fazla gösterebilir.`;
  };
  dk.addEventListener('input', tahmin); kcal.addEventListener('input', () => { elle = kcal.value.trim() !== ''; hata.textContent = ''; kcal.removeAttribute('aria-invalid'); });
  const form = el('form', { class: 'dizi', novalidate: true, onsubmit: (ev) => {
    ev.preventDefault(); const n = H.sayi(dk.value), c = H.sayi(kcal.value), dkKotu = !(n >= 1 && n <= 600), kKotu = !(c >= 1 && c <= 5000);
    dk.setAttribute('aria-invalid', dkKotu); kcal.setAttribute('aria-invalid', !dkKotu && kKotu);
    if (dkKotu) { hata.textContent = 'Süreyi 1 ile 600 dakika arasında yaz.'; dk.focus(); return; }
    if (kKotu) { hata.textContent = 'Yakılan kaloriyi 1 ile 5.000 arasında yaz.'; kcal.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih.value) || tarih.value > bg || tarih.value < '2020-01-01') { hata.textContent = 'Bugün ya da geçmiş bir gün seç.'; return; }
    const y = { gun: tarih.value, tur: tur(), dk: Math.round(n), kcal: Math.round(c) }, onceki = d.egzersiz;
    d.egzersiz = eski ? onceki.map((x) => (x.id === eski.id ? { ...eski, ...y } : x)) : [...onceki, { id: kimlik(), zaman: Date.now(), ...y }];
    if (!yaz()) return; k.close(); eg.kayma = 0; egzersizCiz();
    if (!eski) { window.scrollTo({ top: 0, behavior: 'smooth' }); bildir(`${H.EGZERSIZ[y.tur].ad} eklendi`, () => { d.egzersiz = onceki; yaz(); egzersizCiz(); }); }
  } },
    el('div', { class: 'egz-tur', role: 'radiogroup', 'aria-label': 'Ne yaptın?' }, Object.entries(H.EGZERSIZ).map(([v, e]) => el('label', {}, el('input', { type: 'radio', name: 'tur', value: v, checked: v === (eski?.tur ?? d.egzersiz.at(-1)?.tur ?? 'yuruyus'), onchange: () => tahmin() }), el('span', {}, resim(EGZ_IKON[v]), e.ad)))),
    el('div', { class: 'iki' }, el('label', {}, 'Dakika', dk), el('label', {}, 'Yakılan kalori', kcal)), not, el('label', {}, 'Gün', tarih), hata,
    el('button', { class: 'ana' }, eski ? 'Kaydet' : 'Ekle'),
    eski && el('button', { type: 'button', class: 'sade tehlike', onclick: () => { const onceki = d.egzersiz; d.egzersiz = onceki.filter((x) => x.id !== eski.id); yaz(); k.close(); egzersizCiz(); bildir('Egzersiz silindi', () => { d.egzersiz = onceki; yaz(); egzersizCiz(); }); } }, 'Egzersizi sil'));
  k.replaceChildren(el('div', { class: 'd-ust' }, el('h2', { id: 'ogun-baslik' }, eski ? 'Egzersizi düzenle' : 'Egzersiz ekle'), el('button', { type: 'button', class: 'sade', onclick: () => k.close() }, 'Kapat')), form);
  tahmin(); k.showModal(); k.scrollTop = 0;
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
    const kaydet = () => { d.kilo[bg] = Math.round(k * 10) / 10; if (yaz()) { kiloCiz(); bildir(`${tr(k, 1)} kilo kaydedildi`); odulKontrol(900); } };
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
    if (ilk) { git('bugun'); pozGoster('k-sevinc', 2200); cal('hav', 0.2); } else { git('ayar'); bildir('Kaydedildi'); }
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
  } }, el('label', {}, 'Kalori', g('kcal', h.kcal)), el('div', { class: 'iki' }, el('label', {}, 'Su (ml)', g('su', h.su)), el('label', {}, 'Protein (gram)', g('protein', h.protein))), el('p', { class: 'ikincil' }, `Geri kalan kalori yaklaşık ${tr(H.makrolar(h).karb)} g karbonhidrat ve ${tr(H.makrolar(h).yag)} g yağ eder.`), hata, el('button', { class: 'ana' }, 'Hedefleri kaydet'));
  const dosya = el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: () => yedekYukle(dosya) });
  $('#g-ayar').replaceChildren(el('h1', {}, 'Ayarlar'),
    el('div', { class: 'kutu liste-kutu' }, SORULAR.filter((s) => s.alan !== 'kilo').map((s) => el('button', { type: 'button', class: 'ayar-satir', onclick: () => git('kurulum', s.alan) }, el('span', {}, s.etiket), el('b', {}, s.yaz(d.profil))))),
    el('h2', {}, 'Günlük hedeflerin'), el('div', { class: 'kutu' }, form),
    el('details', { class: 'kutu kaynak' }, el('summary', {}, 'Bu sayılar nereden geliyor?'),
      el('p', {}, 'Kalori: Mifflin-St Jeor denklemi ve hareket düzeyin. Hareketsiz gün için Avrupa Gıda Güvenliği Otoritesi (EFSA), diğerleri için ABD Ulusal Akademileri değerleri.'),
      el('p', {}, 'Su: kilo başına 30 ml içecek. EFSA ve ABD Ulusal Akademileri sınırlarının içinde tutulur. Çay, kahve ve ayran da sayılır, yemekteki su sayılmaz.'),
      el('p', {}, 'Protein: kilo başına 1,4–1,6 gram, Uluslararası Spor Beslenmesi Derneği aralığı. Yağ kalorinin yaklaşık yüzde 30\'u, kalanı karbonhidrat.'),
      el('p', {}, 'Egzersiz: 2024 Fiziksel Aktivite Kataloğu. Haftalık 150 dakika Dünya Sağlık Örgütü önerisi.'),
      el('p', {}, 'Oruç: önerim şu an kaç saat aç kaldığına göre bir basamak üstü. Yemek penceresi 8 saatin altına inenlerde kalp riskiyle ilişki bulunduğu için 16 saatin üstünü önermiyorum.'),
      el('p', {}, 'Hepsi ortalama değerdir. Kişiye göre en doğru sayıyı iki haftalık kilo gidişin verir.')),
    ...(zilHazir() ? [el('h2', {}, 'Hatırlatma'), hatirlatmaKutusu({ kopyala, bildir, degisti: ozetGuncelle })] : []),
    el('h2', {}, 'Ses ve titreşim'), el('div', { class: 'kutu liste-kutu' }, anahtar('Sesler', 'ses'), titresimVar() && anahtar('Titreşim', 'titresim')),
    el('h2', {}, 'Yedek'), el('div', { class: 'kutu' }, el('p', {}, d.yedekGunu ? `Son yedek: ${gunAdi(d.yedekGunu)}.` : 'Kayıtların yalnız bu telefonda. Uygulamayı silersen onlar da gider, ayda bir yedek al.'),
      el('div', { class: 'yigin' }, el('button', { type: 'button', onclick: yedekAl }, 'Yedeği dışa aktar'), el('button', { type: 'button', onclick: () => dosya.click() }, 'Yedekten geri yükle'), dosya)),
    el('p', { class: 'ikincil', style: 'margin:22px 6px 0' }, 'Gece 04.00\'e kadar eklediklerin önceki güne yazılır. Geçmiş bir güne öğün eklemek için Bugün sayfasındaki oklarla o güne git.'),
    el('button', { type: 'button', class: 'sade tehlike', style: 'margin-top:14px;width:100%', onclick: async () => { if (await onayla('Bütün kayıtlar silinsin mi?', 'Öğünlerin, suyun, egzersizlerin ve tartımların bu telefondan silinir. Yedeğin yoksa geri getiremezsin.', 'Hepsini sil')) { d = bosVeri(); hisAyari(d.ayar); yaz(); git('kurulum'); } } }, 'Bütün kayıtları sil'));
}
function anahtar(ad, alan) {
  return el('button', { type: 'button', class: 'ayar-satir', role: 'switch', 'aria-checked': String(d.ayar[alan] !== false), 'data-ses': 'yok', onclick: (e) => { const b = e.currentTarget, acik = d.ayar[alan] === false; d.ayar = { ...d.ayar, [alan]: acik }; yaz(); hisAyari(d.ayar); b.setAttribute('aria-checked', String(acik)); if (acik) { if (alan === 'ses') cal('seri'); titret(30); } } }, el('span', {}, ad), el('i', { class: 'salter' }));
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
  const eski = d; d = { ...bosVeri(), hesapSurumu: 1, ...y }; hisAyari(d.ayar); hesapGuncelle(); if (yaz()) { gun = H.gunAnahtari(); git('bugun'); bildir('Yedek yüklendi', () => { d = eski; yaz(); git(d.profil ? 'bugun' : 'kurulum'); }); }
}

/* ---------- Gezinme ---------- */
function git(s, tek) {
  if (!d.profil) s = 'kurulum';
  const once = sira(sayfa), g = $(`#g-${s}`), fark = altSayfa(s) ? 1 : altSayfa(sayfa) && s === 'bugun' ? -1 : once < 0 || sira(s) < 0 ? 0 : sira(s) - once;
  gorun(s); ciz(tek); window.scrollTo(0, 0);
  g.classList.remove('sagdan', 'soldan'); if (fark) { void g.offsetWidth; g.classList.add(fark > 0 ? 'sagdan' : 'soldan'); }
}
const SIRA = ['bugun', 'oruc', 'egzersiz', 'kilo', 'ayar'], sira = (s) => SIRA.indexOf(s), ALT = ['seri', 'harcama'], altSayfa = (s) => ALT.includes(s); // alt sayfalar Bugün'den açılır
function isaretKoy(i, yumusak = true) { const x = $('#menu .isaret'); x.classList.toggle('surukle', !yumusak); x.style.transform = `translateX(calc(${i} * (100% + 4px)))`; }
function gorun(s) {
  sayfa = s; const menu = altSayfa(s) ? 'bugun' : s;
  for (const x of [...SIRA, ...ALT, 'plan', 'kurulum']) $(`#g-${x}`).hidden = x !== s;
  $('#menu').hidden = s === 'kurulum' || s === 'plan';
  document.querySelectorAll('#menu button').forEach((b) => (b.dataset.git === menu ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (sira(menu) >= 0) isaretKoy(sira(menu));
}
function ciz(tek) {
  renkler(); if (sayfa === 'kurulum') kurulumCiz(tek); else if (sayfa === 'plan') planCiz(tek); else CIZ[sayfa]();
}
const CIZ = { bugun: () => bugunCiz(), oruc: orucCiz, egzersiz: egzersizCiz, kilo: kiloCiz, ayar: ayarCiz, seri: seriCiz, harcama: harcamaCiz };
function renkler() {
  const st = new Date().getHours(), gece = st >= 20 || st < 6;
  document.body.classList.toggle('gece', gece);
  $('meta[name=theme-color]').content = sayfa === 'bugun' ? (gece ? '#4F4B9A' : '#FFD25A') : sayfa === 'kurulum' || sayfa === 'plan' ? '#FFD25A' : '#F6F2F8';
}
$('#gun-geri').onclick = () => { pozKapat(); gun = H.gunKaydir(gun, -1); bugunCiz(); };
$('#gun-ileri').onclick = () => { if (gun < H.gunAnahtari()) { gun = H.gunKaydir(gun, 1); bugunCiz(); } };
document.querySelectorAll('[data-su]').forEach((b) => { b.onclick = () => suEkle(Number(b.dataset.su)); });
$('#su-geri').onclick = suGeri;
$('#ekle').onclick = () => ogunAc();
$('#egz-serit').onclick = () => git('egzersiz');
$('#oruc-kart').onclick = () => git('oruc');
$('#para-kart').onclick = () => { const no = (g) => Number(g.slice(0, 4)) * 12 + Number(g.slice(5, 7)); Object.assign(hr, { tur: 'ay', kayma: no(gun) - no(H.gunAnahtari()) }); git('harcama'); }; // bakılan günün ayı açılır
$('#seri-kart').onclick = () => { haftaKayma = 0; git('seri'); };
$('#ozet-kart').onclick = () => { haftaKayma = -1; git('seri'); $('#g-seri h2').scrollIntoView({ block: 'start' }); };
document.querySelectorAll('main > section').forEach((g) => g.addEventListener('animationend', (e) => { if (e.target === g) g.classList.remove('sagdan', 'soldan'); }));
hisAyari(d.ayar); const his = hisKur();
kaydirKur({
  kok: $('#kok'), simdi: () => sayfa, bolum: (ad) => $(`#g-${ad}`), basladi: () => { his.birak(); $(`#g-${sayfa}`).classList.remove('sagdan', 'soldan'); },
  komsu: (yon) => (altSayfa(sayfa) ? (yon < 0 ? 'bugun' : null) : sira(sayfa) < 0 ? null : SIRA[sira(sayfa) + yon] ?? null),
  hazirla: (ad) => { if (ad === 'bugun') gun = H.gunAnahtari(); $(`#g-${ad}`).hidden = false; CIZ[ad](); },
  bitir: (ad) => { gorun(ad); renkler(); window.scrollTo(0, 0); cal('gecis'); titret(6); },
  ilerle: (oran, ad, yumusak) => isaretKoy(altSayfa(sayfa) ? 0 : sira(sayfa) + (ad ? oran : 0), Boolean(yumusak)),
});
$('#menu').onclick = (e) => { const b = e.target.closest('[data-git]'); if (b) { if (b.dataset.git === 'bugun') gun = H.gunAnahtari(); git(b.dataset.git); } };
$('#ogun-d').addEventListener('click', (e) => { if (e.target === e.currentTarget && ![...e.currentTarget.querySelectorAll('input[type=text]')].some((i) => i.value)) e.currentTarget.close(); });
// Uygulama gece açık kalırsa yeni güne geç
let sonGun = H.gunAnahtari();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !d.profil) return;
  if (d.plan && sayfa === 'bugun') orucKartCiz(); else if (d.plan && sayfa === 'oruc') $('#oruc-ust')?.replaceWith(orucUst());
  const s = H.gunAnahtari(); if (s !== sonGun) { if (gun === sonGun) gun = s; sonGun = s; if (!$('dialog[open]') && sayfa !== 'kurulum') ciz(); }
});
// Sayaç yarım dakikada bir ilerler
setInterval(() => { if (!d.plan || kayiyor() || document.visibilityState !== 'visible') return; if (sayfa === 'bugun') orucKartCiz(); else if (sayfa === 'oruc') $('#oruc-ust')?.replaceWith(orucUst()); }, 30 * 1000);
setInterval(() => { if (sayfa === 'bugun' && d.profil && !kayiyor() && document.visibilityState === 'visible' && $('#poz').hidden && !$('dialog[open]')) ciz(); }, 5 * 60 * 1000);
document.querySelectorAll('#uzun img').forEach((i) => i.addEventListener('load', uclariOlc));
window.addEventListener('resize', uclariOlc);
const guncel = d.profil && hesapGuncelle();
if (guncel) { if (yaz()) setTimeout(() => bildir(`Hedeflerin güncellendi: ${guncel}`), 600); }
git('bugun'); odulKontrol(1400);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((e) => console.error(e));
if (d.profil) { ozetYaz(); if (zilHazir()) adresKontrol().then((x) => { if (x) bildir('Bildirim ayarın değişti. Ayarlar > Hatırlatma bölümüne bak.'); }); }
