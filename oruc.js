// Aralıklı oruç: plan soruları, sayaç halkası ve haftalık öğün saatleri grafiği
import * as H from './hesap.js?v=6c9b961760';
import { el, svg, resim, tr } from './arac.js?v=6c9b961760';

export const sureYaz = (dk) => { const s = Math.floor(dk / 60), d = Math.round(dk % 60); return [s && `${s} sa`, (d || !s) && `${d} dk`].filter(Boolean).join(' '); };
export const sureUzun = (dk) => { const s = Math.floor(dk / 60), d = Math.round(dk % 60); return [s && `${s} saat`, (d || !s) && `${d} dakika`].filter(Boolean).join(' '); };
export const pencere = ({ bas, oruc }) => `${H.saateYaz(H.dakikaya(bas))} – ${H.saateYaz(H.dakikaya(bas) + (oruc ? 24 - oruc : 12) * 60)}`;

export function halka(oran, poz, renk) {
  const r = 100, cevre = 2 * Math.PI * r;
  const s = svg('svg', { viewBox: '0 0 236 236', 'aria-hidden': 'true' }, svg('circle', { class: 'halka-bos', cx: 118, cy: 118, r }), svg('circle', { class: 'halka-dolu', cx: 118, cy: 118, r, transform: 'rotate(-90 118 118)', 'stroke-dasharray': `${Math.max(0, Math.min(1, oran)) * cevre} ${cevre}` }));
  s.querySelector('.halka-dolu').style.stroke = renk; if (oran <= 0) s.querySelector('.halka-dolu').style.visibility = 'hidden';
  return el('div', { class: 'halka' }, s, poz && resim(poz));
}

const saatGirisi = (deger, ad, degisti) => { const g = el('input', { type: 'time', class: 'saat-giris', 'aria-label': ad, value: deger, oninput: () => degisti(g.value) }); return g; };
function secenekler(liste, secili, sec, sinif = '') {
  return el('div', { class: `kartlar ${sinif}`, role: 'group' }, liste.map(([k, ust, alt]) => el('button', { type: 'button', class: 'kart-sec', 'aria-pressed': String(k === secili), onclick: () => sec(k) }, el('span', {}, el('b', {}, ust), alt && el('small', {}, alt)))));
}

