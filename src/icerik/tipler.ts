// src/icerik/ klasöründeki dosyaların biçimleri. Oyunu genişletirken çoğunlukla yalnızca bu klasördeki
// listelere yeni satırlar eklersiniz; bu dosya her satırda hangi alanların olduğunu anlatır.

/**
 * Kampüsteki bir yer. İki türlü yazılır:
 * - `[x, z]`: metre cinsinden nokta. x doğuya, z güneye doğru büyür; (0, 0) kampüsün ortasıdır.
 *   Oyunda H tuşuna basın: yardım kartının altında o an durduğunuz yerin x ve z değeri yazar.
 * - `{ bina: 'SFL' }`: o binanın önündeki en yakın yol ya da kaldırım noktası.
 *   Bina etiketlerinin listesi AGENTS.md dosyasındadır (LMF, DMF, AMF, DK, SFL, KAFE, YEMEK, SPOR SALONU...).
 */
export type Yer = [number, number] | { bina: string };

/** Bir görev. Görevler listedeki sırayla oynanır. */
export interface Gorev {
  /** Görevin adı, örneğin 'Derse yetiş'. Afişlerde büyük harfle yazılır. */
  ad: string;
  /**
   * Görevin başladığı yer: orada sarı bir halka çıkar, oyuncu halkaya girince görev başlar.
   * Yazmazsanız görev, bir önceki görev bittikten birkaç saniye sonra kendiliğinden başlar.
   */
  baslangic?: Yer;
  /** Halkaya giderken görev kutusunda yazan cümle. Yazmazsanız: "Sarı halkaya yürü". */
  baslangicYazisi?: string;
  /** Görev başlarken ekranın ortasında çıkan afişin alt satırı. */
  afis: string;
  /** Yolda uğranacak bir yer (isteğe bağlı). Örnek: önce kafeden kahve al, sonra hedefe götür. */
  ugrak?: {
    yer: Yer;
    /** Uğrak yerine giderken görev kutusunda yazan cümle */
    yazi: string;
    /** Uğrak yerine varınca çıkan afişin başlığı ve alt satırı */
    afis: string;
    afisAlt?: string;
    /** Uğraktan sonra oyuncunun başının üstünde taşınan şey. Şimdilik yalnızca 'kahve'. */
    tasinan?: 'kahve';
  };
  /** Görevin bittiği yer: orada ışık huzmesi yanar. */
  hedef: Yer;
  /** Hedefe giderken görev kutusunda yazan cümle. Yazmazsanız: "Işık huzmesine git". */
  hedefYazisi?: string;
  /** Süre sınırı, saniye. Yazmazsanız sınır yoktur. */
  sure?: number;
  /** Görev bitince kazanılan AKTS */
  odul: number;
}

/** Konuşan bir öğrenci. Yolu tek noktaysa orada durur; birden çok noktaysa noktalar arasında gidip gelir. */
export interface Kisi {
  /** Konuşma kutusunda görünen ad */
  ad: string;
  /** Karakter modeli: 'female-a' ile 'female-f' arası ya da 'male-a' ile 'male-f' arası (public/varliklar/karakter/) */
  model: string;
  /** Yürüdüğü noktalar, [x, z] */
  yol: [number, number][];
  /** Oyuncu yanına gelince söylediği cümle */
  soz: string;
}

/** Kendi görselinizle bir afiş panosu. Görsel public/ogrenci/ klasöründe durur. */
export interface Afis {
  /** public/ogrenci/ içindeki dosyanın adı, örneğin 'afisim.png' (png, jpg ya da webp) */
  resim: string;
  /** Panonun durduğu yer, [x, z] */
  yer: [number, number];
  /** Afişin yüzünün baktığı yön, derece: 0 kuzey, 90 doğu, 180 güney, 270 batı */
  yon: number;
  /** Afişin genişliği, metre. Yüksekliği görselin en-boy oranından hesaplanır. */
  genislik: number;
}

/** OpenStreetMap'te olmayan, sizin eklediğiniz bir bina. */
export interface YeniBina {
  /** Ekranda, radarda ve tabelada görünen ad */
  ad: string;
  /** Kısa etiket (büyük harf), görevlerde { bina: '...' } ile bu etiketi kullanırsınız */
  etiket: string;
  /** Binanın ortası, [x, z] */
  merkez: [number, number];
  /** Doğu-batı ve kuzey-güney ölçüsü, metre (döndürmeden önce) */
  en: number;
  boy: number;
  /** Döndürme açısı, derece (isteğe bağlı) */
  aci?: number;
  /** Kat sayısı */
  kat: number;
  /** Görünüş: binalar.json içindeki "gorunumler" adlarından biri: akademik, dk, yurt, turuncu, mavi, bordo, lojman, sosyal, kafe, spor, diger */
  gorunum: string;
  /** Harita ve radardaki rengi, örneğin '#e6dcc6' (isteğe bağlı) */
  renk?: string;
}
