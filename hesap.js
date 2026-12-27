// Saf hesaplar: ekran ve depolama yok, test edilebilir.
export const KG_KCAL = 7700;
export const GUN_BASI_SAATI = 4; // 04.00'ten önce eklenenler önceki güne yazılır
/* Hareket çarpanı (PAL). az: EFSA'nın hareketsiz yaşam değeri (2013). Diğerleri: ABD Ulusal Akademileri 2023
   sınıflarının alt ucu (1,53 / 1,68 / 1,85), çünkü insan kendi hareketini fazla tahmin etmeye yatkın. */
export const HAREKET = { az: 1.4, orta: 1.55, cok: 1.7, agir: 1.9 };
const ESKI_HAREKET = { az: 1.2, orta: 1.375, cok: 1.55, agir: 1.725 }; // 28 Aralık 2026'ya kadar kullanılan düşük değerler
export const TABAN = { erkek: 1500, kadin: 1200 };

export function gunAnahtari(tarih = new Date()) {
  const t = new Date(tarih.getTime());
  t.setHours(t.getHours() - GUN_BASI_SAATI);
  return yerelGun(t);
}
export function yerelGun(t) {
  const iki = (n) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`;
}
export function gunNo(gun) {
  const [y, a, g] = gun.split('-').map(Number);
  return Math.round(Date.UTC(y, a - 1, g) / 86400000);
}
export function gunKaydir(gun, fark) {
  return new Date((gunNo(gun) + fark) * 86400000).toISOString().slice(0, 10);
}

export function bmi(kg, cm) { return kg / (cm / 100) ** 2; }

// Mifflin-St Jeor
export function gunlukHarcama({ cinsiyet, kilo, boy, yas, hareket }, carpan = HAREKET) {
  const dinlenme = 10 * kilo + 6.25 * boy - 5 * yas + (cinsiyet === 'erkek' ? 5 : -161);
  return dinlenme * carpan[hareket];
}
const onluk = (n) => Math.round(n / 10) * 10;

export function hedefHesapla(p, carpan) {
  const harcama = gunlukHarcama(p, carpan);
  const verilecek = Math.max(0, p.kilo - p.hedefKilo);
  const istenen = verilecek > 0 ? harcama - (p.hiz * KG_KCAL) / 7 : harcama;
  const taban = TABAN[p.cinsiyet];
  const tabanda = istenen < taban;
  const kcal = onluk(Math.max(istenen, taban));
  const haftalik = Math.max(0, ((harcama - kcal) * 7) / KG_KCAL);
  const olcuKilo = Math.min(p.kilo, 25 * (p.boy / 100) ** 2);
  return {
    kcal,
    harcama: onluk(harcama),
    protein: Math.round((olcuKilo * 1.4) / 5) * 5,
    su: p.cinsiyet === 'erkek' ? 2000 : 1600,
    tabanda,
    hafta: verilecek > 0 && haftalik > 0.05 ? Math.ceil(verilecek / haftalik) : null,
  };
}

// Eski çarpanla hesaplanmış ve elle değiştirilmemiş hedefi yeni hesapla değiştirir; yoksa null döner
export function hedefiYenile(profil, hedef) {
  const eski = hedefHesapla(profil, ESKI_HAREKET);
  if (hedef.kcal !== eski.kcal || hedef.protein !== eski.protein) return null;
  const { kcal } = hedefHesapla(profil);
  return kcal === hedef.kcal ? null : kcal;
}

/* Köpeğin hâli: hedefe varılmadıysa akşama doğru iştahlanır, gece bitkin düşer.
   saat 0-24, oran yenen/hedef. 04.00'te yeni gün başlar. */
export function kopekHali(saat, oran) {
  if (oran >= 0.92) return 'normal';
  const s = saat < GUN_BASI_SAATI ? saat + 24 : saat;
  if (s >= 21.5) return oran < 0.8 ? 'bitkin' : 'istah';
  return s >= 17 ? 'istah' : 'normal';
}

export function profilHatasi(p) {
  const aralik = (d, a, b) => Number.isFinite(d) && d >= a && d <= b;
  if (!aralik(p.yas, 18, 100)) return { alan: 'yas', mesaj: 'Hesap 18 yaş ve üstü için geçerli. Yaşını 18 ile 100 arasında gir.' };
  if (!aralik(p.boy, 130, 230)) return { alan: 'boy', mesaj: 'Boyunu santimetre olarak gir, örneğin 178.' };
  if (!aralik(p.kilo, 35, 300)) return { alan: 'kilo', mesaj: 'Kilonu 35 ile 300 arasında gir.' };
  if (!aralik(p.hedefKilo, 35, 300)) return { alan: 'hedefKilo', mesaj: 'Hedef kilonu 35 ile 300 arasında gir.' };
  if (p.hedefKilo > p.kilo) return { alan: 'hedefKilo', mesaj: 'Hedef kilon şimdiki kilondan yüksek. Bu uygulama kilo vermek ve korumak için.' };
  const alt = Math.ceil(18.5 * (p.boy / 100) ** 2);
  if (p.hedefKilo < p.kilo && bmi(p.hedefKilo, p.boy) < 18.5) return { alan: 'hedefKilo', mesaj: `Bu hedef boyuna göre zayıf sayılıyor. En az ${alt} kilo seç.` };
  return null;
}

// "1.250", "1 250", "1250,5" gibi yazımları okur
export function sayi(metin) {
  if (typeof metin === 'number') return metin;
  let s = String(metin ?? '').trim().replace(/[\s\u00a0]/g, '');
  if (!s) return NaN;
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
  else s = s.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

export const GEMINI_SORUSU = `Fotoğraftaki öğünün kalorisini tahmin et.
Her yiyeceği tahmini gramıyla ayrı ayrı yaz. Pişirme yağını ve sosu da hesaba kat.
Porsiyondan ya da içindekilerden emin değilsen tahmin etmeden önce bana sor.
Cevabının en sonuna yalnız şu biçimde tek satır ekle, sayıları aralık olarak verme:
KAYIT: öğünün kısa adı | toplam kalori kcal | toplam protein g`;

const S = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d+)?)';
const ARALIK = `${S}(?:\\s*(?:-|–|—|ila|ile)\\s*${S})?`;
const KCAL = '(?:kcal|kilokalor[iİ]|kalor[iİ]|cal)(?![a-zçğıöşü])';
function deger(a, b) {
  const x = sayi(a);
  const y = b === undefined ? NaN : sayi(b);
  return Math.round(Number.isFinite(y) ? (x + y) / 2 : x);
}

// Gemini'nin cevabından öğünü çıkarır. kesin=false ise kullanıcı kontrol etmeli.
export function cevabiOku(metin) {
  const t = String(metin ?? '').replace(/[*_`]/g, '').replace(/\u00a0/g, ' ');
  const kayitlar = [...t.matchAll(/kay[ıiIİ]t\s*:\s*(.+)/giu)];
  if (kayitlar.length) {
    const p = kayitlar.at(-1)[1].split('|').map((x) => x.trim());
    const k = p[1]?.match(new RegExp(ARALIK));
    if (k) {
      const pr = p[2]?.match(new RegExp(ARALIK));
      return { ad: p[0].slice(0, 60), kcal: deger(k[1], k[2]), protein: pr ? deger(pr[1], pr[2]) : null, kesin: !k[2] };
    }
  }
  const satirlar = t.split(/\r?\n/);
  const re = new RegExp(`${ARALIK}\\s*${KCAL}`, 'giu');
  const tersi = new RegExp(`${KCAL}[^\\d\\n]{0,20}${ARALIK}`, 'giu');
  const bul = (s) => [...s.matchAll(re)].at(-1) ?? [...s.matchAll(tersi)].at(-1);
  const toplam = satirlar.filter((s) => /toplam|total/iu.test(s)).map(bul).filter(Boolean).at(-1);
  const tek = [...t.matchAll(re)];
  const m = toplam ?? (tek.length === 1 ? tek[0] : null);
  if (!m) return null;
  const prSatir = satirlar.filter((s) => /protein/iu.test(s)).at(-1) ?? '';
  const pr = prSatir.match(new RegExp(`protein[^\\d\\n]{0,20}${ARALIK}\\s*(?:g|gr|gram)`, 'iu')) ?? prSatir.match(new RegExp(`${ARALIK}\\s*(?:g|gr|gram)\\s*protein`, 'iu'));
  return { ad: '', kcal: deger(m[1], m[2]), protein: pr ? deger(pr[1], pr[2]) : null, kesin: false };
}

