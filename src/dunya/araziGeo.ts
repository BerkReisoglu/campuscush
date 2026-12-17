// Arazi ağı, zemin dokusu, araziye oturan yollar / kaldırımlar / merdivenler, istinat duvarları, düz alanlar
import * as THREE from 'three';
import { DENIZ_Y, disIzgara, duzAlanlar, IC_YARI, icIzgara, istinat, KALDIR, meydanlar, seritY, yerY, type Nokta3 } from '../arazi';
import { alanlar, katiBinalar, yollar, type Nokta } from '../veri';
import { ucgenle, Yapici } from './geometri';

export const ZEMIN_RENK = '#7c8a4f';
const YUKARI = [0, 1, 0];

function rasgeleUret(tohum: number) {
  let t = tohum;
  return () => ((t = (t * 16807) % 2147483647) / 2147483647);
}
/** Yumuşak değer gürültüsü (0..1) */
export function gurultu(x: number, z: number, olcek: number) {
  const h = (ix: number, iz: number) => { const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453; return s - Math.floor(s); };
  const gx = x / olcek, gz = z / olcek, ix = Math.floor(gx), iz = Math.floor(gz);
  let fx = gx - ix, fz = gz - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

/** İç (3 m, dokulu) ve dış (30 m, köşe renkli) arazi ağları */
export function araziGeometrisi() {
  const g = icIzgara, n = g.n;
  const pos = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const i = iz * n + ix, x = g.bas + ix * g.hucre, z = g.bas + iz * g.hucre;
    pos[i * 3] = x; pos[i * 3 + 1] = g.v[i]; pos[i * 3 + 2] = z;
    uv[i * 2] = (x + IC_YARI) / (2 * IC_YARI); uv[i * 2 + 1] = 1 - (z + IC_YARI) / (2 * IC_YARI);
  }
  const idx = new Uint32Array((n - 1) * (n - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < n - 1; iz++) for (let ix = 0; ix < n - 1; ix++) {
    const a = iz * n + ix, b = a + 1, c = a + n, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;
  }
  const ic = new THREE.BufferGeometry();
  ic.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  ic.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  ic.setIndex(new THREE.BufferAttribute(idx, 1));
  ic.computeVertexNormals();

  const d = disIzgara, m = d.n;
  const dPos = new Float32Array(m * m * 3), dRenk = new Float32Array(m * m * 3);
  const taban = new THREE.Color(ZEMIN_RENK), koyu = new THREE.Color('#566b3f'), acik = new THREE.Color('#99a066'), kum = new THREE.Color('#cdbf94'), r = new THREE.Color();
  for (let iz = 0; iz < m; iz++) for (let ix = 0; ix < m; ix++) {
    const i = iz * m + ix, x = d.bas + ix * d.hucre, z = d.bas + iz * d.hucre, h = d.v[i];
    dPos[i * 3] = x; dPos[i * 3 + 1] = h; dPos[i * 3 + 2] = z;
    const uzak = Math.min(1, Math.max(0, (Math.max(Math.abs(x), Math.abs(z)) - IC_YARI) / 300));
    const gr = gurultu(x, z, 260) * 0.65 + gurultu(x, z, 90) * 0.35;
    r.copy(taban).lerp(gr > 0.5 ? koyu : acik, Math.abs(gr - 0.5) * 2 * uzak);
    if (h < 2.2) r.lerp(kum, Math.min(1, (2.2 - h) / 1.4));
    dRenk[i * 3] = r.r; dRenk[i * 3 + 1] = r.g; dRenk[i * 3 + 2] = r.b;
  }
  const dIdx: number[] = [];
  for (let iz = 0; iz < m - 1; iz++) for (let ix = 0; ix < m - 1; ix++) {
    const cx = d.bas + (ix + 0.5) * d.hucre, cz = d.bas + (iz + 0.5) * d.hucre;
    if (Math.abs(cx) < IC_YARI && Math.abs(cz) < IC_YARI) continue;
    const a = iz * m + ix, b = a + 1, c = a + m, e = c + 1;
    dIdx.push(a, c, b, b, c, e);
  }
  const dis = new THREE.BufferGeometry();
  dis.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dis.setAttribute('color', new THREE.BufferAttribute(dRenk, 3));
  dis.setIndex(dIdx);
  dis.computeVertexNormals();

  // iç arazi tek köşe tamponunu paylaşan karolara bölünür: görüş alanı dışındaki karolar çizilmez
  const KARO = 60, parcalar: THREE.BufferGeometry[] = [];
  for (let pz = 0; pz < n - 1; pz += KARO) for (let px = 0; px < n - 1; px += KARO) {
    const x1 = Math.min(px + KARO, n - 1), z1 = Math.min(pz + KARO, n - 1);
    const pIdx = new Uint32Array((x1 - px) * (z1 - pz) * 6);
    let q = 0, yMin = Infinity, yMax = -Infinity;
    for (let iz = pz; iz < z1; iz++) for (let ix = px; ix < x1; ix++) {
      const a = iz * n + ix, b = a + 1, c = a + n, e = c + 1;
      pIdx[q++] = a; pIdx[q++] = c; pIdx[q++] = b; pIdx[q++] = b; pIdx[q++] = c; pIdx[q++] = e;
    }
    for (let iz = pz; iz <= z1; iz++) for (let ix = px; ix <= x1; ix++) { const y = g.v[iz * n + ix]; if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
    const p = new THREE.BufferGeometry();
    p.setAttribute('position', ic.getAttribute('position'));
    p.setAttribute('uv', ic.getAttribute('uv'));
    p.setAttribute('normal', ic.getAttribute('normal'));
    p.setIndex(new THREE.BufferAttribute(pIdx, 1));
    const alt = new THREE.Vector3(g.bas + px * g.hucre, yMin, g.bas + pz * g.hucre), ust = new THREE.Vector3(g.bas + x1 * g.hucre, yMax, g.bas + z1 * g.hucre);
    p.boundingBox = new THREE.Box3(alt, ust);
    p.boundingSphere = p.boundingBox.getBoundingSphere(new THREE.Sphere());
    parcalar.push(p);
  }
  return { ic: parcalar, dis };
}

const ALAN_RENK: Record<string, string> = { otopark: '#8d8c85', su: '#6aa7c4', cim: '#7fa24b', cayir: '#909c58', saha: '#4e9a4a' };
const SAHA_RENK: Record<string, string> = { basketball: '#c9783f', tennis: '#3f8f86', american_football: '#3f8a3c' };
export const YOL_RENK = { asfalt: '#4b4c51', parke: '#8f8e88', tugla: '#a8604a', toprak: '#a68e62' };

/** Arazinin üstüne serilen zemin dokusu: çayır lekeleri, çimler, otoparklar, bina çevresi kaplaması */
export function zeminDokusu(boy: number) {
  const c = document.createElement('canvas');
  c.width = c.height = boy;
  const g = c.getContext('2d')!;
  const s = boy / (2 * IC_YARI);
  g.fillStyle = ZEMIN_RENK; g.fillRect(0, 0, boy, boy);
  g.setTransform(s, 0, 0, s, boy / 2, boy / 2);
  const r = rasgeleUret(4127);
  const tonlar = ['#6f7f45', '#87945a', '#69773f', '#929b63', '#77884c', '#8a8f55'];
  for (let i = 0; i < 5200; i++) {
    const x = (r() * 2 - 1) * IC_YARI, z = (r() * 2 - 1) * IC_YARI, rr = 3 + r() * r() * 22;
    g.globalAlpha = 0.1 + r() * 0.16;
    g.fillStyle = tonlar[Math.floor(r() * tonlar.length)];
    g.beginPath(); g.ellipse(x, z, rr, rr * (0.5 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // binaların çevresi bakımlı çim: fotoğraflardaki gibi canlı yeşil, dışarı doğru fundalığa karışır
  for (const b of katiBinalar) {
    const xs = b.poly.map((q) => q[0]), zs = b.poly.map((q) => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const rr = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 55;
    const gr = g.createRadialGradient(cx, cz, rr * 0.45, cx, cz, rr);
    gr.addColorStop(0, 'rgba(104,150,62,0.5)'); gr.addColorStop(1, 'rgba(104,150,62,0)');
    g.fillStyle = gr; g.fillRect(cx - rr, cz - rr, rr * 2, rr * 2);
  }
  g.lineJoin = g.lineCap = 'round';
  const ciz = (pts: number[][], kapali: boolean) => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    if (kapali) g.closePath();
  };
  for (const tur of ['cayir', 'cim', 'otopark', 'saha', 'su'])
    for (const a of alanlar) {
      if (a.tur !== tur) continue;
      ciz(a.poly, true);
      g.fillStyle = (a.tur === 'saha' && SAHA_RENK[a.spor ?? '']) || ALAN_RENK[a.tur] || '#888';
      g.fill();
      if (a.tur === 'su') { g.strokeStyle = '#b9b2a4'; g.lineWidth = 1.6; g.stroke(); }
      if (a.tur === 'cim') { // çim biçme lekeleri
        g.save(); g.clip();
        const k = a.poly[0];
        for (let i = 0; i < 26; i++) { g.globalAlpha = 0.1; g.fillStyle = i % 2 ? '#8fb158' : '#6f9342'; g.beginPath(); g.arc(k[0] + (r() - 0.5) * 80, k[1] + (r() - 0.5) * 80, 4 + r() * 9, 0, 7); g.fill(); }
        g.restore(); g.globalAlpha = 1;
      }
      if (a.tur === 'otopark') { // park çizgileri izlenimi
        g.save(); g.clip(); g.strokeStyle = '#a5a49c'; g.lineWidth = 0.18;
        const xs = a.poly.map((p) => p[0]), zs = a.poly.map((p) => p[1]);
        for (let x = Math.min(...xs); x < Math.max(...xs); x += 2.6) { g.beginPath(); g.moveTo(x, Math.min(...zs)); g.lineTo(x, Math.max(...zs)); g.stroke(); }
        g.restore();
      }
    }
  for (const m of meydanlar) { ciz(m.poly, true); g.fillStyle = m.kaplama === 'tas' ? '#cfc8b8' : YOL_RENK.tugla; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.5; g.stroke(); }
  // bina çevresi: kaplamalı bant
  for (const b of katiBinalar) { ciz(b.poly, true); g.strokeStyle = '#b3ac9f'; g.lineWidth = 4.4; g.stroke(); g.fillStyle = '#8f897d'; g.fill(); }
  // yolların altı: şerit kenarında boşluk kalırsa çim görünmesin
  for (const y of yollar) {
    if (y.tur === 'merdiven') continue;
    ciz(y.pts, false);
    g.strokeStyle = y.tur === 'toprak' ? YOL_RENK.toprak : y.tur === 'kaldirim' ? (betonYol(y.pts) ? '#bcb8ae' : YOL_RENK.tugla) : y.cizgi ? YOL_RENK.asfalt : YOL_RENK.parke;
    g.lineWidth = y.gen + 0.3; g.stroke();
  }
  // kenarda düz renge geç (dış arazinin köşe rengiyle birleşsin)
  g.setTransform(1, 0, 0, 1, 0, 0);
  const pay = 70 * s;
  const gecis = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, ZEMIN_RENK); gr.addColorStop(1, ZEMIN_RENK + '00');
    g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
  };
  gecis(0, 0, pay, 0, 0, 0, pay, boy); gecis(boy, 0, boy - pay, 0, boy - pay, 0, pay, boy);
  gecis(0, 0, 0, pay, 0, 0, boy, pay); gecis(0, boy, 0, boy - pay, 0, boy - pay, boy, pay);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Tekrarlayan kaplama dokuları: parke taşı (ortasında tuğla şerit) ve tuğla kaldırım */
export function kaplamaDokulari() {
  const yap = (ciz: (g: CanvasRenderingContext2D, B: number) => void) => {
    const B = 256, c = document.createElement('canvas');
    c.width = c.height = B;
    const g = c.getContext('2d')!;
    ciz(g, B);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const r = rasgeleUret(77);
  const parke = yap((g, B) => {
    g.fillStyle = '#8b8a84'; g.fillRect(0, 0, B, B);
    for (let y = 0; y < B; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < B; x += 16) {
      const t = 128 + Math.floor(r() * 26);
      g.fillStyle = `rgb(${t + 6},${t + 5},${t})`; g.fillRect(x + 1, y + 1, 14, 14);
    }
    // ortada tuğla şerit (yol ekseni u = 0.5)
    g.fillStyle = '#9c5140'; g.fillRect(B / 2 - 7, 0, 14, B);
    g.fillStyle = '#00000030'; for (let y = 0; y < B; y += 16) g.fillRect(B / 2 - 7, y, 14, 1);
  });
  const tugla = yap((g, B) => {
    g.fillStyle = '#8d4a3a'; g.fillRect(0, 0, B, B);
    for (let y = 0; y < B; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < B; x += 32) {
      const t = Math.floor(r() * 22);
      g.fillStyle = `rgb(${158 + t},${84 + t * 0.6},${64 + t * 0.5})`; g.fillRect(x + 1, y + 1, 30, 14);
    }
    g.fillStyle = '#c9c3b6'; g.fillRect(0, 0, 14, B); g.fillRect(B - 14, 0, 14, B); // beton kenar bandı
  });
  const beton = yap((g, B) => {
    g.fillStyle = '#bcb8ae'; g.fillRect(0, 0, B, B);
    for (let i = 0; i < 900; i++) { const t = 170 + Math.floor(r() * 30); g.fillStyle = `rgba(${t},${t - 2},${t - 8},0.35)`; g.fillRect(r() * B, r() * B, 3, 3); }
    g.fillStyle = '#00000022'; g.fillRect(0, 0, B, 2); g.fillRect(0, B / 2, B, 2); // derz
    g.fillStyle = '#9c4a3a'; g.fillRect(0, 0, 22, B); g.fillRect(B - 22, 0, 22, B); // tuğla kenar
    g.fillStyle = '#00000030'; for (let y = 0; y < B; y += 16) { g.fillRect(0, y, 22, 1); g.fillRect(B - 22, y, 22, 1); }
    g.fillStyle = '#a04e3d'; g.beginPath(); g.moveTo(B / 2, B * 0.25 - 26); g.lineTo(B / 2 + 44, B * 0.25); g.lineTo(B / 2, B * 0.25 + 26); g.lineTo(B / 2 - 44, B * 0.25); g.closePath(); g.fill(); // baklava
  });
  const cim = yap((g, B) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, B, B);
    for (let i = 0; i < 5200; i++) { const t = 78 + Math.floor(r() * 100); g.fillStyle = `rgba(${t},${t},${t},0.5)`; g.fillRect(r() * B, r() * B, 1 + r() * 2.5, 1 + r() * 3.5); }
    for (let i = 0; i < 26; i++) { const t = r() < 0.5 ? 95 : 160; g.fillStyle = `rgba(${t},${t},${t},0.12)`; g.beginPath(); g.arc(r() * B, r() * B, 10 + r() * 28, 0, 7); g.fill(); }
  });
  cim.colorSpace = THREE.NoColorSpace;
  // meydanlar: balıksırtı tuğla ve açık renk taş karo
  const tuglaDuz = yap((g, B) => {
    g.fillStyle = '#86463a'; g.fillRect(0, 0, B, B);
    const a = 16;
    for (let j = -2; j < B / a + 2; j++) for (let i = -2; i < B / a + 2; i++) {
      if ((i + j) % 4 === 0) { const t = Math.floor(r() * 24); g.fillStyle = `rgb(${154 + t},${82 + t * 0.6},${63 + t * 0.5})`; g.fillRect(i * a + 1, j * a + 1, a * 2 - 2, a - 2); }
      if ((((i - j) % 4) + 4) % 4 === 2 && (i + j) % 2 === 0) { const t = Math.floor(r() * 24); g.fillStyle = `rgb(${150 + t},${80 + t * 0.6},${61 + t * 0.5})`; g.fillRect(i * a + 1, j * a + 1, a - 2, a * 2 - 2); }
    }
  });
  const tas = yap((g, B) => {
    g.fillStyle = '#b3ac9c'; g.fillRect(0, 0, B, B);
    for (let y = 0; y < B; y += 64) for (let x = 0; x < B; x += 64) { const t = 196 + Math.floor(r() * 16); g.fillStyle = `rgb(${t + 6},${t + 2},${t - 10})`; g.fillRect(x + 1, y + 1, 62, 62); }
  });
  return { parke, tugla, beton, cim, tuglaDuz, tas };
}

/** Çizginin iki yanındaki kenar çizgileri (köşelerde gönyeli) */
function kenarlar(pts: Nokta3[], yari: number) {
  const n = pts.length, sol: Nokta[] = [], sag: Nokta[] = [];
  for (let i = 0; i < n; i++) {
    const o = pts[Math.max(0, i - 1)], s = pts[Math.min(n - 1, i + 1)];
    let tx = s[0] - o[0], tz = s[1] - o[1];
    const tu = Math.hypot(tx, tz) || 1; tx /= tu; tz /= tu;
    let carpan = 1;
    if (i > 0 && i < n - 1) {
      let ax = pts[i][0] - o[0], az = pts[i][1] - o[1];
      const au = Math.hypot(ax, az) || 1; ax /= au; az /= au;
      carpan = 1 / Math.max(0.6, Math.abs(ax * tx + az * tz));
    }
    const nx = -tz * yari * carpan, nz = tx * yari * carpan;
    sol.push([pts[i][0] + nx, pts[i][1] + nz]);
    sag.push([pts[i][0] - nx, pts[i][1] - nz]);
  }
  return { sol, sag };
}

/** Fotoğraflara göre: akademik binaların otoparkı ile Turuncu Yurtlar arasındaki yaya yolu gri beton, kırmızı tuğla kenarlı ve baklava desenli; diğerleri kırmızı tuğla */
function betonYol(p: Nokta3[]) {
  let x = 0, z = 0, uz = 0;
  for (let i = 0; i < p.length; i++) { x += p[i][0]; z += p[i][1]; if (i) uz += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); }
  x /= p.length; z /= p.length;
  return uz > 25 && z > 96 && z < 126 && x > -90 && x < 250;
}

export function yolGeometrisi() {
  const asfalt = new Yapici(), parke = new Yapici(), yaya = new Yapici(), yayaBeton = new Yapici(), bordur = new Yapici(), basamak = new Yapici();
  const beyaz = new THREE.Color('#ffffff'), rAsfalt = new THREE.Color(YOL_RENK.asfalt), rToprak = new THREE.Color(YOL_RENK.toprak), rCizgi = new THREE.Color('#e9e3d0');
  const rBordur = new THREE.Color('#c6c1b5'), rBas1 = new THREE.Color('#a9523f'), rBas2 = new THREE.Color('#98463a'), rSahanlik = new THREE.Color('#a85643'), rKapak = new THREE.Color('#d2ccc0');
  const rBlok = new THREE.Color('#8f8c85'), rPembe = new THREE.Color('#b9877c');
  yollar.forEach((yol, yolNo) => {
    const p = yol.pts, n = p.length, k = KALDIR[yol.tur], yari = yol.gen / 2;
    if (n < 2) return;
    if (yol.tur === 'merdiven') {
      // fotoğraflardaki gibi: kırmızı tuğla basamak, yanlarda kademeli inen gri taş blok duvar (üstü beton kapak)
      for (let i = 0; i < n - 1; i++) {
        const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], uz = Math.hypot(dx, dz), dy = b[2] - a[2];
        if (uz < 0.05) continue;
        const aci = Math.atan2(dx, dz);
        // dolguda kalan yerde gövde ve yan duvarlar araziye kadar iner
        const derin = (t: number, ox: number, oz: number) => Math.max(0.7, a[2] + dy * t - yerY(a[0] + dx * t + ox, a[1] + dz * t + oz) + 0.4);
        if (Math.abs(dy) < 0.06) {
          basamak.kutu((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yari, uz / 2, a[2] - Math.max(derin(0, 0, 0), derin(0.5, 0, 0), derin(1, 0, 0)), a[2] + k, aci, rSahanlik);
          continue;
        }
        const adet = Math.max(1, Math.round(Math.abs(dy) / 0.165));
        for (let s = 0; s < adet; s++) {
          const t = (s + 0.5) / adet, ust = a[2] + dy * t + k;
          basamak.kutu(a[0] + dx * t, a[1] + dz * t, yari, uz / adet / 2, ust - derin(t, 0, 0) - Math.abs(dy) / adet, ust, aci, s % 2 ? rBas1 : rBas2);
        }
        const kademe = Math.max(1, Math.round(uz / 1.4));
        for (const yan of [1, -1]) {
          const ox = (-dz / uz) * (yari + 0.16) * yan, oz = (dx / uz) * (yari + 0.16) * yan;
          for (let s = 0; s < kademe; s++) {
            const t0 = s / kademe, t1 = (s + 1) / kademe, tm = (t0 + t1) / 2;
            const ust = Math.max(a[2] + dy * t0, a[2] + dy * t1) + 0.3;
            const alt = Math.min(a[2] + dy * t0, a[2] + dy * t1) - Math.max(derin(t0, ox, oz), derin(t1, ox, oz));
            basamak.kutu(a[0] + dx * tm + ox, a[1] + dz * tm + oz, 0.16, uz / kademe / 2, alt, ust, aci, rBlok);
            basamak.kutu(a[0] + dx * tm + ox, a[1] + dz * tm + oz, 0.2, uz / kademe / 2 + 0.03, ust, ust + 0.08, aci, rKapak);
            basamak.kutu(a[0] + dx * tm + ox, a[1] + dz * tm + oz, 0.165, uz / kademe / 2 + 0.005, ust - 0.4, ust - 0.2, aci, rPembe);
          }
        }
      }
      return;
    }
    const hedef = yol.tur === 'kaldirim' ? (betonYol(p) ? yayaBeton : yaya) : yol.tur === 'toprak' ? asfalt : yol.cizgi ? asfalt : parke;
    const renk = yol.tur === 'toprak' ? rToprak : yol.tur === 'asfalt' && yol.cizgi ? rAsfalt : beyaz;
    const { sol, sag } = kenarlar(p, yari);
    const doseme = hedef === yaya ? 2 : 4; // dokunun yol boyunca tekrar uzunluğu (m)
    let s = 0;
    for (let i = 0; i < n - 1; i++) {
      const uz = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      const y0 = p[i][2] + k, y1 = p[i + 1][2] + k;
      hedef.dortgen([sol[i][0], y0, sol[i][1]], [sag[i][0], y0, sag[i][1]], [sag[i + 1][0], y1, sag[i + 1][1]], [sol[i + 1][0], y1, sol[i + 1][1]], YUKARI, 0, s / doseme, 1, (s + uz) / doseme, renk);
      s += uz;
    }
    // uçlarda yuvarlak kapak (kavşaklarda boşluk kalmasın)
    for (const u of [p[0], p[n - 1]]) {
      const K = 10;
      for (let j = 0; j < K; j++) {
        const a0 = (j / K) * Math.PI * 2, a1 = ((j + 1) / K) * Math.PI * 2;
        hedef.ucgen([u[0], u[2] + k, u[1]], [u[0] + Math.cos(a0) * yari, u[2] + k, u[1] + Math.sin(a0) * yari], [u[0] + Math.cos(a1) * yari, u[2] + k, u[1] + Math.sin(a1) * yari], YUKARI, [0.25, 0.1], [0.25, 0.2], [0.3, 0.2], renk);
      }
    }
    if (yol.tur === 'toprak') return;
    // bordür: başka bir şeridin içine düşen yerlerde yok
    const yukseklik = yol.tur === 'asfalt' ? 0.13 : 0.04, gen = yol.tur === 'asfalt' ? 0.18 : 0.12;
    const dis = kenarlar(p, yari + gen);
    for (const [ic, d] of [[sol, dis.sol], [sag, dis.sag]] as const) {
      // başka şeride değen yerlerde bordür yok; arada kalan 5 m'den kısa parçalar da çizilmez
      const bos: boolean[] = [], boy: number[] = [];
      for (let i = 0; i < n - 1; i++) {
        bos.push(Number.isNaN(seritY((d[i][0] + d[i + 1][0]) / 2, (d[i][1] + d[i + 1][1]) / 2, yolNo, 0.25)) && Number.isNaN(seritY(d[i][0], d[i][1], yolNo, 0.25)) && Number.isNaN(seritY(d[i + 1][0], d[i + 1][1], yolNo, 0.25)));
        boy.push(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]));
      }
      for (let i = 0; i < n - 1;) {
        if (!bos[i]) { i++; continue; }
        let j = i, top = 0;
        while (j < n - 1 && bos[j]) top += boy[j++];
        if (top < 5) for (let q = i; q < j; q++) bos[q] = false;
        i = j;
      }
      for (let i = 0; i < n - 1; i++) {
      if (!bos[i]) continue;
      const y0 = p[i][2] + k + yukseklik, y1 = p[i + 1][2] + k + yukseklik;
      let nx = ic[i][0] - d[i][0], nz = ic[i][1] - d[i][1];
      const nu = Math.hypot(nx, nz) || 1; nx /= nu; nz /= nu;
      bordur.dortgen([ic[i][0], y0, ic[i][1]], [d[i][0], y0, d[i][1]], [d[i + 1][0], y1, d[i + 1][1]], [ic[i + 1][0], y1, ic[i + 1][1]], YUKARI, 0, 0, 0, 0, rBordur);
      bordur.dortgen([ic[i][0], y0 - 0.3, ic[i][1]], [ic[i + 1][0], y1 - 0.3, ic[i + 1][1]], [ic[i + 1][0], y1, ic[i + 1][1]], [ic[i][0], y0, ic[i][1]], [nx, 0, nz], 0, 0, 0, 0, rBordur);
      bordur.dortgen([d[i][0], y0 - 1.2, d[i][1]], [d[i + 1][0], y1 - 1.2, d[i + 1][1]], [d[i + 1][0], y1, d[i + 1][1]], [d[i][0], y0, d[i][1]], [-nx, 0, -nz], 0, 0, 0, 0, rBordur);
      }
    }
    // kesikli orta çizgi (kampüs dışındaki asfalt yollar)
    if (yol.cizgi) {
      let artik = 3;
      for (let i = 0; i < n - 1; i++) {
        const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], uz = Math.hypot(dx, dz);
        if (uz < 1e-3) continue;
        let t = artik;
        for (; t < uz; t += 9) {
          const f = t / uz, f2 = Math.min(1, (t + 3) / uz), h0 = a[2] + (b[2] - a[2]) * f + k + 0.015, h1 = a[2] + (b[2] - a[2]) * f2 + k + 0.015;
          const ox = (-dz / uz) * 0.09, oz = (dx / uz) * 0.09;
          const x0 = a[0] + dx * f, z0 = a[1] + dz * f, x1 = a[0] + dx * f2, z1 = a[1] + dz * f2;
          bordur.dortgen([x0 + ox, h0, z0 + oz], [x0 - ox, h0, z0 - oz], [x1 - ox, h1, z1 - oz], [x1 + ox, h1, z1 + oz], YUKARI, 0, 0, 0, 0, rCizgi);
        }
        artik = t - uz;
      }
    }
  });
  return { asfalt: asfalt.bitir(), parke: parke.bitir(), yaya: yaya.bitir(), yayaBeton: yayaBeton.bitir(), bordur: bordur.bitir(), basamak: basamak.bitir() };
}

