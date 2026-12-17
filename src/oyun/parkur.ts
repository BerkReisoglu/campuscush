// Campus Rush pisti: mevcut kampüs asfalt ağındaki merkezi halka (yollar[94] + yollar[1])
// Sürekli kapalı eğri: yay uzunluğuna göre parametrelenmiş şerit merkezi, teğet, sağ normal ve arazi yüksekliği.
import { yuk } from '../arazi';
import { yollar } from '../veri';

export const SERIT_ARALIK = 1.85; // metre: sol (-1), orta (0), sağ (+1) şerit arası

export interface ParkurOrnek {
  x: number;
  z: number;
  y: number;
  tx: number; // birim ileri teğet X
  tz: number; // birim ileri teğet Z
  nx: number; // birim sağ normal X (= -tz)
  nz: number; // birim sağ normal Z (= +tx)
  yon: number; // atan2(tx, tz)
  donus: number; // mutlak eğrilik (rad/m)
}

export interface ParkurNokta {
  x: number;
  z: number;
  y: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  yon: number;
  donus: number;
}

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

function kapaliOrnekle(pts: [number, number][], adim: number): [number, number][] {
  const cum = [0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const toplam = cum[pts.length];
  const n = Math.max(24, Math.round(toplam / adim));
  const cikti: [number, number][] = [];
  let idx = 0;
  for (let k = 0; k < n; k++) {
    const hedef = (k / n) * toplam;
    while (idx < pts.length - 1 && cum[idx + 1] < hedef) idx++;
    const parca = cum[idx + 1] - cum[idx] || 1;
    const t = (hedef - cum[idx]) / parca;
    const a = pts[idx];
    const b = pts[(idx + 1) % pts.length];
    cikti.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return cikti;
}

function parkurKur() {
  // Merkezi kampüs ringi:
  // - Güney/merkez bulvar (yollar[94]): DMF güneyi -> Kafe -> LMF -> AMF -> Turuncu Yurtlar -> Sosyal Merkez -> doğu sırtı
  // - Kuzey sırt yolu (yollar[1]): DK önü/doğusu -> AMF arkası -> DK-LMF arası -> DMF kuzeyi -> batı kavşağı
  const r94 = yollar[94]?.pts ?? [];
  const r1 = yollar[1]?.pts ?? [];

  const kontrol: [number, number][] = [
    ...r94.slice(25, 173).map((p) => [p[0], p[1]] as [number, number]),
    [213.4, -46.8], // Doğu kavşak (mevcut asfalt kesişimi içinde yumuşak dönüş noktası)
    ...r1.slice(3, 137).map((p) => [p[0], p[1]] as [number, number]),
    [-104.8, 75.5], // Batı kavşak (mevcut asfalt kesişimi içinde yumuşak dönüş noktası)
    ...r94.slice(21, 25).map((p) => [p[0], p[1]] as [number, number]),
  ];

  // Eşit aralıklı örnekleme + 2 yumuşatma geçişi (keskin OSM köşelerini asfalt genişliği içinde yuvarlar)
  let yumusak = kapaliOrnekle(kontrol, 3.5);
  for (let tur = 0; tur < 2; tur++) {
    const N = yumusak.length;
    const sonraki: [number, number][] = new Array(N);
    for (let i = 0; i < N; i++) {
      const once = yumusak[(i - 1 + N) % N];
      const simdi = yumusak[i];
      const sonra = yumusak[(i + 1) % N];
      sonraki[i] = [
        simdi[0] * 0.55 + (once[0] + sonra[0]) * 0.225,
        simdi[1] * 0.55 + (once[1] + sonra[1]) * 0.225,
      ];
    }
    yumusak = sonraki;
  }

  // Yoğun periyodik Catmull-Rom alt-örnekleme
  const ham: [number, number][] = [];
  const K = yumusak.length;
  for (let i = 0; i < K; i++) {
    const p0 = yumusak[(i - 1 + K) % K];
    const p1 = yumusak[i];
    const p2 = yumusak[(i + 1) % K];
    const p3 = yumusak[(i + 2) % K];
    for (let s = 0; s < 7; s++) {
      const u = s / 7;
      ham.push([catmull(p0[0], p1[0], p2[0], p3[0], u), catmull(p0[1], p1[1], p2[1], p3[1], u)]);
    }
  }

  // Eşit yay uzunluğunda N = 1650 nokta (~0.5 m çözünürlük)
  const M = ham.length;
  const cum = new Float64Array(M + 1);
  for (let i = 0; i < M; i++) {
    const a = ham[i];
    const b = ham[(i + 1) % M];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const toplamUzunluk = cum[M];
  const N = 1650;
  const adim = toplamUzunluk / N;

  const xs = new Float64Array(N);
  const zs = new Float64Array(N);
  const hamY = new Float64Array(N);
  let idx = 0;
  for (let i = 0; i < N; i++) {
    const hedef = i * adim;
    while (idx < M - 1 && cum[idx + 1] < hedef) idx++;
    const seg = cum[idx + 1] - cum[idx] || 1;
    const t = (hedef - cum[idx]) / seg;
    const a = ham[idx];
    const b = ham[(idx + 1) % M];
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    xs[i] = x;
    zs[i] = z;
    hamY[i] = yuk(x, z);
  }

  // Arazi üçgen geçişlerinde dikey titreşimi önlemek için 5 noktalı hafif yükseklik yumuşatma
  const ornekler: ParkurOrnek[] = new Array(N);
  for (let i = 0; i < N; i++) {
    const prev = (i - 1 + N) % N;
    const next = (i + 1) % N;
    const dx = xs[next] - xs[prev];
    const dz = zs[next] - zs[prev];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    // Üç boyutlu sağ el kuralı: ileri = (tx, 0, tz), yukarı = (0, 1, 0) => ekran sağı = (-tz, 0, tx)
    const nx = -tz;
    const nz = tx;
    const yon = Math.atan2(tx, tz);
    const y =
      hamY[(i - 2 + N) % N] * 0.1 +
      hamY[prev] * 0.2 +
      hamY[i] * 0.4 +
      hamY[next] * 0.2 +
      hamY[(i + 2) % N] * 0.1;

    // Eğrilik tahmini (±3 m pencere)
    const pA = (i - 6 + N) % N;
    const pB = (i + 6) % N;
    const ax = xs[i] - xs[pA], az = zs[i] - zs[pA];
    const bx = xs[pB] - xs[i], bz = zs[pB] - zs[i];
    const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
    const dot = Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb)));
    const donus = Math.acos(dot) / (12 * adim);

    ornekler[i] = { x: xs[i], z: zs[i], y, tx, tz, nx, nz, yon, donus };
  }

  return { ornekler, toplamUzunluk, adim, N };
}

