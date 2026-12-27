// Açılış: her sayfada tek soru. Ayarlar'dan tek bir soruyu düzeltmek için de aynı sayfalar kullanılır.
import * as H from './hesap.js?v=e369f542b0';
import { el, resim, tr } from './arac.js?v=e369f542b0';

const HAREKET = {
  az: ['i-koltuk', 'Çoğunlukla oturarak', 'Ders, bilgisayar'],
  orta: ['i-ayakkabi', 'Biraz hareketli', 'Haftada 1–3 gün spor ya da bolca yürüyüş'],
  cok: ['i-bisiklet', 'Hareketli', 'Haftada 3–5 gün spor'],
  agir: ['i-halter', 'Çok hareketli', 'Her gün ağır spor ya da bedensel iş'],
};
const HIZ = { 0.25: ['i-kaplumbaga', 'Rahat', 'Haftada 0,25 kg'], 0.5: ['i-kopek', 'Dengeli', 'Haftada 0,5 kg'], 0.75: ['i-tavsan', 'Zorlayıcı', 'Haftada 0,75 kg'] };

export const SORULAR = [
  { alan: 'ad', renk: 'sari', poz: 'k-kutu', soru: () => 'Köpeğinin adı ne olsun?', alt: () => 'Her gün onunla görüşeceksin.', etiket: 'Köpeğinin adı', yaz: (p) => p.ad },
  { alan: 'isim', renk: 'pembe', poz: 'k-otur', soru: () => 'Senin adın ne?', alt: (y) => `${y.ad || 'Köpeğin'} sana böyle seslenecek.`, etiket: 'Senin adın', yaz: (p) => p.isim || 'Yazılmadı' },
  { alan: 'cinsiyet', renk: 'mor', poz: 'k-merak', soru: () => 'Erkek misin, kadın mı?', alt: () => 'Vücudunun harcadığı kalori buna göre değişiyor.', etiket: 'Cinsiyet', yaz: (p) => (p.cinsiyet === 'erkek' ? 'Erkek' : 'Kadın') },
  { alan: 'yas', renk: 'sari', poz: 'k-pasta', soru: () => 'Kaç yaşındasın?', etiket: 'Yaş', yaz: (p) => `${p.yas}` },
  { alan: 'boy', renk: 'yesil', poz: 'k-boy', soru: () => 'Boyun kaç?', etiket: 'Boy', yaz: (p) => `${tr(p.boy, p.boy % 1 ? 1 : 0)} cm` },
  { alan: 'kilo', renk: 'mavi', poz: 'k-tarti', soru: () => 'Şu an kaç kilosun?', alt: () => 'Tam bilmiyorsan yaklaşık yaz, sonra tartılırsın.', etiket: 'Başlangıç kilosu', yaz: (p) => `${tr(p.kilo, 1)} kg` },
  { alan: 'hedefKilo', renk: 'pembe', poz: 'k-sevinc', soru: () => 'Kaç kilo olmak istiyorsun?', etiket: 'Hedef kilo', yaz: (p) => `${tr(p.hedefKilo, 1)} kg` },
  { alan: 'hareket', renk: 'yesil', poz: 'k-kos', soru: () => 'Günün nasıl geçiyor?', etiket: 'Hareket', yaz: (p) => HAREKET[p.hareket][1] },
  { alan: 'hiz', renk: 'mor', poz: 'k-kos', soru: () => 'Ne hızla gidelim?', etiket: 'Hız', yaz: (p) => HIZ[p.hiz]?.[2] ?? `Haftada ${tr(p.hiz, 2)} kg` },
];
const CETVEL = {
  yas: { min: 18, max: 100, adim: 1, buyuk: 5, etiket: 5, birim: 'yaş', ilk: () => 25 },
  boy: { min: 130, max: 230, adim: 1, buyuk: 10, etiket: 10, birim: 'cm', ilk: () => 170 },
  kilo: { min: 35, max: 300, adim: 0.1, buyuk: 10, etiket: 10, birim: 'kg', ilk: () => 75 },
  hedefKilo: { min: 35, max: 300, adim: 0.1, buyuk: 10, etiket: 10, birim: 'kg', ilk: (y) => Math.max(Math.ceil(18.5 * (y.boy / 100) ** 2), Math.round(y.kilo - 5)) },
};

