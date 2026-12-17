// Arazi üretimi: Terrarium yükseklik karoları + kampus.json -> src/veri/arazi.json
// - iç ızgara (3 m): yollar, yaya yolları, merdivenler, bina oturma düzlemleri, sahalar ve havuzlar için oyulmuş
// - dış ızgara (30 m): uzak tepeler ve deniz
// - yollar: uzunluğu boyunca yükseklikli (x, z, y) noktalar; dik yaya yolları ve OSM merdivenleri basamak profiline çevrilir
// Çalıştırma: npm run arazi
import fs from 'node:fs';
import zlib from 'node:zlib';

const kok = new URL('../', import.meta.url);
const oku = (p) => JSON.parse(fs.readFileSync(new URL(p, kok), 'utf8'));
const kampus = oku('src/veri/kampus.json');
const bilgi = oku('binalar.json').binalar;
const ayar = oku('ayarlar.json');
const r2 = (v) => Math.round(v * 100) / 100;
const yumusak = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// ---------- PNG çözücü (8 bit RGB / RGBA / paletli) ----------
function pngCoz(buf) {
  let p = 8, w = 0, h = 0, bit = 0, tip = 0, palet = null;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bit = d[8]; tip = d[9]; if (d[12]) throw new Error('interlace desteklenmiyor'); }
    else if (t === 'PLTE') palet = d;
    else if (t === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const kanal = tip === 2 ? 3 : tip === 6 ? 4 : tip === 3 ? 1 : tip === 0 ? 1 : 0;
  if (!kanal || (tip !== 3 && tip !== 0 && bit !== 8)) throw new Error(`png tip ${tip} bit ${bit}`);
  const ham = zlib.inflateSync(Buffer.concat(idat));
  const sat = Math.ceil((w * kanal * bit) / 8), bpp = Math.max(1, (kanal * bit) >> 3);
  const out = new Uint8Array(sat * h);
  for (let y = 0; y < h; y++) {
    const f = ham[y * (sat + 1)], s = y * (sat + 1) + 1;
    for (let x = 0; x < sat; x++) {
      const a = x >= bpp ? out[y * sat + x - bpp] : 0, b = y ? out[(y - 1) * sat + x] : 0, c = x >= bpp && y ? out[(y - 1) * sat + x - bpp] : 0;
      let v = ham[s + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[y * sat + x] = v & 255;
    }
  }
  // RGB'ye çevir
  const rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 3;
    if (tip === 2 || tip === 6) { const i = y * sat + x * kanal; rgb[o] = out[i]; rgb[o + 1] = out[i + 1]; rgb[o + 2] = out[i + 2]; }
    else {
      const bitNo = x * bit, bayt = out[y * sat + (bitNo >> 3)], deger = bit === 8 ? bayt : (bayt >> (8 - bit - (bitNo & 7))) & ((1 << bit) - 1);
      if (tip === 3) { rgb[o] = palet[deger * 3]; rgb[o + 1] = palet[deger * 3 + 1]; rgb[o + 2] = palet[deger * 3 + 2]; }
      else rgb[o] = rgb[o + 1] = rgb[o + 2] = deger;
    }
  }
  return { w, h, rgb };
}

