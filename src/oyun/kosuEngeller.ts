// Campus Rush prosedürel engel ve altın üreticisi (motor ve 3B sahne arasında ortak veri)
import { parkurNokta, SERIT_ARALIK, type ParkurNokta } from './parkur';

export type EngelTur = 'koni' | 'bariyer' | 'ust_bariyer' | 'arac' | 'hareketli';
export type AracModel = 'sedan' | 'suv' | 'van' | 'hatchback-sports';

export interface Engel {
  id: number;
  tur: EngelTur;
  dist: number; // başlangıçtan itibaren sürekli mesafe (m)
  serit: -1 | 0 | 1; // taban şerit
  hareketFaz: number; // hareketli bariyer fazı
  hareketHiz: number; // hareketli bariyer frekansı
  hareketGenlik: number; // şerit cinsinden genlik
  aracModel: AracModel;
  yarimGen: number;
  yarimUz: number;
  altY: number;
  ustY: number;
  ad: string;
}

export interface Altin {
  id: number;
  dist: number;
  serit: number; // -1, 0, +1 (veya yumuşak geçiş)
  y: number; // yol yüzeyinden yükseklik (m)
  toplandi: boolean;
}

export const ARAC_MODELLER: AracModel[] = ['sedan', 'suv', 'van', 'hatchback-sports'];

const ENGEL_OZELLIK: Record<EngelTur, { yarimGen: number; yarimUz: number; altY: number; ustY: number; ad: string }> = {
  koni: { yarimGen: 0.42, yarimUz: 0.42, altY: 0, ustY: 0.85, ad: 'Trafik Konisi' },
  bariyer: { yarimGen: 0.78, yarimUz: 0.36, altY: 0, ustY: 1.05, ad: 'Yol Bariyeri' },
  ust_bariyer: { yarimGen: 0.82, yarimUz: 0.36, altY: 1.02, ustY: 2.65, ad: 'İnşaat Bariyeri' },
  arac: { yarimGen: 0.78, yarimUz: 1.95, altY: 0, ustY: 2.0, ad: 'Park Halindeki Araç' },
  hareketli: { yarimGen: 0.70, yarimUz: 0.68, altY: 0, ustY: 1.38, ad: 'Hareketli Bariyer' },
};

class KosuYonetici {
  engeller: Engel[] = [];
  altinlar: Altin[] = [];
  private sonrakiId = 1;
  private sonMesafe = 26;
  private tohum = 1337;
  private tmpNokta: ParkurNokta = { x: 0, z: 0, y: 0, tx: 0, tz: 1, nx: -1, nz: 0, yon: 0, donus: 0 };

  private rnd(): number {
    this.tohum = (this.tohum * 16807) % 2147483647;
    return (this.tohum - 1) / 2147483646;
  }

  private sec<T>(arr: T[]): T {
    return arr[Math.floor(this.rnd() * arr.length)];
  }

  sifirla() {
    this.engeller.length = 0;
    this.altinlar.length = 0;
    this.sonrakiId = 1;
    this.sonMesafe = 24;
    this.tohum = 202604 + Math.floor(Math.random() * 9000);
    // Başlangıç düzlüğünde oyuncuyu karşılayan altın sırası
    for (let d = 10; d <= 22; d += 3) {
      this.altinEkle(d, 0, 0.85);
    }
  }

  private engelEkle(tur: EngelTur, dist: number, serit: -1 | 0 | 1, hareketGenlik = 0) {
    const o = ENGEL_OZELLIK[tur];
    this.engeller.push({
      id: this.sonrakiId++,
      tur,
      dist,
      serit,
      hareketFaz: this.rnd() * Math.PI * 2,
      hareketHiz: 1.6 + this.rnd() * 0.9,
      hareketGenlik,
      aracModel: this.sec(ARAC_MODELLER),
      ...o,
    });
  }

  private altinEkle(dist: number, serit: number, y = 0.85) {
    this.altinlar.push({
      id: this.sonrakiId++,
      dist,
      serit,
      y,
      toplandi: false,
    });
  }

  private altinSerisi(basDist: number, serit: number, adet: number, adim = 2.6, yFn?: (i: number) => number) {
    for (let i = 0; i < adet; i++) {
      this.altinEkle(basDist + i * adim, serit, yFn ? yFn(i) : 0.85);
    }
  }