/** İstinat duvarları: ön yüz beton; üst kapak zemin dokusunu taşır (arkadaki yamaçla birleşir) */
export function istinatGeometrisi() {
  const on = new Yapici(), ust = new Yapici();
  const beton = new THREE.Color('#b7b2a6'), kapak = new THREE.Color('#cfcabf'), beyaz = new THREE.Color('#ffffff');
  const U = (x: number) => (x + IC_YARI) / (2 * IC_YARI), V = (z: number) => 1 - (z + IC_YARI) / (2 * IC_YARI);
  const cokgenler: { poly: Nokta[]; ust: number }[] = [];
  for (const d of istinat) {
    let enUst = -Infinity;
    for (let i = 0; i < d.length; i++) {
      const [fx, fz, alt, us, bx, bz, ay] = d[i];
      enUst = Math.max(enUst, us);
      let nx = fx - bx, nz = fz - bz;
      const nu = Math.hypot(nx, nz) || 1; nx /= nu; nz /= nu;
      if (i === 0 || i === d.length - 1) // uç yüzleri
        on.dortgen([fx, alt, fz], [bx, alt, bz], [bx, ay, bz], [fx, us, fz], [i === 0 ? -nz : nz, 0, i === 0 ? nx : -nx], 0, 0, 0, 0, beton);
      if (i === d.length - 1) break;
      const [gx, gz, alt2, us2, cx, cz, ay2] = d[i + 1];
      on.dortgen([fx, alt, fz], [gx, alt2, gz], [gx, us2, gz], [fx, us, fz], [nx, 0, nz], 0, 0, 0, 0, beton);
      // beton kapak (0.45 m), sonra zemin dokulu üst yüz
      const k = 0.45;
      const p0 = [fx - nx * k, us, fz - nz * k], p1 = [gx - nx * k, us2, gz - nz * k];
      on.dortgen([fx, us, fz], p0, p1, [gx, us2, gz], YUKARI, 0, 0, 0, 0, kapak);
      ust.ucgen(p0, [bx, ay, bz], [cx, ay2, cz], YUKARI, [U(p0[0]), V(p0[2])], [U(bx), V(bz)], [U(cx), V(cz)], beyaz);
      ust.ucgen(p0, [cx, ay2, cz], p1, YUKARI, [U(p0[0]), V(p0[2])], [U(cx), V(cz)], [U(p1[0]), V(p1[2])], beyaz);
    }
    cokgenler.push({ poly: [...d.map((q) => [q[0], q[1]] as Nokta), ...d.map((q) => [q[4], q[5]] as Nokta).reverse()], ust: enUst });
  }
  return { on: on.bitir(), ust: ust.bitir(), cokgenler };
}

