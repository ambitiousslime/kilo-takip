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
  return { kcal, harcama: onluk(harcama), protein: proteinHedefi(p), su: suHedefi(p), tabanda, hafta: verilecek > 0 ? kacHafta(p, kcal, carpan) : null };
}

/* Protein: kilo verirken kası korumak için kilo başına 1,4 g, spor yapıyorsa 1,6 g (ISSN 2017 aralığı 1,4-2,0).
   Fazla kiloda gereksiz büyümesin diye boya göre VKİ 25'e denk gelen kilo esas alınır. */
export function proteinHedefi({ kilo, boy, hareket }) {
  return Math.round((Math.min(kilo, 25 * (boy / 100) ** 2) * (hareket === 'az' ? 1.4 : 1.6)) / 5) * 5;
}
/* İçecekle alınacak su: kilo başına 30 ml. Alt sınır EFSA 2010 (toplamın içecek payı: erkek 2,0, kadın 1,6 litre),
   üst sınır ABD Ulusal Akademileri 2004 (içecekten erkek 3,0, kadın 2,2 litre). */
export function suHedefi({ kilo, cinsiyet }) {
  const [alt, ust] = cinsiyet === 'erkek' ? [2000, 3000] : [1600, 2200];
  return Math.round(Math.min(ust, Math.max(alt, kilo * 30)) / 100) * 100;
}
// Egzersizde saatte 0,4-0,8 litre önerilir (ACSM 2007); saat başına yarım litre, en çok 1,5 litre eklenir
export function egzersizSuyu(dakika) { return Math.round(Math.min(1500, (dakika / 60) * 500) / 100) * 100; }

/* Yağ enerjinin yüzde 30'u, karbonhidrat kalanı. Karbonhidrat 130 gramın altına düşerse yağ yüzde 20'ye kadar iner
   (yağ yüzde 20-35 ve karbonhidrat en az 130 g: ABD Ulusal Akademileri; karbonhidrat yüzde 45-60: EFSA). */
export function makrolar({ kcal, protein }) {
  const kalan = kcal - protein * 4, yagKcal = Math.max(kcal * 0.2, Math.min(kcal * 0.3, kalan - 520));
  const bes = (n) => Math.max(0, Math.round(n / 5) * 5);
  return { yag: bes(yagKcal / 9), karb: bes((kalan - yagKcal) / 4) };
}

// Kilo azaldıkça harcama da azalır; süre hafta hafta hesaplanır. İki yılı geçerse null.
function kacHafta(p, kcal, carpan) {
  let kilo = p.kilo;
  for (let h = 1; h <= 104; h++) { kilo -= ((gunlukHarcama({ ...p, kilo }, carpan) - kcal) * 7) / KG_KCAL; if (kilo <= p.hedefKilo) return h; if (kilo > p.kilo) return null; }
  return null;
}

