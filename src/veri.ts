// Kampüs verisi (OSM'den üretilmiş) + elle düzeltilebilir ayarlar
import kampusHam from './veri/kampus.json';
import binalarHam from '../binalar.json';
import ayar from '../ayarlar.json';
import { araziYollar, binaZemin, istinat, yerY, yuk, type Nokta3 } from './arazi';
import { penguenler } from './icerik/penguenler';
import { yeniBinalar } from './icerik/yeniBinalar';
import type { Yer } from './icerik/tipler';

export type Nokta = [number, number];
/** Kat kat cephe stili (cephe.ts'teki adlar): alt = o duvarda görünen en alt kat, zemin = giriş katı, son = en üst kat */
export interface KatStil { alt?: string; bodrum?: string; zemin?: string; ust?: string; son?: string }
export type Ayrinti = { tip: string; [k: string]: unknown };
/** Bir binanın (ya da bina grubunun) görünüş tarifi: binalar.json */
export interface Gorunum {
  gorunum?: string; duvar?: string; aks?: number;
  cati?: { bicim?: 'kirma' | 'duz'; egim?: number; sacak?: number; tavan?: number; renk?: string };
  cephe?: KatStil | string; yonler?: Record<string, KatStil | string>; kenarlar?: Record<string, KatStil | string>;
  sutun?: string; sutunYon?: string; baca?: number; bodrum?: number;
  giris?: { kenar: number; konum: number; tip?: string; tabela?: string; alt?: boolean };
  ayrinti?: Ayrinti[]; taninma?: string;
}
export interface Bina {
  id: number; poly: Nokta[]; ad: string; tur: string; kat: number; renk: string; etiket: string; g: Gorunum;
  yukseklik: number; merkez: Nokta;
  /** giriş katının oturduğu yükseklik ve duvarların indiği en alt nokta (arazi) */
  zemin: number; taban: number;
}
export interface Yol { tur: 'asfalt' | 'kaldirim' | 'toprak' | 'merdiven'; gen: number; cizgi: boolean; pts: Nokta3[] }
export interface Alan { tur: 'otopark' | 'saha' | 'su' | 'cim' | 'cayir'; spor?: string; poly: Nokta[] }
export interface Kapi {
  no: number; tip: string; x: number; z: number; ic: Nokta; kollar: Nokta[]; lat: number; lon: number;
  bina?: number; kutu?: { u0: number; u1: number; v0: number; v1: number };
}

const k = kampusHam as unknown as {
  kx: number; kz: number; sinir: number; merkez: { lat: number; lon: number };
  binalar: { id: number; poly: Nokta[] }[]; alanlar: Alan[]; duvarlar: { pts: Nokta[] }[];
  kapilar: Kapi[]; duraklar: { x: number; z: number }[]; penguenler: Nokta[];
};
type BinaBilgi = { ad: string; tur: string; kat: number; renk: string; etiket: string } & Gorunum;
const bj = binalarHam as unknown as { gorunumler?: Record<string, Gorunum>; binalar: Record<string, BinaBilgi> };
const bilgi = bj.binalar, gorunumler = bj.gorunumler ?? {};

export const KAT = ayar.katYuksekligi;
export const SINIR = k.sinir;
export const yerel = (lat: number, lon: number): Nokta => [(lon - k.merkez.lon) * k.kx, -(lat - k.merkez.lat) * k.kz];

export const merkezNokta = (poly: Nokta[]): Nokta => {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return [x / poly.length, z / poly.length];
};