// ---------- yükseklik mozaiği (3 x 3 karo, z = 14) ----------
const Z = 14, TX0 = 9536, TY0 = 6131, KARO = 256, MOZ = KARO * 3;
const dem = new Float32Array(MOZ * MOZ);
for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 3; tx++) {
  const dosya = new URL(`data/terrarium-${Z}-${TX0 + tx}-${TY0 + ty}.png`, kok);
  const { w, h, rgb } = pngCoz(fs.readFileSync(dosya));
  if (w !== KARO || h !== KARO) throw new Error('karo boyutu');
  for (let y = 0; y < KARO; y++) for (let x = 0; x < KARO; x++) {
    const o = (y * KARO + x) * 3;
    dem[(ty * KARO + y) * MOZ + tx * KARO + x] = rgb[o] * 256 + rgb[o + 1] + rgb[o + 2] / 256 - 32768;
  }
}
const DUNYA = 2 ** Z * KARO;
/** yerel metre -> mozaik pikseli -> yükseklik (çift doğrusal) */
function demAl(x, z) {
  const lon = kampus.merkez.lon + x / kampus.kx, lat = ((kampus.merkez.lat - z / kampus.kz) * Math.PI) / 180;
  const gx = ((lon + 180) / 360) * DUNYA - TX0 * KARO - 0.5;
  const gy = ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * DUNYA - TY0 * KARO - 0.5;
  const ix = Math.max(0, Math.min(MOZ - 2, Math.floor(gx))), iy = Math.max(0, Math.min(MOZ - 2, Math.floor(gy)));
  const fx = Math.max(0, Math.min(1, gx - ix)), fy = Math.max(0, Math.min(1, gy - iy));
  const a = dem[iy * MOZ + ix], b = dem[iy * MOZ + ix + 1], c = dem[(iy + 1) * MOZ + ix], d = dem[(iy + 1) * MOZ + ix + 1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// ---------- ızgaralar ----------
class Izgara {
  constructor(n, hucre, bas) { this.n = n; this.hucre = hucre; this.bas = bas; this.v = new Float32Array(n * n); }
  doldur(fn) { for (let iz = 0; iz < this.n; iz++) for (let ix = 0; ix < this.n; ix++) this.v[iz * this.n + ix] = fn(this.bas + ix * this.hucre, this.bas + iz * this.hucre, ix, iz); return this; }
  bulanik(gecis) {
    const n = this.n;
    for (let g = 0; g < gecis; g++) {
      const t = new Float32Array(n * n);
      for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
        let top = 0, ag = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const x = ix + dx, z = iz + dz;
          if (x < 0 || z < 0 || x >= n || z >= n) continue;
          const w = (dx ? 1 : 2) * (dz ? 1 : 2);
          top += this.v[z * n + x] * w; ag += w;
        }
        t[iz * n + ix] = top / ag;
      }
      this.v = t;
    }
    return this;
  }
  /** çizilen üçgenlerle birebir aynı yükseklik */
  al(x, z) {
    const gx = (x - this.bas) / this.hucre, gz = (z - this.bas) / this.hucre;
    const ix = Math.max(0, Math.min(this.n - 2, Math.floor(gx))), iz = Math.max(0, Math.min(this.n - 2, Math.floor(gz)));
    const fx = Math.max(0, Math.min(1, gx - ix)), fz = Math.max(0, Math.min(1, gz - iz));
    const a = this.v[iz * this.n + ix], b = this.v[iz * this.n + ix + 1], c = this.v[(iz + 1) * this.n + ix], d = this.v[(iz + 1) * this.n + ix + 1];
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
}
const IC_YARI = 630, IC_HUCRE = 3, DIS_YARI = 2400, DIS_HUCRE = 30;
const dis = new Izgara((DIS_YARI * 2) / DIS_HUCRE + 1, DIS_HUCRE, -DIS_YARI).doldur((x, z) => Math.max(-6, demAl(x, z))).bulanik(1);
// taban arazi (oyulmamış): DEM pikselleri ~7 m olduğu için biraz yumuşatılır
const taban = new Izgara((IC_YARI * 2) / IC_HUCRE + 1, IC_HUCRE, -IC_YARI).doldur((x, z) => demAl(x, z)).bulanik(5);
// iç ızgaranın kenarı dış ızgarayla birebir çakışsın
taban.doldur((x, z, ix, iz) => {
  const k = yumusak((IC_YARI - Math.max(Math.abs(x), Math.abs(z))) / 60);
  return dis.al(x, z) * (1 - k) + taban.v[iz * taban.n + ix] * k;
});
const B = (x, z) => (Math.abs(x) <= IC_YARI && Math.abs(z) <= IC_YARI ? taban.al(x, z) : dis.al(x, z));
const T = new Izgara(taban.n, IC_HUCRE, -IC_YARI);
T.v.set(taban.v);

// ---------- geometri yardımcıları ----------
const icinde = (x, z, poly) => {
  let ic = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic;
  }
  return ic;
};
const parcaUzaklik = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(x - ax - t * dx, z - az - t * dz), t];
};
const kenaraUzaklik = (x, z, poly) => {
  let en = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) en = Math.min(en, parcaUzaklik(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1])[0]);
  return en;
};
const kutu = (poly) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; };
const cevreOrnekleri = (poly, adim) => {
  const c = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], uz = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(uz / adim));
    for (let s = 0; s < n; s++) c.push([a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]);
  }
  return c;
};
/** kutu içindeki ızgara köşeleri üzerinde dolaş */
const kosele = (k, pay, fn) => {
  const i0 = Math.max(0, Math.floor((k.x0 - pay + IC_YARI) / IC_HUCRE)), i1 = Math.min(T.n - 1, Math.ceil((k.x1 + pay + IC_YARI) / IC_HUCRE));
  const j0 = Math.max(0, Math.floor((k.z0 - pay + IC_YARI) / IC_HUCRE)), j1 = Math.min(T.n - 1, Math.ceil((k.z1 + pay + IC_YARI) / IC_HUCRE));
  for (let iz = j0; iz <= j1; iz++) for (let ix = i0; ix <= i1; ix++) fn(-IC_YARI + ix * IC_HUCRE, -IC_YARI + iz * IC_HUCRE, iz * T.n + ix);
};
/** çokgen içinde (ve kenar payında) araziyi düzle ya da kes */
function duzle(poly, seviye, mod, kenar, gecis) {
  kosele(kutu(poly), kenar + gecis, (x, z, i) => {
    const d = icinde(x, z, poly) ? 0 : kenaraUzaklik(x, z, poly);
    const w = d <= kenar ? 1 : yumusak(1 - (d - kenar) / gecis);
    if (w <= 0) return;
    const hedef = mod === 'kes' ? Math.min(T.v[i], seviye) : seviye;
    T.v[i] += (hedef - T.v[i]) * w;
  });
}