  /** Oyuncu ilerledikçe pist boyunca sonsuz dalgalar üretir ve arkadakileri siler */
  guncelle(oyuncuMesafe: number, hiz: number) {
    const silSinir = oyuncuMesafe - 22;
    while (this.engeller.length && this.engeller[0].dist < silSinir) this.engeller.shift();
    while (this.altinlar.length && this.altinlar[0].dist < silSinir) this.altinlar.shift();

    const uretSinir = oyuncuMesafe + 165;
    // Zorluk ilerledikçe engeller arası mesafe sıklaşır (en az 15.5m)
    const zorluk = Math.min(1, oyuncuMesafe / 1800);

    while (this.sonMesafe < uretSinir) {
      const d = this.sonMesafe;
      parkurNokta(d, 0, this.tmpNokta);
      const keskinDonus = this.tmpNokta.donus > 0.12;
      const bosluk = (24 - zorluk * 7.5) + Math.min(4, Math.max(0, (hiz - 14) * 0.25));

      if (keskinDonus) {
        // Keskin virajlarda park etmiş büyük araç koyma; yalnızca viraj çizgisini gösteren altın yay ve tek koni
        const iyiSerit = this.sec([-1, 0, 1] as const);
        this.altinSerisi(d, iyiSerit, 5, 2.5);
        if (this.rnd() < 0.55) {
          const kapali = iyiSerit === 0 ? (this.rnd() < 0.5 ? -1 : 1) : 0;
          this.engelEkle('koni', d + 4, kapali as -1 | 0 | 1);
        }
        this.sonMesafe += 18;
        continue;
      }

      const kalip = this.rnd();
      const seritler: (-1 | 0 | 1)[] = [-1, 0, 1];

      if (kalip < 0.18) {
        // Kalıp 1: Zıplanabilir koni/bariyer + üstünden altın yayı, yanda güvenli şerit
        const s = this.sec(seritler);
        const tur: EngelTur = this.rnd() < 0.5 ? 'koni' : 'bariyer';
        this.engelEkle(tur, d, s);
        this.altinEkle(d - 2.6, s, 0.9);
        this.altinEkle(d, s, 1.95);
        this.altinEkle(d + 2.6, s, 0.9);
      } else if (kalip < 0.36) {
        // Kalıp 2: İki şeritte engel, bir şerit tamamen açık + açık şeritte altın çizgisi
        const acik = this.sec(seritler);
        for (const s of seritler) {
          if (s === acik) continue;
          const tur: EngelTur = this.rnd() < 0.45 ? 'arac' : this.rnd() < 0.5 ? 'bariyer' : 'koni';
          this.engelEkle(tur, d, s);
        }
        this.altinSerisi(d - 4, acik, 4, 2.8);
      } else if (kalip < 0.52) {
        // Kalıp 3: Altından kayılan inşaat bariyeri + altında altın ödülü
        const s = this.sec(seritler);
        const cift = zorluk > 0.25 && this.rnd() < 0.5;
        this.engelEkle('ust_bariyer', d, s);
        this.altinSerisi(d - 3.5, s, 4, 2.4, () => 0.55);
        if (cift) {
          const diger = seritler.filter((x) => x !== s)[Math.floor(this.rnd() * 2)];
          this.engelEkle(this.rnd() < 0.5 ? 'koni' : 'arac', d, diger);
        }
      } else if (kalip < 0.68) {
        // Kalıp 4: Park halindeki kampüs aracı (tek veya iki şerit) + açık şeritte altın
        const acik = this.sec(seritler);
        const digerleri = seritler.filter((x) => x !== acik);
        this.engelEkle('arac', d, digerleri[0]);
        if (zorluk > 0.15 && this.rnd() < 0.65) {
          this.engelEkle(this.rnd() < 0.6 ? 'arac' : 'ust_bariyer', d + (this.rnd() < 0.5 ? 0 : 3.5), digerleri[1]);
        }
        this.altinSerisi(d - 3, acik, 4, 2.5);
      } else if (kalip < 0.82 && zorluk > 0.12) {
        // Kalıp 5: Yatay hareketli bariyer + açık yan şeritlerde altın
        const merkez = this.rnd() < 0.5 ? -0.5 : 0.5;
        this.engelEkle('hareketli', d, merkez < 0 ? -1 : 1, 0.85);
        const acik = merkez < 0 ? 1 : -1;
        this.altinSerisi(d - 2, acik, 3, 2.5);
      } else if (kalip < 0.92) {
        // Kalıp 6: Üçlü alçak seri (hepsi zıplanabilir koni veya bariyer)
        const tur: EngelTur = this.rnd() < 0.55 ? 'koni' : 'bariyer';
        for (const s of seritler) {
          this.engelEkle(tur, d, s);
        }
        const sAltin = this.sec(seritler);
        this.altinEkle(d - 2.4, sAltin, 0.9);
        this.altinEkle(d, sAltin, 2.0);
        this.altinEkle(d + 2.4, sAltin, 0.9);
      } else {
        // Kalıp 7: Hızlı şerit değiştirme slalomu (2 ardışık yarı dalga)
        const s1 = this.sec(seritler);
        const s2 = seritler.filter((x) => x !== s1)[Math.floor(this.rnd() * 2)];
        this.engelEkle('arac', d, s1);
        this.engelEkle('bariyer', d + 9.5, s2);
        this.altinSerisi(d, s2, 3, 2.4);
        this.altinSerisi(d + 8, s1, 3, 2.4);
        this.sonMesafe += 8;
      }

      this.sonMesafe += bosluk;
    }
  }
}

export const kosuYonetici = new KosuYonetici();

export function engelSeritKonum(e: Engel, zaman: number): number {
  if (e.tur !== 'hareketli') return e.serit * SERIT_ARALIK;
  const taban = e.serit > 0 ? 0.5 : -0.5;
  return (taban + Math.sin(zaman * e.hareketHiz + e.hareketFaz) * e.hareketGenlik) * SERIT_ARALIK;
}