export const binalar: Bina[] = k.binalar.map((b) => {
  const i = bilgi[String(b.id)] ?? { ad: '', tur: 'diger', kat: 2, renk: '#cdc5b3', etiket: '' };
  const g: Gorunum = { ...(gorunumler[i.gorunum ?? i.tur] ?? gorunumler.diger ?? {}), ...i };
  const m = merkezNokta(b.poly);
  const z = binaZemin[String(b.id)] ?? { zemin: yuk(m[0], m[1]), taban: yuk(m[0], m[1]) - 0.5 };
  return { id: b.id, poly: b.poly, ad: i.ad, tur: i.tur, kat: i.kat, renk: i.renk, etiket: i.etiket, g, yukseklik: i.kat * KAT, merkez: m, zemin: z.zemin, taban: z.taban };
});
// src/icerik/yeniBinalar.ts: OpenStreetMap'te olmayan, elle eklenen dikdörtgen binalar
yeniBinalar.forEach((y, i) => {
  const a = ((y.aci ?? 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const poly: Nokta[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const dx = (u * y.en) / 2, dz = (v * y.boy) / 2;
    return [y.merkez[0] + dx * c - dz * s, y.merkez[1] + dx * s + dz * c] as Nokta;
  });
  const yukseklikler = [...poly, y.merkez].map(([x, z]) => yerY(x, z));
  const g: Gorunum = { ...(gorunumler[y.gorunum] ?? gorunumler.diger ?? {}) };
  binalar.push({
    id: -(i + 1), poly, ad: y.ad, tur: y.gorunum === 'kafe' ? 'kafe' : 'diger', kat: y.kat, renk: y.renk ?? '#d8cfbd', etiket: y.etiket.toLocaleUpperCase('tr'),
    g, yukseklik: y.kat * KAT, merkez: [y.merkez[0], y.merkez[1]], zemin: Math.max(...yukseklikler), taban: Math.min(...yukseklikler) - 0.3,
  });
});
/** Kutu olarak yükseltilen ve çarpışmaya giren binalar */
export const katiBinalar = binalar.filter((b) => b.tur !== 'nizamiye' && b.tur !== 'sundurma');
/** Yollar araziye oturtulmuş hâlleriyle (x, z, y) */
export const yollar: Yol[] = araziYollar;
export const alanlar = k.alanlar;
export const duvarlar = k.duvarlar;
export const kapilar = k.kapilar;
export const duraklar = k.duraklar;

export const icinde = (x: number, z: number, poly: Nokta[]) => {
  let ic = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
/** Penguen noktaları. İstinat duvarının içine düşen nokta duvarın önüne (alçak tarafa) alınır, yoksa penguen duvarın içinde görünmez kalır. */
export const penguenNoktalari: Nokta[] = penguenler.map(([x, z]) => {
  for (const d of istinat) {
    const poly = [...d.map((q) => [q[0], q[1]] as Nokta), ...d.map((q) => [q[4], q[5]] as Nokta).reverse()];
    if (!icinde(x, z, poly)) continue;
    let en = Infinity, sonuc: Nokta = [x, z];
    for (let i = 0; i + 1 < d.length; i++) {
      const [ax, az] = d[i], [bx, bz] = d[i + 1], ux = bx - ax, uz = bz - az, u2 = ux * ux + uz * uz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / u2)), px = ax + ux * t, pz = az + uz * t;
      const m = Math.hypot(x - px, z - pz);
      if (m >= en) continue;
      let nx = d[i][0] - d[i][4], nz = d[i][1] - d[i][5];
      const nu = Math.hypot(nx, nz) || 1; nx /= nu; nz /= nu;
      en = m; sonuc = [px + nx * 1.6, pz + nz * 1.6];
    }
    return sonuc;
  }
  return [x, z] as Nokta;
});

