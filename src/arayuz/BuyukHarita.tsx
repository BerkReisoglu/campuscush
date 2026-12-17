// M: büyük harita (kuzey yukarı), bina adları, oyuncu, araba, hedef
import { useEffect, useRef } from 'react';
import { oyun } from '../durum';
import { binalar, SINIR } from '../veri';
import { haritaTuvali, haritaEtiketleri } from './haritaCiz';

const GORUNEN = 430; // merkezden ± metre
export function BuyukHarita() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const B = Math.min(window.innerHeight - 150, window.innerWidth - 80, 980);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = B * dpr; c.style.width = c.style.height = B + 'px';
    const g = c.getContext('2d')!;
    const harita = haritaTuvali();
    const pm = B / (GORUNEN * 2);
    const P = (x: number, z: number): [number, number] => [(x + GORUNEN) * pm, (z + GORUNEN) * pm];
    let id = 0;
    const ciz = () => {
      id = requestAnimationFrame(ciz);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const k = harita.width / (SINIR * 2);
      g.drawImage(harita, (SINIR - GORUNEN) * k, (SINIR - GORUNEN) * k, GORUNEN * 2 * k, GORUNEN * 2 * k, 0, 0, B, B);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      for (const e of haritaEtiketleri) {
        const [x, y] = P(e.x, e.z);
        g.font = `${e.buyuk ? 800 : 700} ${e.buyuk ? 20 : 13}px "Barlow Condensed", sans-serif`;
        g.strokeStyle = '#1d1a16'; g.lineWidth = 3.5; g.strokeText(e.uzun, x, y);
        g.fillStyle = '#f7f0e1'; g.fillText(e.uzun, x, y);
      }
      const nabiz = 1 + Math.sin(performance.now() / 200) * 0.2;
      if (oyun.hedef) { const [x, y] = P(oyun.hedef.x, oyun.hedef.z); g.fillStyle = '#ffcc33'; g.strokeStyle = '#1d1a16'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 10 * nabiz, 0, Math.PI * 2); g.fill(); g.stroke(); }
      { const [x, y] = P(oyun.araba.x, oyun.araba.z); g.fillStyle = '#6fc3ff'; g.strokeStyle = '#10202c'; g.lineWidth = 2; g.beginPath(); g.rect(x - 6, y - 6, 12, 12); g.fill(); g.stroke(); }
      const o = oyun.arabada ? oyun.araba : oyun.oyuncu;
      const [x, y] = P(o.x, o.z);
      g.save(); g.translate(x, y); g.rotate(Math.PI - o.yon);
      g.fillStyle = '#fff'; g.strokeStyle = '#1d1a16'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fill(); g.stroke();
      g.restore();
    };
    ciz();
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className="buyuk-harita">
      <div className="bh-baslik">KAMPÜS HARİTASI <span>M: kapat</span></div>
      <canvas ref={ref} />
      <div className="bh-lejant"><i className="l-oyuncu" /> sen <i className="l-araba" /> araba <i className="l-hedef" /> hedef · © OpenStreetMap katkıda bulunanlar</div>
    </div>
  );
}
