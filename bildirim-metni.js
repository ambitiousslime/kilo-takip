/* Zil çalınca gösterilecek yazı. Telefonda, sw.js içinde çalışır; kayıtlar dışarı çıkmaz.
   d: uygulamanın son yazdığı durum (bildirim.js durumOzeti). Uygulama bugün hiç açılmadıysa sayılar sıfırdan başlar. */
self.bildirimMetni = (d, simdi) => {
  const iki = (n) => String(n).padStart(2, '0'), sayi = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const gunu = (t) => { const x = new Date(t.getTime()); x.setHours(x.getHours() - 4); return `${x.getFullYear()}-${iki(x.getMonth() + 1)}-${iki(x.getDate())}`; }; // gün 04.00'te başlar
  const bugun = gunu(simdi), dun = gunu(new Date(simdi.getTime() - 864e5)), h = simdi.getHours(), ayni = d.gun === bugun;
  const kcal = ayni ? d.kcal : 0, say = ayni ? d.say : 0, yazildi = ayni && d.yazildi, tam = ayni && d.tam, kalan = d.hedef - kcal, onluk = sayi(Math.round(kalan / 10) * 10), pr = Math.round((d.proteinHedef - (ayni ? d.protein : 0)) / 5) * 5;
  // Dün yazılmadıysa ve yedek kemik yoksa seri bitmiştir
  const seri = ayni ? d.seri : d.gun === dun && (d.yazildi || d.kemik > 0) ? d.seri : 0;
  const dk = Date.UTC(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()) / 6e4 + h * 60 + simdi.getMinutes(), saat = (x) => { const m = ((x % 1440) + 1440) % 1440; return `${iki(Math.floor(m / 60))}.${iki(m % 60)}`; };
  const orucBiter = d.oruc && !say && d.sonOgun && dk - d.sonOgun < 1440 ? d.sonOgun + d.oruc * 60 : null, kapanis = d.oruc && ayni && d.ilkOgun ? d.ilkOgun + (24 - d.oruc) * 60 : null;
  const b = (baslik, metin) => ({ baslik, metin });
  if (h >= 4 && h < 16) {
    if (orucBiter && orucBiter > dk) return b(`Oruç ${saat(orucBiter)} gibi bitiyor`, `İlk öğününü yazınca kalan kalorini söylerim. Bugün ${sayi(d.hedef)} kalorin var.`);
    if (!say) return b('Bugün ne yedin?', `${sayi(d.hedef)} kalorin duruyor. Yediğini yaz, ${d.ad} kaseye doğru uzasın.`);
    return kalan > 0 ? b(`${onluk} kalorin var`, 'Öğle yemeğini yediysen yazmayı unutma.') : b('Bugünün kalorisi doldu', 'Yediklerin yazılı. Akşam açsan hafif bir şey ye.');
  }
  if (h >= 16 && h < 20) {
    if (tam) return b('Tam gün!', `Kalorin hedefte, ${d.ad} kaseye ulaştı.`);
    if (!say) return b('Bugün hiç öğün yazmadın', 'Yediklerini ekle, akşama kaç kalorin kaldığını söyleyeyim.');
    if (kalan <= 0) return b('Bugünün kalorisi doldu', 'Çok açsan yine de hafif bir şey ye. Yarın yeniden başlarız.');
    return b(`Akşam için ${onluk} kalorin var`, [pr >= 10 && `Proteinden ${sayi(pr)} gram kaldı.`, kapanis > dk && `Yemek pencerenin kapanışı ${saat(kapanis)}.`].filter(Boolean).join(' ') || 'Yediğini yazmayı unutma.');
  }
  if (tam) return b(`Tam gün! ${seri} günlük seri`, `Kalorin hedefte, ${d.ad} kaseye ulaştı.`);
  if (yazildi) return kalan > d.hedef * 0.2 ? b(`Bugün sayıldı, seri ${seri} gün`, `${onluk} kalori eksik görünüyor. Yazmadığın bir şey varsa ekle.`) : b(`Bugün sayıldı, seri ${seri} gün`, kalan < 0 ? 'Hedefi geçtin ama seri bozulmadı.' : 'Hedefe çok yaklaştın.');
  return b(seri ? `${seri} günlük serin seni bekliyor` : 'Bugünü yazmayı unutma', say ? 'Bir öğün daha yazarsan bugün de sayılır.' : 'İki öğün yazarsan bugün de sayılır.');
};