export const kenaraUzaklik = (x: number, z: number, poly: Nokta[]) => {
  let en = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j][0], az = poly[j][1], dx = poly[i][0] - ax, dz = poly[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    en = Math.min(en, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return en;
};
export const binadanUzak = (x: number, z: number, bosluk: number) =>
  katiBinalar.every((b) => !icinde(x, z, b.poly) && kenaraUzaklik(x, z, b.poly) >= bosluk);

/** Verilen noktaya en yakın, binalardan uzak yol/kaldırım noktası (görev hedefleri için) */
export function enYakinYolNoktasi(x: number, z: number, bosluk = 2.5): Nokta {
  let en: Nokta = [x, z], enU = Infinity;
  for (const y of yollar) {
    if (y.tur === 'toprak') continue;
    for (let i = 0; i < y.pts.length - 1; i++) {
      const [ax, az] = y.pts[i], [bx, bz] = y.pts[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      for (let s = 0; s <= n; s++) {
        const px = ax + ((bx - ax) * s) / n, pz = az + ((bz - az) * s) / n;
        const u = Math.hypot(px - x, pz - z);
        if (u < enU && binadanUzak(px, pz, bosluk)) { enU = u; en = [px, pz]; }
      }
    }
  }
  return en;
}

// ---------- nizamiye, başlangıç, hedefler ----------
export const nizamiye: Kapi = kapilar.find((g) => g.no === ayar.nizamiyeKapi) ?? kapilar[0];
/** yön açısı: ileri = (sin a, cos a) */
export const nizamiyeYon = Math.atan2(nizamiye.ic[0], nizamiye.ic[1]);
/** Kapıdaki iki şeridin orta çizgiden uzaklığı */
export const SERIT_V = nizamiye.kollar.length >= 2 ? Math.hypot(nizamiye.kollar[0][0] - nizamiye.kollar[1][0], nizamiye.kollar[0][1] - nizamiye.kollar[1][1]) / 2 : 2.5;
const elle = ayar.baslangic as null | { lat: number; lon: number; bakisDerece?: number };
export const baslangic = elle
  ? { x: yerel(elle.lat, elle.lon)[0], z: yerel(elle.lat, elle.lon)[1], yon: ((elle.bakisDerece ?? 90) * Math.PI) / 180 }
  : (() => {
      // giriş şeridi: içeri bakarken sağdaki şerit (v = -SERIT_V)
      const u = -ayar.baslangicUzaklik, v = -SERIT_V;
      return { x: nizamiye.x + nizamiye.ic[0] * u + nizamiye.ic[1] * v, z: nizamiye.z + nizamiye.ic[1] * u - nizamiye.ic[0] * v, yon: nizamiyeYon };
    })();

/** Nizamiye yerel koordinatı (u: içeri doğru, v: yana) -> dünya */
export const nizamiyeNokta = (u: number, v: number): Nokta => [
  nizamiye.x + nizamiye.ic[0] * u + nizamiye.ic[1] * v,
  nizamiye.z + nizamiye.ic[1] * u - nizamiye.ic[0] * v,
];

function arabaYeri(): { x: number; z: number; yon: number } {
  for (const u of [26, 32, 38, 20, 44]) for (const v of [8.2, -8.2, 10.5, -10.5]) {
    const [x, z] = nizamiyeNokta(u, v);
    if (binadanUzak(x, z, 4)) return { x, z, yon: nizamiyeYon };
  }
  const [x, z] = nizamiyeNokta(26, 8.2);
  return { x, z, yon: nizamiyeYon };
}
export const arabaBaslangic = arabaYeri();

const lmfHam = yerel(ayar.hedefLMF.lat, ayar.hedefLMF.lon);
export const hedefLMF = enYakinYolNoktasi(lmfHam[0], lmfHam[1]);
export const binaBul = (etiket: string) => binalar.find((b) => b.etiket === etiket.toLocaleUpperCase('tr'));

/** src/icerik/ dosyalarındaki bir yeri ([x, z] ya da { bina: 'DK' }) dünyadaki noktaya çevirir */
export function yerBul(yer: Yer): Nokta {
  if (Array.isArray(yer)) return [yer[0], yer[1]];
  const b = binaBul(yer.bina);
  if (!b) {
    console.warn(`"${yer.bina}" etiketli bina bulunamadı; kampüsün ortası kullanıldı. Etiketler için AGENTS.md dosyasına bakın.`);
    return [0, 0];
  }
  return enYakinYolNoktasi(b.merkez[0], b.merkez[1]);
}
