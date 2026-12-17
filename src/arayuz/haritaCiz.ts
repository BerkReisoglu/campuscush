// Radar ve büyük harita için ortak, bir kez çizilen kampüs resmi (aynı OSM verisinden)
import { alanlar, binalar, SINIR, yollar, kapilar, type Nokta } from '../veri';

export const HARITA_OLCEK = 1.5; // piksel / metre
let tuval: HTMLCanvasElement | null = null;

export function haritaTuvali(): HTMLCanvasElement {
  if (tuval) return tuval;
  const B = Math.round(SINIR * 2 * HARITA_OLCEK);
  const c = document.createElement('canvas');
  c.width = c.height = B;
  const g = c.getContext('2d')!;
  g.fillStyle = '#39493a';
  g.fillRect(0, 0, B, B);
  g.scale(HARITA_OLCEK, HARITA_OLCEK);
  g.translate(SINIR, SINIR);
  g.lineJoin = g.lineCap = 'round';
  const yol = (pts: number[][], kapali: boolean) => {
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
    if (kapali) g.closePath();
  };
  const ALAN: Record<string, string> = { otopark: '#6b6d6a', su: '#4f9fd0', cim: '#5d8246', cayir: '#4f6a45', saha: '#4f9a4a' };
  const SAHA: Record<string, string> = { basketball: '#c9783f', tennis: '#3f8f86', american_football: '#4a9a44' };
  for (const a of alanlar) { yol(a.poly, true); g.fillStyle = (a.tur === 'saha' && SAHA[a.spor ?? '']) || ALAN[a.tur]; g.fill(); }
  const sira: [string, string, number][] = [['toprak', '#8f7f5c', 0], ['kaldirim', '#d9d1bd', 0.4], ['merdiven', '#d9a79c', 0], ['asfalt', '#9aa0a8', 1]];
  for (const [tur, renk, ek] of sira) for (const y of yollar) {
    if (y.tur !== tur) continue;
    yol(y.pts, false); g.strokeStyle = renk; g.lineWidth = y.gen + ek; g.stroke();
  }
  for (const b of binalar) {
    yol(b.poly, true);
    g.fillStyle = b.tur === 'nizamiye' ? '#f1ece0' : b.renk; g.fill();
    g.strokeStyle = '#1b1814'; g.lineWidth = 0.9; g.stroke();
  }
  for (const k of kapilar) { g.fillStyle = '#e2553a'; g.beginPath(); g.arc(k.x, k.z, 2.4, 0, Math.PI * 2); g.fill(); }
  tuval = c;
  return c;
}

/** Radar ve büyük harita için bina adları (kampüs planındaki adlar). Aynı addaki bloklar tek etikette toplanır. */
export interface HaritaEtiketi { x: number; z: number; kisa: string; uzun: string; buyuk: boolean }
export const haritaEtiketleri: HaritaEtiketi[] = (() => {
  const grup = new Map<string, { x: number; z: number; n: number; kisa: string; uzun: string; buyuk: boolean }>();
  for (const b of binalar) {
    if (!b.ad || b.tur === 'nizamiye') continue;
    const yurt = /^(Turuncu|Mavi|Bordo)/.exec(b.ad)?.[1];
    const uzun = yurt ? yurt + ' Yurtlar' : b.ad.replace(' Binası', '').replace(' (SFL)', '');
    const kisa = yurt ? yurt.toLocaleUpperCase('tr') : b.etiket || (b.ad === 'Lojmanlar' ? 'LOJMAN' : b.ad === 'Spor Salonu' ? 'SPOR' : '');
    const anahtar = yurt || b.ad === 'Lojmanlar' ? uzun : uzun + b.id;
    const g = grup.get(anahtar) ?? { x: 0, z: 0, n: 0, kisa, uzun, buyuk: b.tur === 'akademik' || b.tur === 'dk' };
    g.x += b.merkez[0]; g.z += b.merkez[1]; g.n++;
    grup.set(anahtar, g);
  }
  const liste = [...grup.values()].map((g) => ({ x: g.x / g.n, z: g.z / g.n, kisa: g.kisa.replace('SOSYAL MERKEZ', 'SOSYAL'), uzun: g.uzun, buyuk: g.buyuk }));
  const niz = kapilar.find((k) => k.bina) ?? kapilar[0];
  if (niz) liste.push({ x: niz.x, z: niz.z, kisa: 'KAPI', uzun: 'Giriş Kapısı', buyuk: false });
  return liste;
})();
