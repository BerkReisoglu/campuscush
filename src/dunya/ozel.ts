// Binaya özel, fotoğraflardan alınan ayrıntılar (binalar.json "ayrinti" listesi):
// kule (merdiven kulesi), balkon (yuvarlak beyaz balkonlar), yelpaze (DK'nin tuğla balkon yelpazesi),
// kanat (DK önündeki beton kanat dizisi), camKutu (camlı hacim), revak (kolon dizili saçak).
import * as THREE from 'three';
import { KAT, type Ayrinti, type Bina, type Nokta } from '../veri';
import { yuk } from '../arazi';
import { catiEkle } from './cati';
import { R, silindir, yuzYaz, type Kurulum } from './binaYap';

interface Baglam { h: number; bodrumY: number; renk: THREE.Color; rnd: () => number; z0: number }
const sayi = (v: unknown, yoksa: number) => (typeof v === 'number' ? v : yoksa);
const der = (d: number) => (d * Math.PI) / 180;

/** Yay boyunca düşey bant (korkuluk / eğri duvar). merkez + (cos, sin) * (rx, rz), yon açısıyla döndürülür */
function egriBant(K: Kurulum, m: Nokta, rx: number, rz: number, yon: number, a0: number, a1: number, y0: number, y1: number, o: { stil?: string; renk: THREE.Color; doseme?: THREE.Color; kapak?: THREE.Color; rUst?: [number, number] }) {
  const N = 14, c = Math.cos(yon), s = Math.sin(yon);
  const nokta = (a: number, qx: number, qz: number): Nokta => { const lx = Math.cos(a) * qx, lz = Math.sin(a) * qz; return [m[0] + lx * c + lz * s, m[1] - lx * s + lz * c]; };
  const [ux, uz] = o.rUst ?? [rx, rz];
  const [u0, v0, u1, v1] = K.atlas.hucre(o.stil ?? 'duz', 0);
  for (let i = 0; i < N; i++) {
    const p0 = a0 + ((a1 - a0) * i) / N, p1 = a0 + ((a1 - a0) * (i + 1)) / N, pm = (p0 + p1) / 2;
    const A = nokta(p0, rx, rz), B = nokta(p1, rx, rz), A2 = nokta(p0, ux, uz), B2 = nokta(p1, ux, uz), nm = nokta(pm, 1, 1);
    const nrm = [nm[0] - m[0], 0, nm[1] - m[1]];
    const yatay = Math.hypot(B[0] - A[0], B[1] - A[1]) / 3.4;
    K.D.dortgen([A[0], y0, A[1]], [B[0], y0, B[1]], [B2[0], y1, B2[1]], [A2[0], y1, A2[1]], nrm, u0, v0, u0 + (u1 - u0) * Math.min(1, yatay), v0 + (v1 - v0) * Math.min(1, (y1 - y0) / KAT), o.renk);
    // iç yüz (beyaz) ve üst kapak
    if (o.kapak) {
      const Ai = nokta(p0, ux - 0.22, uz - 0.22), Bi = nokta(p1, ux - 0.22, uz - 0.22);
      K.G.dortgen([A2[0], y1, A2[1]], [B2[0], y1, B2[1]], [Bi[0], y1, Bi[1]], [Ai[0], y1, Ai[1]], [0, 1, 0], 0, 0, 0, 0, o.kapak);
      K.G.dortgen([Ai[0], y0, Ai[1]], [Bi[0], y0, Bi[1]], [Bi[0], y1, Bi[1]], [Ai[0], y1, Ai[1]], [-nrm[0], 0, -nrm[2]], 0, 0, 0, 0, o.kapak);
    }
    if (o.doseme) for (const [yy, ny] of [[y0, -1], [y0 + 0.14, 1]]) K.G.ucgen([m[0], yy, m[1]], [A[0], yy, A[1]], [B[0], yy, B[1]], [0, ny, 0], [0, 0], [0, 0], [0, 0], o.doseme);
  }
}

