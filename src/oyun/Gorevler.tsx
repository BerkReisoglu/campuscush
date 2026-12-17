// Görev motoru: görevlerin kendisi src/icerik/gorevler.ts dosyasındadır, burası onları oynatır.
// Işık huzmesi, geri sayım, afişler. Görevler sırayla gelir; hepsi bitince serbest dolaşım.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { oyun, useArayuz } from '../durum';
import { yerBul, type Nokta } from '../veri';
import { yuk } from '../arazi';
import { gorevler } from '../icerik/gorevler';
import type { Gorev } from '../icerik/tipler';
import { basildi } from './girdi';
import { basaDon } from './Denetim';
import { basariSesi, basarisizSesi, baslaSesi, toplamaSesi } from './ses';

/** Bir görevin yerleri dünyadaki noktalara çevrilmiş hâli */
interface HazirGorev { g: Gorev; baslangic: Nokta | null; ugrak: Nokta | null; hedef: Nokta }
export const hazirGorevler: HazirGorev[] = gorevler.map((g) => ({
  g,
  baslangic: g.baslangic ? yerBul(g.baslangic) : null,
  ugrak: g.ugrak ? yerBul(g.ugrak.yer) : null,
  hedef: yerBul(g.hedef),
}));
/** gorevNo 1'den başlar; görev sayısından büyükse görevler bitmiştir */
export const gorevAl = (no: number): HazirGorev | undefined => hazirGorevler[no - 1];
export const buyukHarf = (s: string) => s.toLocaleUpperCase('tr');

const VARIS = { baslangic: 4.2, ugrak: 4.5, hedef: 5 };
const ARA = 7; // bir görev bittikten sonra sıradakine kadar saniye