// Parmakla kaydırılan cetvel; sayıya dokunup elle de yazılabilir.
function cetvel({ min, max, adim, buyuk, etiket, birim }, deger, ad, degisti) {
  const PX = 10, n = Math.round((max - min) / adim), hane = adim < 1 ? 1 : 0;
  const sinirla = (v) => Math.min(max, Math.max(min, Math.round((v - min) / adim) * adim + min));
  let v = sinirla(deger), yaziliyor = false, kare = 0;
  const giris = el('input', { type: 'text', class: 'cet-sayi', inputmode: hane ? 'decimal' : 'numeric', 'aria-label': `${ad}, ${birim}`, autocomplete: 'off', value: tr(v, hane) });
  const ic = el('div', { class: 'cet-ic' }); ic.style.width = `${n * PX}px`; ic.style.setProperty('--buyuk', `${buyuk * PX}px`);
  // İlk büyük çizgi yuvarlak bir sayıya denk gelsin
  const kayma = Math.round(((Math.ceil(min / (buyuk * adim) - 1e-9) * buyuk * adim) - min) / adim); ic.style.setProperty('--kayma', `${kayma * PX}px`);
  for (let i = kayma; i <= n; i += etiket) { const s = el('span', {}, tr(min + i * adim)); s.style.left = `${i * PX}px`; ic.append(s); }
  const serit = el('div', { class: 'cet-serit', 'aria-hidden': 'true' }, ic);
  const yerlestir = (yumusak) => serit.scrollTo({ left: Math.round((v - min) / adim) * PX, behavior: yumusak ? 'smooth' : 'instant' });
  const bildir = () => degisti(Math.round(v * 10) / 10);
  serit.addEventListener('scroll', () => { if (yaziliyor || kare) return; kare = requestAnimationFrame(() => { kare = 0; if (!serit.isConnected) return; /* sayfa değişti, sıfırlanan kaydırma değeri bozmasın */ const y = sinirla(min + (serit.scrollLeft / PX) * adim); if (Math.abs(y - v) > 1e-6) { v = y; giris.value = tr(v, hane); bildir(); } }); });
  giris.addEventListener('focus', () => { yaziliyor = true; giris.select(); });
  giris.addEventListener('input', () => { const y = H.sayi(giris.value); degisti(Number.isFinite(y) ? y : NaN); if (y >= min && y <= max) { v = sinirla(y); yerlestir(false); } });
  giris.addEventListener('blur', () => { const y = H.sayi(giris.value); if (y >= min && y <= max) { v = sinirla(y); giris.value = tr(v, hane); } yerlestir(false); setTimeout(() => { yaziliyor = false; }, 60); });
  giris.addEventListener('keydown', (e) => { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); v = sinirla(v + (e.key === 'ArrowUp' ? adim : -adim)); giris.value = tr(v, hane); yerlestir(false); bildir(); });
  // Bilgisayarda fareyle sürükleme
  serit.addEventListener('pointerdown', (e) => {
    giris.blur(); if (e.pointerType !== 'mouse') return; e.preventDefault(); const x = e.clientX, s = serit.scrollLeft; serit.setPointerCapture(e.pointerId);
    const git = (m) => { serit.scrollLeft = s - (m.clientX - x); }; const birak = () => { serit.removeEventListener('pointermove', git); yerlestir(true); };
    serit.addEventListener('pointermove', git); serit.addEventListener('pointerup', birak, { once: true });
  });
  const kap = el('div', { class: 'cetvel' }, el('label', { class: 'cet-ust' }, giris, el('span', {}, birim)), el('div', { class: 'cet-kap' }, serit, el('i', { class: 'cet-igne' })));
  kap.hazir = () => { yaziliyor = true; yerlestir(false); requestAnimationFrame(() => { yaziliyor = false; }); };
  return kap;
}

function kartlar(secenek, secili, sec) {
  return el('div', { class: 'kartlar', role: 'group' }, Object.entries(secenek).map(([k, [ikon, ust, alt]]) => el('button', { type: 'button', class: 'kart-sec', 'aria-pressed': String(k === String(secili)), onclick: () => sec(k) }, resim(ikon), el('span', {}, el('b', {}, ust), alt && el('small', {}, alt)))));
}

