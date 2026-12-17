// YENİ BİNALAR
// Kampüsteki binalar OpenStreetMap verisinden gelir (src/veri/kampus.json, görünüşleri binalar.json).
// OpenStreetMap'te olmayan bir bina eklemek için bu listeye bir satır yazın: dikdörtgen bir bina,
// verdiğiniz kat sayısıyla ve seçtiğiniz görünüşle kurulur; çarpışma, radar, harita ve ad tabelası kendiliğinden gelir.
// Boş bir yer seçin: yolların, öteki binaların ve ağaçların üstüne gelmesin. Yamaçta bina en yüksek köşesine oturur,
// alçak tarafta duvarlar yere kadar iner.
// Alanların anlamı src/icerik/tipler.ts dosyasında, "YeniBina" başlığının altında yazar.
import type { YeniBina } from './tipler';

export const yeniBinalar: YeniBina[] = [
  // Örnek (başındaki // işaretlerini silerseniz bina oyuna girer):
  // { ad: 'Kulüpler Binası', etiket: 'KULÜP', merkez: [120, -95], en: 24, boy: 14, aci: 0, kat: 2, gorunum: 'sosyal' },
];
