// Durağan dünya: zemin, deniz, alanlar, yollar, binalar, etiketler
import { useMemo } from 'react';
import * as THREE from 'three';
import { binalar, duvarlar } from '../veri';
import { sundurmaGeometrisi, Yapici } from './geometri';
import { Binalar } from './Binalar';
import { araziGeometrisi, denizGeometrisi, duzAlanGeometrisi, istinatGeometrisi, kaplamaDokulari, meydanGeometrisi, yolGeometrisi, zeminDokusu } from './araziGeo';
import { yerY } from '../arazi';
import { carpisma } from '../oyun/carpisma';
import { Koridorlar } from './Koridor';

function Zemin({ doku, detay }: { doku: THREE.Texture; detay: THREE.Texture }) {
  const g = useMemo(() => ({ ...araziGeometrisi(), deniz: denizGeometrisi() }), []);
  // yakından düz renk görünmesin: zemin dokusu, dünya koordinatında döşenen ince bir ayrıntı dokusuyla çarpılır
  const mat = useMemo(() => {
    const m = new THREE.MeshLambertMaterial({ map: doku });
    m.onBeforeCompile = (s) => {
      s.uniforms.detay = { value: detay };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDetay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDetay = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D detay;\nvarying vec2 vDetay;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 0.62 + 0.5 * texture2D(detay, vDetay * 0.31).r + 0.26 * texture2D(detay, vDetay * 0.037).r;');
    };
    return m;
  }, [doku, detay]);
  return (
    <>
      {g.ic.map((p, i) => <mesh key={i} geometry={p} material={mat} receiveShadow />)}
      <mesh geometry={g.dis}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.deniz}>
        <meshLambertMaterial color="#3a86bd" fog={false} />
      </mesh>
    </>
  );
}

export function Dunya() {
  const g = useMemo(() => {
    const sundurma = sundurmaGeometrisi(binalar.filter((b) => b.tur === 'sundurma'));
    const yol = yolGeometrisi();
    const alan = duzAlanGeometrisi();
    const istinat = istinatGeometrisi();
    for (const c of istinat.cokgenler) carpisma.ekleCokgen(c.poly, c.ust);
    // OSM'deki alçak duvarlar: araziyi izleyen parapet
    const dv = new Yapici();
    const tas = new THREE.Color('#9b8f7c');
    for (const d of duvarlar) for (let i = 0; i < d.pts.length - 1; i++) {
      const [ax, az] = d.pts[i], [bx, bz] = d.pts[i + 1];
      const adet = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
      for (let k = 0; k < adet; k++) {
        const x0 = ax + ((bx - ax) * k) / adet, z0 = az + ((bz - az) * k) / adet, x1 = ax + ((bx - ax) * (k + 1)) / adet, z1 = az + ((bz - az) * (k + 1)) / adet;
        const h = Math.max(yerY(x0, z0), yerY(x1, z1));
        dv.kutu((x0 + x1) / 2, (z0 + z1) / 2, 0.22, Math.hypot(x1 - x0, z1 - z0) / 2 + 0.05, Math.min(yerY(x0, z0), yerY(x1, z1)) - 0.6, h + 0.75, Math.atan2(x1 - x0, z1 - z0), tas);
      }
    }
    const kaplama = kaplamaDokulari();
    return { sundurma, yol, alan, istinat, duvar: dv.bitir(), kaplama, zemin: zeminDokusu(4096), meydanTugla: meydanGeometrisi('tugla'), meydanTas: meydanGeometrisi('tas') };
  }, []);
  return (
    <group>
      <Zemin doku={g.zemin} detay={g.kaplama.cim} />
      <mesh geometry={g.alan} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.meydanTugla} receiveShadow>
        <meshLambertMaterial map={g.kaplama.tuglaDuz} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh geometry={g.meydanTas} receiveShadow>
        <meshLambertMaterial map={g.kaplama.tas} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh geometry={g.yol.asfalt} receiveShadow>
        <meshLambertMaterial vertexColors polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={g.yol.parke} receiveShadow>
        <meshLambertMaterial map={g.kaplama.parke} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh geometry={g.yol.yaya} receiveShadow>
        <meshLambertMaterial map={g.kaplama.tugla} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </mesh>
      <mesh geometry={g.yol.yayaBeton} receiveShadow>
        <meshLambertMaterial map={g.kaplama.beton} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </mesh>
      <mesh geometry={g.yol.bordur} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.yol.basamak} receiveShadow castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.istinat.on} receiveShadow castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={g.istinat.ust} receiveShadow>
        <meshLambertMaterial map={g.zemin} />
      </mesh>
      <mesh geometry={g.duvar} receiveShadow castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <Binalar />
      <mesh geometry={g.sundurma} castShadow receiveShadow>
        <meshLambertMaterial vertexColors side={THREE.DoubleSide} />
      </mesh>
      <Koridorlar />
    </group>
  );
}