// Her tartım için son 7 günün ortalaması
export function kiloEgilimi(kilolar) {
  const g = Object.entries(kilolar).sort(([a], [b]) => (a < b ? -1 : 1));
  return g.map(([gun, kg]) => {
    const n = gunNo(gun);
    const pencere = g.filter(([x]) => gunNo(x) <= n && gunNo(x) > n - 7).map(([, k]) => k);
    return { gun, kg, ortalama: pencere.reduce((a, b) => a + b, 0) / pencere.length };
  });
}
function egim(noktalar) {
  const n = noktalar.length;
  const mx = noktalar.reduce((a, [x]) => a + x, 0) / n;
  const my = noktalar.reduce((a, [, y]) => a + y, 0) / n;
  const ust = noktalar.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0);
  const alt = noktalar.reduce((a, [x]) => a + (x - mx) ** 2, 0);
  if (!alt) return { egim: 0, hata: Infinity };
  const m = ust / alt;
  const artik = noktalar.reduce((a, [x, y]) => a + (y - my - m * (x - mx)) ** 2, 0);
  return { egim: m, hata: Math.sqrt(artik / (n - 2) / alt) }; // hata: eğimin standart hatası
}

/* Hedefi gerçek kilo gidişine göre düzeltir. Öğünler Gemini'nin ölçüsüyle girildiği için
   bulunan harcama da aynı ölçüde çıkar; sürekli eksik ya da fazla tahmin böylece kapanır. */
