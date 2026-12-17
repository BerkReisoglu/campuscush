// AFİŞ PANOLARI
// Kendi ürettiğiniz görselleri kampüse afiş olarak koyun. Görseli public/ogrenci/ klasörüne kopyalayın,
// sonra buraya bir satır yazın. Alanların anlamı src/icerik/tipler.ts dosyasında, "Afis" başlığının altında yazar.
// Dosya bulunamazsa o pano çizilmez ve tarayıcının konsolunda bir uyarı çıkar; oyun çalışmaya devam eder.
import type { Afis } from './tipler';

export const afisler: Afis[] = [
  // Örnek: nizamiyeden girerken sağda. Kendi görselinizle değiştirin.
  { resim: 'ornek-afis.png', yer: [-138.1, 75.4], yon: 294, genislik: 3 },
];