/** Kaplamalı meydanlar (düzlenmiş araziye oturur); doku 2 m'de bir tekrar eder */
export function meydanGeometrisi(kaplama: 'tugla' | 'tas') {
  const y = new Yapici();
  const beyaz = new THREE.Color('#ffffff');
  for (const m of meydanlar) {
    if (m.kaplama !== kaplama) continue;
    const u = ucgenle(m.poly), h = m.y + 0.03;
    for (let j = 0; j < u.length; j += 3) y.ucgen([u[j][0], h, u[j][1]], [u[j + 1][0], h, u[j + 1][1]], [u[j + 2][0], h, u[j + 2][1]], YUKARI, [u[j][0] / 2, u[j][1] / 2], [u[j + 1][0] / 2, u[j + 1][1] / 2], [u[j + 2][0] / 2, u[j + 2][1] / 2], beyaz);
  }
  return y.bitir();
}

/** Havuzlar ve sahalar: düzlenmiş araziye oturan düz çokgenler */
export function duzAlanGeometrisi() {
  const y = new Yapici();
  const beyaz = new THREE.Color('#ece8dc'), kenar = new THREE.Color('#b9b2a4');
  for (const { i, y: h } of duzAlanlar) {
    const a = alanlar[i];
    const r = new THREE.Color(a.tur === 'su' ? '#3f8fb8' : SAHA_RENK[a.spor ?? ''] ?? ALAN_RENK.saha);
    const yy = h + (a.tur === 'su' ? -0.03 : 0.05);
    const u = ucgenle(a.poly);
    for (let j = 0; j < u.length; j += 3) y.ucgen([u[j][0], yy, u[j][1]], [u[j + 1][0], yy, u[j + 1][1]], [u[j + 2][0], yy, u[j + 2][1]], YUKARI, [0, 0], [0, 0], [0, 0], r);
    const cevre = [...a.poly, a.poly[0]].map((p) => [p[0], p[1], 0] as Nokta3);
    const { sol, sag } = kenarlar(cevre, a.tur === 'su' ? 0.22 : 0.12);
    const ky = a.tur === 'su' ? h + 0.3 : yy + 0.012;
    for (let j = 0; j < cevre.length - 1; j++) {
      y.dortgen([sol[j][0], ky, sol[j][1]], [sag[j][0], ky, sag[j][1]], [sag[j + 1][0], ky, sag[j + 1][1]], [sol[j + 1][0], ky, sol[j + 1][1]], YUKARI, 0, 0, 0, 0, a.tur === 'su' ? kenar : beyaz);
      if (a.tur === 'su') for (const [e, yon] of [[sol, 1], [sag, -1]] as const) {
        let nx = (sol[j][0] - sag[j][0]) * yon, nz = (sol[j][1] - sag[j][1]) * yon;
        const nu = Math.hypot(nx, nz) || 1; nx /= nu; nz /= nu;
        y.dortgen([e[j][0], h - 0.4, e[j][1]], [e[j + 1][0], h - 0.4, e[j + 1][1]], [e[j + 1][0], ky, e[j + 1][1]], [e[j][0], ky, e[j][1]], [nx, 0, nz], 0, 0, 0, 0, kenar);
      }
    }
  }
  return y.bitir();
}

export const denizGeometrisi = () => {
  const g = new THREE.PlaneGeometry(12000, 12000);
  g.rotateX(-Math.PI / 2);
  g.translate(0, DENIZ_Y, 0);
  return g;
};