const PARKUR = parkurKur();
export const PARKUR_UZUNLUK = PARKUR.toplamUzunluk;
export const PARKUR_ORNEKLER = PARKUR.ornekler;

const aciFark = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Verilen s (yay uzunluğu, m) ve şerit yanal sapmasına (m) göre pist noktası; sonsuz döngü için s mod L yapılır. */
export function parkurNokta(s: number, seritOfset: number, cikti: ParkurNokta): void {
  const L = PARKUR.toplamUzunluk;
  const sm = ((s % L) + L) % L;
  const f = sm / PARKUR.adim;
  const i0 = Math.floor(f) % PARKUR.N;
  const i1 = (i0 + 1) % PARKUR.N;
  const t = f - Math.floor(f);

  const a = PARKUR.ornekler[i0];
  const b = PARKUR.ornekler[i1];

  const txHam = a.tx + (b.tx - a.tx) * t;
  const tzHam = a.tz + (b.tz - a.tz) * t;
  const tl = Math.hypot(txHam, tzHam) || 1;
  const tx = txHam / tl;
  const tz = tzHam / tl;
  const nx = -tz;
  const nz = tx;

  const cx = a.x + (b.x - a.x) * t;
  const cz = a.z + (b.z - a.z) * t;

  cikti.x = cx + nx * seritOfset;
  cikti.z = cz + nz * seritOfset;
  cikti.y = a.y + (b.y - a.y) * t;
  cikti.tx = tx;
  cikti.tz = tz;
  cikti.nx = nx;
  cikti.nz = nz;
  cikti.yon = a.yon + aciFark(a.yon, b.yon) * t;
  cikti.donus = a.donus + (b.donus - a.donus) * t;
}

export const PARKUR_BILGI = {
  ad: 'Merkezi Kampüs Ringi',
  kaynakYollar: [94, 1],
  uzunluk: PARKUR_UZUNLUK,
  seritGenisligi: 6.0,
  seritAraligi: SERIT_ARALIK,
  baslangic: [PARKUR_ORNEKLER[0].x, PARKUR_ORNEKLER[0].z] as [number, number],
  yon: 'Saat yönünün tersi (DMF güneyi -> Kafe/LMF/AMF -> Sosyal Merkez -> DK/Kuzey sırt -> DMF)',
};
