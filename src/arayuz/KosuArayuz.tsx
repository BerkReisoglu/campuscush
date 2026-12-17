// Campus Rush oyun içi arayüzü: skor, mesafe, altın, hız, rekor, duraklatma, oyun sonu ve mobil dokunmatik denetim
import { useEffect, useRef } from 'react';
import { oyun, useArayuz } from '../durum';
import { kosuEylem, kosuSifirla } from '../oyun/KosuMotoru';
import { basaDon } from '../oyun/Denetim';
import { girdiTemizle, fareyiBirak } from '../oyun/girdi';
import { sesBaslat } from '../oyun/ses';

export function KosuArayuz({ fpsGoster }: { fpsGoster: boolean }) {
  const kosuDurum = useArayuz((s) => s.kosuDurum);
  const skor = useArayuz((s) => s.kosuSkor);
  const mesafe = useArayuz((s) => s.kosuMesafe);
  const altin = useArayuz((s) => s.kosuAltin);
  const hiz = useArayuz((s) => s.kosuHiz);
  const enIyi = useArayuz((s) => s.kosuEnIyiSkor);
  const yeniRekor = useArayuz((s) => s.kosuYeniRekor);
  const tur = useArayuz((s) => s.kosuTur);
  const olumNedeni = useArayuz((s) => s.kosuOlumNedeni);
  const ayarla = useArayuz((s) => s.ayarla);

  // Mobil kaydırma (swipe) algılama
  const dokun = useRef<{ x: number; y: number; t: number } | null>(null);
  useEffect(() => {
    const bas = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      dokun.current = { x: t.clientX, y: t.clientY, t: performance.now() };
    };
    const bit = (e: TouchEvent) => {
      const d = dokun.current;
      dokun.current = null;
      if (!d || e.changedTouches.length !== 1) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - d.x;
      const dy = t.clientY - d.y;
      if (Math.hypot(dx, dy) < 26) return;
      if (Math.abs(dx) > Math.abs(dy)) kosuEylem(dx < 0 ? 'sol' : 'sag');
      else kosuEylem(dy < 0 ? 'zipla' : 'egil');
    };
    window.addEventListener('touchstart', bas, { passive: true });
    window.addEventListener('touchend', bit, { passive: true });
    return () => {
      window.removeEventListener('touchstart', bas);
      window.removeEventListener('touchend', bit);
    };
  }, []);

  // Oyun bittiğinde Boşluk / Enter ile hızlı yeniden başlatma
  useEffect(() => {
    if (kosuDurum !== 'bitti') return;
    const tusBas = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        girdiTemizle();
        kosuSifirla(true);
      }
    };
    window.addEventListener('keydown', tusBas);
    return () => window.removeEventListener('keydown', tusBas);
  }, [kosuDurum]);

  const kesfeGec = () => {
    girdiTemizle();
    fareyiBirak();
    sesBaslat();
    basaDon();
    ayarla({ mod: 'kesif', faz: 'oyun', kosuDurum: 'hazir', buyukHarita: false, foto: false, yardim: false });
  };

  const anaMenuyeDon = () => {
    girdiTemizle();
    fareyiBirak();
    ayarla({ faz: 'baslik', kosuDurum: 'hazir', buyukHarita: false, foto: false, yardim: false });
  };

  return (
    <div className="kosu-arayuz">
      {/* Üst sol: Skor, Mesafe, Altın, Rekor */}
      <div className="kosu-ust-sol">
        <div className="kosu-kart kosu-skor-kart">
          <span>SKOR</span>
          <b>{skor.toLocaleString('tr-TR')}</b>
          <small>REKOR {enIyi.toLocaleString('tr-TR')}</small>
        </div>
        <div className="kosu-mini-grup">
          <div className="kosu-mini">
            <span>MESAFE</span>
            <b>{mesafe} <i>m</i></b>
          </div>
          <div className="kosu-mini kosu-mini-altin">
            <span>ALTIN</span>
            <b>{altin}</b>
          </div>
          <div className="kosu-mini">
            <span>TUR</span>
            <b>{tur}</b>
          </div>
        </div>
      </div>

      {/* Üst sağ: Hız ve Duraklat */}
      <div className="kosu-ust-sag">
        <div className="kosu-hiz-kart">
          <span>HIZ</span>
          <b>{hiz}</b>
          <i>km/sa</i>
        </div>
        <button
          className="kosu-duraklat-btn"
          onClick={(e) => { (e.currentTarget as HTMLButtonElement).blur(); ayarla({ kosuDurum: kosuDurum === 'duraklatildi' ? 'kosuyor' : 'duraklatildi' }); }}
          title="Duraklat (Esc)"
        >
          {kosuDurum === 'duraklatildi' ? '▶' : '❚❚'}
        </button>
      </div>

      {fpsGoster && <div className="fps-kose">{Math.round(oyun.fps)} kare/sn</div>}

      {/* Alt tuş ipucu ve mobil butonlar */}
      {kosuDurum === 'kosuyor' && (
        <>
          <div className="kosu-ipucu">
            <kbd>←</kbd><kbd>→</kbd> şerit · <kbd>Boşluk</kbd> zıpla · <kbd>↓</kbd> kay · <kbd>Esc</kbd> duraklat · <kbd>N</kbd> gece/gündüz
          </div>
          <div className="kosu-dokunmatik">
            <button onPointerDown={() => kosuEylem('sol')} aria-label="Sol şerit">◀</button>
            <button onPointerDown={() => kosuEylem('zipla')} aria-label="Zıpla">▲</button>
            <button onPointerDown={() => kosuEylem('egil')} aria-label="Kay">▼</button>
            <button onPointerDown={() => kosuEylem('sag')} aria-label="Sağ şerit">▶</button>
          </div>
        </>
      )}

      {/* Duraklatma ekranı */}
      {kosuDurum === 'duraklatildi' && (
        <div className="kosu-panel-arka">
          <div className="kosu-panel">
            <div className="kosu-panel-ust">CAMPUS RUSH</div>
            <h2>DURAKLATILDI</h2>
            <div className="kosu-ozet">
              <div><span>Skor</span><b>{skor.toLocaleString('tr-TR')}</b></div>
              <div><span>Mesafe</span><b>{mesafe} m</b></div>
              <div><span>Altın</span><b>{altin}</b></div>
            </div>
            <div className="kosu-dugmeler">
              <button className="kosu-btn-ana" onClick={() => ayarla({ kosuDurum: 'kosuyor' })}>Devam Et</button>
              <button onClick={() => { girdiTemizle(); kosuSifirla(true); }}>Yeniden Başla</button>
              <button onClick={kesfeGec}>Kampüs Keşfine Geç</button>
              <button onClick={anaMenuyeDon}>Ana Menü</button>
            </div>
          </div>
        </div>
      )}

      {/* Oyun Sonu ekranı */}
      {kosuDurum === 'bitti' && (
        <div className="kosu-panel-arka">
          <div className="kosu-panel kosu-panel-bitti">
            <div className="kosu-panel-ust">
              {yeniRekor ? '★ YENİ REKOR! ★' : 'KOŞU SONA ERDİ'}
            </div>
            <h2>{yeniRekor ? 'TEBRİKLER!' : 'ÇARPTIN!'}</h2>
            {olumNedeni && <p className="kosu-neden">Engel: <b>{olumNedeni}</b></p>}
            <div className="kosu-ozet">
              <div><span>Skor</span><b>{skor.toLocaleString('tr-TR')}</b></div>
              <div><span>En İyi</span><b>{enIyi.toLocaleString('tr-TR')}</b></div>
              <div><span>Mesafe</span><b>{mesafe} m</b></div>
              <div><span>Altın</span><b>{altin}</b></div>
              <div><span>Tur</span><b>{tur}</b></div>
            </div>
            <div className="kosu-dugmeler">
              <button className="kosu-btn-ana" onClick={() => { girdiTemizle(); kosuSifirla(true); }}>
                Yeniden Oyna <small>(Boşluk)</small>
              </button>
              <button onClick={kesfeGec}>Kampüs Keşfine Geç</button>
              <button onClick={anaMenuyeDon}>Ana Menü</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
