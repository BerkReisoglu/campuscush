// KONUŞAN ÖĞRENCİLER
// Her satır bir öğrenci: kaldırımda gidip gelir, oyuncu yanına gelince durur, döner ve bir cümle söyler.
// Kampüste kendi kendine dolaşan öteki öğrenciler (konuşmayanlar) src/oyun/Yayalar.tsx içinde kendiliğinden seçilir.
// Alanların anlamı src/icerik/tipler.ts dosyasında, "Kisi" başlığının altında yazar.
import type { Kisi } from './tipler';

export const kisiler: Kisi[] = [
  {
    ad: 'Rehber',
    model: 'female-c',
    yol: [[-141.4, 68], [-126.7, 74.4]], // nizamiyeden içeri giden kaldırım
    soz: 'Hoş geldiniz! Kampüste on penguen saklı, hepsini bulabilecek misiniz?',
  },
];
