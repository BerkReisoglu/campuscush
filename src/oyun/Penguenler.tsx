// Toplanabilir penguenler (dersin maskotu): kodla kurulan düşük poligonlu model. Yerleri: src/icerik/penguenler.ts
import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { oyun, useArayuz } from '../durum';
import { penguenNoktalari } from '../veri';
import { hepsiBulununcaOdul, penguenAfisi } from '../icerik/penguenler';
import { yuk } from '../arazi';
import { basariSesi, toplamaSesi } from './ses';

function boyali(g: THREE.BufferGeometry, hex: string) {
  const g2 = g.index ? g.toNonIndexed() : g;
  const n = g2.getAttribute('position').count, c = new THREE.Color(hex), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g2.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g2.deleteAttribute('uv');
  return g2;
}
export function penguenGeometrisi() {
  const P = [
    boyali(new THREE.SphereGeometry(0.34, 10, 8).scale(1, 1.25, 0.95).translate(0, 0.46, 0), '#1e2530'), // gövde
    boyali(new THREE.SphereGeometry(0.27, 10, 8).scale(0.95, 1.2, 0.6).translate(0, 0.43, 0.17), '#f6f1e6'), // karın
    boyali(new THREE.SphereGeometry(0.24, 10, 8).translate(0, 0.98, 0), '#1e2530'), // baş
    boyali(new THREE.SphereGeometry(0.15, 8, 6).scale(1.25, 0.9, 0.5).translate(0, 0.95, 0.16), '#f6f1e6'), // yüz
    boyali(new THREE.ConeGeometry(0.07, 0.2, 6).rotateX(Math.PI / 2).translate(0, 0.95, 0.31), '#f2a02c'), // gaga
    boyali(new THREE.SphereGeometry(0.035, 6, 5).translate(0.09, 1.03, 0.2), '#101318'),
    boyali(new THREE.SphereGeometry(0.035, 6, 5).translate(-0.09, 1.03, 0.2), '#101318'),
    boyali(new THREE.SphereGeometry(0.1, 6, 5).scale(0.45, 1.9, 0.9).rotateZ(0.35).translate(0.36, 0.5, 0), '#1e2530'), // kanat
    boyali(new THREE.SphereGeometry(0.1, 6, 5).scale(0.45, 1.9, 0.9).rotateZ(-0.35).translate(-0.36, 0.5, 0), '#1e2530'),
    boyali(new THREE.SphereGeometry(0.1, 6, 5).scale(1, 0.4, 1.5).translate(0.14, 0.04, 0.1), '#f2a02c'), // ayak
    boyali(new THREE.SphereGeometry(0.1, 6, 5).scale(1, 0.4, 1.5).translate(-0.14, 0.04, 0.1), '#f2a02c'),
  ];
  return mergeGeometries(P)!;
}

export function Penguenler() {
  const geo = useMemo(() => penguenGeometrisi(), []);
  const [toplanan, setToplanan] = useState<boolean[]>(() => penguenNoktalari.map(() => false));
  const durum = useRef(penguenNoktalari.map(() => false));
  const gruplar = useRef<(THREE.Group | null)[]>([]);
  const mod = useArayuz((s) => s.mod);
  const faz = useArayuz((s) => s.faz);
  useFrame((s) => {
    const A = useArayuz.getState();
    if (A.mod !== 'kesif') return;
    const t = s.clock.elapsedTime;
    const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
    penguenNoktalari.forEach(([x, z], i) => {
      const g = gruplar.current[i];
      if (!g || durum.current[i]) return;
      g.position.y = 0.12 + Math.abs(Math.sin(t * 2.2 + i)) * 0.22;
      g.rotation.y = t * 1.2 + i;
      if (A.faz === 'oyun' && Math.hypot(o.x - x, o.z - z) < (oyun.arabada ? 3.2 : 1.9)) {
        durum.current[i] = true;
        setToplanan(durum.current.slice());
        const n = durum.current.filter(Boolean).length, hepsi = n === penguenNoktalari.length;
        A.ayarla({ penguen: n, akts: A.akts + (hepsi ? hepsiBulununcaOdul : 0) });
        if (hepsi) basariSesi(); else toplamaSesi();
        A.afisGoster(
          hepsi ? { tur: 'tamam', ust: 'KOLEKSİYON', baslik: 'TÜM PENGUENLER BULUNDU', alt: `+${hepsiBulununcaOdul} AKTS` }
            : { tur: 'bilgi', ust: 'PENGUEN', baslik: `${n} / ${penguenNoktalari.length}`, alt: penguenAfisi },
          hepsi ? 5200 : 2200,
        );
      }
    });
  });
  if (faz === 'baslik' || mod !== 'kesif') return null;
  return (
    <>
      {penguenNoktalari.map(([x, z], i) => toplanan[i] ? null : (
        <group key={i} position={[x, yuk(x, z), z]}>
          <group ref={(g) => { gruplar.current[i] = g; }} scale={1.25}>
            <mesh geometry={geo} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]}>
            <ringGeometry args={[0.75, 0.92, 20]} />
            <meshBasicMaterial color="#9fe3ff" transparent opacity={0.75} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}