// ---------- 0) meydanlar: taban arazinin kendisi düzlenir, böylece üstünden geçen yollar da meydan kotunu alır ----------
const ortanca = (dizi) => { const q = [...dizi].sort((a, b) => a - b); return q[Math.floor(q.length / 2)]; };
const meydanlar = oku('meydanlar.json').meydanlar.map((m) => {
  const y = ortanca(cevreOrnekleri(m.poly, 2).map(([x, z]) => B(x, z)));
  duzle(m.poly, y, 'duz', 1.5, 6);
  return { ad: m.ad, kaplama: m.kaplama, poly: m.poly, y: r2(y) };
});
taban.v.set(T.v);

// ---------- 1) bina oturma düzlemleri ----------
const yuzdelik = (dizi, q) => { const s = [...dizi].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const KENAR = 2.5, GECIS = 4;
const binalar = {};
for (const b of kampus.binalar) {
  const tur = bilgi[b.id]?.tur ?? 'diger';
  const cevre = cevreOrnekleri(b.poly, 2).map(([x, z]) => B(x, z));
  if (tur === 'sundurma') { binalar[b.id] = { zemin: r2(yuzdelik(cevre, 0.5)), taban: 0 }; continue; }
  const zemin = tur === 'nizamiye' ? B(kampus.kapilar[0].x, kampus.kapilar[0].z) : yuzdelik(cevre, 0.8);
  binalar[b.id] = { zemin: r2(zemin), taban: 0 };
  if (tur === 'nizamiye') duzle(b.poly, zemin, 'duz', 6, 10);
  else duzle(b.poly, zemin, 'kes', KENAR, GECIS);
}

// ---------- 2) sahalar ve havuzlar düz ----------
const duzAlanlar = [];
kampus.alanlar.forEach((a, i) => {
  if (a.tur !== 'su' && a.tur !== 'saha') return;
  const or = cevreOrnekleri(a.poly, 2).map(([x, z]) => B(x, z));
  const seviye = a.tur === 'su' ? Math.min(...or) + 0.15 : yuzdelik(or, 0.5);
  duzle(a.poly, seviye, 'duz', a.tur === 'su' ? 2 : 1.5, 5);
  duzAlanlar.push({ i, y: r2(seviye) });
});

// ---------- 3) yollar: yeniden örnekle, yükseklik ver, kavşakları düzle, dik yerleri merdivene çevir ----------
const anahtar = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
const dugumSay = new Map();
for (const y of kampus.yollar) {
  const gorulen = new Set();
  y.pts.forEach((p, i) => {
    const a = anahtar(p);
    if (gorulen.has(a)) return;
    gorulen.add(a);
    const d = dugumSay.get(a) ?? { p, n: 0, uc: false };
    d.n++; if (i === 0 || i === y.pts.length - 1) d.uc = true;
    dugumSay.set(a, d);
  });
}
const dugumler = [...dugumSay.values()].filter((d) => d.n >= 2).map((d) => ({ x: d.p[0], z: d.p[1], y: B(d.p[0], d.p[1]) }));
const DH = 16, dugumIzgara = new Map();
for (const d of dugumler) { const a = `${Math.floor(d.x / DH)},${Math.floor(d.z / DH)}`; if (!dugumIzgara.has(a)) dugumIzgara.set(a, []); dugumIzgara.get(a).push(d); }
const KAVSAK = 8;
function yolY(x, z) {
  let h = B(x, z), enD = KAVSAK, enY = 0;
  const cx = Math.floor(x / DH), cz = Math.floor(z / DH);
  for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
    const l = dugumIzgara.get(`${ix},${iz}`);
    if (l) for (const d of l) { const u = Math.hypot(d.x - x, d.z - z); if (u < enD) { enD = u; enY = d.y; } }
  }
  if (enD < KAVSAK) h += (enY - h) * yumusak(1.6 * (1 - enD / KAVSAK));
  return h;
}
const ornekle = (pts, adim) => {
  const c = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], uz = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(uz / adim));
    for (let s = 0; s < n; s++) c.push([a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]);
  }
  c.push(pts[pts.length - 1]);
  return c;
};
const BASAMAK = 0.16, ZEMIN_EGIM = 0.5, UCUS = 1.92; // rıht, basamak eğimi (0.16 / 0.32), bir kolun en çok yükselişi
/** s0..s1 arası (yay uzunluğu) merdiven profili: [uzunluk, yükseklik] kırılma noktaları */
function merdivenProfili(L, y0, y1) {
  const R = y1 - y0, mutlak = Math.abs(R);
  const kol = Math.max(1, Math.ceil(mutlak / UCUS));
  const kolUz = Math.min(L, mutlak / ZEMIN_EGIM) / kol, sahanlik = (L - kolUz * kol) / kol;
  const c = [[0, y0]];
  let s = 0, y = y0;
  for (let k = 0; k < kol; k++) {
    s += kolUz; y += R / kol; c.push([s, y]);
    if (sahanlik > 0.4 && k < kol - 1) { s += sahanlik; c.push([s, y]); }
  }
  if (L - s > 0.05) c.push([L, y1]);
  return c;
}
// 3a) ham profiller
const hamYollar = kampus.yollar.map((yol) => ({ yol, pts: ornekle(yol.pts, 3).map(([x, z]) => [x, z, yolY(x, z)]) }));
// 3b) gevşetme: yol boyunca yumuşat + üst üste binen şeritler (yan yana şeritler, yola bitişik kaldırım) aynı yüksekliğe gelsin
{
  const NH = 15, nIzgara = new Map();
  const tum = [];
  hamYollar.forEach((h, yolNo) => h.pts.forEach((p, i) => {
    const kayit = { p, yolNo, i, hw: h.yol.gen / 2, merdiven: h.yol.tur === 'merdiven' };
    tum.push(kayit);
    const a = `${Math.floor(p[0] / NH)},${Math.floor(p[1] / NH)}`;
    if (!nIzgara.has(a)) nIzgara.set(a, []);
    nIzgara.get(a).push(kayit);
  }));
  // komşuluklar bir kez hesaplanır
  for (const k of tum) {
    k.komsu = [];
    const cx = Math.floor(k.p[0] / NH), cz = Math.floor(k.p[1] / NH);
    for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) {
      const l = nIzgara.get(`${ix},${iz}`);
      if (l) for (const o of l) {
        if (o.yolNo === k.yolNo) continue;
        const d = Math.hypot(o.p[0] - k.p[0], o.p[1] - k.p[1]);
        if (d < 0.06) { k.komsu.push([o, 30]); continue; } // ortak düğüm
        if (k.merdiven || o.merdiven) continue;
        // aralarındaki boşluk bir buçuk ızgara hücresinden azsa arazi ikisini ayrı yükseklikte taşıyamaz
        const menzil = Math.min(15, k.hw + o.hw + 4.5);
        if (d < menzil) k.komsu.push([o, (1 - d / menzil) * 1.5]);
      }
    }
  }
  for (let tur = 0; tur < 14; tur++) {
    // yol boyunca
    for (const h of hamYollar) {
      if (h.yol.tur === 'merdiven') continue;
      const y = h.pts.map((p) => p[2]), n = y.length;
      for (let i = 1; i < n - 1; i++) {
        const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
        let t = 0; for (let j = a; j <= b; j++) t += y[j];
        h.pts[i][2] = t / (b - a + 1);
      }
    }
    // şeritler arası
    const yeni = tum.map((k) => { let t = k.p[2], w = 1; for (const [o, ag] of k.komsu) { t += o.p[2] * ag; w += ag; } return t / w; });
    tum.forEach((k, i) => { k.p[2] = yeni[i]; });
  }
  // ortak düğümler tam aynı yükseklikte
  const grup = new Map();
  for (const k of tum) { const a = anahtar(k.p); if (!grup.has(a)) grup.set(a, []); grup.get(a).push(k); }
  for (const g of grup.values()) if (g.length > 1) { const ort = g.reduce((t, k) => t + k.p[2], 0) / g.length; for (const k of g) k.p[2] = ort; }
}
const yollar = [];
let merdivenSay = 0, cevrilen = 0;
for (const { yol, pts } of hamYollar) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = s[s.length - 1];
  const nokta = (u) => { // yay uzunluğundaki nokta
    let i = 1;
    while (i < s.length - 1 && s[i] < u) i++;
    const t = (u - s[i - 1]) / (s[i] - s[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  };
  const merdivenEkle = (u0, u1, y0, y1) => {
    const prof = merdivenProfili(u1 - u0, y0, y1);
    yollar.push({ tur: 'merdiven', gen: Math.max(yol.gen, 2.4), cizgi: false, pts: prof.map(([u, y]) => { const [x, z] = nokta(u0 + u); return [r2(x), r2(z), r2(y)]; }) });
    merdivenSay++;
  };
  const yaz = (tur, dizi) => { if (dizi.length >= 2) yollar.push({ tur, gen: yol.gen, cizgi: yol.cizgi, pts: dizi.map((p) => [r2(p[0]), r2(p[1]), r2(p[2])]) }); };
  if (yol.tur === 'merdiven') {
    // başka yolların bağlandığı ara düğümlerde böl: her parça kendi iki ucunun yüksekliği arasında
    const kes = [0];
    for (let i = 1; i < pts.length - 1; i++) if ((dugumSay.get(anahtar(pts[i]))?.n ?? 0) >= 2 && s[i] - s[kes[kes.length - 1]] > 1.2 && L - s[i] > 1.2) kes.push(i);
    kes.push(pts.length - 1);
    for (let k = 0; k < kes.length - 1; k++) {
      const a = kes[k], b = kes[k + 1], y0 = pts[a][2], y1 = pts[b][2];
      // haritada merdiven diye çizilmiş ama neredeyse düz olan uzun parçalar (1/12'den yatık) rampa sayılır
      if (Math.abs(y1 - y0) < 0.35 || s[b] - s[a] < 1 || Math.abs(y1 - y0) / (s[b] - s[a]) < 0.085) yaz('kaldirim', pts.slice(a, b + 1)); else merdivenEkle(s[a], s[b], y0, y1);
    }
    continue;
  }
  if (yol.tur !== 'kaldirim') { yaz(yol.tur, pts); continue; }
  // dik bölümleri bul (6 m pencere, eğim > 1/5)
  const dik = pts.map((_, i) => {
    let a = i, b = i;
    while (a > 0 && s[i] - s[a] < 3) a--;
    while (b < pts.length - 1 && s[b] - s[i] < 3) b++;
    return s[b] - s[a] > 0.5 && Math.abs(pts[b][2] - pts[a][2]) / (s[b] - s[a]) > 0.2;
  });
  let i = 0, bas = 0;
  while (i < pts.length) {
    if (!dik[i]) { i++; continue; }
    let j = i;
    while (j < pts.length - 1 && (dik[j + 1] || (j + 2 < pts.length && dik[j + 2]))) j++;
    if (s[j] - s[i] >= 4 && Math.abs(pts[j][2] - pts[i][2]) > 0.8) {
      yaz('kaldirim', pts.slice(bas, i + 1));
      merdivenEkle(s[i], s[j], pts[i][2], pts[j][2]);
      cevrilen++;
      bas = j;
    }
    i = j + 1;
  }
  yaz('kaldirim', pts.slice(bas));
}

// ---------- 4) araziyi yolların altında düzle ----------
const SH = 14, parcaIzgara = new Map(), parcalar = [];
yollar.forEach((y, yolNo) => {
  const hw = y.gen / 2, m = 4.3, g = y.tur === 'asfalt' ? 7 : 5, alt = y.tur === 'merdiven' ? 0.22 : 0;
  for (let i = 0; i < y.pts.length - 1; i++) {
    const a = y.pts[i], b = y.pts[i + 1];
    if (Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(b[0]), Math.abs(b[1])) > IC_YARI + 20) continue;
    const no = parcalar.push({ a, b, hw, tam: hw + m, cek: hw + (y.tur === 'merdiven' ? 1.6 : m), g, alt, yolNo, kes: y.tur === 'merdiven' }) - 1;
    const pay = hw + m + g;
    for (let ix = Math.floor((Math.min(a[0], b[0]) - pay) / SH); ix <= Math.floor((Math.max(a[0], b[0]) + pay) / SH); ix++)
      for (let iz = Math.floor((Math.min(a[1], b[1]) - pay) / SH); iz <= Math.floor((Math.max(a[1], b[1]) + pay) / SH); iz++) {
        const k = `${ix},${iz}`;
        if (!parcaIzgara.has(k)) parcaIzgara.set(k, []);
        parcaIzgara.get(k).push(no);
      }
  }
});
for (let iz = 0; iz < T.n; iz++) for (let ix = 0; ix < T.n; ix++) {
  const x = -IC_YARI + ix * IC_HUCRE, z = -IC_YARI + iz * IC_HUCRE;
  const l = parcaIzgara.get(`${Math.floor(x / SH)},${Math.floor(z / SH)}`);
  if (!l) continue;
  // çekirdek (şerit + bir hücre köşegeni): en içteki şeridin yüksekliği aynen; dışında yumuşak geçiş
  let enW = 0, topW = 0, topH = 0, cekD = Infinity, cekH = 0;
  for (const no of l) {
    const p = parcalar[no];
    const [d, t] = parcaUzaklik(x, z, p.a[0], p.a[1], p.b[0], p.b[1]);
    const h = p.a[2] + (p.b[2] - p.a[2]) * t - p.alt;
    // merdivenin çekirdeği dar: yanındaki yolu bozmaz, ama basamaklar havada da kalmaz
    if (d <= p.cek) { const oncelik = d - p.hw + (p.kes ? 1.5 : 0); if (oncelik < cekD) { cekD = oncelik; cekH = h; } continue; }
    if (p.kes) continue;
    const w = yumusak(1 - (d - p.tam) / p.g);
    if (w <= 0) continue;
    const w4 = w ** 4 / (0.05 + (d - p.tam)) ** 2;
    topW += w4; topH += w4 * h; enW = Math.max(enW, w);
  }
  const i = iz * T.n + ix;
  // kenara yakınken dış ızgarayla çakışmayı koru
  const kenarK = yumusak((IC_YARI - Math.max(Math.abs(x), Math.abs(z))) / 30);
  if (cekD < Infinity) T.v[i] += (cekH - T.v[i]) * kenarK;
  else if (enW > 0) T.v[i] += (topH / topW - T.v[i]) * enW * kenarK;
}
// son güvence: hiçbir şeridin çekirdeğinde arazi şeridin üstüne çıkmasın (kesişen, farklı kotlu şeritler)
for (let iz = 0; iz < T.n; iz++) for (let ix = 0; ix < T.n; ix++) {
  const x = -IC_YARI + ix * IC_HUCRE, z = -IC_YARI + iz * IC_HUCRE;
  if (Math.max(Math.abs(x), Math.abs(z)) > IC_YARI - 30) continue;
  const l = parcaIzgara.get(`${Math.floor(x / SH)},${Math.floor(z / SH)}`);
  if (!l) continue;
  const i = iz * T.n + ix;
  // yol başına en yakın parça; köşe bir şeridin tam üstündeyse o şerit zaten belirledi
  const yakin = new Map();
  let ustunde = false;
  for (const no of l) {
    const p = parcalar[no];
    const [d, t] = parcaUzaklik(x, z, p.a[0], p.a[1], p.b[0], p.b[1]);
    if (d > p.tam) continue;
    if (d <= p.hw && !p.kes) ustunde = true;
    const e = yakin.get(p.yolNo);
    if (!e || d < e[0]) yakin.set(p.yolNo, [d, p.a[2] + (p.b[2] - p.a[2]) * t - p.alt]);
  }
  if (!ustunde) for (const [, h] of yakin.values()) T.v[i] = Math.min(T.v[i], h);
}