export function hedefOnerisi({ gunlukKcal, kilolar, profil, hedefKcal, sonAyar, bugun }) {
  const son = gunNo(bugun) - 1; // bugün bitmedi
  const ilk = Math.max(son - 20, gunNo(sonAyar));
  const uzunluk = son - ilk + 1;
  if (uzunluk < 14) return { durum: 'bekle', neden: 'gun', kalan: 14 - uzunluk };
  const icinde = (gun) => gunNo(gun) >= ilk && gunNo(gun) <= son;
  const yenen = Object.entries(gunlukKcal).filter(([g, k]) => icinde(g) && k > 0).map(([, k]) => k);
  if (yenen.length < Math.ceil(uzunluk * 0.8)) return { durum: 'bekle', neden: 'ogun', kalan: Math.ceil(uzunluk * 0.8) - yenen.length };
  const tarti = Object.entries(kilolar).filter(([g]) => icinde(g)).map(([g, k]) => [gunNo(g), k]);
  const acik = tarti.length ? Math.max(...tarti.map(([x]) => x)) - Math.min(...tarti.map(([x]) => x)) : 0;
  if (tarti.length < 4 || acik < 10) return { durum: 'bekle', neden: 'kilo', kalan: Math.max(1, 4 - tarti.length) };
  const ort = yenen.reduce((a, b) => a + b, 0) / yenen.length;
  const { egim: gunlukDegisim, hata } = egim(tarti);
  const harcama = ort - gunlukDegisim * KG_KCAL;
  const sonKilo = kiloEgilimi(kilolar).at(-1).ortalama;
  const acikIstenen = sonKilo > profil.hedefKilo ? (profil.hiz * KG_KCAL) / 7 : 0;
  const fark = harcama - acikIstenen - hedefKcal;
  const haftalikKg = gunlukDegisim * 7;
  if (Math.abs(fark) < 100) return { durum: 'uygun', haftalikKg };
  if (Math.abs(fark) < hata * KG_KCAL) return { durum: 'belirsiz', haftalikKg }; // tartı dalgalanması farktan büyük
  // Farkın yarısı kadar, en çok 150 kalori oynat
  const yeni = onluk(Math.max(TABAN[profil.cinsiyet], hedefKcal + Math.max(-150, Math.min(150, fark / 2))));
  if (Math.abs(yeni - hedefKcal) < 30) return { durum: 'uygun', haftalikKg };
  return { durum: 'oneri', yeni, haftalikKg };
}

export function yedekGecerli(y) {
  const nesne = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const gun = /^\d{4}-\d{2}-\d{2}$/;
  const sayiMi = (n) => Number.isFinite(n) && n >= 0 && n < 1e15;
  const yazi = (s, boy) => typeof s === 'string' && s.length <= boy;
  const OGUN = ['kahvalti', 'ogle', 'aksam', 'ara'];
  return Boolean(
    nesne(y) && y.surum === 1 && nesne(y.profil) && !profilHatasi(y.profil) && Object.hasOwn(TABAN, y.profil.cinsiyet) && Object.hasOwn(HAREKET, y.profil.hareket) && [0.25, 0.5, 0.75].includes(y.profil.hiz)
    && yazi(y.profil.ad, 40) && (y.profil.isim == null || yazi(y.profil.isim, 40))
    && Array.isArray(y.hedefler) && y.hedefler.length && y.hedefler.every((h) => nesne(h) && gun.test(h.gun) && sayiMi(h.kcal) && sayiMi(h.su) && sayiMi(h.protein))
    && Array.isArray(y.ogunler) && y.ogunler.every((o) => nesne(o) && yazi(o.id, 60) && yazi(o.ad, 60) && gun.test(o.gun) && sayiMi(o.kcal) && sayiMi(o.zaman) && OGUN.includes(o.ogun) && (o.protein == null || sayiMi(o.protein)))
    && nesne(y.su) && Object.entries(y.su).every(([g, m]) => gun.test(g) && sayiMi(m))
    && nesne(y.kilo) && Object.entries(y.kilo).every(([g, k]) => gun.test(g) && sayiMi(k)),
  );
}