// plan verilirse doğrudan düzenleme sayfası açılır. bitti({ oruc, bas, ogun })
export function planAc(kok, { plan, bitti, vazgec }) {
  const y = { ilk: '12:00', son: '22:00', ogun: plan?.ogun ?? 3, engel: null, oruc: plan?.oruc ?? 0, bas: plan?.bas ?? '12:00' };
  let i = plan ? 4 : 0, oneri = null;
  const cubuk = el('i'), geri = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Geri', onclick: () => (i === 0 || (plan && !oneri && i === 4) ? vazgec() : ciz(i - 1, -1)) }, '‹');
  const sahne = el('div', { class: 'k-sahne' }), hata = el('p', { class: 'hata', role: 'alert' }), devam = el('button', { type: 'submit', class: 'ana' });
  const form = el('form', { class: 'kurulum', novalidate: true, onsubmit: (e) => { e.preventDefault(); ileri(); } }, el('div', { class: 'k-ust' }, geri, el('div', { class: 'k-cubuk', role: 'progressbar', 'aria-label': 'İlerleme', 'aria-valuemin': 0, 'aria-valuemax': 5 }, cubuk)), sahne, el('div', { class: 'k-alt' }, hata, devam));
  kok.replaceChildren(form);
  let bekle; const sonra = () => { clearTimeout(bekle); const s = i; bekle = setTimeout(() => { if (i === s && form.isConnected) ileri(); }, 300); };

  function saatSorusu(alan, ad, hazir) {
    const g = saatGirisi(y[alan], ad, (v) => { y[alan] = v; hata.textContent = ''; });
    return el('div', {}, g, el('div', { class: 'oneri' }, hazir.map((s) => el('button', { type: 'button', onclick: () => { g.value = s; y[alan] = s; hata.textContent = ''; } }, H.saateYaz(H.dakikaya(s))))));
  }
  const SAYFA = [
    { renk: 'sari', poz: 'k-saat', soru: 'İlk öğününü genelde kaçta yersin?', alt: 'Kahvaltı yapmıyorsan öğle yemeğinin saatini yaz.', govde: () => saatSorusu('ilk', 'İlk öğün saati', ['08:00', '10:00', '12:00', '14:00']) },
    { renk: 'mor', poz: 'k-uyku', soru: 'Günün son lokması kaçta oluyor?', alt: 'Gece atıştırması da sayılır.', govde: () => saatSorusu('son', 'Son lokma saati', ['20:00', '22:00', '00:00', '02:00']) },
    { renk: 'yesil', poz: 'k-yemek', soru: 'Günde kaç öğün yemek istersin?', govde: () => secenekler([[2, '2'], [3, '3'], [4, '4'], [5, '5']], y.ogun, (k) => { y.ogun = k; ciz(2, 0); sonra(); }, 'sayilar') },
    { renk: 'pembe', poz: 'k-merak', soru: 'Sende bunlardan biri var mı?', alt: 'Diyabet ya da şeker düşüren ilaç, düzenli ilaç gerektiren bir hastalık, yeme bozukluğu geçmişi, hamilelik ya da emzirme. Cevabın kaydedilmez.', govde: () => secenekler([['yok', 'Hiçbiri yok'], ['var', 'En az biri var']], y.engel, (k) => { y.engel = k; ciz(3, 0); sonra(); }) },
    { renk: 'sari', son: true },
  ];
  function ileri() {
    clearTimeout(bekle);
    if (i < 2 && !H.SAAT.test(y[i ? 'son' : 'ilk'])) { hata.textContent = 'Bir saat seç.'; return; }
    if (i === 1 && y.ilk === y.son) { hata.textContent = 'İlk ve son öğün aynı saatte olamaz.'; return; }
    if (i === 3) {
      if (!y.engel) { hata.textContent = 'Birini seç.'; return; }
      oneri = { ...H.orucOnerisi(y.ilk, y.son), engel: y.engel === 'var' }; y.oruc = oneri.engel ? 0 : oneri.saat; y.bas = y.oruc ? H.pencereBasi(y.ilk, y.oruc) : y.ilk;
    }
    if (i === 4) { if (!H.SAAT.test(y.bas)) { hata.textContent = 'İlk öğün için bir saat seç.'; return; } bitti({ oruc: y.oruc, bas: y.bas, ogun: y.ogun }); return; }
    ciz(i + 1, 1);
  }
  function ciz(yeni, yon) {
    i = yeni; const s = SAYFA[i]; hata.textContent = ''; form.dataset.renk = s.renk; cubuk.style.width = `${((i + 1) / 5) * 100}%`; cubuk.parentElement.setAttribute('aria-valuenow', i + 1);
    cubuk.parentElement.style.visibility = plan && !oneri ? 'hidden' : 'visible'; devam.textContent = s.son ? (plan ? 'Planı kaydet' : 'Planı başlat') : 'Devam';
    sahne.className = `k-sahne${s.son ? ' plan-son' : ''}`; const y0 = window.scrollY;
    sahne.replaceChildren(s.son ? sonuc(yon) : el('div', { class: `k-ic ${yon > 0 ? 'sagdan' : yon < 0 ? 'soldan' : ''}` }, resim(s.poz, 'k-poz'), el('h1', {}, s.soru), s.alt && el('p', { class: 'k-aciklama' }, s.alt), s.govde()));
    window.scrollTo(0, yon === 0 ? y0 : 0);
  }
  function sonuc(yon) {
    const saatler = H.SAAT.test(y.bas) ? H.ogunPlani(y).map((x) => H.saateYaz(x)).join(', ') : '';
    const sec = (k) => { y.oruc = k; if (oneri) y.bas = k ? H.pencereBasi(y.ilk, k) : y.ilk; ciz(4, 0); };
    const ozet = el('p', { class: 'k-aciklama' }, saatler && `${y.oruc ? `Yemek penceren ${pencere(y)}. ` : ''}Öğünlerin: ${saatler}.`);
    const metin = !oneri ? 'Oruç süresini, ilk öğün saatini ve öğün sayısını buradan değiştir.' : oneri.engel ? 'Oruca doktorunla konuşmadan başlama. Öğün saatlerini yine de planlayabilirsin.'
      : `Şu an kendiliğinden günde ${sureUzun(oneri.dogal)} aç kalıyorsun. ${oneri.dogal >= oneri.saat * 60 ? `${oneri.saat} saat sana uygun, fazlasını önermiyorum.` : `${oneri.saat} saatle başla, rahat gelirse iki hafta sonra artırırız.`}`;
    return el('div', { class: `k-ic ${yon > 0 ? 'sagdan' : yon < 0 ? 'soldan' : ''}` }, resim(y.oruc ? 'k-saat' : 'k-yemek', 'k-poz'), el('h1', {}, oneri ? 'Sana önerim' : 'Planını düzenle'), el('p', { class: 'k-aciklama' }, metin),
      secenekler([...H.ORUC_SAATLERI.map((k) => [k, `${k} saat`, { 12: 'Kolay', 14: 'Orta', 16: 'Zor' }[k] + (oneri && !oneri.engel && oneri.saat === k ? ', önerim' : '')]), [0, 'Oruç yok', 'Yalnız öğünler']], y.oruc, sec, 'ikiser'),
      el('div', { class: 'plan-satir' }, el('label', {}, 'İlk öğün', saatGirisi(y.bas, 'İlk öğün saati', (v) => { y.bas = v; if (H.SAAT.test(v)) ozet.textContent = `${y.oruc ? `Yemek penceren ${pencere(y)}. ` : ''}Öğünlerin: ${H.ogunPlani(y).map((x) => H.saateYaz(x)).join(', ')}.`; })),
        el('label', {}, 'Öğün sayısı', el('div', { class: 'dilimli' }, [2, 3, 4, 5].map((k) => el('button', { type: 'button', 'aria-pressed': String(k === y.ogun), onclick: () => { y.ogun = k; ciz(4, 0); } }, String(k)))))),
      ozet, y.oruc && !oneri ? el('p', { class: 'k-aciklama' }, 'Diyabet ilacı kullanıyorsan, hamileysen ya da yeme bozukluğu geçmişin varsa önce doktoruna danış.') : '');
  }
  ciz(i, 0);
}