// ---------- 5) bina tabanları ve istinat duvarları ----------
const duvarlar = [];
for (const b of kampus.binalar) {
  const tur = bilgi[b.id]?.tur ?? 'diger';
  const kayit = binalar[b.id];
  const cevre = cevreOrnekleri(b.poly, 1.5);
  kayit.taban = r2(Math.min(kayit.zemin, ...cevre.map(([x, z]) => T.al(x, z))) - 0.4);
  if (tur === 'sundurma' || tur === 'nizamiye') continue;
  // saat yönü: dış normal için alan işareti
  let alan = 0;
  for (let i = 0; i < b.poly.length; i++) { const p = b.poly[i], q = b.poly[(i + 1) % b.poly.length]; alan += p[0] * q[1] - q[0] * p[1]; }
  const isaret = alan > 0 ? 1 : -1;
  const ON = KENAR, ARKA = KENAR + GECIS + 1.6;
  let dizi = [];
  const bitir = () => { if (dizi.length >= 3) duvarlar.push(dizi); dizi = []; };
  const n = b.poly.length;
  for (let i = 0; i < n; i++) {
    const a = b.poly[i], c = b.poly[(i + 1) % n], uz = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (uz < 0.3) continue;
    const nx = (isaret * (c[1] - a[1])) / uz, nz = (-isaret * (c[0] - a[0])) / uz;
    const adet = Math.max(1, Math.ceil(uz / 3));
    for (let s = 0; s <= adet; s++) {
      const px = a[0] + ((c[0] - a[0]) * s) / adet, pz = a[1] + ((c[1] - a[1]) * s) / adet;
      const fx = px + nx * ON, fz = pz + nz * ON, bx = px + nx * ARKA, bz = pz + nz * ARKA;
      const alt = T.al(fx, fz), ust = T.al(bx, bz);
      // başka bir binanın içine ya da yola denk gelen yerlerde duvar yok
      const engel = kampus.binalar.some((o) => o !== b && (icinde(fx, fz, o.poly) || icinde(bx, bz, o.poly)));
      if (ust - alt > 1.5 && !engel) dizi.push([r2(fx), r2(fz), r2(alt - 0.3), r2(ust + 0.25), r2(bx), r2(bz), r2(ust)]);
      else bitir();
    }
    bitir();
  }
}

