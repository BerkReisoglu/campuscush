import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { Dunya } from './dunya/Dunya';
import { Agaclar } from './dunya/Agaclar';
import { Gok } from './dunya/Gok';
import { Nizamiye } from './dunya/Nizamiye';
import { Afisler } from './dunya/Afisler';
import { Karakter, karakterYolu } from './oyun/Karakter';
import { Araba, arabaYolu } from './oyun/Araba';
import { Denetim } from './oyun/Denetim';
import { Gorevler } from './oyun/Gorevler';
import { Penguenler } from './oyun/Penguenler';
import { FotoKaydet } from './oyun/FotoKaydet';
import { Yayalar } from './oyun/Yayalar';
import { KosuDunya } from './oyun/KosuDunya';
import { PARKUR_BILGI, parkurNokta } from './oyun/parkur';
import { kosuSifirla } from './oyun/KosuMotoru';
import { GRAFIK, oyun, useArayuz } from './durum';
import { Arayuz } from './arayuz/Arayuz';
import * as veri from './veri';
import * as arazi from './arazi';
import { carpisma } from './oyun/carpisma';

export const OYUNCU_MODEL = 'male-a';
useGLTF.preload(karakterYolu(OYUNCU_MODEL));
useGLTF.preload(arabaYolu);

export default function App() {
  const grafik = useArayuz((s) => s.grafik);
  useEffect(() => {
    // test ve hata ayıklama için
    (window as unknown as Record<string, unknown>).__oyun = {
      oyun, arayuz: useArayuz, veri, arazi, carpisma, PARKUR_BILGI, parkurNokta, kosuSifirla,
      isinla: (x: number, z: number, bakX?: number, bakZ?: number) => {
        Object.assign(oyun.oyuncu, { x, z, y: 0, zy: arazi.yuk(x, z), vy: 0, hiz: 0, yerde: true });
        if (bakX !== undefined && bakZ !== undefined) { oyun.kamera.yaw = Math.atan2(bakX - x, bakZ - z); oyun.oyuncu.yon = oyun.kamera.yaw; }
      },
    };
  }, []);
  return (
    <>
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        flat
        dpr={GRAFIK[grafik].dpr}
        camera={{ fov: 58, near: 0.4, far: 9000, position: [300, 140, 300] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Gok />
        <Dunya />
        <Agaclar />
        <Nizamiye />
        <Afisler />
        <Suspense fallback={null}>
          <Karakter model={OYUNCU_MODEL} durum={oyun.oyuncu} />
          <Araba />
        </Suspense>
        <Yayalar />
        <Gorevler />
        <Penguenler />
        <KosuDunya />
        <Denetim />
        <FotoKaydet />
      </Canvas>
      <Arayuz />
    </>
  );
}
