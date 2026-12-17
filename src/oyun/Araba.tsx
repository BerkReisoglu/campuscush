// CC0 araba (Kenney Car Kit): tekerlekler döner, ön tekerlekler direksiyonla kırılır
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { oyun, useArayuz } from '../durum';
import { lambertYap, TABAN } from './Karakter';

export const ARABA_OLCEK = 1.7;
export const arabaYolu = `${TABAN}varliklar/araba/sedan.glb`;

export function Araba() {
  const gltf = useGLTF(arabaYolu);
  const { sahne, tekerler, onler } = useMemo(() => {
    const s = gltf.scene.clone(true);
    lambertYap(s);
    const tekerler: THREE.Object3D[] = [], onler: THREE.Object3D[] = [];
    s.traverse((o) => {
      if (o.name.startsWith('wheel')) { o.rotation.order = 'YXZ'; tekerler.push(o); if (o.name.includes('front')) onler.push(o); }
    });
    return { sahne: s, tekerler, onler };
  }, [gltf]);
  const grup = useRef<THREE.Group>(null);
  const govde = useRef<THREE.Group>(null);
  const donus = useRef(0);
  const mod = useArayuz((s) => s.mod);
  const gece = useArayuz((s) => s.gece);
  useFrame((_, dt) => {
    if (useArayuz.getState().mod !== 'kesif') return;
    const a = oyun.araba, g = grup.current;
    if (!g) return;
    g.position.set(a.x, a.y, a.z);
    g.rotation.set(a.egim, a.yon, a.yatis, 'YXZ');
    donus.current += (a.hiz * dt) / (0.3 * ARABA_OLCEK);
    for (const t of tekerler) t.rotation.x = donus.current;
    for (const t of onler) t.rotation.y = -a.direksiyon * 0.9;
    if (govde.current) govde.current.rotation.z = THREE.MathUtils.lerp(govde.current.rotation.z, a.direksiyon * Math.min(1, Math.abs(a.hiz) / 14) * 0.09, Math.min(1, dt * 6));
  });
  if (mod !== 'kesif') return null;
  return (
    <group ref={grup}>
      <group ref={govde} scale={ARABA_OLCEK}>
        <primitive object={sahne} />
      </group>
      {gece && (
        <>
          <mesh position={[0.72, 0.95, 2.2]}><sphereGeometry args={[0.16, 8, 6]} /><meshBasicMaterial color="#fff3c4" toneMapped={false} /></mesh>
          <mesh position={[-0.72, 0.95, 2.2]}><sphereGeometry args={[0.16, 8, 6]} /><meshBasicMaterial color="#fff3c4" toneMapped={false} /></mesh>
        </>
      )}
    </group>
  );
}
