// Campus Rush 3B dünyası: pist şeritleri, başlangıç/tur takı, InstancedMesh engeller, altınlar, parçacıklar ve havuzlanmış CC0 araçlar
import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { oyun, useArayuz } from '../durum';
import { lambertYap, TABAN } from './Karakter';
import { PARKUR_UZUNLUK, parkurNokta, SERIT_ARALIK, type ParkurNokta } from './parkur';
import { ARAC_MODELLER, engelSeritKonum, kosuYonetici, type AracModel } from './kosuEngeller';
import { PARCACIK_SAYI, parcaciklar } from './KosuMotoru';
import { YOL_RENK } from '../dunya/araziGeo';

for (const m of ARAC_MODELLER) useGLTF.preload(`${TABAN}varliklar/araba/${m}.glb`);

const MAKS_KONI = 48;
const MAKS_BARIYER = 48;
const MAKS_UST = 32;
const MAKS_HAREKETLI = 24;
const MAKS_ALTIN = 180;
const ARAC_HAVUZ_ADET = 3; // her modelden 3 adet = toplam 12 araç havuzu

function boyali(g: THREE.BufferGeometry, hex: string) {
  const g2 = g.index ? g.toNonIndexed() : g;
  const n = g2.getAttribute('position').count;
  const c = new THREE.Color(hex);
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g2.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g2.deleteAttribute('uv');
  return g2;
}

function koniGeometrisi() {
  const taban = boyali(new THREE.BoxGeometry(0.68, 0.08, 0.68).translate(0, 0.04, 0), '#252629');
  const alt = boyali(new THREE.CylinderGeometry(0.18, 0.28, 0.34, 10).translate(0, 0.25, 0), '#ff621f');
  const serit = boyali(new THREE.CylinderGeometry(0.125, 0.18, 0.20, 10).translate(0, 0.52, 0), '#f8f5ec');
  const ust = boyali(new THREE.CylinderGeometry(0.05, 0.125, 0.24, 10).translate(0, 0.74, 0), '#ff621f');
  return mergeGeometries([taban, alt, serit, ust])!;
}

function bariyerGeometrisi() {
  const ayakSol = boyali(new THREE.BoxGeometry(0.1, 0.85, 0.48).translate(-0.62, 0.425, 0), '#2a2b2f');
  const ayakSag = boyali(new THREE.BoxGeometry(0.1, 0.85, 0.48).translate(0.62, 0.425, 0), '#2a2b2f');
  const p1 = boyali(new THREE.BoxGeometry(0.32, 0.28, 0.14).translate(-0.56, 0.84, 0), '#e23d28');
  const p2 = boyali(new THREE.BoxGeometry(0.32, 0.28, 0.14).translate(-0.19, 0.84, 0), '#f7f4eb');
  const p3 = boyali(new THREE.BoxGeometry(0.32, 0.28, 0.14).translate(0.19, 0.84, 0), '#e23d28');
  const p4 = boyali(new THREE.BoxGeometry(0.32, 0.28, 0.14).translate(0.56, 0.84, 0), '#f7f4eb');
  const lamba1 = boyali(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8).translate(-0.62, 1.03, 0), '#ffb71b');
  const lamba2 = boyali(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 8).translate(0.62, 1.03, 0), '#ffb71b');
  return mergeGeometries([ayakSol, ayakSag, p1, p2, p3, p4, lamba1, lamba2])!;
}

