// Hatırlatma ayarı: izin, bildirim adresi ve zil çalınca okunacak durum özeti. Uygulama dışarıya bağlanmaz; adresi kullanıcı bir kez elle kaydeder.
import * as H from './hesap.js?v=e78d71de7e';
import { el } from './arac.js?v=e78d71de7e';

const ZIL_ANAHTARI = 'BLg5dKTRe_yTeDwg625a_jhNSOTt8LMtiK54pFtr67LAPy4AvFU7RRAId0wQYXpos3ZdNjX71s2YVCl_g_3hI08'; // zil/kur.mjs yazar; açık anahtardır, gizli değildir
export const SAATLER = ['12.30', '18.30', '21.30'];
const KAYIT = 'kilo-takip-zil', DEPO = 'zil-durumu';
const oku = () => { try { return JSON.parse(localStorage.getItem(KAYIT)); } catch { return null; } };
const yaz = (k) => (k ? localStorage.setItem(KAYIT, JSON.stringify(k)) : localStorage.removeItem(KAYIT));
const iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ekranda = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const hazir = () => Boolean(ZIL_ANAHTARI);
export function hal() {
  if (iphone && !ekranda()) return 'ekran';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'yok';
  return Notification.permission === 'denied' ? 'red' : oku()?.adres && Notification.permission === 'granted' ? 'acik' : 'kapali';
}
// Zil çalınca yalnız bu sayılar okunur; telefonda kalır
export function durumOzeti({ ad, v, hedef, plan, ogunler }) {
  const b = v.bugunku, bugunkuler = ogunler.filter((o) => o.gun === v.bugun), anlar = ogunler.map(H.ogunAni).filter((x) => x !== null), ilk = bugunkuler.map(H.ogunAni).filter((x) => x !== null);
  return { gun: v.bugun, ad, kcal: b?.kcal ?? 0, say: b?.say ?? 0, tam: Boolean(b?.tam), yazildi: Boolean(b?.yazildi), protein: bugunkuler.reduce((t, o) => t + (o.protein || 0), 0), hedef: hedef.kcal, proteinHedef: hedef.protein, seri: v.s.seri, kemik: v.s.kemik, oruc: plan?.oruc ?? 0, ilkOgun: ilk.length ? Math.min(...ilk) : null, sonOgun: anlar.length ? Math.max(...anlar) : null };
}
export async function durumYaz(ozet) {
  if (!('caches' in window)) return;
  try { if (!ozet || !oku()?.adres) { if (await caches.has(DEPO)) await (await caches.open(DEPO)).delete('durum.json'); return; } await (await caches.open(DEPO)).put('durum.json', new Response(JSON.stringify(ozet))); } catch (e) { console.error(e); }
}
async function ziller() { try { return (await (await (await caches.open(DEPO)).match('ziller.json'))?.json()) ?? []; } catch { return []; } }
const kayitliSw = () => navigator.serviceWorker.getRegistration();
const anahtar = () => Uint8Array.from(atob(ZIL_ANAHTARI.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// Açılışta: telefon adresi değiştirdiyse yeni kod gerekir. Değiştiyse true döner
export async function adresKontrol() {
  const k = oku(); if (!k?.adres || hal() === 'ekran' || hal() === 'yok') return false;
  try { const a = await (await kayitliSw())?.pushManager.getSubscription(); if (a?.endpoint === k.adres) return false; yaz(a ? { adres: a.endpoint, kopya: false } : null); return true; } catch (e) { console.error(e); return false; }
}
const zilYazisi = (t) => { const x = new Date(t), fark = H.gunNo(H.yerelGun(new Date())) - H.gunNo(H.yerelGun(x)), s = H.saateYaz(x.getHours() * 60 + x.getMinutes()); return `${fark === 0 ? 'bugün' : fark === 1 ? 'dün' : x.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${s}`; };

// kopyala: panoya yazar, true döner. degisti: açılınca ya da kapanınca durum özetini yeniler
export function hatirlatmaKutusu({ kopyala, bildir, degisti }) {
  const kap = el('div', { class: 'kutu hatirlatma' }), hata = el('p', { class: 'hata', role: 'alert' }); let sw = null;
  const saatler = `${SAATLER[0]}, ${SAATLER[1]} ve ${SAATLER[2]}`;
  const ac = async (e) => {
    const b = e.currentTarget; b.disabled = true; hata.textContent = '';
    try {
      const izin = await Notification.requestPermission(); // Safari yalnız düğmeye basınca sorar
      if (izin === 'granted') { const a = await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtar() }); yaz({ adres: a.endpoint, kopya: false }); degisti(); }
      ciz();
    } catch (x) { console.error(x); b.disabled = false; hata.textContent = 'Açılamadı. Uygulamayı kapatıp yeniden aç, sonra bir daha dene.'; }
  };
  const kapat = async () => { try { await (await sw?.pushManager.getSubscription())?.unsubscribe(); } catch (x) { console.error(x); } yaz(null); degisti(); ciz(); bildir('Hatırlatma kapandı'); };
  function ciz() {
    const h = hal(), k = oku();
    if (h === 'ekran') kap.replaceChildren(el('p', {}, 'Hatırlatma için uygulama ana ekranda olmalı. Safari\'de Paylaş düğmesine bas, "Ana Ekrana Ekle"yi seç, sonra uygulamayı oradan aç.'), el('p', { class: 'ikincil' }, 'Ana ekrandaki uygulama kayıtlarını görmezse önce buradan yedek al, orada geri yükle.'));
    else if (h === 'yok') kap.replaceChildren(el('p', {}, 'Bu tarayıcı bildirim göndermeyi desteklemiyor.'));
    else if (h === 'red') kap.replaceChildren(el('p', {}, 'Bildirim izni kapalı. Telefonun Ayarlar > Bildirimler > Kilo Takip bölümünden aç, sonra buraya dön.'));
    else if (h === 'kapali') kap.replaceChildren(el('p', {}, `Günde üç kez hatırlatırım: ${saatler}. Kaç kalorin kaldığını da yazarım.`), hata, el('button', { type: 'button', class: 'ana', onclick: ac }, 'Bildirimleri aç'));
    else {
      const son = el('p', { class: 'ikincil' }, 'Henüz zil çalmadı.'); ziller().then((l) => { if (l.length) son.textContent = `Son ziller: ${l.slice(-3).reverse().map(zilYazisi).join(', ')}.`; });
      kap.replaceChildren(el('p', {}, k.kopya ? `Hatırlatma açık: ${saatler}.` : 'İzin tamam. Son adım: kodu kopyala ve bir kez zile kaydet.'), son,
        el('div', { class: 'yigin' }, el('button', { type: 'button', class: k.kopya ? '' : 'ana', onclick: async () => { if (await kopyala(k.adres)) { yaz({ ...k, kopya: true }); bildir('Kod kopyalandı'); ciz(); } else bildir('Kopyalanamadı, bir daha dene'); } }, 'Kodu kopyala'),
          el('button', { type: 'button', onclick: async () => { await degisti(); sw?.active?.postMessage('dene'); } }, 'Deneme bildirimi'), el('button', { type: 'button', class: 'sade', onclick: kapat }, 'Hatırlatmayı kapat')));
    }
  }
  ciz(); if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then((x) => { sw = x; }); return kap;
}