// Eski hesapla konmuş ve elle değiştirilmemiş kalori, su ve protein hedeflerini yeni hesapla değiştirir; değişen yoksa null
export const HESAP_SURUMU = 2;
export function hedefiYenile(profil, hedef) {
  const eskiProtein = Math.round((Math.min(profil.kilo, 25 * (profil.boy / 100) ** 2) * 1.4) / 5) * 5;
  const yeni = hedefHesapla(profil), s = { ...hedef };
  if (hedef.kcal === hedefHesapla(profil, ESKI_HAREKET).kcal && hedef.protein === eskiProtein) s.kcal = yeni.kcal;
  if (hedef.su === (profil.cinsiyet === 'erkek' ? 2000 : 1600)) s.su = yeni.su;
  if (hedef.protein === eskiProtein) s.protein = yeni.protein;
  return s.kcal === hedef.kcal && s.su === hedef.su && s.protein === hedef.protein ? null : s;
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

// Öğüne ödenen tutar, lira. "1.250,50", "250 TL" ve "₺250" yazımlarını okur, kuruşa yuvarlar
export function tutarOku(metin) {
  let s = String(metin ?? '').replace(/₺|tl|lira/giu, '').replace(/[\s\u00a0]/g, '');
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  return Math.round(sayi(s) * 100) / 100;
}
export const EN_COK_TUTAR = 100000;
// adet: para ödenen öğün sayısı. Tutarı boş öğünler sayılmaz.
export function harcamaOzeti(ogunler, bas, bit) {
  const l = ogunler.filter((o) => o.tutar > 0 && o.gun >= bas && o.gun <= bit);
  return { tutar: Math.round(l.reduce((t, o) => t + o.tutar, 0) * 100) / 100, adet: l.length };
}

export const GEMINI_SORUSU = `Fotoğraftaki öğünün kalorisini tahmin et.
Her yiyeceği tahmini gramıyla ayrı ayrı yaz. Pişirme yağını ve sosu da hesaba kat.
Porsiyondan ya da içindekilerden emin değilsen tahmin etmeden önce bana sor.
Cevabının en sonuna yalnız şu biçimde tek satır ekle, sayıları aralık olarak verme:
KAYIT: öğünün kısa adı | toplam kalori kcal | protein g | karbonhidrat g | yağ g`;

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
    const p = kayitlar.at(-1)[1].split('|').map((x) => x.trim()), bulunan = {};
    // Etiketi varsa etikete, yoksa sıraya göre: kalori, protein, karbonhidrat, yağ
    p.slice(1).forEach((x, i) => {
      const m = x.match(new RegExp(ARALIK)); if (!m) return;
      const ad = /protein/iu.test(x) ? 'protein' : /karb/iu.test(x) ? 'karb' : /ya[ğg]/iu.test(x) ? 'yag' : new RegExp(KCAL, 'iu').test(x) ? 'kcal' : ['kcal', 'protein', 'karb', 'yag'][i];
      if (ad && !(ad in bulunan)) bulunan[ad] = { n: deger(m[1], m[2]), aralik: Boolean(m[2]) };
    });
    if (bulunan.kcal) return { ad: p[0].slice(0, 60), kcal: bulunan.kcal.n, protein: bulunan.protein?.n ?? null, karb: bulunan.karb?.n ?? null, yag: bulunan.yag?.n ?? null, kesin: !bulunan.kcal.aralik };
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
  // Karbonhidrat ve yağ yalnız kendi satırlarında aranır; "1 yemek kaşığı yağ 14 g" gibi malzemeler sayılmasın
  const satirda = (ad) => { const x = satirlar.map((s) => s.match(new RegExp(`^[^\\p{L}\\d]*(?:toplam\\s+)?${ad}[^\\p{L}\\d]*${ARALIK}\\s*(?:g|gr|gram)(?!\\p{L})`, 'iu'))).filter(Boolean).at(-1); return x ? deger(x[1], x[2]) : null; };
  return { ad: '', kcal: deger(m[1], m[2]), protein: pr ? deger(pr[1], pr[2]) : null, karb: satirda('karbonhidrat(?:lar)?'), yag: satirda('ya[ğg]'), kesin: false };
}

// Protein ve karbonhidrat 4, yağ 9 kalori. Yazılan kaloriyle belirgin uyuşmuyorsa makrolardan çıkan kaloriyi verir, uyuyorsa null
export function uyusmazlik({ kcal, protein, karb, yag }) {
  if ([protein, karb, yag].some((x) => x == null)) return null;
  const m = Math.round(protein * 4 + karb * 4 + yag * 9);
  return Math.abs(m - kcal) > Math.max(100, kcal * 0.2) ? m : null;
}

/* Egzersiz. MET: 2024 Adult Compendium of Physical Activities (kodlar yorumda).
   agirlik: haftalık 150 dakikaya katkı; 6 MET ve üstü yoğun sayılır ve iki kat yazılır, ağırlık çalışması ayrı bir hedeftir. */
