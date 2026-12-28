// Bölümler arasında parmakla kaydırma. Sayfa parmağı izler, yeterince çekilirse yandaki bölüme geçer.
const ESIK = 0.26, HIZ = 0.4, SURE = 260;
let h = null;
export const kayiyor = () => Boolean(h?.aktif);

/* kok: bölümlerin kabı. komsu(yon): yandaki bölümün adı ya da null (yon 1 sağdaki, -1 soldaki).
   bolum(ad): öğesi. hazirla(ad): çizip görünür yapar. bitir(ad): geçişi kesinleştirir. ilerle(oran): menüdeki işaret. basladi(): kaydırma başladı. */
export function kaydirKur({ kok, simdi, komsu, bolum, hazirla, bitir, ilerle, basladi }) {
  const yer = (e, x) => { e.style.transform = `translate3d(${x}px,0,0)`; };
  const temizle = (e) => { e.style.transform = e.style.transition = e.style.top = ''; e.classList.remove('komsu'); };
  const komsuGizle = () => { if (!h.ad) return; const k = bolum(h.ad); temizle(k); k.hidden = true; h.ad = null; };
  function yerlestir(dx) {
    const yon = dx < 0 ? 1 : -1, ad = dx ? komsu(yon) : h.ad;
    if (ad !== h.ad) { komsuGizle(); if (ad) { hazirla(ad); const k = bolum(ad); k.classList.add('komsu'); k.style.top = `${window.scrollY}px`; h.ad = ad; h.yon = yon; } }
    h.dx = h.ad ? Math.max(-h.W, Math.min(h.W, dx)) : dx * 0.2; // yanda bölüm yoksa lastik gibi direnir
    yer(h.oge, h.dx); if (h.ad) yer(bolum(h.ad), h.dx + h.yon * h.W); ilerle(h.ad ? -h.dx / h.W : 0, h.ad);
  }
  function birak(iptal) {
    if (!h) return; if (!h.aktif) { h = null; return; }
    const sure = Math.max(1, performance.now() - h.sonT0), hiz = (h.sonX - h.sonX0) / sure, gec = !iptal && h.ad && (Math.abs(h.dx) > h.W * ESIK || (Math.abs(hiz) > HIZ && Math.abs(h.dx) > 24)) && !(Math.abs(hiz) > HIZ && Math.sign(hiz) !== Math.sign(h.dx));
    h.oturuyor = true; const k = h.ad && bolum(h.ad), son = gec ? -h.yon * h.W : 0;
    for (const e of [h.oge, k]) if (e) e.style.transition = `transform ${SURE}ms cubic-bezier(.2,.8,.3,1)`;
    void h.oge.offsetWidth; yer(h.oge, son); if (k) yer(k, son + h.yon * h.W); ilerle(gec ? h.yon : 0, h.ad, true);
    h.bitis = () => {
      clearTimeout(h.zaman); const { oge, ad, sayfa } = h; temizle(oge);
      if (simdi() !== sayfa) { if (k) temizle(k); h = null; return; } // sayfa otururken menüden başka bölüm seçildi
      if (gec) { temizle(k); h = null; bitir(ad); } else { komsuGizle(); h = null; }
    };
    h.zaman = setTimeout(h.bitis, SURE + 20);
  }
  // Sayfa otururken yeniden dokunulursa geçiş hemen tamamlanır, ard arda hızlı kaydırma yutulmaz
  kok.addEventListener('pointerdown', (e) => {
    if (h?.oturuyor) h.bitis(); if (!e.isPrimary) { birak(true); return; }
    if (e.pointerType === 'mouse' || (!komsu(1) && !komsu(-1)) || e.target.closest('.grafik,input,textarea,[data-kaydirma=yok]') || document.activeElement?.matches('input,textarea')) return;
    h = { id: e.pointerId, x: e.clientX, y: e.clientY, W: kok.offsetWidth, sayfa: simdi(), oge: bolum(simdi()), dx: 0, ad: null, aktif: false };
  }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    if (!h || h.oturuyor || e.pointerId !== h.id) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (!h.aktif) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3) { h = null; return; }
      h.aktif = true; h.x = e.clientX; h.sonX = h.sonX0 = e.clientX; h.sonT = h.sonT0 = performance.now(); basladi(); return;
    }
    // Hız son 80 milisaniyeden ölçülür
    const t = performance.now(); if (t - h.sonT0 > 80) { h.sonX0 = h.sonX; h.sonT0 = h.sonT; } h.sonX = e.clientX; h.sonT = t;
    yerlestir(dx);
  }, { passive: true });
  window.addEventListener('pointerup', (e) => { if (h && e.pointerId === h.id && !h.oturuyor) birak(false); });
  window.addEventListener('pointercancel', (e) => { if (h && e.pointerId === h.id && !h.oturuyor) birak(true); });
  kok.addEventListener('touchmove', (e) => { if (kayiyor() && e.cancelable) e.preventDefault(); }, { passive: false }); // yana çekerken sayfa dikey kaymasın
}
