// Köpeğin takıları. Her duruşta her takının yeri: [sol, üst, en, dönme], duruş görselinin pikseliyle.
import { el, resim } from './arac.js?v=d6cc1f7e76';

const YER = {
  'normal': { boy: [309, 419], parti: [92, -108, 100, 8], sef: [62, -118, 160, 8], kovboy: [22, -80, 230, 8], tac: [82, -72, 125, 9], kaptan: [62, -78, 175, 10], fular: [18, 172, 165, 6], papyon: [24, 170, 195, 6], gozluk: [117, 26, 100, 4] },
  'istah': { boy: [339, 432], parti: [122, -92, 100, 8], sef: [92, -102, 160, 8], kovboy: [52, -60, 230, 8], tac: [112, -54, 125, 9], kaptan: [92, -60, 175, 10], fular: [44, 184, 165, 6], papyon: [50, 182, 195, 6], gozluk: [138, 28, 112, 4] },
  'bitkin': { boy: [440, 170], parti: [215, -108, 100, 10], sef: [185, -118, 160, 8], kovboy: [150, -76, 230, 8], tac: [205, -72, 125, 9], kaptan: [185, -78, 175, 10], fular: [92, 50, 115, 62], papyon: [88, 62, 130, 58], gozluk: [268, 26, 96, 8] },
  'k-su': { boy: [516, 408], parti: [105, -88, 100, 0], sef: [72, -100, 165, -2], kovboy: [30, -48, 235, -4], tac: [88, -52, 135, -3], kaptan: [62, -62, 180, -6] },
  'k-sevinc': { boy: [473, 491], parti: [190, -72, 100, 12], sef: [160, -82, 160, 12], kovboy: [118, -38, 230, 10], tac: [176, -40, 130, 12], kaptan: [148, -44, 175, 12] },
};
// taki: { kafa, goz, boyun }. Bu duruşta yeri olmayan takı gösterilmez (su içerken yalnız şapka kalır).
export function takilar(durus, taki) {
  const y = YER[durus]; if (!y || !taki) return [];
  return ['boyun', 'goz', 'kafa'].map((k) => taki[k]).filter((id) => id && y[id]).map((id) => {
    const [sol, ust, en, don] = y[id], [g, h] = y.boy;
    return el('img', { class: 'taki', src: `gorsel/t-${id}.webp`, alt: '', draggable: 'false', style: `left:${(sol / g) * 100}%;top:${(ust / h) * 100}%;width:${(en / g) * 100}%;transform:rotate(${don}deg)` });
  });
}
export function giydir(kap, durus, taki) { kap.querySelectorAll('.taki').forEach((x) => x.remove()); kap.append(...takilar(durus, taki)); }
export const kopekBasi = (taki) => el('div', { class: 'kopek-basi' }, resim('normal-on'), takilar('normal', taki));