function ustBariyerGeometrisi() {
  // Altından kayarak geçilen yüksek inşaat geçidi (alt boşluk 1.08 m)
  const direk1 = boyali(new THREE.BoxGeometry(0.12, 2.35, 0.14).translate(-0.78, 1.175, 0), '#2c2f36');
  const direk2 = boyali(new THREE.BoxGeometry(0.12, 2.35, 0.14).translate(0.78, 1.175, 0), '#2c2f36');
  const ayak1 = boyali(new THREE.BoxGeometry(0.28, 0.08, 0.45).translate(-0.78, 0.04, 0), '#474a52');
  const ayak2 = boyali(new THREE.BoxGeometry(0.28, 0.08, 0.45).translate(0.78, 0.04, 0), '#474a52');
  const b1 = boyali(new THREE.BoxGeometry(0.38, 0.52, 0.18).translate(-0.56, 1.38, 0), '#ffcc24');
  const b2 = boyali(new THREE.BoxGeometry(0.38, 0.52, 0.18).translate(-0.19, 1.38, 0), '#1f1d1a');
  const b3 = boyali(new THREE.BoxGeometry(0.38, 0.52, 0.18).translate(0.19, 1.38, 0), '#ffcc24');
  const b4 = boyali(new THREE.BoxGeometry(0.38, 0.52, 0.18).translate(0.56, 1.38, 0), '#1f1d1a');
  const ustKir = boyali(new THREE.BoxGeometry(1.74, 0.16, 0.22).translate(0, 2.32, 0), '#e2553a');
  return mergeGeometries([direk1, direk2, ayak1, ayak2, b1, b2, b3, b4, ustKir])!;
}

function hareketliGeometrisi() {
  const govde = boyali(new THREE.BoxGeometry(1.36, 0.88, 0.72).translate(0, 0.54, 0), '#26496e');
  const tampon = boyali(new THREE.BoxGeometry(1.42, 0.22, 0.82).translate(0, 0.22, 0), '#f5a623');
  const teker1 = boyali(new THREE.CylinderGeometry(0.2, 0.2, 0.86, 10).rotateX(Math.PI / 2).translate(-0.46, 0.2, 0), '#18191c');
  const teker2 = boyali(new THREE.CylinderGeometry(0.2, 0.2, 0.86, 10).rotateX(Math.PI / 2).translate(0.46, 0.2, 0), '#18191c');
  const tepe = boyali(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10).translate(0, 1.12, 0), '#ffaa1d');
  return mergeGeometries([govde, tampon, teker1, teker2, tepe])!;
}

function altinGeometrisi() {
  const dis = boyali(new THREE.CylinderGeometry(0.38, 0.38, 0.11, 14).rotateX(Math.PI / 2), '#ffd23f');
  const ic = boyali(new THREE.CylinderGeometry(0.24, 0.24, 0.135, 12).rotateX(Math.PI / 2), '#ff9f1c');
  return mergeGeometries([dis, ic])!;
}

