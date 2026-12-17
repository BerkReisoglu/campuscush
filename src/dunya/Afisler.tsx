// Öğrencilerin kendi görselleriyle afiş panoları. Liste: src/icerik/afisler.ts, görseller: public/ogrenci/
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { afisler } from '../icerik/afisler';
import type { Afis } from '../icerik/tipler';
import { yuk } from '../arazi';

const TABAN = import.meta.env.BASE_URL;
const AYAK = 1.1; // panonun alt kenarının yerden yüksekliği, metre

function Pano({ afis }: { afis: Afis }) {
  const [doku, setDoku] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let iptal = false;
    new THREE.TextureLoader().load(
      `${TABAN}ogrenci/${afis.resim}`,
      (t) => {
        if (iptal) { t.dispose(); return; }
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        setDoku(t);
      },
      undefined,
      () => console.warn(`Afiş görseli bulunamadı: public/ogrenci/${afis.resim} (src/icerik/afisler.ts)`),
    );
    return () => { iptal = true; };
  }, [afis.resim]);
  if (!doku) return null;
  const resim = doku.image as { width: number; height: number };
  const g = afis.genislik, y = (g * resim.height) / resim.width;
  const [x, z] = afis.yer;
  // yon: 0 kuzey (-z), 90 doğu (+x). Düzlem +z'ye bakar; y ekseninde (180 - yon) derece döndürülür.
  const aci = ((180 - afis.yon) * Math.PI) / 180;
  return (
    <group position={[x, yuk(x, z), z]} rotation={[0, aci, 0]}>
      {/* iki direk ve arka pano */}
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (g / 2 + 0.08), (AYAK + y + 0.2) / 2, -0.08]} castShadow>
          <boxGeometry args={[0.12, AYAK + y + 0.2, 0.12]} />
          <meshLambertMaterial color="#3a3f46" />
        </mesh>
      ))}
      <mesh position={[0, AYAK + y / 2, -0.06]} castShadow>
        <boxGeometry args={[g + 0.16, y + 0.16, 0.06]} />
        <meshLambertMaterial color="#2b2f35" />
      </mesh>
      <mesh position={[0, AYAK + y / 2, 0]}>
        <planeGeometry args={[g, y]} />
        <meshBasicMaterial map={doku} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Afisler() {
  return <>{afisler.map((a, i) => <Pano key={`${a.resim}-${i}`} afis={a} />)}</>;
}
