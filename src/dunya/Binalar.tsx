// Binalar: cephe atlası + kiremit çatılar + beyaz gövde parçaları (kolon, saçak, baca...) + tabelalar
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { katiBinalar } from '../veri';
import { carpisma } from '../oyun/carpisma';
import { useArayuz } from '../durum';
import { binalariKur, type Tabela } from './binaYap';
import { cepheAtlasi } from './cephe';
import { kiremitDokusu } from './cati';
import { yaziDokusu } from './geometri';

/** Kabartma harf: aynı yazı birkaç katman hâlinde arka arkaya (arkadakiler koyu) */
function Harfler({ t, doku, oran }: { t: Tabela; doku: THREE.Texture; oran: number }) {
  const gen = Math.min(t.yuk * oran, t.enCok), yuk = gen / oran;
  const nx = Math.sin(t.aci), nz = Math.cos(t.aci);
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[t.x + nx * i * 0.014, t.y, t.z + nz * i * 0.014]} rotation={[0, t.aci, 0]}>
          <planeGeometry args={[gen, yuk]} />
          <meshBasicMaterial map={doku} transparent alphaTest={0.5} color={i === 4 ? '#ffffff' : '#b9c0c9'} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export function Binalar() {
  const gece = useArayuz((s) => s.gece);
  const g = useMemo(() => {
    // binalar harita karelerine bölünür: görüş alanı ve gölge alanı dışındaki kareler çizilmez
    const KARE = 110, kareler = new Map<string, typeof katiBinalar>();
    for (const b of katiBinalar) {
      const a = Math.floor(b.merkez[0] / KARE) + ',' + Math.floor(b.merkez[1] / KARE);
      if (!kareler.has(a)) kareler.set(a, []);
      kareler.get(a)!.push(b);
    }
    const parcalar = [...kareler.values()].map((l) => binalariKur(l));
    const k = { tabelalar: parcalar.flatMap((p) => p.tabelalar), engeller: parcalar.flatMap((p) => p.engeller) };
    const atlas = cepheAtlasi();
    // gövdeden taşan parçalar (kule, cam kutu) da çarpışmaya girer; binanın kendi çokgeni zaten kayıtlı
    const kendi = new Set(katiBinalar.map((b) => b.poly));
    for (const e of k.engeller) if (!kendi.has(e.poly)) carpisma.ekleCokgen(e.poly, e.ust);
    const duvarMat = new THREE.MeshLambertMaterial({ map: atlas.gunduz, vertexColors: true, emissiveMap: atlas.gece, emissive: new THREE.Color('#000') });
    const catiMat = new THREE.MeshLambertMaterial({ map: kiremitDokusu(), vertexColors: true });
    const yazilar = new Map<string, ReturnType<typeof yaziDokusu>>();
    const yazi = (t: Tabela) => {
      const a = t.metin + '|' + t.stil;
      if (!yazilar.has(a)) yazilar.set(a, t.stil === 'mavi' ? yaziDokusu(t.metin, { renk: '#ffffff', zemin: '#1f4e8c' }) : yaziDokusu(t.metin, { renk: '#ffffff' }));
      return yazilar.get(a)!;
    };
    const govdeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    return { parcalar, duvarMat, catiMat, govdeMat, tabelalar: k.tabelalar.map((t) => ({ t, ...yazi(t) })) };
  }, []);
  useEffect(() => { g.duvarMat.emissive.set(gece ? '#ffd9a0' : '#000000'); g.duvarMat.emissiveIntensity = gece ? 1.6 : 0; }, [gece, g]);
  return (
    <group>
      {g.parcalar.map((p, i) => (
        <group key={i}>
          <mesh geometry={p.duvar} material={g.duvarMat} castShadow receiveShadow />
          <mesh geometry={p.cati} material={g.catiMat} castShadow receiveShadow />
          <mesh geometry={p.govde} material={g.govdeMat} castShadow receiveShadow />
        </group>
      ))}
      {g.tabelalar.map(({ t, doku, oran }, i) =>
        t.stil === 'harf' ? <Harfler key={i} t={t} doku={doku} oran={oran} /> : (
          <mesh key={i} position={[t.x, t.y, t.z]} rotation={[0, t.aci, 0]}>
            <planeGeometry args={[Math.min(t.yuk * oran, t.enCok), Math.min(t.yuk * oran, t.enCok) / oran]} />
            <meshBasicMaterial map={doku} polygonOffset polygonOffsetFactor={-4} toneMapped={false} />
          </mesh>
        ))}
    </group>
  );
}
