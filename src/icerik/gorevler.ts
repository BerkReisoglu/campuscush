// GÖREVLER
// Görevler bu listedeki sırayla oynanır. Biri bitince birkaç saniye sonra sıradaki başlar; hepsi bitince
// oyuncu serbestçe dolaşır. Yeni bir görev eklemek için listenin sonuna bir { ... } bloğu daha yazın.
// Alanların anlamı src/icerik/tipler.ts dosyasında, "Gorev" başlığının altında yazar.
//
// Yerler iki türlü yazılır:
//   [x, z]           metre cinsinden bir nokta. Oyunda H tuşuna basın: yardım kartında durduğunuz yerin x ve z değeri yazar.
//   { bina: 'SFL' }  o binanın önündeki en yakın yol ya da kaldırım noktası.
import type { Gorev } from './tipler';

export const gorevler: Gorev[] = [
  {
    ad: 'Derse yetiş',
    baslangic: [-146.3, 61.5], // nizamiyenin hemen içi
    baslangicYazisi: 'Nizamiyeden gir, sarı halkaya yürü',
    afis: '60 saniyede LMF binasına ulaş',
    hedef: [28.1, 55.5], // LMF'nin önü
    hedefYazisi: 'Işık huzmesine, LMF binasına koş',
    sure: 60,
    odul: 5,
  },
  {
    ad: 'Kahve molası',
    // başlangıç yok: "Derse yetiş" bitince kendiliğinden başlar
    afis: 'Kafeden bir kahve al, DK binasına götür',
    ugrak: {
      yer: [171.8, 50.6], // doğudaki kafenin önü
      yazi: 'Kafeden bir kahve al',
      afis: 'KAHVE ALINDI',
      afisAlt: 'Soğumadan DK binasına götür',
      tasinan: 'kahve',
    },
    hedef: { bina: 'DK' },
    hedefYazisi: 'Kahveyi DK binasına götür',
    odul: 3,
  },
];