function seritVeTakGeometrisi() {
  const pos: number[] = [];
  const col: number[] = [];
  const beyaz = new THREE.Color('#f6f1e4');
  const sari = new THREE.Color('#ffcc33');
  const asfalt = new THREE.Color(YOL_RENK.asfalt);
  const pA: ParkurNokta = { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 };
  const pB: ParkurNokta = { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 };

  const seritQuad = (s0: number, s1: number, ofset: number, yarimGen: number, yukOfset: number, c: THREE.Color) => {
    parkurNokta(s0, ofset, pA);
    parkurNokta(s1, ofset, pB);
    const ax0 = pA.x - pA.nx * yarimGen, az0 = pA.z - pA.nz * yarimGen, ay0 = pA.y + yukOfset;
    const ax1 = pA.x + pA.nx * yarimGen, az1 = pA.z + pA.nz * yarimGen;
    const bx0 = pB.x - pB.nx * yarimGen, bz0 = pB.z - pB.nz * yarimGen, by0 = pB.y + yukOfset;
    const bx1 = pB.x + pB.nx * yarimGen, bz1 = pB.z + pB.nz * yarimGen;
    pos.push(ax0, ay0, az0, ax1, ay0, az1, bx1, by0, bz1);
    pos.push(ax0, ay0, az0, bx1, by0, bz1, bx0, by0, bz0);
    for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
  };

  // Kesikli şerit ayırıcıları (±SERIT_ARALIK / 2) ve kenar çizgileri (±2.72m)
  const adim = 6.5;
  for (let s = 0; s < PARKUR_UZUNLUK - 1; s += adim) {
    const s1 = Math.min(PARKUR_UZUNLUK, s + 3.1);
    seritQuad(s, s1, -SERIT_ARALIK * 0.5, 0.065, 0.04, beyaz);
    seritQuad(s, s1, SERIT_ARALIK * 0.5, 0.065, 0.04, beyaz);
  }
  const kenarAdim = 4.0;
  for (let s = 0; s < PARKUR_UZUNLUK; s += kenarAdim) {
    const s1 = Math.min(PARKUR_UZUNLUK, s + kenarAdim);
    seritQuad(s, s1, -2.75, 0.08, 0.035, sari);
    seritQuad(s, s1, 2.75, 0.08, 0.035, sari);
  }
  // Doğu ve Batı kavşak virajlarında mevcut yolun iç köşesini yumuşakça kaplayan ince asfalt tabanı
  for (let s = 0; s < PARKUR_UZUNLUK; s += 2.5) {
    parkurNokta(s, 0, pA);
    if (pA.donus > 0.1) seritQuad(s, s + 2.6, 0, 3.05, 0.015, asfalt);
  }

  // Başlangıç / Tur çizgisi (damalı şerit)
  for (let k = 0; k < 8; k++) {
    const ofset = -2.45 + k * 0.7;
    seritQuad(0, 0.85, ofset, 0.34, 0.05, k % 2 === 0 ? beyaz : new THREE.Color('#1d1a16'));
    seritQuad(0.85, 1.7, ofset, 0.34, 0.05, k % 2 === 1 ? beyaz : new THREE.Color('#1d1a16'));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function BaslangicTaki() {
  const nokta = useMemo(() => {
    const n: ParkurNokta = { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 };
    parkurNokta(0, 0, n);
    return n;
  }, []);

  const tabelaDoku = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1d1a16'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#ffcc33'; g.fillRect(0, 0, 512, 12); g.fillRect(0, 116, 512, 12);
    g.fillStyle = '#f7f0e1';
    g.font = 'italic 800 58px "Barlow Condensed", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CAMPUS RUSH · ŞİLE', 256, 66);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  return (
    <group position={[nokta.x, nokta.y, nokta.z]} rotation={[0, nokta.yon, 0]}>
      <mesh position={[-3.25, 2.3, 0]} castShadow>
        <boxGeometry args={[0.28, 4.6, 0.28]} />
        <meshLambertMaterial color="#1d1a16" />
      </mesh>
      <mesh position={[3.25, 2.3, 0]} castShadow>
        <boxGeometry args={[0.28, 4.6, 0.28]} />
        <meshLambertMaterial color="#1d1a16" />
      </mesh>
      <mesh position={[0, 4.1, 0]} castShadow>
        <boxGeometry args={[6.8, 1.35, 0.34]} />
        <meshLambertMaterial map={tabelaDoku} />
      </mesh>
    </group>
  );
}

function AracHavuzu() {
  const sedan = useGLTF(`${TABAN}varliklar/araba/sedan.glb`);
  const suv = useGLTF(`${TABAN}varliklar/araba/suv.glb`);
  const van = useGLTF(`${TABAN}varliklar/araba/van.glb`);
  const sport = useGLTF(`${TABAN}varliklar/araba/hatchback-sports.glb`);

  const havuz = useMemo(() => {
    const kaynak: Record<AracModel, THREE.Group> = {
      sedan: sedan.scene,
      suv: suv.scene,
      van: van.scene,
      'hatchback-sports': sport.scene,
    };
    const liste: { model: AracModel; sahne: THREE.Group; ref: THREE.Group | null }[] = [];
    for (const model of ARAC_MODELLER) {
      for (let k = 0; k < ARAC_HAVUZ_ADET; k++) {
        const s = kaynak[model].clone(true);
        lambertYap(s);
        liste.push({ model, sahne: s, ref: null });
      }
    }
    return liste;
  }, [sedan, suv, van, sport]);

  const pTmp = useRef<ParkurNokta>({ x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 });
  const pOn = useRef<ParkurNokta>({ x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 });
  const pArka = useRef<ParkurNokta>({ x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 });

  useFrame(() => {
    const A = useArayuz.getState();
    if (A.mod !== 'kosu' || A.faz === 'baslik') return;
    const imlec: Record<AracModel, number> = { sedan: 0, suv: 1, van: 2, 'hatchback-sports': 3 };
    const kullanilan = [0, 0, 0, 0];

    for (const e of kosuYonetici.engeller) {
      if (e.tur !== 'arac') continue;
      const mIdx = imlec[e.aracModel];
      const sira = kullanilan[mIdx]++;
      if (sira >= ARAC_HAVUZ_ADET) continue;
      const slot = havuz[mIdx * ARAC_HAVUZ_ADET + sira];
      if (!slot?.ref) continue;
      parkurNokta(e.dist, e.serit * SERIT_ARALIK, pTmp.current);
      parkurNokta(e.dist + 1.5, e.serit * SERIT_ARALIK, pOn.current);
      parkurNokta(e.dist - 1.5, e.serit * SERIT_ARALIK, pArka.current);
      const egim = Math.atan2(pArka.current.y - pOn.current.y, 3);
      slot.ref.visible = true;
      slot.ref.position.set(pTmp.current.x, pTmp.current.y, pTmp.current.z);
      slot.ref.rotation.set(e.id % 2 === 0 ? -egim : egim, pTmp.current.yon + (e.id % 2 === 0 ? Math.PI : 0), 0, 'YXZ');
    }

    for (let mIdx = 0; mIdx < ARAC_MODELLER.length; mIdx++) {
      for (let sira = kullanilan[mIdx]; sira < ARAC_HAVUZ_ADET; sira++) {
        const slot = havuz[mIdx * ARAC_HAVUZ_ADET + sira];
        if (slot?.ref) slot.ref.visible = false;
      }
    }
  });

  return (
    <>
      {havuz.map((slot, i) => (
        <group key={i} ref={(g) => { slot.ref = g; }} visible={false} scale={1.48}>
          <primitive object={slot.sahne} />
        </group>
      ))}
    </>
  );
}

export function KosuDunya() {
  const mod = useArayuz((s) => s.mod);
  const faz = useArayuz((s) => s.faz);

  const geo = useMemo(() => ({
    serit: seritVeTakGeometrisi(),
    koni: koniGeometrisi(),
    bariyer: bariyerGeometrisi(),
    ust: ustBariyerGeometrisi(),
    hareketli: hareketliGeometrisi(),
    altin: altinGeometrisi(),
    parcacik: new THREE.OctahedronGeometry(0.14, 0),
  }), []);

  const mat = useMemo(() => ({
    vertex: new THREE.MeshLambertMaterial({ vertexColors: true }),
    serit: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    altin: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#6a4300', emissiveIntensity: 0.45 }),
    parcacik: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
  }), []);

  const refKoni = useRef<THREE.InstancedMesh>(null);
  const refBariyer = useRef<THREE.InstancedMesh>(null);
  const refUst = useRef<THREE.InstancedMesh>(null);
  const refHareketli = useRef<THREE.InstancedMesh>(null);
  const refAltin = useRef<THREE.InstancedMesh>(null);
  const refParcacik = useRef<THREE.InstancedMesh>(null);

  const scratch = useMemo(() => ({
    m: new THREE.Matrix4(),
    q: new THREE.Quaternion(),
    p: new THREE.Vector3(),
    s: new THREE.Vector3(1, 1, 1),
    e: new THREE.Euler(0, 0, 0, 'YXZ'),
    cAltin: new THREE.Color('#ffd23f'),
    cMercan: new THREE.Color('#ff5e3a'),
    n: { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 } as ParkurNokta,
  }), []);

  useFrame((state) => {
    const A = useArayuz.getState();
    if (A.mod !== 'kosu' || A.faz === 'baslik') return;
    const t = state.clock.elapsedTime;
    const zaman = oyun.zaman;
    const S = scratch;

    let nKoni = 0, nBariyer = 0, nUst = 0, nHar = 0, nAltin = 0;

    for (let i = 0; i < kosuYonetici.engeller.length; i++) {
      const e = kosuYonetici.engeller[i];
      if (e.tur === 'arac') continue;
      const yan = engelSeritKonum(e, zaman);
      parkurNokta(e.dist, yan, S.n);
      S.p.set(S.n.x, S.n.y, S.n.z);
      S.e.set(0, S.n.yon, 0);
      S.q.setFromEuler(S.e);
      S.s.set(1, 1, 1);
      S.m.compose(S.p, S.q, S.s);

      if (e.tur === 'koni' && nKoni < MAKS_KONI) refKoni.current?.setMatrixAt(nKoni++, S.m);
      else if (e.tur === 'bariyer' && nBariyer < MAKS_BARIYER) refBariyer.current?.setMatrixAt(nBariyer++, S.m);
      else if (e.tur === 'ust_bariyer' && nUst < MAKS_UST) refUst.current?.setMatrixAt(nUst++, S.m);
      else if (e.tur === 'hareketli' && nHar < MAKS_HAREKETLI) refHareketli.current?.setMatrixAt(nHar++, S.m);
    }

    if (refKoni.current) { refKoni.current.count = nKoni; refKoni.current.instanceMatrix.needsUpdate = true; }
    if (refBariyer.current) { refBariyer.current.count = nBariyer; refBariyer.current.instanceMatrix.needsUpdate = true; }
    if (refUst.current) { refUst.current.count = nUst; refUst.current.instanceMatrix.needsUpdate = true; }
    if (refHareketli.current) { refHareketli.current.count = nHar; refHareketli.current.instanceMatrix.needsUpdate = true; }

    for (let i = 0; i < kosuYonetici.altinlar.length && nAltin < MAKS_ALTIN; i++) {
      const a = kosuYonetici.altinlar[i];
      if (a.toplandi) continue;
      parkurNokta(a.dist, a.serit * SERIT_ARALIK, S.n);
      const salinim = Math.sin(t * 4.5 + a.id * 0.6) * 0.1;
      S.p.set(S.n.x, S.n.y + a.y + salinim, S.n.z);
      S.e.set(0, S.n.yon + t * 3.2 + a.id * 0.4, 0);
      S.q.setFromEuler(S.e);
      S.s.set(1, 1, 1);
      S.m.compose(S.p, S.q, S.s);
      refAltin.current?.setMatrixAt(nAltin++, S.m);
    }
    if (refAltin.current) { refAltin.current.count = nAltin; refAltin.current.instanceMatrix.needsUpdate = true; }

    let nPar = 0;
    for (let i = 0; i < PARCACIK_SAYI; i++) {
      const p = parcaciklar[i];
      if (!p.aktif) continue;
      const k = Math.max(0.05, 1 - p.yasam / p.maksYasam);
      S.p.set(p.x, p.y, p.z);
      S.e.set(t * 6 + i, t * 4, 0);
      S.q.setFromEuler(S.e);
      S.s.setScalar(k);
      S.m.compose(S.p, S.q, S.s);
      refParcacik.current?.setMatrixAt(nPar, S.m);
      refParcacik.current?.setColorAt(nPar, p.renk === 0 ? S.cAltin : S.cMercan);
      nPar++;
    }
    if (refParcacik.current) {
      refParcacik.current.count = nPar;
      refParcacik.current.instanceMatrix.needsUpdate = true;
      if (refParcacik.current.instanceColor) refParcacik.current.instanceColor.needsUpdate = true;
    }
  });

  if (mod !== 'kosu' || faz === 'baslik') return null;

  return (
    <group>
      <mesh geometry={geo.serit} material={mat.serit} receiveShadow />
      <BaslangicTaki />
      <instancedMesh ref={refKoni} args={[geo.koni, mat.vertex, MAKS_KONI]} castShadow frustumCulled={false} />
      <instancedMesh ref={refBariyer} args={[geo.bariyer, mat.vertex, MAKS_BARIYER]} castShadow frustumCulled={false} />
      <instancedMesh ref={refUst} args={[geo.ust, mat.vertex, MAKS_UST]} castShadow frustumCulled={false} />
      <instancedMesh ref={refHareketli} args={[geo.hareketli, mat.vertex, MAKS_HAREKETLI]} castShadow frustumCulled={false} />
      <instancedMesh ref={refAltin} args={[geo.altin, mat.altin, MAKS_ALTIN]} frustumCulled={false} />
      <instancedMesh ref={refParcacik} args={[geo.parcacik, mat.parcacik, PARCACIK_SAYI]} frustumCulled={false} />
      <Suspense fallback={null}>
        <AracHavuzu />
      </Suspense>
    </group>
  );
}
