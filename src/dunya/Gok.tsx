// Gökyüzü, sis ve ışık (ikindi güneşi / gece)
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { yerY } from '../arazi';
import { GRAFIK, oyun, useArayuz } from '../durum';

const GUNDUZ = {
  ufuk: '#f2d2a2', tepe: '#5b98cf', gunes: '#ffd9a6', yon: new THREE.Vector3(-0.74, 0.44, 0.38).normalize(),
  isik: '#ffe0b4', isikGuc: 2.7, gokIsik: '#c4dcf2', yerIsik: '#8d7b55', ortamGuc: 1.25,
};
const GECE = {
  ufuk: '#22314f', tepe: '#060914', gunes: '#9fb6e6', yon: new THREE.Vector3(0.5, 0.62, -0.42).normalize(),
  isik: '#9db3e6', isikGuc: 0.85, gokIsik: '#5568a0', yerIsik: '#232838', ortamGuc: 0.95,
};

export function Gok() {
  const gece = useArayuz((s) => s.gece);
  const faz = useArayuz((s) => s.faz);
  const grafik = useArayuz((s) => s.grafik);
  const { scene, camera } = useThree();
  const a = gece ? GECE : GUNDUZ;
  const isik = useRef<THREE.DirectionalLight>(null);
  const kubbe = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { ufuk: { value: new THREE.Color() }, tepe: { value: new THREE.Color() }, gunes: { value: new THREE.Color() }, gunesYon: { value: new THREE.Vector3() }, yildiz: { value: 0 } },
        vertexShader: 'varying vec3 vYon; void main(){ vYon = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform vec3 ufuk; uniform vec3 tepe; uniform vec3 gunes; uniform vec3 gunesYon; uniform float yildiz; varying vec3 vYon;
          float karma(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          void main(){
            vec3 d = normalize(vYon);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 c = mix(ufuk, tepe, pow(h, 0.38));
            float g = max(dot(d, gunesYon), 0.0);
            c += gunes * (pow(g, 6.0) * 0.28 + pow(g, 60.0) * 0.35 + smoothstep(0.9993, 0.9996, g) * 1.2);
            if (yildiz > 0.0) { vec3 q = floor(d * 240.0); float s = step(0.9965, karma(q)) * smoothstep(0.05, 0.4, d.y); c += vec3(s) * yildiz; }
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => {
    mat.uniforms.ufuk.value.set(a.ufuk); mat.uniforms.tepe.value.set(a.tepe); mat.uniforms.gunes.value.set(a.gunes);
    mat.uniforms.gunesYon.value.copy(a.yon); mat.uniforms.yildiz.value = gece ? 0.9 : 0;
    scene.fog = new THREE.Fog(a.ufuk, gece ? 40 : 70, gece ? 1500 : 2300);
    scene.background = new THREE.Color(a.ufuk);
  }, [a, gece, mat, scene]);

  // gölge alanı: başlıkta bütün kampüs, oyunda oyuncunun çevresi
  useEffect(() => {
    const l = isik.current;
    if (!l) return;
    const yari = faz === 'oyun' ? 85 : 440;
    const c = l.shadow.camera;
    c.left = -yari; c.right = yari; c.top = yari; c.bottom = -yari; c.near = 10; c.far = 900;
    c.updateProjectionMatrix();
    l.shadow.mapSize.set(GRAFIK[grafik].golge, GRAFIK[grafik].golge);
    l.shadow.map?.dispose();
    (l.shadow as unknown as { map: null }).map = null;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = faz === 'oyun' ? 0.06 : 0.5;
  }, [faz, grafik]);

  const golgeSayac = useRef(0);
  useFrame(({ gl }) => {
    kubbe.current?.position.copy(camera.position);
    const l = isik.current;
    if (!l) return;
    const faz = useArayuz.getState().faz;
    // başlıkta ve giriş uçuşunda gölge bütün kampüsü kaplar ve sahne durağandır: haritayı her karede değil 20 karede bir yenile
    if (faz === 'oyun') gl.shadowMap.autoUpdate = true;
    else { gl.shadowMap.autoUpdate = false; if (golgeSayac.current++ % 20 === 0) gl.shadowMap.needsUpdate = true; }
    let fx = 0, fz = 20, fy = 38;
    if (faz === 'oyun') {
      const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
      fx = Math.round(o.x / 4) * 4; fz = Math.round(o.z / 4) * 4; fy = Math.round(yerY(fx, fz));
    }
    l.target.position.set(fx, fy, fz);
    l.position.set(fx + a.yon.x * 420, fy + a.yon.y * 420, fz + a.yon.z * 420);
    l.target.updateMatrixWorld();
  });

  return (
    <>
      <mesh ref={kubbe} material={mat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[5200, 24, 12]} />
      </mesh>
      <hemisphereLight args={[a.gokIsik, a.yerIsik, a.ortamGuc]} />
      <directionalLight ref={isik} color={a.isik} intensity={a.isikGuc} castShadow />
    </>
  );
}