// ---------- 6) çıktı ----------
const b64 = (izgara) => {
  const d = new Int16Array(izgara.v.length);
  for (let i = 0; i < d.length; i++) d[i] = Math.max(-32768, Math.min(32767, Math.round(izgara.v[i] * 100)));
  return Buffer.from(d.buffer).toString('base64');
};
const kapilar = kampus.kapilar.map((k) => r2(T.al(k.x, k.z)));
const cikti = {
  uretim: 'scripts/arazi-uret.mjs',
  kaynak: 'Terrarium yükseklik karoları (Mapzen / Tilezen, AWS Open Data), z14 9536-9538 / 6131-6133',
  ic: { n: T.n, hucre: IC_HUCRE, bas: -IC_YARI, veri: b64(T) },
  dis: { n: dis.n, hucre: DIS_HUCRE, bas: -DIS_YARI, veri: b64(dis) },
  yollar, binalar, duzAlanlar, meydanlar, duvarlar, kapiY: kapilar,
};
fs.writeFileSync(new URL('src/veri/arazi.json', kok), JSON.stringify(cikti));

// ---------- özet ----------
const yer = (ad, x, z) => `${ad} ${B(x, z).toFixed(1)}`;
const m = (re) => { const b = kampus.binalar.find((q) => re.test(bilgi[q.id]?.etiket ?? '')); let x = 0, z = 0; for (const p of b.poly) { x += p[0]; z += p[1]; } return [x / b.poly.length, z / b.poly.length]; };
console.log('yükseklikler (m):', yer('nizamiye', kampus.kapilar[0].x, kampus.kapilar[0].z), yer('LMF', ...m(/^LMF/)), yer('DMF', ...m(/^DMF/)), yer('AMF', ...m(/^AMF/)),
  yer('DK', ...m(/^DK/)), yer('Mavi', ...m(/^MAVİ/)), yer('Turuncu', ...m(/^TURUNCU C/)), yer('SFL', ...m(/^SFL/)), yer('Bordo', ...m(/^BORDO A/)),
  yer('kapı3', kampus.kapilar[2].x, kampus.kapilar[2].z), yer('kapı4', kampus.kapilar[3].x, kampus.kapilar[3].z));
let enAz = Infinity, enCok = -Infinity;
for (const v of T.v) { enAz = Math.min(enAz, v); enCok = Math.max(enCok, v); }
console.log(`iç ızgara ${T.n}x${T.n}, ${enAz.toFixed(1)}..${enCok.toFixed(1)} m; dış ${dis.n}x${dis.n}`);
console.log(`yol parçası ${yollar.length} (merdiven ${merdivenSay}, dik yaya yolundan çevrilen ${cevrilen}), kavşak ${dugumler.length}, istinat duvarı ${duvarlar.length}`);
console.log('arazi.json', Math.round(fs.statSync(new URL('src/veri/arazi.json', kok)).size / 1024), 'KB');
void ayar;