// Haftanın öğün saatleri: sütunlar gün, dikey eksen 04.00'ten ertesi 04.00'e. gunler: [{ gun, veri }]
export function saatGrafigi({ gunler, plan, bugun }) {
  const G = 350, Y = 286, sol = 42, sag = 4, ust = 8, alt = 46, dilim = (G - sol - sag) / 7, X = (i) => sol + dilim * (i + 0.5);
  const yer = (an, gun) => { const m = an - (H.gunNo(gun) * 1440 + H.GUN_BASI_SAATI * 60); return ust + (Math.max(0, Math.min(1440, m)) / 1440) * (Y - ust - alt); };
  const s = svg('svg', { viewBox: `0 0 ${G} ${Y}`, role: 'img', 'aria-label': `Öğün saatleri grafiği. ${gunler.map((x) => `${gunAd(x.gun)}: ${x.veri ? `${H.saateYaz(x.veri.ilk)} ile ${H.saateYaz(x.veri.son)} arası${x.veri.oruc ? `, oruç ${sureYaz(x.veri.oruc)}` : ''}` : 'kayıt yok'}`).join('. ')}` });
  const g0 = gunler[0].gun, bas = H.anDk(g0, plan.bas);
  if (plan.oruc) { const a = yer(bas, g0), b = yer(bas + (24 - plan.oruc) * 60, g0); s.append(svg('rect', { class: 'bant', x: sol, y: a, width: G - sol - sag, height: b - a, rx: 8 })); }
  for (const saat of ['06:00', '10:00', '14:00', '18:00', '22:00', '02:00']) { const y = yer(H.anDk(g0, saat), g0); s.append(svg('line', { class: 'izgara', x1: sol, x2: G - sag, y1: y, y2: y }), svg('text', { x: sol - 6, y: y + 4, 'text-anchor': 'end' }, H.saateYaz(H.dakikaya(saat)))); }
  gunler.forEach(({ gun, veri }, i) => {
    s.append(svg('text', { class: gun === bugun ? 'bugun' : '', x: X(i), y: Y - 26, 'text-anchor': 'middle' }, gunAd(gun)));
    if (!veri) return;
    const a = yer(veri.ilk, gun), b = yer(veri.son, gun);
    s.append(svg('rect', { class: 'aralik', x: X(i) - 9, y: a - 9, width: 18, height: b - a + 18, rx: 9 }));
    veri.anlar.forEach((an) => s.append(svg('circle', { class: 'ogun-nokta', cx: X(i), cy: yer(an, gun), r: 5 })));
    if (veri.oruc) s.append(svg('text', { class: plan.oruc && H.orucTuttu(veri.oruc, plan.oruc) ? 'tuttu' : '', x: X(i), y: Y - 7, 'text-anchor': 'middle' }, `${tr(veri.oruc / 60, veri.oruc % 60 && veri.oruc < 6000 ? 1 : 0)} sa`));
  });
  const ipucu = el('div', { class: 'ipucu', hidden: true });
  const goster = (e) => {
    const r = s.getBoundingClientRect(), i = Math.min(6, Math.max(0, Math.floor((((e.clientX - r.left) / r.width) * G - sol) / dilim))), { gun, veri } = gunler[i];
    ipucu.textContent = `${gunAd(gun)}: ${veri ? `${H.saateYaz(veri.ilk)} – ${H.saateYaz(veri.son)}${veri.oruc ? `, oruç ${sureYaz(veri.oruc)}` : ''}` : 'saatli öğün yok'}`; ipucu.hidden = false;
    ipucu.style.left = `${Math.max(0, Math.min(r.width - ipucu.offsetWidth, (X(i) / G) * r.width - ipucu.offsetWidth / 2))}px`;
  };
  return el('div', { class: 'grafik', onpointerdown: goster, onpointermove: goster, onpointerleave: () => { ipucu.hidden = true; } }, s, ipucu);
}
const gunAd = (gun) => new Date(`${gun}T00:00:00Z`).toLocaleDateString('tr-TR', { weekday: 'short', timeZone: 'UTC' });
