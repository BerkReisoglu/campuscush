// CC0 insan modeli (Kenney Mini Characters) + animasyon geçişleri
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

export const TABAN = import.meta.env.BASE_URL;
export const karakterYolu = (model: string) => `${TABAN}varliklar/karakter/character-${model}.glb`;
/** y: zıplama yüksekliği (zeminden); zy: zeminin yüksekliği */
export interface KarakterDurum { x: number; y: number; zy?: number; z: number; yon: number; anim: string; gorunur: boolean; animHiz?: number; egimZ?: number; olcekY?: number }

export function lambertYap(kok: THREE.Object3D) {
  kok.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.frustumCulled = false;
    const eski = m.material as THREE.MeshStandardMaterial;
    m.material = new THREE.MeshLambertMaterial({ map: eski.map ?? null, color: eski.map ? '#ffffff' : eski.color });
  });
}

export function Karakter({ model, durum, olcek = 2.35 }: { model: string; durum: KarakterDurum; olcek?: number }) {
  const gltf = useGLTF(karakterYolu(model));
  const sahne = useMemo(() => { const s = clone(gltf.scene); lambertYap(s); return s; }, [gltf]);
  const mikser = useMemo(() => new THREE.AnimationMixer(sahne), [sahne]);
  const eylemler = useMemo(() => {
    const e: Record<string, THREE.AnimationAction> = {};
    for (const c of gltf.animations) e[c.name] = mikser.clipAction(c);
    if (e.jump) { e.jump.setLoop(THREE.LoopOnce, 1); e.jump.clampWhenFinished = true; }
    return e;
  }, [gltf, mikser]);
  const simdiki = useRef('');
  const grup = useRef<THREE.Group>(null);
  useEffect(() => () => { mikser.stopAllAction(); }, [mikser]);
  useFrame((_, dt) => {
    const g = grup.current;
    if (!g) return;
    g.visible = durum.gorunur;
    if (!durum.gorunur) return;
    g.position.set(durum.x, (durum.zy ?? 0) + durum.y, durum.z);
    g.rotation.set(0, durum.yon, durum.egimZ ?? 0, 'YXZ');
    const sy = durum.olcekY ?? 1;
    g.scale.set(olcek, olcek * sy, olcek);
    if (durum.anim !== simdiki.current && eylemler[durum.anim]) {
      const yeni = eylemler[durum.anim], eski = eylemler[simdiki.current];
      yeni.reset().fadeIn(0.16).play();
      eski?.fadeOut(0.16);
      simdiki.current = durum.anim;
    }
    mikser.update(Math.min(dt, 0.05) * (durum.animHiz ?? 1));
  });
  return (
    <group ref={grup} scale={olcek}>
      <primitive object={sahne} />
    </group>
  );
}
