// Çam ormanı: örneklenmiş (instanced) düşük poligonlu çamlar, 120 m'lik parçalar halinde
import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { alanlar, arabaBaslangic, baslangic, binalar, nizamiye, SINIR, yollar, kapilar } from '../veri';
import { meydanlar, yerY } from '../arazi';
import { gurultu } from './araziGeo';
import { KORIDORLAR } from './Koridor';
import { carpisma } from '../oyun/carpisma';

function boya(g: THREE.BufferGeometry, hex: string, altHex?: string) {
  const g2 = g.index ? g.toNonIndexed() : g;
  const p = g2.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  const a = new THREE.Color(hex), b = new THREE.Color(altHex ?? hex), t = new THREE.Color();
  g2.computeBoundingBox();
  const y0 = g2.boundingBox!.min.y, y1 = g2.boundingBox!.max.y;
  for (let i = 0; i < p.count; i++) {
    t.copy(b).lerp(a, (p.getY(i) - y0) / (y1 - y0 || 1));
    c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b;
  }
  g2.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g2.deleteAttribute('uv');
  return g2;
}
function camGeometrisi() {
  const govde = boya(new THREE.CylinderGeometry(0.16, 0.3, 2.4, 5, 1, true).translate(0, 1.2, 0), '#6b4a2f');
  const k1 = boya(new THREE.ConeGeometry(2.0, 3.4, 6).translate(0, 3.3, 0), '#3f7a3a', '#234d2a');
  const k2 = boya(new THREE.ConeGeometry(1.55, 3.0, 6).translate(0, 5.1, 0).rotateY(0.5), '#4a8a40', '#2b5c30');
  const k3 = boya(new THREE.ConeGeometry(1.05, 2.6, 6).translate(0, 6.8, 0), '#5a9a48', '#34703a');
  return mergeGeometries([govde, k1, k2, k3])!;
}
function fistikCamiGeometrisi() {
  const govde = boya(new THREE.CylinderGeometry(0.18, 0.32, 5.6, 5, 1, true).translate(0, 2.8, 0), '#75523a');
  const tac = boya(new THREE.IcosahedronGeometry(2.6, 0).scale(1, 0.48, 1).translate(0, 6.2, 0), '#5d9145', '#2d5a2e');
  const tac2 = boya(new THREE.IcosahedronGeometry(1.7, 0).scale(1, 0.5, 1).translate(1.1, 7.0, 0.5), '#679c4b', '#36683a');
  return mergeGeometries([govde, tac, tac2])!;
}

/** Ağaç dikilemeyecek yerlerin maskesi (1 piksel = 1 m) */
function maske() {
  const B = SINIR * 2;
  const c = document.createElement('canvas');
  c.width = c.height = B;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000'; g.fillRect(0, 0, B, B);
  g.translate(SINIR, SINIR);
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineJoin = g.lineCap = 'round';
  const ciz = (poly: number[][], kapali: boolean) => {
    g.beginPath();
    poly.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
    if (kapali) g.closePath();
  };
  for (const a of alanlar) { ciz(a.poly, true); g.fill(); g.lineWidth = a.tur === 'cayir' ? 1 : 5; g.stroke(); }
  for (const b of binalar) { ciz(b.poly, true); g.fill(); g.lineWidth = 9; g.stroke(); }
  for (const y of yollar) { ciz(y.pts, false); g.lineWidth = y.gen + (y.tur === 'asfalt' ? 6.5 : 3.2); g.stroke(); }
  for (const k of KORIDORLAR) { ciz([k.a, k.b], false); g.lineWidth = 12; g.stroke(); }
  for (const m of meydanlar) { ciz(m.poly, true); g.fill(); g.lineWidth = 3; g.stroke(); }
  const daire = (x: number, z: number, r: number) => { g.beginPath(); g.arc(x, z, r, 0, Math.PI * 2); g.fill(); };
  daire(nizamiye.x + nizamiye.ic[0] * 5, nizamiye.z + nizamiye.ic[1] * 5, 22);
  daire(baslangic.x, baslangic.z, 9);
  daire(arabaBaslangic.x, arabaBaslangic.z, 7);
  for (const k of kapilar) daire(k.x, k.z, 9);
  const veri = g.getImageData(0, 0, B, B).data;
  return (x: number, z: number) => {
    const ix = Math.floor(x + SINIR), iz = Math.floor(z + SINIR);
    if (ix < 0 || iz < 0 || ix >= B || iz >= B) return false;
    return veri[(iz * B + ix) * 4] > 100;
  };
}

