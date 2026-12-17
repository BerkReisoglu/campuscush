// Akademik binaları birbirine bağlayan camlı, üstü kapalı geçitler (DMF - LMF, LMF - AMF).
// Haritada (OSM) yoklar; yerleri ve görünüşleri hocanın verdiği "corridor" fotoğraflarından:
// beyaz doğrama, üst bölmede çapraz çubuklar, koyu kırmızı kırma çatı, ortada çift kanatlı cam kapı.
import { useMemo } from 'react';
import * as THREE from 'three';
import { seritEkle, yerY } from '../arazi';
import { carpisma } from '../oyun/carpisma';
import type { Nokta } from '../veri';
import { Yapici } from './geometri';

export const KORIDORLAR: { ad: string; a: Nokta; b: Nokta }[] = [
  { ad: 'DMF - LMF', a: [-32.6, 80.0], b: [-10.4, 86.0] },
  { ad: 'LMF - AMF', a: [56.2, 79.5], b: [84.0, 83.0] },
];

const GEN = 4, DUVAR_H = 2.95, KAPI = 1.25; // iç genişlik, saçak altı yüksekliği, kapı yarı genişliği
const YUKARI = [0, 1, 0];

function kur() {
  const govde = new Yapici(), cam = new Yapici();
  const beyaz = new THREE.Color('#f1ede4'), tas = new THREE.Color('#cdc6b6'), cati = new THREE.Color('#7b3029'), catiKoyu = new THREE.Color('#6a2823'), camR = new THREE.Color('#a9cbd6');
  for (const { a, b } of KORIDORLAR) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux;
    const aci = Math.atan2(ux, uz), yari = GEN / 2;
    const P = (s: number, v: number): Nokta => [a[0] + ux * s + nx * v, a[1] + uz * s + nz * v];
    // döşeme: hat boyunca en yüksek zeminin biraz üstünde, düz
    let enUst = -Infinity, enAlt = Infinity;
    for (let s = 0; s <= L; s += 1.5) for (const v of [-yari - 0.6, 0, yari + 0.6]) { const [x, z] = P(s, v), h = yerY(x, z); enUst = Math.max(enUst, h); enAlt = Math.min(enAlt, h); }
    const y0 = enUst + 0.12;
    const kutu = (s: number, v: number, yv: number, ys: number, alt: number, ust: number, r: THREE.Color) => { const [x, z] = P(s, v); govde.kutu(x, z, yv, ys, alt, ust, aci, r); };
    kutu(L / 2, 0, yari + 0.22, L / 2, enAlt - 0.6, y0, tas);
    const orta = L / 2;
    const bolme = Math.max(2, Math.round((L / 2 - KAPI) / 2.4)), adim = (L / 2 - KAPI) / bolme;
    for (const yan of [1, -1]) {
      const v = yan * yari;
      // iki yarı: kapının solu ve sağı
      for (const [s0, s1] of [[0, orta - KAPI], [orta + KAPI, L]]) {
        kutu((s0 + s1) / 2, v, 0.1, (s1 - s0) / 2, y0, y0 + 0.55, beyaz); // alt duvar
        kutu((s0 + s1) / 2, v, 0.05, (s1 - s0) / 2, y0 + 2.12, y0 + 2.2, beyaz); // kayıt
        for (let i = 0; i <= bolme; i++) kutu(s0 + i * adim, v, 0.075, 0.075, y0, y0 + DUVAR_H, beyaz); // dikmeler
        // üst bölmede çapraz çubuklar
        for (let i = 0; i < bolme; i++) {
          const sa = s0 + i * adim, sb = sa + adim, sm = (sa + sb) / 2;
          for (const [p, q] of [[sa, sm], [sm, sb]]) {
            const alt = p === sa ? [y0 + 2.2, y0 + DUVAR_H - 0.1] : [y0 + DUVAR_H - 0.1, y0 + 2.2];
            const [x0, z0] = P(p, v), [x1, z1] = P(q, v);
            for (const yon of [1, -1]) govde.dortgen([x0, alt[0], z0], [x1, alt[1], z1], [x1, alt[1] + 0.07, z1], [x0, alt[0] + 0.07, z0], [nx * yon, 0, nz * yon], 0, 0, 0, 0, beyaz);
          }
        }
        // cam
        const [x0, z0] = P(s0, v), [x1, z1] = P(s1, v);
        cam.dortgen([x0, y0 + 0.55, z0], [x1, y0 + 0.55, z1], [x1, y0 + DUVAR_H, z1], [x0, y0 + DUVAR_H, z0], [nx * yan, 0, nz * yan], 0, 0, 0, 0, camR);
      }
      kutu(L / 2, v, 0.11, L / 2, y0 + DUVAR_H - 0.12, y0 + DUVAR_H + 0.14, beyaz); // üst kiriş
      // kapı: kalın kasa, üstte sabit cam, iki açık kanat
      for (const s of [orta - KAPI, orta + KAPI]) kutu(s, v, 0.1, 0.1, y0, y0 + DUVAR_H, beyaz);
      kutu(orta, v, 0.08, KAPI, y0 + 2.2, y0 + 2.32, beyaz);
      const [k0x, k0z] = P(orta - KAPI, v), [k1x, k1z] = P(orta + KAPI, v);
      cam.dortgen([k0x, y0 + 2.32, k0z], [k1x, y0 + 2.32, k1z], [k1x, y0 + DUVAR_H, k1z], [k0x, y0 + DUVAR_H, k0z], [nx * yan, 0, nz * yan], 0, 0, 0, 0, camR);
      for (const [s, don] of [[orta - KAPI, 1], [orta + KAPI, -1]] as const) { // dışa açılmış kanatlar
        const [mx, mz] = P(s, v + yan * 0.55);
        govde.kutu(mx, mz, 0.03, 0.55, y0 + 0.05, y0 + 2.2, aci + Math.PI / 2 + don * yan * 0.12, beyaz);
      }
      // kapı önü eşiği
      kutu(orta, v + yan * 0.9, 0.9, KAPI + 0.3, enAlt - 0.6, y0 - 0.02, tas);
    }
    // kırma çatı: saçak, alın bandı, tavan
    const E = yari + 0.6, sacak = y0 + DUVAR_H + 0.14, mahya = sacak + 1.25, ic = Math.min(E, L / 2 - 0.3);
    const k = (s: number, v: number, h: number) => { const [x, z] = P(s, v); return [x, h, z]; };
    const c00 = k(-0.25, -E, sacak), c01 = k(-0.25, E, sacak), c10 = k(L + 0.25, -E, sacak), c11 = k(L + 0.25, E, sacak), m0 = k(ic, 0, mahya), m1 = k(L - ic, 0, mahya);
    const egim = Math.atan2(1.25, E), ny = Math.cos(egim), nh = Math.sin(egim);
    govde.dortgen(c01, c11, m1, m0, [nx * nh, ny, nz * nh], 0, 0, 0, 0, cati);
    govde.dortgen(c10, c00, m0, m1, [-nx * nh, ny, -nz * nh], 0, 0, 0, 0, catiKoyu);
    govde.ucgen(c00, c01, m0, [-ux * nh, ny, -uz * nh], [0, 0], [0, 0], [0, 0], cati);
    govde.ucgen(c11, c10, m1, [ux * nh, ny, uz * nh], [0, 0], [0, 0], [0, 0], catiKoyu);
    govde.dortgen(c00, c10, c11, c01, [0, -1, 0], 0, 0, 0, 0, beyaz); // tavan
    for (const yan of [1, -1]) kutu(L / 2, yan * E, 0.05, L / 2 + 0.3, sacak - 0.2, sacak + 0.04, beyaz);
    for (const s of [-0.25, L + 0.25]) kutu(s, 0, E, 0.05, sacak - 0.2, sacak + 0.04, beyaz);

    // çarpışma: kapı boşluğu dışında duvar; kapıdan karşıya geçilir
    const dikdortgen = (s0: number, s1: number) => [P(s0, -yari - 0.15), P(s1, -yari - 0.15), P(s1, yari + 0.15), P(s0, yari + 0.15)];
    carpisma.ekleCokgen(dikdortgen(0, orta - KAPI + 0.15), mahya);
    carpisma.ekleCokgen(dikdortgen(orta + KAPI - 0.15, L), mahya);
    // kapıdan geçerken döşemenin üstünde yürünür
    const [g0x, g0z] = P(orta, -yari - 1.8), [g1x, g1z] = P(orta, yari + 1.8);
    seritEkle([[g0x, g0z, y0], [g1x, g1z, y0]], KAPI * 2 + 0.6);
  }
  void YUKARI;
  return { govde: govde.bitir(), cam: cam.bitir() };
}

export function Koridorlar() {
  const g = useMemo(kur, []);
  return (
    <>
      <mesh geometry={g.govde} castShadow receiveShadow>
        <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.cam}>
        <meshLambertMaterial vertexColors transparent opacity={0.38} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </>
  );
}
