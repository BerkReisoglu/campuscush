// Kaldırımlarda yürüyen öğrenciler. Araba yaklaşınca kenara zıplarlar; kimse zarar görmez.
// Konuşan öğrenciler src/icerik/kisiler.ts dosyasından gelir: oyuncu yanlarına gelince durur ve bir cümle söylerler.
import { Suspense, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { oyun, useArayuz } from '../durum';
import { binadanUzak, hedefLMF, yollar } from '../veri';
import { yuk } from '../arazi';
import { Karakter, karakterYolu, type KarakterDurum } from './Karakter';
import { hopSesi } from './ses';
import { kisiler } from '../icerik/kisiler';

const MODELLER = ['female-a', 'male-b', 'female-c', 'male-d', 'female-e', 'male-f', 'female-b', 'male-c', 'female-d', 'male-e'];
new Set([...MODELLER, ...kisiler.map((k) => k.model)]).forEach((m) => useGLTF.preload(karakterYolu(m)));
const KONUSMA_YAKIN = 3.5;

interface Yaya { model: string; ad?: string; soz?: string; konusuyor: boolean; pts: number[][]; uzunluklar: number[]; toplam: number; s: number; yon: 1 | -1; hiz: number; d: KarakterDurum; kx: number; kz: number; hopT: number; hx: number; hz: number; bekle: number }

function yollariSec(): number[][][] {
  const adaylar: { pts: number[][]; uz: number; m: number }[] = [];
  for (const y of yollar) {
    if (y.tur !== 'kaldirim') continue;
    let uz = 0, temiz = true;
    for (let i = 0; i < y.pts.length - 1 && temiz; i++) {
      const [ax, az] = y.pts[i], [bx, bz] = y.pts[i + 1];
      const l = Math.hypot(bx - ax, bz - az);
      uz += l;
      for (let t = 0; t <= l; t += 3) if (!binadanUzak(ax + ((bx - ax) * t) / l, az + ((bz - az) * t) / l, 1.2)) { temiz = false; break; }
    }
    if (!temiz || uz < 40) continue;
    const orta = y.pts[Math.floor(y.pts.length / 2)];
    adaylar.push({ pts: y.pts, uz, m: Math.hypot(orta[0] - hedefLMF[0], orta[1] - hedefLMF[1]) });
  }
  adaylar.sort((a, b) => a.m - b.m);
  const secilen: typeof adaylar = [];
  for (const a of adaylar) {
    if (secilen.every((s) => Math.hypot(s.pts[0][0] - a.pts[0][0], s.pts[0][1] - a.pts[0][1]) > 28)) secilen.push(a);
    if (secilen.length === MODELLER.length) break;
  }
  return secilen.map((s) => s.pts);
}

export function Yayalar() {
  const faz = useArayuz((s) => s.faz);
  const yayalar = useMemo<Yaya[]>(() => {
    let tohum = 99;
    const r = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
    const yap = (pts: number[][], model: string, kisi?: { ad: string; soz: string }): Yaya => {
      if (pts.length === 1) pts = [pts[0], pts[0]];
      const uzunluklar = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
      const toplam = uzunluklar.reduce((a, b) => a + b, 0);
      return {
        model, ad: kisi?.ad, soz: kisi?.soz, konusuyor: false,
        pts, uzunluklar, toplam, s: kisi ? 0 : r() * toplam, yon: r() < 0.5 ? 1 : -1, hiz: 1.5 + r() * 0.7,
        d: { x: pts[0][0], y: 0, z: pts[0][1], yon: 0, anim: 'walk', gorunur: true, animHiz: 1 },
        kx: 0, kz: 0, hopT: 0, hx: 0, hz: 0, bekle: 0,
      };
    };
    return [
      ...yollariSec().map((pts, i) => yap(pts, MODELLER[i % MODELLER.length])),
      ...kisiler.map((k) => yap(k.yol.map((p) => [p[0], p[1]]), k.model, k)),
    ];
  }, []);

  (oyun as unknown as { yayalar: KarakterDurum[] }).yayalar = yayalar.map((y) => y.d); // test için

  useFrame((_, dtHam) => {
    const dt = Math.min(dtHam, 0.05);
    const odak = oyun.arabada ? oyun.araba : oyun.oyuncu;
    const a = oyun.araba;
    for (const y of yayalar) {
      const d = y.d;
      const uzak = Math.hypot(d.x - odak.x, d.z - odak.z);
      d.gorunur = uzak < 190 || useArayuz.getState().faz !== 'oyun';
      if (uzak > 260) continue;
      // konuşan öğrenci: oyuncu yürüyerek yanına gelince durur, oyuncuya döner, sözünü söyler
      if (y.soz) {
        const ou = Math.hypot(d.x - oyun.oyuncu.x, d.z - oyun.oyuncu.z);
        const yakin = !oyun.arabada && useArayuz.getState().faz === 'oyun' && ou < (y.konusuyor ? KONUSMA_YAKIN + 1.5 : KONUSMA_YAKIN);
        if (yakin !== y.konusuyor) {
          y.konusuyor = yakin;
          const A = useArayuz.getState();
          if (yakin) A.ayarla({ konusma: { ad: y.ad ?? '', soz: y.soz } });
          else if (A.konusma?.soz === y.soz) A.ayarla({ konusma: null });
        }
      }
      const duruyor = y.toplam < 0.5 || y.konusuyor;
      // yol üzerindeki konum
      if (y.hopT <= 0 && y.bekle <= 0 && !duruyor) {
        y.s += y.hiz * y.yon * dt;
        if (y.s >= y.toplam) { y.s = y.toplam; y.yon = -1; } else if (y.s <= 0) { y.s = 0; y.yon = 1; }
      }
      let kalan = y.s, i = 0;
      while (i < y.uzunluklar.length - 1 && kalan > y.uzunluklar[i]) { kalan -= y.uzunluklar[i]; i++; }
      const [ax, az] = y.pts[i], [bx, bz] = y.pts[i + 1], l = y.uzunluklar[i] || 1;
      const px = ax + ((bx - ax) * kalan) / l, pz = az + ((bz - az) * kalan) / l;
      const hedefYon = Math.atan2((bx - ax) * y.yon, (bz - az) * y.yon);
      // araba yaklaşıyorsa kenara zıpla
      const adx = d.x - a.x, adz = d.z - a.z, au = Math.hypot(adx, adz);
      if (y.hopT <= 0 && oyun.arabada && au < 2.6 + Math.abs(a.hiz) * 0.42 && (Math.abs(a.hiz) > 1.2 || au < 2.4)) {
        const s = Math.sin(a.yon), c = Math.cos(a.yon);
        const yan = adx * c - adz * s >= 0 ? 1 : -1; // arabanın hangi yanında
        y.hx = c * yan * 3.2; y.hz = -s * yan * 3.2;
        y.hopT = 0.55; y.bekle = 1.6;
        hopSesi();
      }
      if (y.hopT > 0) {
        const once = y.hopT;
        y.hopT = Math.max(0, y.hopT - dt);
        const pay = (once - y.hopT) / 0.55;
        y.kx += y.hx * pay; y.kz += y.hz * pay;
        d.y = Math.sin((1 - y.hopT / 0.55) * Math.PI) * 1.1;
        d.anim = 'jump';
      } else {
        d.y = 0;
        if (y.bekle > 0) { y.bekle -= dt; d.anim = 'idle'; d.yon += Math.atan2(Math.sin(Math.atan2(-adx, -adz) - d.yon), Math.cos(Math.atan2(-adx, -adz) - d.yon)) * Math.min(1, dt * 6); }
        else if (duruyor) {
          d.anim = 'idle';
          if (y.konusuyor) { const ox = oyun.oyuncu.x - d.x, oz = oyun.oyuncu.z - d.z; d.yon += Math.atan2(Math.sin(Math.atan2(ox, oz) - d.yon), Math.cos(Math.atan2(ox, oz) - d.yon)) * Math.min(1, dt * 6); }
        } else {
          d.anim = 'walk';
          const geri = Math.min(1, dt * 0.9);
          y.kx -= y.kx * geri; y.kz -= y.kz * geri;
          d.yon += Math.atan2(Math.sin(hedefYon - d.yon), Math.cos(hedefYon - d.yon)) * Math.min(1, dt * 7);
        }
      }
      d.x = px + y.kx; d.z = pz + y.kz;
      d.zy = yuk(d.x, d.z);
      d.animHiz = y.hiz / 1.5;
    }
  });

  if (faz === 'baslik') return null;
  return (
    <Suspense fallback={null}>
      {yayalar.map((y, i) => <Karakter key={i} model={y.model} durum={y.d} olcek={2.2 + (i % 3) * 0.08} />)}
    </Suspense>
  );
}