// tek: yalnız bu alanı sor. bitti(y, hedef|null): kaydet.
export function kurulumAc(kok, { profil, simdiki, sonKilo, tek, bitti, vazgec }) {
  const y = { ...(profil ?? {}) }; if (sonKilo) y.kilo = sonKilo;
  const sorular = tek ? SORULAR.filter((s) => s.alan === tek) : SORULAR;
  let i = 0;
  const cubuk = el('i'), geri = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Geri', onclick: () => (i === 0 ? vazgec?.() : ciz(i - 1, -1)) }, '‹');
  const sahne = el('div', { class: 'k-sahne' }), hata = el('p', { class: 'hata', role: 'alert' });
  const devam = el('button', { type: 'submit', class: 'ana' });
  const form = el('form', { class: 'kurulum', novalidate: true, onsubmit: (e) => { e.preventDefault(); ileri(); } },
    el('div', { class: 'k-ust' }, geri, !tek && el('div', { class: 'k-cubuk', role: 'progressbar', 'aria-label': 'İlerleme', 'aria-valuemin': 0, 'aria-valuemax': sorular.length }, cubuk)), sahne, el('div', { class: 'k-alt' }, hata, devam));
  kok.replaceChildren(form);

  function kontrol(alan) {
    if (alan === 'ad' && !String(y.ad ?? '').trim()) return 'Ona bir ad ver, sonra değiştirebilirsin.';
    if (alan === 'isim' && !String(y.isim ?? '').trim()) return 'Adını ya da kullandığın kısaltmayı yaz.';
    if (alan === 'cinsiyet' && !y.cinsiyet) return 'Birini seç.';
    if (!(alan in CETVEL)) return '';
    // Henüz sorulmayan alanları geçerli say
    const ornek = { yas: 30, boy: 175, kilo: 80, hedefKilo: 80, ...y }; if (alan !== 'hedefKilo') ornek.hedefKilo = ornek.kilo;
    const h = H.profilHatasi(ornek); return h && (h.alan === alan || alan === 'hedefKilo') ? h.mesaj : '';
  }
  function ileri() {
    const s = sorular[i], m = kontrol(s.alan);
    hata.textContent = m; if (m) { form.querySelector('input')?.focus(); return; }
    for (const a of ['ad', 'isim']) if (y[a]) y[a] = y[a].trim().slice(0, 20);
    if (i < sorular.length - 1) { ciz(i + 1, 1); return; }
    if (tek) {
      if (tek === 'ad' || tek === 'isim') { bitti(y, null); return; }
      const h = H.profilHatasi(y); // boy değişince eski hedef kilo sınır dışında kalabilir
      if (h) { hata.textContent = h.mesaj; return; }
      if (profil[tek] === y[tek]) { bitti(y, null); return; }
    }
    sonuc();
  }
  function ciz(yeni, yon) {
    i = yeni; const s = sorular[i]; hata.textContent = '';
    if (s.alan in CETVEL && !Number.isFinite(y[s.alan])) y[s.alan] = CETVEL[s.alan].ilk(y);
    form.dataset.renk = s.renk; geri.style.visibility = i === 0 && !vazgec ? 'hidden' : 'visible';
    cubuk.style.width = `${((i + 1) / (sorular.length + 1)) * 100}%`; cubuk.parentElement?.setAttribute('aria-valuenow', i + 1);
    devam.textContent = tek ? 'Kaydet' : i === sorular.length - 1 ? 'Hedefimi hesapla' : 'Devam'; devam.hidden = false;
    let govde, not;
    if (s.alan === 'ad' || s.alan === 'isim') {
      const g = el('input', { type: 'text', class: 'ad-giris', maxlength: 20, autocomplete: s.alan === 'isim' ? 'given-name' : 'off', enterkeyhint: 'next', 'aria-label': s.etiket, placeholder: s.alan === 'ad' ? 'Bir ad yaz' : 'Adın', value: y[s.alan] ?? '', oninput: () => { y[s.alan] = g.value; hata.textContent = ''; } });
      govde = el('div', {}, g, s.alan === 'ad' && el('div', { class: 'oneri' }, ['Sosis', 'Fındık', 'Karamel', 'Bonibon'].map((a) => el('button', { type: 'button', onclick: () => { g.value = a; y.ad = a; hata.textContent = ''; } }, a))));
    } else if (s.alan === 'cinsiyet') govde = el('div', { class: 'ikili' }, kartlar({ erkek: ['i-erkek', 'Erkek'], kadin: ['i-kadin', 'Kadın'] }, y.cinsiyet, (k) => sec('cinsiyet', k)));
    else if (s.alan === 'hareket') govde = kartlar(HAREKET, y.hareket, (k) => sec('hareket', k));
    else if (s.alan === 'hiz') govde = kartlar(Object.fromEntries(Object.entries(HIZ).map(([k, v]) => { const h = H.hedefHesapla({ ...y, hiz: Number(k) }); return [k, [v[0], v[1], `${v[2]}${h.hafta ? `, yaklaşık ${h.hafta} hafta` : ''}`]]; })), y.hiz, (k) => sec('hiz', Number(k)));
    else {
      const yazNot = () => { if (s.alan !== 'hedefKilo') return; const f = y.kilo - y.hedefKilo, m = kontrol('hedefKilo'); not.textContent = m || (f > 0.05 ? `${tr(f, 1)} kilo vereceksin.` : 'Kilonu koruyacaksın.'); };
      not = el('p', { class: 'k-not', role: 'status' });
      govde = el('div', {}, cetvel(CETVEL[s.alan], y[s.alan], s.etiket, (v) => { y[s.alan] = v; hata.textContent = ''; yazNot(); }), not); yazNot();
    }
    const coksecim = s.alan === 'hareket' || s.alan === 'hiz', a = s.alt?.(y);
    sahne.className = `k-sahne${coksecim ? ' sik' : ''}`;
    sahne.replaceChildren(el('div', { class: `k-ic ${yon > 0 ? 'sagdan' : yon < 0 ? 'soldan' : ''}` }, resim(s.poz, 'k-poz'), el('h1', {}, s.soru(y)), a && el('p', { class: 'k-aciklama' }, a), govde));
    sahne.querySelector('.cetvel')?.hazir(); window.scrollTo(0, 0);
    sahne.querySelector('.ad-giris')?.focus({ preventScroll: true });
  }
  let bekle;
  function sec(alan, deger) {
    y[alan] = deger; hata.textContent = '';
    sahne.querySelectorAll('.kart-sec').forEach((b, k) => b.setAttribute('aria-pressed', String(Object.keys(alan === 'cinsiyet' ? { erkek: 1, kadin: 1 } : alan === 'hareket' ? HAREKET : HIZ)[k] === String(deger))));
    clearTimeout(bekle); const s = i; bekle = setTimeout(() => { if (i === s && form.isConnected && !tek) ileri(); }, 320);
  }
  function sonuc() {
    clearTimeout(bekle); const s = H.hedefHesapla(y), m = H.makrolar(s), hedef = { kcal: s.kcal, su: s.su, protein: s.protein };
    form.dataset.renk = 'sari'; cubuk.style.width = '100%'; hata.textContent = ''; devam.hidden = true;
    const not = y.kilo > y.hedefKilo ? (s.hafta ? `Böyle gidersen ${tr(y.hedefKilo, y.hedefKilo % 1 ? 1 : 0)} kiloya yaklaşık ${s.hafta} haftada inersin.` : 'Bu hedefle açık çok küçük kalıyor. Hareketini artırırsan daha rahat verirsin.') : 'Bu hedef kilonu korur.';
    sahne.className = 'k-sahne sonuc';
    sahne.replaceChildren(el('div', { class: 'k-ic sagdan' }, resim('k-sevinc', 'k-poz'), el('h1', {}, tek ? 'Yeni günlük hedefin' : `Hazırız ${y.isim}!`),
      el('p', { class: 'k-sayi' }, tr(s.kcal), el('small', {}, ' kalori')), el('p', {}, not),
      el('div', { class: 'k-iki' }, el('div', {}, resim('i-bardak'), el('b', {}, `${tr(s.su / 1000, 1)} litre`), el('small', {}, 'su')), el('div', {}, resim('i-tavuk'), el('b', {}, `${tr(s.protein)} gram`), el('small', {}, 'protein')), el('div', {}, resim('i-ekmek'), el('b', {}, `${tr(m.karb)} gram`), el('small', {}, 'karbonhidrat')), el('div', {}, resim('i-avokado'), el('b', {}, `${tr(m.yag)} gram`), el('small', {}, 'yağ'))),
      s.tabanda ? el('p', { class: 'k-aciklama' }, `Seçtiğin hız daha az kalori istiyordu. ${tr(s.kcal)} kalorinin altına doktor kontrolü olmadan inilmediği için burada durdum.`) : '',
      el('p', { class: 'k-aciklama' }, 'Bu bir başlangıç tahmini, iki hafta sonra gerçek kilona göre düzeltirim. Bir hastalığın ya da düzenli ilacın varsa hedefi doktorunla belirle.'),
      el('button', { type: 'button', class: 'ana', onclick: () => bitti(y, hedef) }, tek ? 'Bu hedefe geç' : 'Başla'),
      tek && simdiki ? el('button', { type: 'button', class: 'ikinci', onclick: () => bitti(y, null) }, `Şimdiki hedefim kalsın (${tr(simdiki.kcal)})`) : ''));
    geri.style.visibility = 'visible'; geri.onclick = null; i = sorular.length; window.scrollTo(0, 0);
  }
  ciz(0, 0);
}
