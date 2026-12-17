// Arazi: yükseklik ızgaraları (scripts/arazi-uret.mjs üretir) + yol / merdiven şeritlerinin yürüme yüzeyi
import ham from './veri/arazi.json';

export type Nokta3 = [number, number, number];
export type YolTuru = 'asfalt' | 'kaldirim' | 'toprak' | 'merdiven';
export interface AraziYol { tur: YolTuru; gen: number; cizgi: boolean; pts: Nokta3[] }
interface IzgaraHam { n: number; hucre: number; bas: number; veri: string }
export interface Izgara { n: number; hucre: number; bas: number; v: Float32Array }

const a = ham as unknown as {
  ic: IzgaraHam; dis: IzgaraHam; yollar: AraziYol[];
  binalar: Record<string, { zemin: number; taban: number }>;
  duzAlanlar: { i: number; y: number }[];
  meydanlar: { ad: string; kaplama: 'tugla' | 'tas'; poly: [number, number][]; y: number }[];
  /** istinat duvarı dizileri: [önX, önZ, altY, üstY, arkaX, arkaZ, arkaY] */
  duvarlar: number[][][];
  kapiY: number[];
};

function coz(g: IzgaraHam): Izgara {
  const ikili = atob(g.veri);
  const bayt = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) bayt[i] = ikili.charCodeAt(i);
  const d = new Int16Array(bayt.buffer);
  const v = new Float32Array(d.length);
  for (let i = 0; i < d.length; i++) v[i] = d[i] / 100;
  return { n: g.n, hucre: g.hucre, bas: g.bas, v };
}
export const icIzgara = coz(a.ic);
export const disIzgara = coz(a.dis);
export const IC_YARI = -icIzgara.bas;
export const DIS_YARI = -disIzgara.bas;
export const DENIZ_Y = 0.35;

/** Izgaradan yükseklik; çizilen üçgenlerle birebir aynı */
function al(g: Izgara, x: number, z: number) {
  const gx = (x - g.bas) / g.hucre, gz = (z - g.bas) / g.hucre;
  const ix = Math.max(0, Math.min(g.n - 2, Math.floor(gx))), iz = Math.max(0, Math.min(g.n - 2, Math.floor(gz)));
  const fx = Math.max(0, Math.min(1, gx - ix)), fz = Math.max(0, Math.min(1, gz - iz));
  const i = iz * g.n + ix;
  const p = g.v[i], q = g.v[i + 1], r = g.v[i + g.n], s = g.v[i + g.n + 1];
  return fx + fz <= 1 ? p + (q - p) * fx + (r - p) * fz : s + (r - s) * (1 - fx) + (q - s) * (1 - fz);
}
/** Çıplak arazi yüksekliği */
export const yerY = (x: number, z: number) => (Math.abs(x) <= IC_YARI && Math.abs(z) <= IC_YARI ? al(icIzgara, x, z) : al(disIzgara, x, z));

export const araziYollar = a.yollar;
export const binaZemin = a.binalar;
export const duzAlanlar = a.duzAlanlar;
export const meydanlar = a.meydanlar;
export const istinat = a.duvarlar;
export const kapiY = a.kapiY;

/** Şeritlerin araziden ne kadar yukarıda çizildiği (yürüme yüzeyi de bu kadar yukarıda) */
export const KALDIR: Record<YolTuru, number> = { asfalt: 0.05, toprak: 0.04, kaldirim: 0.09, merdiven: 0.02 };

// ---------- şerit araması ----------
const H = 10;
const hucreler = new Map<number, number[]>();
const P: number[] = []; // parça başına: ax, az, ay, bx, bz, by, yarıGenişlik, yolNo
const AL = 8;
const anahtar = (ix: number, iz: number) => (ix + 512) * 4096 + (iz + 512);
let ekNo = araziYollar.length;
/** Yürünebilir bir şerit ekle (ör. koridor döşemesi); yükseklikler yüzeyin kendisidir */
export function seritEkle(pts: Nokta3[], gen: number, kaldir = 0, yolNo = ekNo++) {
  const hw = gen / 2, k = kaldir;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    const no = P.length / AL;
    P.push(p[0], p[1], p[2] + k, q[0], q[1], q[2] + k, hw, yolNo);
    for (let ix = Math.floor((Math.min(p[0], q[0]) - hw) / H); ix <= Math.floor((Math.max(p[0], q[0]) + hw) / H); ix++)
      for (let iz = Math.floor((Math.min(p[1], q[1]) - hw) / H); iz <= Math.floor((Math.max(p[1], q[1]) + hw) / H); iz++) {
        const an = anahtar(ix, iz);
        let l = hucreler.get(an);
        if (!l) hucreler.set(an, (l = []));
        l.push(no);
      }
  }
}
araziYollar.forEach((y, yolNo) => seritEkle(y.pts, y.gen, KALDIR[y.tur], yolNo));

/** (x, z) bir şeridin üstündeyse yüzey yüksekliği (üst üste binenlerde görünen, yani en yüksek olan), değilse NaN. haric: bu yol sayılmaz. */
export function seritY(x: number, z: number, haric = -1, pay = 0): number {
  const l = hucreler.get(anahtar(Math.floor(x / H), Math.floor(z / H)));
  if (!l) return NaN;
  let h = NaN;
  for (const no of l) {
    const o = no * AL;
    if (P[o + 7] === haric) continue;
    const ax = P[o], az = P[o + 1], dx = P[o + 3] - ax, dz = P[o + 4] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d <= P[o + 6] + pay) { const hh = P[o + 2] + (P[o + 5] - P[o + 2]) * t; if (!(hh <= h)) h = hh; }
  }
  return h;
}

/** Yürünen yüzeyin yüksekliği: yol / kaldırım / merdiven şeridi, yoksa arazi */
export function yuk(x: number, z: number): number {
  const s = seritY(x, z);
  return Number.isNaN(s) ? yerY(x, z) : s;
}
