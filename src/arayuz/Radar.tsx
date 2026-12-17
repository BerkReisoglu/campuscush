// Yuvarlak radar: kamera yönü yukarı; oyuncu oku, hedef, araba, kuzey işareti
import { useEffect, useRef } from 'react';
import { oyun } from '../durum';
import { SINIR } from '../veri';
import { HARITA_OLCEK, haritaEtiketleri, haritaTuvali } from './haritaCiz';

const CAP = 232;
export function Radar() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = CAP * dpr;
    const g = c.getContext('2d')!;
    const harita = haritaTuvali();
    let id = 0, kare = 0;
    const R = CAP / 2;
    const ciz = () => {
      id = requestAnimationFrame(ciz);
      if (kare++ % 2) return; // 30 kare/sn yeter
      const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
      const yaw = oyun.kamera.yaw, aci = yaw + Math.PI;
      const pm = oyun.arabada ? 0.62 : 0.95; // radar pikseli / metre
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, CAP, CAP);
      g.save();
      g.beginPath(); g.arc(R, R, R - 5, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#2f3d30'; g.fillRect(0, 0, CAP, CAP);
      g.translate(R, R); g.rotate(aci); g.scale(pm / HARITA_OLCEK, pm / HARITA_OLCEK);
      g.translate(-(o.x + SINIR) * HARITA_OLCEK, -(o.z + SINIR) * HARITA_OLCEK);
      g.drawImage(harita, 0, 0);
      g.restore();
      const don = (x: number, z: number): [number, number, boolean] => {
        const dx = (x - o.x) * pm, dz = (z - o.z) * pm;
        let px = dx * Math.cos(aci) - dz * Math.sin(aci), pz = dx * Math.sin(aci) + dz * Math.cos(aci);
        const u = Math.hypot(px, pz), maks = R - 15;
        const dis = u > maks;
        if (dis) { px *= maks / u; pz *= maks / u; }
        return [R + px, R + pz, dis];
      };
      // bina adları: harita döner, yazılar dik kalır
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const e of haritaEtiketleri) {
        if (!e.kisa) continue;
        const dx = (e.x - o.x) * pm, dz = (e.z - o.z) * pm;
        if (Math.hypot(dx, dz) > R - 26) continue;
        const px = R + dx * Math.cos(aci) - dz * Math.sin(aci), pz = R + dx * Math.sin(aci) + dz * Math.cos(aci);
        g.font = `${e.buyuk ? 800 : 700} ${e.buyuk ? 13 : 10.5}px "Barlow Condensed", sans-serif`;
        g.strokeStyle = 'rgba(20,18,15,0.85)'; g.lineWidth = 3; g.strokeText(e.kisa, px, pz);
        g.fillStyle = '#f7f0e1'; g.fillText(e.kisa, px, pz);
      }
      if (!oyun.arabada) {
        const [ax, az, dis] = don(oyun.araba.x, oyun.araba.z);
        if (!dis) { g.fillStyle = '#6fc3ff'; g.strokeStyle = '#10202c'; g.lineWidth = 1.5; g.beginPath(); g.rect(ax - 4, az - 4, 8, 8); g.fill(); g.stroke(); }
      }
      if (oyun.hedef) {
        const [hx, hz, dis] = don(oyun.hedef.x, oyun.hedef.z);
        const nabiz = 1 + Math.sin(performance.now() / 180) * 0.18;
        g.fillStyle = '#ffcc33'; g.strokeStyle = '#1d1a16'; g.lineWidth = 2;
        g.beginPath(); g.arc(hx, hz, (dis ? 6 : 8) * nabiz, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      // kuzey
      const kx = R + Math.sin(aci) * (R - 15), kz = R - Math.cos(aci) * (R - 15);
      g.fillStyle = '#1d1a16'; g.beginPath(); g.arc(kx, kz, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f7f0e1'; g.font = '700 13px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', kx, kz + 1);
      // oyuncu oku
      g.save();
      g.translate(R, R); g.rotate(-(o.yon - yaw));
      g.fillStyle = '#ffffff'; g.strokeStyle = '#1d1a16'; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4.5); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke();
      g.restore();
      // çerçeve
      g.strokeStyle = '#1d1a16'; g.lineWidth = 6; g.beginPath(); g.arc(R, R, R - 4, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#f7f0e1'; g.lineWidth = 2; g.beginPath(); g.arc(R, R, R - 4, 0, Math.PI * 2); g.stroke();
    };
    ciz();
    return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={ref} className="radar" style={{ width: CAP, height: CAP }} />;
}
