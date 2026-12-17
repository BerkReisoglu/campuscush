// OSM çizgi ve çokgenlerinden birleştirilmiş (tek çizim çağrılı) geometri üretimi
import * as THREE from 'three';
import { KAT, type Bina, type Nokta, icinde } from '../veri';

class Yapici {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = [];
  /** Üçgen; normal verilen yöne bakacak şekilde sarım düzeltilir */
  ucgen(a: number[], b: number[], c: number[], n: number[], ua: number[], ub: number[], uc: number[], r: THREE.Color) {
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
    const gx = ey * fz - ez * fy, gy = ez * fx - ex * fz, gz = ex * fy - ey * fx;
    if (gx * n[0] + gy * n[1] + gz * n[2] < 0) { const t = b; b = c; c = t; const tu = ub; ub = uc; uc = tu; }
    this.pos.push(...a, ...b, ...c);
    this.nor.push(...n, ...n, ...n);
    this.uv.push(...ua, ...ub, ...uc);
    for (let i = 0; i < 3; i++) this.col.push(r.r, r.g, r.b);
  }
  dortgen(a: number[], b: number[], c: number[], d: number[], n: number[], u0: number, v0: number, u1: number, v1: number, r: THREE.Color) {
    this.ucgen(a, b, c, n, [u0, v0], [u1, v0], [u1, v1], r);
    this.ucgen(a, c, d, n, [u0, v0], [u1, v1], [u0, v1], r);
  }
  /** Eksenlere hizalı olmayan kutu: merkez (x,z), yarı boyutlar, y aralığı, yön açısı */
  kutu(x: number, z: number, yariX: number, yariZ: number, y0: number, y1: number, aci: number, r: THREE.Color, ustRenk?: THREE.Color) {
    const c = Math.cos(aci), s = Math.sin(aci);
    const k = (lx: number, lz: number): Nokta => [x + lx * c + lz * s, z - lx * s + lz * c];
    const p = [k(-yariX, -yariZ), k(yariX, -yariZ), k(yariX, yariZ), k(-yariX, yariZ)];
    for (let i = 0; i < 4; i++) {
      const a = p[i], b = p[(i + 1) % 4];
      const nx = (a[0] + b[0]) / 2 - x, nz = (a[1] + b[1]) / 2 - z, nu = Math.hypot(nx, nz) || 1;
      this.dortgen([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [nx / nu, 0, nz / nu], 0, 0, 0, 0, r);
    }
    this.dortgen([p[0][0], y1, p[0][1]], [p[1][0], y1, p[1][1]], [p[2][0], y1, p[2][1]], [p[3][0], y1, p[3][1]], [0, 1, 0], 0, 0, 0, 0, ustRenk ?? r);
  }
  bitir() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}
export { Yapici };

const renk = (hex: string, carpan = 1) => new THREE.Color(hex).multiplyScalar(carpan);
const YUKARI = [0, 1, 0];

export function ucgenle(poly: Nokta[]): number[][] {
  const kontur = poly.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(kontur)) kontur.reverse();
  const yuz = THREE.ShapeUtils.triangulateShape(kontur, []);
  return yuz.map((f) => f.map((i) => [kontur[i].x, kontur[i].y])).flat();
}

/** Sundurma (yalnızca çatı): direkler üstünde ince bir levha */
export function sundurmaGeometrisi(binalar: Bina[]) {
  const y = new Yapici();
  const levha = new THREE.Color('#d9d4c8'), direk = new THREE.Color('#8b8478');
  for (const b of binalar) {
    const h = b.zemin + 4.2, alt = b.zemin - 2.5;
    const u = ucgenle(b.poly);
    for (let i = 0; i < u.length; i += 3) {
      y.ucgen([u[i][0], h + 0.35, u[i][1]], [u[i + 1][0], h + 0.35, u[i + 1][1]], [u[i + 2][0], h + 0.35, u[i + 2][1]], YUKARI, [0, 0], [0, 0], [0, 0], levha);
      y.ucgen([u[i][0], h, u[i][1]], [u[i + 1][0], h, u[i + 1][1]], [u[i + 2][0], h, u[i + 2][1]], [0, -1, 0], [0, 0], [0, 0], [0, 0], levha);
    }
    const n = b.poly.length;
    for (let i = 0; i < n; i++) {
      const a = b.poly[i], c = b.poly[(i + 1) % n];
      const ex = c[0] - a[0], ez = c[1] - a[1], uz = Math.hypot(ex, ez) || 1;
      let nx = ez / uz, nz = -ex / uz;
      if (icinde((a[0] + c[0]) / 2 + nx * 0.15, (a[1] + c[1]) / 2 + nz * 0.15, b.poly)) { nx = -nx; nz = -nz; }
      y.dortgen([a[0], h, a[1]], [c[0], h, c[1]], [c[0], h + 0.35, c[1]], [a[0], h + 0.35, a[1]], [nx, 0, nz], 0, 0, 0, 0, levha);
      y.kutu(a[0] - nx * 0.3, a[1] - nz * 0.3, 0.14, 0.14, alt, h, 0, direk);
    }
  }
  return y.bitir();
}

/** Yazı dokusu (tabela, bina harfleri) */
export function yaziDokusu(metin: string, o: { renk?: string; zemin?: string | null; kontur?: string | null; yuk?: number } = {}) {
  const yuk = o.yuk ?? 128;
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = `800 ${Math.round(yuk * 0.78)}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`;
  g.font = font;
  const gen = Math.ceil(g.measureText(metin).width + yuk * 0.5);
  c.width = gen; c.height = yuk;
  if (o.zemin) { g.fillStyle = o.zemin; g.fillRect(0, 0, gen, yuk); }
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (o.kontur) { g.lineWidth = yuk * 0.09; g.strokeStyle = o.kontur; g.lineJoin = 'round'; g.strokeText(metin, gen / 2, yuk * 0.54); }
  g.fillStyle = o.renk ?? '#fff';
  g.fillText(metin, gen / 2, yuk * 0.54);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { doku: t, oran: gen / yuk };
}

export const KAT_YUK = KAT;