export function ozelAyrinti(K: Kurulum, b: Bina, ay: Ayrinti, B: Baglam) {
  const beyaz = R('#f4f1ea');
  const x = sayi(ay.x, b.merkez[0]), z = sayi(ay.z, b.merkez[1]);
  if (ay.tip === 'cekirdek') {
    // merdiven çekirdeği: en uzun duvarın (iki: karşısındakinin de) ortasında öne çıkan camlı hacim
    const p = b.poly, n = p.length, kenar = p.map((a, i) => { const c = p[(i + 1) % n]; return { i, a, c, L: Math.hypot(c[0] - a[0], c[1] - a[1]) }; }).sort((q, r) => r.L - q.L);
    const cik = sayi(ay.cik, 1.2), secilen = [kenar[0]];
    if (ay.iki) { const k2 = kenar.slice(1).find((k) => (k.c[0] - k.a[0]) * (kenar[0].c[0] - kenar[0].a[0]) + (k.c[1] - k.a[1]) * (kenar[0].c[1] - kenar[0].a[1]) < 0); if (k2) secilen.push(k2); }
    for (const k of secilen) {
      let nx = (k.c[1] - k.a[1]) / k.L, nz = -(k.c[0] - k.a[0]) / k.L;
      const mx = (k.a[0] + k.c[0]) / 2, mz = (k.a[1] + k.c[1]) / 2;
      if (nx * (mx - b.merkez[0]) + nz * (mz - b.merkez[1]) < 0) { nx = -nx; nz = -nz; }
      const kay = sayi(ay.kay, 0) * k.L;
      ozelAyrinti(K, b, { tip: 'kule', x: mx + nx * (cik / 2 - 0.4) + ((k.c[0] - k.a[0]) / k.L) * kay, z: mz + nz * (cik / 2 - 0.4) + ((k.c[1] - k.a[1]) / k.L) * kay, gen: sayi(ay.gen, 3.6), der: cik + 0.8, aci: (Math.atan2(nx, nz) * 180) / Math.PI, ekKat: sayi(ay.ekKat, 0), stil: ay.stil ?? 'cam', yuzler: [0], ozelKat: 99, govde: 'duz', sacak: 0.35, cati: ay.cati }, B);
    }
  } else if (ay.tip === 'kule') {
    const yx = sayi(ay.gen, 6) / 2, yz = sayi(ay.der, 6) / 2, aci = der(sayi(ay.aci, 0)), c = Math.cos(aci), s = Math.sin(aci);
    const k = (lx: number, lz: number): Nokta => [x + lx * c + lz * s, z - lx * s + lz * c];
    const p = [k(-yx, yz), k(yx, yz), k(yx, -yz), k(-yx, -yz)]; // 0. kenar: ön (+z) yüz
    const ekKat = sayi(ay.ekKat, 1), ust = B.h + ekKat * KAT, stil = typeof ay.stil === 'string' ? ay.stil : 'baklava';
    const yuzler = Array.isArray(ay.yuzler) ? (ay.yuzler as number[]) : [0];
    const katSay = Math.round((ust - B.bodrumY) / KAT), ozelKat = sayi(ay.ozelKat, 3), govde = typeof ay.govde === 'string' ? ay.govde : 'siva';
    const taban = Math.min(...p.map((q) => yuk(q[0], q[1]))) - 0.4;
    for (let i = 0; i < 4; i++) {
      const a = p[i], d = p[(i + 1) % 4], mx = (a[0] + d[0]) / 2 - x, mz = (a[1] + d[1]) / 2 - z, u = Math.hypot(mx, mz) || 1;
      const katlar = Array.from({ length: katSay }, (_, f) => (yuzler.includes(i) && f >= katSay - ozelKat ? stil : govde));
      const L = Math.hypot(d[0] - a[0], d[1] - a[1]);
      yuzYaz(K, a, d, [mx / u, mz / u], B.bodrumY, katlar, Math.min(L, 3.8), B.renk, B.rnd, -1, 0, stil.startsWith('baklava') || L < 5);
      if (taban < B.bodrumY) { const [u0, v0, u1, v1] = K.atlas.hucre(govde, 0); K.D.dortgen([a[0], taban, a[1]], [d[0], taban, d[1]], [d[0], B.bodrumY, d[1]], [a[0], B.bodrumY, a[1]], [mx / u, 0, mz / u], u0, v0, u1, v1, B.renk); }
    }
    const cati = typeof ay.cati === 'string' ? ay.cati : '#c2603b';
    const mahya = catiEkle(K.C, K.G, p, ust, { bicim: 'kirma', egim: 24, sacak: sayi(ay.sacak, 0.5), tavan: 9, renk: cati });
    K.engeller.push({ poly: p, ust: mahya });
  } else if (ay.tip === 'balkon') {
    // yuvarlak beyaz balkonlar: her katta bir korkuluk bandı + döşeme
    const r = sayi(ay.r, 3), yon = der(sayi(ay.aci, 0)), a0 = der(sayi(ay.a0, 0)), a1 = der(sayi(ay.a1, 180));
    const k0 = sayi(ay.kat0, 1), k1 = sayi(ay.kat1, b.kat - 1), renk = typeof ay.renk === 'string' ? R(ay.renk) : beyaz;
    for (let f = k0; f <= k1; f++) { const y0 = b.zemin + f * KAT; egriBant(K, [x, z], r, sayi(ay.rz, r), yon, a0, a1, y0 - 0.1, y0 + 1.05, { renk, doseme: beyaz, kapak: beyaz, stil: typeof ay.stil === 'string' ? ay.stil : 'duz' }); }
  } else if (ay.tip === 'yelpaze') {
    // DK'nin doğu ucu: aşağı indikçe büyüyen tuğla balkon yelpazesi, altta yayvan tuğla etek
    const gen = sayi(ay.gen, 14) / 2, cik = sayi(ay.cikma, 4), yon = der(sayi(ay.aci, 90)), adet = sayi(ay.adet, 6), ton = new THREE.Color(1, 1, 1);
    const ustKat = b.kat - 1;
    for (let i = 0; i < adet; i++) {
      const f = ustKat - i, y0 = b.zemin + f * KAT, q = 0.3 + (0.7 * i) / Math.max(1, adet - 1);
      egriBant(K, [x, z], gen * (0.62 + 0.38 * q), cik * q, yon, 0, Math.PI, y0 - 0.25, y0 + 1.1, { renk: ton, stil: 'tugla', doseme: beyaz, kapak: beyaz });
    }
    const altY = b.zemin + (ustKat - adet + 1) * KAT - 0.25, zeminY = Math.min(yuk(x + Math.sin(yon) * cik * 1.6, z + Math.cos(yon) * cik * 1.6), altY - 1) - 0.4;
    egriBant(K, [x, z], gen * 1.12, cik * 1.75, yon, 0, Math.PI, zeminY, altY, { renk: ton, stil: 'tugla', rUst: [gen, cik] });
  } else if (ay.tip === 'kanat') {
    // beton kanat dizisi: kaldırım boyunca dik levhalar + üstte kiriş
    const a = ay.a as Nokta, c = ay.b as Nokta, L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
    const aralik = sayi(ay.aralik, 1.7), adet = Math.max(2, Math.round(L / aralik)), gri = R(typeof ay.renk === 'string' ? ay.renk : '#c9c7c1'), aci = Math.atan2(ux, uz);
    let ust = -Infinity;
    for (let i = 0; i <= adet; i++) ust = Math.max(ust, yuk(a[0] + (ux * L * i) / adet, a[1] + (uz * L * i) / adet));
    ust += sayi(ay.yukseklik, 4.6);
    for (let i = 0; i <= adet; i++) { const px = a[0] + (ux * L * i) / adet, pz = a[1] + (uz * L * i) / adet; K.G.kutu(px, pz, 0.55, 0.13, yuk(px, pz) - 0.4, ust, aci, gri); }
    K.G.kutu((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 0.2, L / 2 + 0.2, ust, ust + 0.42, aci, gri);
  } else if (ay.tip === 'camKutu') {
    // camlı hacim: koyu cam cephe, hafif eğik düz çatı
    const p = ay.poly as Nokta[], n = p.length, ust = b.zemin + sayi(ay.yukseklik, 7), stil = typeof ay.stil === 'string' ? ay.stil : 'camKoyu';
    const taban = Math.min(...p.map((q) => yuk(q[0], q[1]))) - 0.3, cx = p.reduce((t, q) => t + q[0], 0) / n, cz = p.reduce((t, q) => t + q[1], 0) / n;
    const katSay = Math.max(1, Math.ceil((ust - taban) / KAT));
    for (let i = 0; i < n; i++) {
      const a = p[i], d = p[(i + 1) % n], L = Math.hypot(d[0] - a[0], d[1] - a[1]);
      let nx = (d[1] - a[1]) / L, nz = -(d[0] - a[0]) / L;
      if (nx * ((a[0] + d[0]) / 2 - cx) + nz * ((a[1] + d[1]) / 2 - cz) < 0) { nx = -nx; nz = -nz; }
      yuzYaz(K, a, d, [nx, nz], ust - katSay * KAT, Array(katSay).fill(stil), 3.3, new THREE.Color(1, 1, 1), B.rnd);
    }
    catiEkle(K.C, K.G, p, ust, { bicim: typeof ay.cati === 'string' ? 'kirma' : 'duz', egim: 12, sacak: 0.25, tavan: 3, renk: typeof ay.cati === 'string' ? ay.cati : '#8d9499' }, 0.22);
    K.engeller.push({ poly: p, ust });
  } else if (ay.tip === 'revak') {
    // kolon dizili saçak: a -> b çizgisi boyunca kare/yuvarlak beyaz kolonlar, üstünde kiremitli tek eğimli saçak
    const a = ay.a as Nokta, c = ay.b as Nokta, L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L;
    const dr = sayi(ay.der, 3), yan = sayi(ay.yan, 1), nx = -uz * yan, nz = ux * yan, ust = b.zemin + sayi(ay.yukseklik, 3.3), aci = Math.atan2(ux, uz);
    const adet = Math.max(1, Math.round(L / sayi(ay.aralik, 3.6)));
    for (let i = 0; i <= adet; i++) { const px = a[0] + (ux * L * i) / adet + nx * dr, pz = a[1] + (uz * L * i) / adet + nz * dr; if (ay.kare) K.G.kutu(px, pz, 0.22, 0.22, yuk(px, pz) - 0.4, ust, aci, beyaz); else silindir(K.G, px, pz, 0.22, yuk(px, pz) - 0.4, ust, beyaz); }
    const p: Nokta[] = [[a[0], a[1]], [c[0], c[1]], [c[0] + nx * (dr + 0.3), c[1] + nz * (dr + 0.3)], [a[0] + nx * (dr + 0.3), a[1] + nz * (dr + 0.3)]];
    catiEkle(K.C, K.G, p, ust, { bicim: 'kirma', egim: 14, sacak: 0.3, tavan: 1.2, renk: typeof ay.cati === 'string' ? ay.cati : '#c2603b' }, 0.25);
  }
}