const huzmeMat = (renk: string, guc: number) =>
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { renk: { value: new THREE.Color(renk) }, t: { value: 0 }, guc: { value: guc } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 renk; uniform float t; uniform float guc; varying vec2 vUv;
      void main(){ float a = pow(1.0 - vUv.y, 1.6) * (0.55 + 0.2 * sin(vUv.y * 40.0 - t * 4.0)); gl_FragColor = vec4(renk * 1.3, a * guc); }`,
  });

function Isaret({ nokta, renk, huzme }: { nokta: Nokta; renk: string; huzme: boolean }) {
  const mat = useMemo(() => huzmeMat(renk, huzme ? 1 : 0.35), [renk, huzme]);
  const halka = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    mat.uniforms.t.value = s.clock.elapsedTime;
    if (halka.current) { const k = 1 + Math.sin(s.clock.elapsedTime * 4) * 0.08; halka.current.scale.set(k, k, 1); halka.current.rotation.z = s.clock.elapsedTime * 0.8; }
  });
  return (
    <group position={[nokta[0], yuk(nokta[0], nokta[1]), nokta[1]]}>
      <mesh position={[0, huzme ? 35 : 3, 0]} material={mat}>
        <cylinderGeometry args={[huzme ? 2.4 : 3.6, huzme ? 2.4 : 3.6, huzme ? 70 : 6, 24, 1, true]} />
      </mesh>
      <mesh ref={halka} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.16, 0]}>
        <ringGeometry args={[huzme ? 2.6 : 3.4, huzme ? 3.3 : 4.0, 6]} />
        <meshBasicMaterial color={renk} transparent opacity={0.9} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Fincan() {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!g.current) return;
    const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
    g.current.position.set(o.x, (oyun.arabada ? oyun.araba.y + 3.1 : oyun.oyuncu.zy + 2.55 + oyun.oyuncu.y) + Math.sin(s.clock.elapsedTime * 3) * 0.08, o.z);
    g.current.rotation.y = s.clock.elapsedTime * 1.5;
  });
  return (
    <group ref={g}>
      <mesh castShadow><cylinderGeometry args={[0.2, 0.15, 0.36, 10]} /><meshLambertMaterial color="#f4ecdc" /></mesh>
      <mesh position={[0, 0.19, 0]}><cylinderGeometry args={[0.215, 0.215, 0.05, 10]} /><meshLambertMaterial color="#5a3b24" /></mesh>
      <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.205, 0.17, 0.14, 10]} /><meshLambertMaterial color="#c98a4b" /></mesh>
    </group>
  );
}

const hedefYap = (n: Nokta | null) => { oyun.hedef = n ? { x: n[0], z: n[1] } : null; };

/** no. görevi başlatır: afiş, süre, ilk hedef (uğrak varsa uğrak) */
function baslat(no: number, I: { kalan: number; sonYazilan: number }) {
  const h = gorevAl(no);
  if (!h) return;
  const A = useArayuz.getState();
  I.kalan = h.g.sure ?? 0; I.sonYazilan = -1;
  A.ayarla({ gorevNo: no, gorevDurum: 'suruyor', gorevAsama: h.ugrak ? 0 : 1, kalan: h.g.sure ?? 0 });
  A.afisGoster({ tur: 'basla', ust: `GÖREV ${no}`, baslik: buyukHarf(h.g.ad), alt: h.g.afis });
  hedefYap(h.ugrak ?? h.hedef);
  baslaSesi();
}

/** no. göreve geç: başlangıç halkası varsa onu bekle, yoksa hemen başlat */
function siradaki(no: number, I: { kalan: number; sonYazilan: number }) {
  const h = gorevAl(no);
  const A = useArayuz.getState();
  if (!h) { A.ayarla({ gorevNo: no, gorevDurum: 'tamam', gorevAsama: 0 }); hedefYap(null); return; }
  if (h.baslangic) {
    A.ayarla({ gorevNo: no, gorevDurum: 'bekliyor', gorevAsama: 0, kalan: 0 });
    A.afisGoster({ tur: 'bilgi', ust: `GÖREV ${no}`, baslik: buyukHarf(h.g.ad), alt: h.g.baslangicYazisi ?? 'Sarı halkaya yürü' }, 3600);
    hedefYap(h.baslangic);
  } else baslat(no, I);
}

export function Gorevler() {
  const mod = useArayuz((s) => s.mod);
  const no = useArayuz((s) => s.gorevNo);
  const durum = useArayuz((s) => s.gorevDurum);
  const asama = useArayuz((s) => s.gorevAsama);
  const faz = useArayuz((s) => s.faz);
  const ic = useRef({ kalan: 0, bekle: 0, sonYazilan: -1 });

  useFrame((_, dtHam) => {
    const A = useArayuz.getState();
    if (A.faz !== 'oyun' || A.mod !== 'kesif') return;
    const dt = Math.min(dtHam, 0.05);
    const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
    const yakin = (n: Nokta, r: number) => Math.hypot(o.x - n[0], o.z - n[1]) < r;
    const I = ic.current;
    const h = gorevAl(A.gorevNo);
    if (basildi('KeyR')) {
      basaDon();
      if (h && A.gorevDurum !== 'tamam') {
        if (h.baslangic) { A.ayarla({ gorevDurum: 'bekliyor', gorevAsama: 0, kalan: 0 }); hedefYap(h.baslangic); }
        else if (A.gorevDurum === 'basarisiz') baslat(A.gorevNo, I);
      }
    }
    if (!h) return;
    if (A.gorevDurum === 'bekliyor') {
      if (!h.baslangic) baslat(A.gorevNo, I);
      else {
        hedefYap(h.baslangic);
        if (yakin(h.baslangic, VARIS.baslangic)) baslat(A.gorevNo, I);
      }
    } else if (A.gorevDurum === 'basarisiz') {
      // süre dolduysa başlangıç halkasına dönüp yeniden başlanabilir (ya da R)
      if (h.baslangic) { hedefYap(h.baslangic); if (yakin(h.baslangic, VARIS.baslangic)) baslat(A.gorevNo, I); }
    } else if (A.gorevDurum === 'suruyor') {
      if (h.g.sure) {
        I.kalan -= dt;
        const yaz = Math.ceil(I.kalan * 10);
        if (yaz !== I.sonYazilan) { I.sonYazilan = yaz; A.ayarla({ kalan: Math.max(0, I.kalan) }); }
      }
      if (A.gorevAsama === 0 && h.ugrak && h.g.ugrak && yakin(h.ugrak, VARIS.ugrak)) {
        A.ayarla({ gorevAsama: 1 });
        A.afisGoster({ tur: 'bilgi', ust: buyukHarf(h.g.ad), baslik: h.g.ugrak.afis, alt: h.g.ugrak.afisAlt }, 3200);
        hedefYap(h.hedef);
        toplamaSesi();
      } else if (A.gorevAsama === 1 && yakin(h.hedef, VARIS.hedef)) {
        A.ayarla({ gorevDurum: 'tamam', akts: A.akts + h.g.odul });
        A.afisGoster({ tur: 'tamam', ust: buyukHarf(h.g.ad), baslik: 'GÖREV TAMAM', alt: `+${h.g.odul} AKTS` }, 5200);
        hedefYap(null); I.bekle = ARA;
        basariSesi();
      } else if (h.g.sure && I.kalan <= 0) {
        A.ayarla({ gorevDurum: 'basarisiz', kalan: 0 });
        A.afisGoster({ tur: 'basarisiz', ust: buyukHarf(h.g.ad), baslik: 'SÜRE DOLDU', alt: 'Yeniden denemek için R tuşuna bas' }, 5200);
        hedefYap(h.baslangic);
        basarisizSesi();
      }
    } else if (A.gorevDurum === 'tamam') {
      I.bekle -= dt;
      if (I.bekle <= 0) siradaki(A.gorevNo + 1, I);
    }
  });

  const h = gorevAl(no);
  if (faz === 'baslik' || mod !== 'kesif' || !h) return null;
  return (
    <>
      {(durum === 'bekliyor' || durum === 'basarisiz') && h.baslangic && <Isaret nokta={h.baslangic} renk="#ffcc33" huzme={false} />}
      {durum === 'suruyor' && asama === 0 && h.ugrak && <Isaret nokta={h.ugrak} renk="#ff9a4a" huzme />}
      {durum === 'suruyor' && asama === 1 && <Isaret nokta={h.hedef} renk="#ffcc33" huzme />}
      {durum === 'suruyor' && asama === 1 && h.g.ugrak?.tasinan === 'kahve' && <Fincan />}
    </>
  );
}