interface Parca { cam: THREE.Matrix4[]; fistik: THREE.Matrix4[]; camRenk: THREE.Color[]; fistikRenk: THREE.Color[] }

export function Agaclar() {
  const { parcalar, camG, fistikG, mat } = useMemo(() => {
    const dolu = maske();
    // hava fotoğrafındaki gibi: açık fundalık içinde ağaç kümeleri, doğuya doğru sıklaşır
    const kume = (x: number, z: number) => Math.max(0, Math.min(1, (gurultu(x, z, 85) * 0.7 + gurultu(x + 300, z - 90, 30) * 0.3 - 0.47) * 5 + Math.max(0, x - 250) / 500));
    let tohum = 20261204;
    const r = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
    const HUCRE = 120;
    const harita = new Map<string, Parca>();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const dik = (x: number, z: number, olcek: number, carp: boolean) => {
      const a = `${Math.floor(x / HUCRE)},${Math.floor(z / HUCRE)}`;
      let h = harita.get(a);
      if (!h) harita.set(a, (h = { cam: [], fistik: [], camRenk: [], fistikRenk: [] }));
      const fistik = r() < 0.22;
      q.setFromAxisAngle(Y, r() * Math.PI * 2);
      const o = olcek * (0.85 + r() * 0.75);
      s.set(o * (0.9 + r() * 0.25), o, o * (0.9 + r() * 0.25));
      p.set(x, yerY(x, z) - 0.25, z);
      m.compose(p, q, s);
      const ton = new THREE.Color().setHSL(0.26 + r() * 0.07, 0.25 + r() * 0.25, 0.42 + r() * 0.2).multiplyScalar(1.9);
      if (fistik) { h.fistik.push(m.clone()); h.fistikRenk.push(ton); } else { h.cam.push(m.clone()); h.camRenk.push(ton); }
      if (carp) carpisma.ekleDaire(x, z, 0.32 * o);
    };
    // kampüs içi: boş yerlere seyrek
    for (let i = 0; i < 7000; i++) {
      const x = (r() * 2 - 1) * 430, z = (r() * 2 - 1) * 430;
      if (!dolu(x, z) && r() < 0.25 + kume(x, z) * 0.75) dik(x, z, 1.15, true);
    }
    // çevre ormanı: sık
    for (let i = 0; i < 9000; i++) {
      const x = (r() * 2 - 1) * SINIR, z = (r() * 2 - 1) * SINIR;
      if (Math.abs(x) < 430 && Math.abs(z) < 430) continue;
      if (!dolu(x, z) && yerY(x, z) > 1.5 && r() < kume(x, z)) dik(x, z, 1.35, false);
    }
    // uzak orman: iri ve seyrek, sis içinde
    for (let i = 0; i < 2600; i++) {
      const a = r() * Math.PI * 2, uz = SINIR + 10 + r() * r() * 520;
      const x = Math.cos(a) * uz * 1.15, z = Math.sin(a) * uz * 1.15;
      if (Math.abs(x) < SINIR && Math.abs(z) < SINIR) continue;
      if (yerY(x, z) < 2 || r() > kume(x, z) + 0.15) continue; // deniz, açık fundalık
      dik(x, z, 2.1, false);
    }
    return { parcalar: [...harita.entries()], camG: camGeometrisi(), fistikG: fistikCamiGeometrisi(), mat: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }) };
  }, []);

  const agaclar = useMemo(() => {
    const yap = (g: THREE.BufferGeometry, ms: THREE.Matrix4[], rs: THREE.Color[], uzak: boolean) => {
      const im = new THREE.InstancedMesh(g, mat, ms.length);
      ms.forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, rs[i]); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = !uzak;
      im.receiveShadow = false;
      im.computeBoundingSphere();
      im.matrixAutoUpdate = false;
      return im;
    };
    const liste: THREE.InstancedMesh[] = [];
    for (const [a, h] of parcalar) {
      const [ix, iz] = a.split(',').map(Number);
      const uzak = Math.abs(ix * 120 + 60) > SINIR || Math.abs(iz * 120 + 60) > SINIR;
      if (h.cam.length) liste.push(yap(camG, h.cam, h.camRenk, uzak));
      if (h.fistik.length) liste.push(yap(fistikG, h.fistik, h.fistikRenk, uzak));
    }
    return liste;
  }, [parcalar, camG, fistikG, mat]);

  return <>{agaclar.map((a, i) => <primitive key={i} object={a} />)}</>;
}