export const EGZERSIZ = {
  yuruyus: { ad: 'Yürüyüş', met: 4.8, kat: 1 }, // 17200
  kosu: { ad: 'Koşu', met: 7.5, kat: 2 }, // 12020
  bisiklet: { ad: 'Bisiklet', met: 6.8, kat: 2 }, // 01200
  eliptik: { ad: 'Eliptik', met: 5, kat: 1 }, // 02048
  kurek: { ad: 'Kürek', met: 5, kat: 1 }, // 02071
  yuzme: { ad: 'Yüzme', met: 5.8, kat: 1 }, // 18240
  ip: { ad: 'İp atlama', met: 11, kat: 2 }, // 02068
  futbol: { ad: 'Futbol', met: 7, kat: 2 }, // 15610
  agirlik: { ad: 'Ağırlık', met: 3.5, kat: 0 }, // 02054
  diger: { ad: 'Diğer', met: 5, kat: 1 },
};
export const HAFTALIK_DAKIKA = 150; // Dünya Sağlık Örgütü, orta tempo
// Dinlenirken de yakılan 1 MET çıkarılır; yalnız egzersizin eklediği kalori kalır
export function egzersizKalorisi(tur, dakika, kilo) { return Math.round(((EGZERSIZ[tur].met - 1) * kilo * dakika) / 60 / 5) * 5; }
export function egzersizOzeti(liste, bas, bit) {
  const s = { kcal: 0, dk: 0, adet: 0, esdeger: 0 };
  for (const e of liste) if (e.gun >= bas && e.gun <= bit) { s.kcal += e.kcal; s.dk += e.dk; s.adet += 1; s.esdeger += e.dk * EGZERSIZ[e.tur].kat; }
  return s;
}
const ayBasi = (gun, fark = 0) => { const [y, a] = gun.split('-').map(Number); return new Date(Date.UTC(y, a - 1 + fark, 1)).toISOString().slice(0, 10); };
export const haftaBasi = (gun) => gunKaydir(gun, -((gunNo(gun) + 3) % 7)); // pazartesi
// Grafiğin dönemi: hafta ve ayda gün gün, 6 ayda ay ay çubuk. kayma 0 şimdiki dönem, -1 bir önceki
export function donem(tur, bugun, kayma = 0) {
  if (tur === '6ay') {
    const son = ayBasi(bugun, kayma * 6), cubuklar = [];
    for (let i = 5; i >= 0; i--) cubuklar.push({ bas: ayBasi(son, -i), bit: gunKaydir(ayBasi(son, 1 - i), -1) });
    return { bas: cubuklar[0].bas, bit: cubuklar[5].bit, cubuklar };
  }
  const bas = tur === 'hafta' ? gunKaydir(haftaBasi(bugun), kayma * 7) : ayBasi(bugun, kayma), bit = tur === 'hafta' ? gunKaydir(bas, 6) : gunKaydir(ayBasi(bas, 1), -1), cubuklar = [];
  for (let g = bas; g <= bit; g = gunKaydir(g, 1)) cubuklar.push({ bas: g, bit: g });
  return { bas, bit, cubuklar };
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

/* ---------- Öğün saatleri ve aralıklı oruç ----------
   Zaman, 1970'ten bu yana yerel dakika olarak tutulur. Uygulama günü 04.00'te başlar.
   En uzun oruç 16 saat: yemek penceresi 8 saatin altına inince kalp-damar ölümüyle ilişki bildirildi (NHANES, 2025). */
export const ORUC_SAATLERI = [12, 14, 16];
const ASIRI = 20 * 60; // bundan uzun açlık kutlanmaz, başarı sayılmaz
export const orucTuttu = (dk, saat) => dk >= saat * 60 - 15 && dk < ASIRI;
export const SAAT = /^([01]\d|2[0-3]):[0-5]\d$/;
const GB = GUN_BASI_SAATI * 60;
export const dakikaya = (saat) => { const [s, d] = saat.split(':').map(Number); return s * 60 + d; };
export function saateYaz(dk, ayrac = '.') { const m = ((Math.round(dk) % 1440) + 1440) % 1440, iki = (n) => String(n).padStart(2, '0'); return `${iki(Math.floor(m / 60))}${ayrac}${iki(m % 60)}`; }
export const simdiDk = (t = new Date()) => gunNo(yerelGun(t)) * 1440 + t.getHours() * 60 + t.getMinutes();
// Uygulama gününün içindeki bir saat: 04.00'ten öncesi ertesi takvim gününe düşer
export function anDk(gun, saat) { const m = dakikaya(saat); return gunNo(gun) * 1440 + m + (m < GB ? 1440 : 0); }
export const anGunu = (an) => new Date(Math.floor((an - GB) / 1440) * 86400000).toISOString().slice(0, 10);
// Saat alanı olmayan eski kayıtta, öğün kendi gününde eklendiyse eklenme anı kullanılır
export function ogunAni(o) {
  if (o.saat) return anDk(o.gun, o.saat);
  const z = new Date(o.zaman); return o.saat === undefined && o.zaman > 1e12 && gunAnahtari(z) === o.gun ? simdiDk(z) : null;
}
// Gün gün: ilk ve son öğün anı, öğün anları ve bir önceki günden bu yana geçen oruç (dakika)
export function gunlukSaatler(ogunler) {
  const g = {};
  for (const o of ogunler) { const an = ogunAni(o); if (an !== null) (g[o.gun] ??= { anlar: [] }).anlar.push(an); }
  for (const k of Object.keys(g).sort()) { const x = g[k]; x.anlar.sort((a, b) => a - b); x.ilk = x.anlar[0]; x.son = x.anlar.at(-1); const once = g[gunKaydir(k, -1)]; x.oruc = once ? x.ilk - once.son : null; }
  return g;
}
// Alışkanlıktan öneri: kendiliğinden kaç saat aç kalıyorsa bir basamak üstü, en çok 16
export function orucOnerisi(ilk, son) {
  const i = dakikaya(ilk), dogal = 1440 - ((dakikaya(son) - i + 1440) % 1440);
  return { dogal, saat: dogal < 12 * 60 ? 12 : dogal < 14 * 60 ? 14 : 16 };
}
// Pencere alıştığı ilk öğünle başlar, ama akşam yemeği dışarıda kalmasın diye en erken 19.00'da biter
export function pencereBasi(ilk, oruc) { return saateYaz(Math.ceil(Math.max(anDk('1970-01-01', ilk), 19 * 60 - (24 - oruc) * 60) / 15) * 15, ':'); }

/* Şu anki durum. evre: 'yemek' (pencere açık), 'oruc', 'tamam' (süre doldu), 'uzun' (20 saati geçti), 'bilinmiyor' (iki gündür öğün yok) */
export function orucDurumu({ ogunler, plan, simdi }) {
  const anlar = ogunler.map(ogunAni).filter((x) => x !== null && x <= simdi).sort((a, b) => a - b), W = (24 - plan.oruc) * 60, H = plan.oruc * 60;
  const bugun = anGunu(simdi), ilk = anlar.find((x) => anGunu(x) === bugun), son = anlar.at(-1);
  if (ilk !== undefined && simdi < ilk + W) return { evre: 'yemek', bas: ilk, bit: ilk + W, kalan: ilk + W - simdi, gecen: simdi - ilk, toplam: W };
  if (son === undefined || simdi - son > 2880) return { evre: 'bilinmiyor' };
  const gecen = simdi - son, bit = son + H, planli = anDk(anGunu(bit), plan.bas);
  return { evre: gecen >= ASIRI ? 'uzun' : gecen >= H ? 'tamam' : 'oruc', bas: son, bit, kalan: Math.max(0, H - gecen), gecen, toplam: H, siradaki: Math.max(bit, planli) };
}
// Günün öğün saatleri: ilki pencerenin başında, sonuncusu kapanmadan yarım saat önce, arası eşit
export function ogunPlani({ oruc, bas, ogun }) {
  const b = anDk('1970-01-01', bas), sure = (oruc ? 24 - oruc : 12) * 60 - 30;
  return Array.from({ length: ogun }, (_, i) => Math.round((b + (sure * i) / (ogun - 1)) / 15) * 15);
}
// Bir saat içinde yenenler tek öğün sayılır; 150 kalorinin altındaki atıştırma öğün sayılmaz
export function ogunKumeleri(ogunler) {
  const l = ogunler.map((o) => [ogunAni(o) ?? Infinity, o.kcal]).sort((a, b) => a[0] - b[0]), k = [];
  for (const [an, kcal] of l) { const s = k.at(-1); if (s && (an - s.an <= 60 || an === s.an)) { s.kcal += kcal; s.an = an; } else k.push({ ilk: an, an, kcal }); }
  return k.filter((x) => x.kcal >= 150).map((x) => ({ an: x.ilk === Infinity ? null : x.ilk, kcal: x.kcal }));
}
// Son iki haftaya bakıp bir basamak yukarı ya da aşağı önerir; yeterli kayıt yoksa null
export function orucKademesi({ plan, ogunler, bugun }) {
  if (!plan.oruc || gunNo(bugun) - gunNo(plan.kuruldu) < 14) return null;
  const g = gunlukSaatler(ogunler), l = []; for (let i = 1; i <= 14; i++) { const x = g[gunKaydir(bugun, -i)]; if (x?.oruc != null) l.push(x.oruc); }
  if (l.length < 10) return null;
  const tuttu = l.filter((x) => orucTuttu(x, plan.oruc)).length, i = ORUC_SAATLERI.indexOf(plan.oruc);
  if (tuttu / l.length >= 0.8 && i < 2) return { yon: 'yukari', saat: ORUC_SAATLERI[i + 1], tuttu, gun: l.length };
  if (tuttu / l.length < 0.4 && i > 0) return { yon: 'asagi', saat: ORUC_SAATLERI[i - 1], tuttu, gun: l.length };
  return null;
}

/* ---------- Seri, tam gün, ödüller ve hafta özeti ----------
   Seri kaloriye değil kayda bağlı: kilo kaybını en iyi açıklayan kayıt ölçüsü en az iki öğün yazılan gün sayısı
   (Turner-McGrievy 2019, J Acad Nutr Diet). Kalorinin tutması ayrıca "tam gün" olarak sayılır.
   Hedefin çok altında kalmak tam gün değildir. 600 kaloriden çok yakılan günde üst sınır biraz genişler. */
export const TAM_ALT = 0.92, TAM_UST = 1.05, EN_COK_KEMIK = 2, KEMIK_GUNU = 7;
export const tamUst = (egzersizKcal = 0) => (egzersizKcal >= 600 ? 1.15 : TAM_UST);
export function gunDurumu(ogunler, hedefKcal, egzersizKcal = 0) {
  const kcal = ogunler.reduce((t, o) => t + o.kcal, 0), oran = kcal / hedefKcal;
  // Hepsi aynı anda yazılan öğünler de sayılsın diye öğün türüne de bakılır
  const say = Math.max(new Set(ogunler.map((o) => o.ogun)).size, ogunKumeleri(ogunler).length), tam = oran >= TAM_ALT && oran <= tamUst(egzersizKcal);
  return { kcal, oran, say, tam, yazildi: say >= 2 || tam };
}
// gunler: { gun: gunDurumu }. Bugün bitmediği için eksik olması seriyi bozmaz.
export function seriHesapla(gunler, bugun) {
  const s = { seri: 0, enUzun: 0, kemik: 0, birikim: 0, tam: 0, kurtarilan: [], kirilan: null }, ilk = Object.keys(gunler).filter((g) => g <= bugun).sort()[0];
  if (!ilk) return s;
  for (let g = ilk; g <= bugun; g = gunKaydir(g, 1)) {
    const x = gunler[g];
    if (x?.tam) s.tam += 1;
    if (x?.yazildi) {
      s.seri += 1; s.enUzun = Math.max(s.enUzun, s.seri);
      if (s.kemik < EN_COK_KEMIK && ++s.birikim >= KEMIK_GUNU) { s.kemik += 1; s.birikim = 0; }
    } else if (g !== bugun) {
      if (s.seri && s.kemik) { s.kemik -= 1; s.kurtarilan.push(g); } else { if (s.seri) s.kirilan = { gun: g, seri: s.seri }; s.seri = 0; s.birikim = 0; }
    }
  }
  return s;
}
// tur 'seri': üst üste yazılan gün, 'tam': kalorinin tuttuğu toplam gün. Kazanılan takı geri alınmaz.
export const ODULLER = [
  { id: 'parti', ad: 'Parti şapkası', yer: 'kafa', tur: 'tam', esik: 1 },
  { id: 'fular', ad: 'Fular', yer: 'boyun', tur: 'seri', esik: 3 },
  { id: 'sef', ad: 'Şef şapkası', yer: 'kafa', tur: 'tam', esik: 5 },
  { id: 'papyon', ad: 'Papyon', yer: 'boyun', tur: 'seri', esik: 7 },
  { id: 'kovboy', ad: 'Kovboy şapkası', yer: 'kafa', tur: 'tam', esik: 12 },
  { id: 'gozluk', ad: 'Güneş gözlüğü', yer: 'goz', tur: 'seri', esik: 14 },
  { id: 'tac', ad: 'Taç', yer: 'kafa', tur: 'tam', esik: 25 },
  { id: 'kaptan', ad: 'Kaptan şapkası', yer: 'kafa', tur: 'seri', esik: 30 },
];
const KILO_TASI = [1, 3, 5, 10, 15, 20, 30, 40, 50];
/* Verilecek kiloya göre kilometre taşları. Su oynaması kutlanmasın diye 7 günlük ortalamaya bakılır
   ve son 7 günde en az iki tartım aranır. */
export function kiloTaslari(kilolar, hedefKilo) {
  const e = kiloEgilimi(kilolar); if (!e.length) return [];
  const bas = e[0].kg, toplam = bas - hedefKilo, son = e.at(-1), yakin = e.filter((x) => gunNo(x.gun) > gunNo(son.gun) - 7).length;
  if (toplam < 0.5) return [];
  const verilen = e.length >= 3 && yakin >= 2 ? bas - son.ortalama : 0;
  return [...KILO_TASI.filter((k) => k < toplam - 0.25).map((k) => ({ id: `kg${k}`, kg: k, tamam: verilen >= k - 1e-9 })), { id: 'kghedef', kg: toplam, hedef: true, tamam: verilen >= toplam - 0.05 }];
}
export function yeniOduller({ seri, kilolar, hedefKilo, alinan }) {
  return [...ODULLER.filter((o) => (o.tur === 'seri' ? seri.enUzun : seri.tam) >= o.esik).map((o) => o.id), ...kiloTaslari(kilolar, hedefKilo).filter((k) => k.tamam).map((k) => k.id)].filter((id) => !Object.hasOwn(alinan, id));
}
// hedef: gün -> o günün kalori hedefi. Ortalamaya yalnız bitmiş ve yazılmış günler girer; yarım gün ortalamayı düşürmesin.
export function haftaOzeti({ bas, bugun, gunler, hedef, kilolar, kurtarilan = [] }) {
  const bit = gunKaydir(bas, 6), l = Array.from({ length: 7 }, (_, i) => { const gun = gunKaydir(bas, i), x = gunler[gun]; return { gun, hedef: hedef(gun), kcal: x?.kcal ?? 0, tam: Boolean(x?.tam), yazildi: Boolean(x?.yazildi), kemik: kurtarilan.includes(gun), bitti: gun < bugun, gelecek: gun > bugun }; });
  const b = l.filter((x) => x.bitti && x.yazildi), n = b.length, ort = n ? b.reduce((t, x) => t + x.kcal, 0) / n : 0, hedefOrt = n ? b.reduce((t, x) => t + x.hedef, 0) / n : hedef(bugun < bit ? bugun : bit);
  const uzak = (x) => Math.abs(x.kcal / x.hedef - 1), enIyi = b.length ? b.reduce((a, x) => (uzak(x) < uzak(a) ? x : a)) : null;
  const e = kiloEgilimi(kilolar), son = e.filter((x) => x.gun >= bas && x.gun <= bit).at(-1), once = e.filter((x) => x.gun < bas).at(-1);
  const karar = n < 3 ? 'az' : ort / hedefOrt > TAM_UST ? 'fazla' : ort / hedefOrt < TAM_ALT ? 'eksik' : 'yolunda';
  return { bas, bit, gunler: l, sayilan: n, ort, hedefOrt, karar, tamSay: l.filter((x) => x.tam).length, asan: b.filter((x) => x.kcal / x.hedef > TAM_UST && !x.tam).length, enIyi, kilo: son && once ? { once: once.ortalama, son: son.ortalama } : null };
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
    && Array.isArray(y.ogunler) && y.ogunler.every((o) => nesne(o) && yazi(o.id, 60) && yazi(o.ad, 60) && gun.test(o.gun) && sayiMi(o.kcal) && sayiMi(o.zaman) && OGUN.includes(o.ogun) && [o.protein, o.karb, o.yag, o.tutar].every((x) => x == null || sayiMi(x)) && (o.saat == null || (typeof o.saat === 'string' && SAAT.test(o.saat))))
    && (y.plan == null || (nesne(y.plan) && [0, ...ORUC_SAATLERI].includes(y.plan.oruc) && typeof y.plan.bas === 'string' && SAAT.test(y.plan.bas) && [2, 3, 4, 5].includes(y.plan.ogun) && typeof y.plan.kuruldu === 'string' && gun.test(y.plan.kuruldu)))
    && (y.egzersiz === undefined || (Array.isArray(y.egzersiz) && y.egzersiz.every((e) => nesne(e) && yazi(e.id, 60) && gun.test(e.gun) && sayiMi(e.zaman) && typeof e.tur === 'string' && Object.hasOwn(EGZERSIZ, e.tur) && sayiMi(e.dk) && e.dk <= 1440 && sayiMi(e.kcal))))
    && (y.ayar === undefined || (nesne(y.ayar) && Object.values(y.ayar).every((x) => typeof x === 'boolean')))
    && (y.oduller === undefined || (nesne(y.oduller) && Object.entries(y.oduller).every(([k, g]) => (ODULLER.some((o) => o.id === k) || /^kg(\d{1,2}|hedef)$/.test(k)) && typeof g === 'string' && gun.test(g))))
    && (y.taki === undefined || (nesne(y.taki) && Object.entries(y.taki).every(([yer, id]) => id === null || ODULLER.some((o) => o.id === id && o.yer === yer))))
    && (y.ozetGoruldu == null || (typeof y.ozetGoruldu === 'string' && gun.test(y.ozetGoruldu)))
    && nesne(y.su) && Object.entries(y.su).every(([g, m]) => gun.test(g) && sayiMi(m))
    && nesne(y.kilo) && Object.entries(y.kilo).every(([g, k]) => gun.test(g) && sayiMi(k)),
  );
}
