// Nizamiye: kodla kurulan kapı (kulübeler, sundurma, kalkan bariyer kolları, tabela) + diğer kapılar
import { Component, Suspense, useMemo, useRef, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { kapilar, nizamiye, nizamiyeNokta, nizamiyeYon, SERIT_V, type Nokta } from '../veri';
import { yuk } from '../arazi';
import { carpisma } from '../oyun/carpisma';
import { Yapici, yaziDokusu } from './geometri';
import { oyun, useArayuz } from '../durum';
import { cepheAtlasi } from './cephe';
import { catiEkle, kiremitDokusu } from './cati';
import { rasgele, yuzYaz, type Kurulum } from './binaYap';

const K = nizamiye.kutu ?? { u0: 0, u1: 9, v0: -10, v1: 10 };
/** Nizamiyenin oturduğu (düzlenmiş) zemin; her şey bu yüksekliğe göre kurulur */
const NY = yuk(nizamiye.x, nizamiye.z) - 0.05;
const dikdortgen = (u0: number, u1: number, v0: number, v1: number): Nokta[] => [nizamiyeNokta(u0, v0), nizamiyeNokta(u1, v0), nizamiyeNokta(u1, v1), nizamiyeNokta(u0, v1)];

// modeller/nizamiye.glb varsa kodla kurulan kapının yerine kullanılır
const glbHam = import.meta.glob('/modeller/nizamiye.glb', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const GLB = Object.values(glbHam)[0] as string | undefined;

const TABELA_MAVI = '#1f4f95', TABELA_V = SERIT_V + 3.6, YUK = 6.6;
const DIREK_N = 6, DIREK_U = -13, DIREK_V = -(SERIT_V + 5.5);

/** Türk bayrağı dokusu (ölçüler bayrak kanunundaki oranlara göre) */
function bayrakDokusu() {
  const c = document.createElement('canvas');
  c.width = 300; c.height = 200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e30a17'; g.fillRect(0, 0, 300, 200);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(106.25, 100, 50, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e30a17'; g.beginPath(); g.arc(118.75, 100, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 9.55 : 25, a = Math.PI + (i * Math.PI) / 5; g.lineTo(170.83 + Math.cos(a) * r, 100 + Math.sin(a) * r); }
  g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let carpismaKuruldu = false;
function yapi(kodlaKur: boolean) {
  const y = new Yapici(), D = new Yapici(), C = new Yapici();
  const Kur: Kurulum = { D, C, G: y, S: new Yapici(), atlas: cepheAtlasi(), tabelalar: [], engeller: [] };
  const rnd = rasgele(41), ak = new THREE.Color(1, 1, 1);
  // renkler hocanın verdiği referans fotoğraflara göre: beyaz yapı, tuğla paneller, kiremit çatı, mavi tabela bandı
  const beton = new THREE.Color('#e4dfd3'), acik = new THREE.Color('#f3efe7'), bant = new THREE.Color('#e6e1d6'), cam = new THREE.Color('#2b3b49'), bordur = new THREE.Color('#b9b2a2'), sari = new THREE.Color('#e0a22b');
  const tugla = new THREE.Color('#a4472f'), kiremit = new THREE.Color('#a8553c'), mavi = new THREE.Color(TABELA_MAVI), direkR = new THREE.Color('#d6d6d2');
  const uO = (K.u0 + K.u1) / 2, uY = (K.u1 - K.u0) / 2, vO = (K.v0 + K.v1) / 2, vY = (K.v1 - K.v0) / 2;
  const kutu = (u: number, v: number, yv: number, yu: number, y0: number, y1: number, r: THREE.Color, ust?: THREE.Color) => {
    const [x, z] = nizamiyeNokta(u, v);
    y.kutu(x, z, yv, yu, y0, y1, nizamiyeYon, r, ust);
  };
  const H = YUK;
  if (kodlaKur) {
  // fotoğraftaki gibi: tek parça basık kırma kiremit çatı, geniş saçak, saçak altında beyaz kiriş ve payandalar
  kutu(uO, vO, vY + 0.6, uY + 0.6, H - 0.5, H, acik);
  catiEkle(C, y, dikdortgen(K.u0 - 0.6, K.u1 + 0.6, K.v0 - 0.6, K.v1 + 0.6), H, { bicim: 'kirma', egim: 13, sacak: 1.6, tavan: 2.6, renk: '#c2603b' }, 0.28);
  for (let v = K.v0 - 0.2; v <= K.v1 + 0.21; v += 1.55) for (const u of [K.u0 - 1.35, K.u1 + 1.35]) kutu(u, v, 0.09, 0.8, H - 0.34, H - 0.02, acik);
  // orta açıklıkta mavi tabela bandı (iki yüzde)
  kutu(K.u0 + 0.35, 0, TABELA_V, 0.18, H - 1.85, H - 0.5, mavi);
  kutu(K.u1 - 0.35, 0, TABELA_V, 0.18, H - 1.85, H - 0.5, mavi);
  // yan kanatlar: camlı zemin kat, üstünde tuğla panel
  for (const [va, vb] of [[K.v0 + 0.4, -(SERIT_V + 4.6)], [SERIT_V + 4.6, K.v1 - 0.4]]) {
    const p = dikdortgen(K.u0 + 0.9, K.u1 - 0.9, va, vb), cx = (p[0][0] + p[2][0]) / 2, cz = (p[0][1] + p[2][1]) / 2;
    for (let i = 0; i < 4; i++) {
      const pa = p[i], pb = p[(i + 1) % 4], mx = (pa[0] + pb[0]) / 2 - cx, mz = (pa[1] + pb[1]) / 2 - cz, u = Math.hypot(mx, mz) || 1;
      yuzYaz(Kur, pa, pb, [mx / u, mz / u], 0, ['cam', 'tugla'], 3.0, ak, rnd);
    }
    kutu(uO, (va + vb) / 2, (vb - va) / 2 + 0.1, uY - 0.8, 3.12, 3.45, acik);
    kutu(uO, (va + vb) / 2, (vb - va) / 2 + 0.1, uY - 0.8, -0.6, 0.32, acik);
    if (!carpismaKuruldu) carpisma.ekleCokgen(p, H);
  }
  // kolonlar
  const kolonV = [K.v0 + 0.9, -(SERIT_V + 4.1), SERIT_V + 4.1, K.v1 - 0.9];
  const kolonlar: Nokta[] = [];
  for (const v of kolonV) for (const u of [K.u0 + 0.6, K.u1 - 0.6]) { kutu(u, v, 0.42, 0.42, -0.6, H - 0.5, acik); kolonlar.push(nizamiyeNokta(u, v)); }
  // orta ada + kulübe
  kutu(uO, 0, 0.85, uY - 0.4, 0, 0.24, bordur);
  kutu(uO + 0.6, 0, 0.75, 1.5, 0.24, 2.9, acik, beton);
  kutu(uO + 0.6, 0, 0.78, 1.53, 1.25, 2.2, cam);
  kutu(uO + 0.6, 0, 0.77, 1.52, 0.24, 1.2, tugla);
  kutu(uO + 0.6, 0, 0.95, 1.7, 2.9, 3.05, bant);
  for (const sg of [-1, 1]) kutu(uO, sg * (SERIT_V + 4.1), 0.5, uY - 0.4, 0, 0.2, bordur);
  // giriş yolunun sağında bayrak direkleri
  for (let i = 0; i < DIREK_N; i++) {
    kutu(DIREK_U - i * 3.2, DIREK_V, 0.07, 0.07, 0, 9.2, direkR);
    if (!carpismaKuruldu) { const [dx, dz] = nizamiyeNokta(DIREK_U - i * 3.2, DIREK_V); carpisma.ekleDaire(dx, dz, 0.25); }
  }
  // bariyer direkleri
  for (const s of [-1, 1]) kutu(K.u0 + 1.4, s * 1.0, 0.2, 0.2, 0.24, 1.25, sari);
  if (!carpismaKuruldu) {
    carpismaKuruldu = true;
    carpisma.ekleCokgen(dikdortgen(K.u0 + 0.4, K.u1 - 0.4, -0.85, 0.85), 3);
    for (const [x, z] of kolonlar) carpisma.ekleDaire(x, z, 0.62);
  }
  }
  // diğer kapılar: iki direk + açık kanatlar
  const direk = new THREE.Color('#6f6a62'), kanat = new THREE.Color('#3f4a45');
  for (const g of kapilar) {
    if (g.no === nizamiye.no) continue;
    const aci = Math.atan2(g.ic[0], g.ic[1]);
    for (const s of [-1, 1]) {
      const px = g.x + g.ic[1] * s * 4.3, pz = g.z - g.ic[0] * s * 4.3;
      const gy = yuk(g.x, g.z) - NY;
      y.kutu(px, pz, 0.3, 0.3, gy - 1.5, gy + 2.7, aci, direk);
      y.kutu(px + g.ic[0] * 1.7 + g.ic[1] * s * 0.5, pz + g.ic[1] * 1.7 - g.ic[0] * s * 0.5, 0.06, 1.75, gy + 0.25, gy + 2.1, aci + s * 0.28, kanat);
      carpisma.ekleDaire(px, pz, 0.45);
    }
  }
  return { govde: y.bitir(), duvar: D.bitir(), cati: C.bitir() };
}

function Kol({ yan }: { yan: 1 | -1 }) {
  const kol = useRef<THREE.Group>(null);
  const [px, pz] = nizamiyeNokta(K.u0 + 1.4, yan * 1.0);
  const aci = useRef(0);
  useFrame((_, dt) => {
    const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
    const yakin = Math.hypot(o.x - nizamiye.x, o.z - nizamiye.z) < 17;
    const hedef = yakin ? 1.38 : 0;
    aci.current += (hedef - aci.current) * Math.min(1, dt * 3.2);
    if (kol.current) kol.current.rotation.z = yan * aci.current;
  });
  const uz = SERIT_V + 3.2, N = 6;
  return (
    <group position={[px, 1.12, pz]} rotation={[0, nizamiyeYon, 0]}>
      <group ref={kol}>
        {Array.from({ length: N }, (_, i) => (
          <mesh key={i} position={[yan * ((i + 0.5) * (uz / N)), 0, 0]} castShadow>
            <boxGeometry args={[uz / N, 0.16, 0.1]} />
            <meshLambertMaterial color={i % 2 ? '#f1ece0' : '#cf3d2a'} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Model yüklenemezse oyunu bozmadan kodla kurulan kapıya döner */
class HataSiniri extends Component<{ children: ReactNode; hata: () => void }, { hata: boolean }> {
  state = { hata: false };
  static getDerivedStateFromError() { return { hata: true }; }
  componentDidCatch() { this.props.hata(); }
  render() { return this.state.hata ? null : this.props.children; }
}

function NizamiyeModeli({ url }: { url: string }) {
  const gltf = useGLTF(url);
  const nesne = useMemo(() => {
    const s = gltf.scene.clone(true);
    s.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    const kutu = new THREE.Box3().setFromObject(s);
    const boyut = kutu.getSize(new THREE.Vector3()), merkez = kutu.getCenter(new THREE.Vector3());
    s.position.set(-merkez.x, -kutu.min.y, -merkez.z); // ortala, zemine oturt
    const sar = new THREE.Group();
    sar.add(s);
    sar.scale.setScalar(12 / Math.max(boyut.x, boyut.z, 0.001)); // yaklaşık 12 m genişlik
    if (boyut.z > boyut.x) sar.rotation.y = Math.PI / 2; // geniş kenar yola dik
    return sar;
  }, [gltf]);
  const [x, z] = nizamiyeNokta((K.u0 + K.u1) / 2, 0);
  return (
    <group position={[x, 0, z]} rotation={[0, nizamiyeYon, 0]}>
      <primitive object={nesne} />
    </group>
  );
}

export function Nizamiye() {
  const [glbHata, setGlbHata] = useState(false);
  const model = GLB && !glbHata ? GLB : undefined;
  const geo = useMemo(() => yapi(!model), [model]);
  const tabela = useMemo(() => yaziDokusu('I Ş I K   Ü N İ V E R S İ T E S İ', { renk: '#ffffff' }), []);
  const gece = useArayuz((st) => st.gece);
  const mat = useMemo(() => { const at = cepheAtlasi(); return { duvar: new THREE.MeshLambertMaterial({ map: at.gunduz, vertexColors: true, emissiveMap: at.gece, emissive: new THREE.Color('#000') }), cati: new THREE.MeshLambertMaterial({ map: kiremitDokusu(), vertexColors: true }) }; }, []);
  mat.duvar.emissive.set(gece ? '#ffd9a0' : '#000000'); mat.duvar.emissiveIntensity = gece ? 1.6 : 0;
  const vO = (K.v0 + K.v1) / 2;
  const [ox, oz] = nizamiyeNokta(K.u0 + 0.15, 0);
  const [ax, az] = nizamiyeNokta(K.u1 - 0.15, 0);
  const yaziYuk = 0.92, tabelaY = YUK - 1.175, yaziGen = Math.min(yaziYuk * tabela.oran, TABELA_V * 2 - 1);
  const ic = [Math.sin(nizamiyeYon), Math.cos(nizamiyeYon)];
  const bayrak = useMemo(bayrakDokusu, []);
  const [bx, bz] = nizamiyeNokta(DIREK_U + 1.32, DIREK_V);
  void vO;
  return (
    <group position={[0, NY, 0]}>
      <mesh geometry={geo.govde} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={geo.duvar} material={mat.duvar} castShadow receiveShadow />
      <mesh geometry={geo.cati} material={mat.cati} castShadow receiveShadow />
      {model && <HataSiniri hata={() => setGlbHata(true)}><Suspense fallback={null}><NizamiyeModeli url={model} /></Suspense></HataSiniri>}
      {!model && <>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i}>
          <mesh position={[ox - ic[0] * i * 0.016, tabelaY, oz - ic[1] * i * 0.016]} rotation={[0, nizamiyeYon + Math.PI, 0]}>
            <planeGeometry args={[yaziGen, yaziGen / tabela.oran]} />
            <meshBasicMaterial map={tabela.doku} transparent alphaTest={0.5} color={i === 4 ? '#ffffff' : '#aeb9c8'} toneMapped={false} />
          </mesh>
          <mesh position={[ax + ic[0] * i * 0.016, tabelaY, az + ic[1] * i * 0.016]} rotation={[0, nizamiyeYon, 0]}>
            <planeGeometry args={[yaziGen, yaziGen / tabela.oran]} />
            <meshBasicMaterial map={tabela.doku} transparent alphaTest={0.5} color={i === 4 ? '#ffffff' : '#aeb9c8'} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <Kol yan={1} />
      <Kol yan={-1} />
      </>}
      <group position={[bx, 7.9, bz]} rotation={[0, nizamiyeYon, 0]}>
        <mesh rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[2.5, 1.667]} />
          <meshBasicMaterial map={bayrak} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
