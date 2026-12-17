# AGENTS.md: Şile Hikâyeleri

Bu dosya, bu projede çalışan yapay zekâ kodlama ajanı (Antigravity, Claude Code, Codex...) için yazıldı. Projeyi
geliştiren öğrenci de okuyabilsin diye Türkçe ve sade tutuldu. Bir değişikliğe başlamadan önce bu dosyanın tamamını okuyun.

## Bu proje ne?

Işık Üniversitesi'nin Şile kampüsünde geçen, tarayıcıda oynanan, üçüncü şahıs kameralı bir açık dünya oyunu.
Oyuncu nizamiyeden girer, kampüste yürür, arabaya biner, görev yapar ve saklı penguenleri toplar.
Kampüsün binaları ve yolları OpenStreetMap verisinden, yamaçlar gerçek yükseklik verisinden kodla üretilir; elle modelleme yoktur.

- Kitaplıklar: Vite, React 19, TypeScript, three.js, react-three-fiber, drei, zustand.
- Oyunun bütün yazıları Türkçedir. Koddaki adlar da Türkçedir (örneğin `binalar`, `gorevler`, `oyuncu`).
- Öğrenci bu oyunu proje olarak geliştiriyor: en az üç yeni görev ve kendi ürettiği görseller ekleyecek.

## Kurallar (bunlara her zaman uyun)

1. **Yalnızca açık lisanslı varlık.** Dışarıdan alınan her model, doku, ses ya da yazı tipi CC0 ya da açıkça ücretsiz
   ve serbest lisanslı olmalı. Eklediğiniz her varlığı kaynağı ve lisansıyla `CREDITS.md` dosyasına yazın.
   Lisansı belirsiz bir şeyi (Google Görseller'den bir resim, bir oyundan çıkarılmış model) eklemeyin.
2. **Öğrencinin kendi görselleri `public/ogrenci/` klasörüne** girer. Afişler, dokular, kendi çizdiği her şey orada durur.
   Dosya adlarında boşluk ve Türkçe harf kullanmayın (`afisim.png` olur, `Afişim 1.png` olmaz).
3. **Kare hızını koruyun.** Oyun laboratuvar bilgisayarlarında da akıcı çalışmalı. Oyun "Düşük" grafik ayarıyla açılır;
   H tuşuyla açılan kartta kare/sn yazar. Bir değişiklikten sonra Düşük ayarda 50 kare/sn'nin altına düşmeyin.
   Çok sayıda aynı nesne için `InstancedMesh` ya da birleştirilmiş geometri kullanın; her karede yeni nesne
   (`new THREE.Vector3()` gibi) oluşturmayın; gölge atan ikinci bir ışık eklemeyin.
4. **Silah ve şiddet yok.** Kimse zarar görmez. Araba bir yayaya yaklaşırsa yaya kenara zıplar; bu kural değişmez.
5. **Marka yok, gerçek kişi yok.** Marka adı ya da logosu (kafeler yalnızca "Kafe", "Yemek"), üniversitenin logosu,
   gerçek bir kişinin adı ya da yüzü oyuna girmez. Başka oyunların adları, logoları, karakterleri, müzikleri ve sesleri kullanılmaz.
6. **Kaynak gösterimi kalır.** Ekranın sağ altındaki "© OpenStreetMap katkıda bulunanlar · Yükseklik: Mapzen Terrain Tiles"
   yazısı ve başlık ekranındaki "Katkılar" ekranı silinmez, gizlenmez.
7. **Üretilmiş dosyaları elle değiştirmeyin:** `src/veri/kampus.json` ve `src/veri/arazi.json` betiklerle üretilir.
8. **Önce `src/icerik/`.** Görev, penguen, konuşan öğrenci, afiş ve yeni bina eklemek için yalnızca `src/icerik/`
   klasöründeki listelere satır ekleyin. Oyun motorunu (`src/oyun/`, `src/dunya/`) ancak listelerle yapılamayan
   bir şey için değiştirin ve öğrenciye neyi neden değiştirdiğinizi söyleyin.
9. **Bitirmeden önce kontrol edin:** `npm run build` hatasız bitmeli (TypeScript denetimi de bunun içindedir),
   oyun tarayıcıda açılmalı ve konsolda kırmızı hata olmamalı.

## Klasör düzeni

```
sile-hikayeleri/
├── AGENTS.md            bu dosya
├── OKU-BENI.md          öğrenci için başlangıç rehberi
├── CREDITS.md           her varlığın ve verinin kaynağı ve lisansı
├── LICENSE              kod MIT; varlıklar ve veri kendi lisanslarıyla
├── index.html           tek sayfa; oyun src/main.tsx ile başlar
├── package.json         komutlar (npm run dev, npm run build...)
├── vite.config.ts       derleme ayarı (göreli taban yolu)
├── ayarlar.json         nizamiye kapısı, oyuncunun başladığı yer, kat yüksekliği
├── binalar.json         binaların adı, etiketi, kat sayısı ve görünüşü (elle düzeltilebilir)
├── meydanlar.json       haritada olmayan kaplamalı meydanlar
├── data/                ham veri: OpenStreetMap (osm-raw.json) ve yükseklik karoları (terrarium-*.png)
├── scripts/             veriyi indiren ve dünyayı üreten Node betikleri
├── modeller/            isteğe bağlı: nizamiye.glb (varsa kodla kurulan kapının yerine kullanılır)
├── public/
│   ├── varliklar/       Kenney karakter ve araba modelleri (CC0)
│   └── ogrenci/         ÖĞRENCİNİN GÖRSELLERİ (örnek: ornek-afis.png)
└── src/
    ├── icerik/          ÖĞRENCİNİN DEĞİŞTİRECEĞİ LİSTELER
    │   ├── gorevler.ts      görevler
    │   ├── penguenler.ts    toplanacak penguenler
    │   ├── kisiler.ts       konuşan öğrenciler
    │   ├── afisler.ts       afiş panoları
    │   ├── yeniBinalar.ts   OpenStreetMap'te olmayan binalar
    │   └── tipler.ts        bu listelerdeki alanların açıklaması
    ├── veri/            üretilmiş veri (elle değiştirmeyin): kampus.json, arazi.json
    ├── veri.ts          veriyi okur: binalar, yollar, nizamiye, yerBul()
    ├── arazi.ts         yükseklik: yerY(x, z) arazi, yuk(x, z) yol ve merdiven dahil
    ├── durum.ts         oyun durumu: arayüz (zustand) ve her karede değişenler (oyun nesnesi)
    ├── App.tsx          sahne: dünyayı, karakteri, arabayı, görevleri bir araya koyar
    ├── dunya/           çizilen dünya: arazi, binalar, çatılar, ağaçlar, gökyüzü, nizamiye, afişler
    ├── oyun/            oynanış: karakter, araba, kamera ve tuşlar (Denetim), görev motoru, penguenler, yayalar, sesler
    └── arayuz/          ekran üstü: başlık ekranı, radar, büyük harita, görev kutusu, afişler, yardım kartı
```

## Dünya nasıl üretilir?

Oyun açılırken internete çıkmaz; her şey projenin içindeki dosyalardan okunur. Dosyalar şu sırayla üretildi:

1. `npm run osm`: `scripts/osm-al.mjs`, kampüsün çevresindeki kutunun OpenStreetMap verisini Overpass API'den indirir
   ve `data/osm-raw.json` dosyasına yazar (binalar, yollar, merdivenler, kapılar, otoparklar, sahalar).
2. `npm run dunya`: `scripts/dunya-uret.mjs` ham veriyi oyunun koordinatlarına çevirir ve `src/veri/kampus.json`
   dosyasını yazar; `binalar.json` dosyasına yeni binaları ekler ama elle yazılmış değerleri korur.
   Ardından `scripts/arazi-uret.mjs` yükseklik karolarından (`data/terrarium-*.png`) araziyi üretir, yolları ve
   bina tabanlarını araziye oturtur ve `src/veri/arazi.json` dosyasını yazar.
3. Oyun çalışırken `src/veri.ts` ve `src/arazi.ts` bu dosyaları okur; `src/dunya/` içindeki bileşenler binaları,
   çatıları, yolları ve ağaçları bunlardan kurar.

Bu adımları yeniden çalıştırmanız gerekmez: veri pakettedir. OpenStreetMap'teki veri değişirse ya da `binalar.json`'a
yeni bir OSM binası gelmesi gerekirse çalıştırın.

**Koordinatlar:** metre cinsindendir; (0, 0) kampüsün ortasıdır (enlem 41.1690, boylam 29.5632).
x doğuya, z güneye doğru büyür; y yüksekliktir (deniz seviyesinden metre). Oyunda H tuşuna basınca açılan kartta
oyuncunun yeri `[x, z]` olarak yazar; `src/icerik/` dosyalarına yer yazarken bu sayıları kullanın.
Bir yerin yüksekliğini `yuk(x, z)` (`src/arazi.ts`) verir; bir şeyi yere oturtmak için bunu kullanın.

## Nasıl eklenir?

Alanların hepsi `src/icerik/tipler.ts` dosyasında yorumlarıyla açıklanmıştır.

### Yeni görev: `src/icerik/gorevler.ts`

Görevler listedeki sırayla oynanır. Listenin sonuna bir blok ekleyin:

```ts
{
  ad: 'Kütüphaneye yetiş',
  baslangic: { bina: 'SFL' },            // sarı halka burada; oyuncu girince görev başlar
  baslangicYazisi: 'SFL binasının önündeki sarı halkaya git',
  afis: '90 saniyede DK binasına ulaş',  // görev başlarken çıkan afişin alt satırı
  hedef: { bina: 'DK' },                 // ışık huzmesi burada yanar
  hedefYazisi: 'Işık huzmesine, DK binasına koş',
  sure: 90,                              // saniye; yazmazsanız süre sınırı yok
  odul: 4,                               // AKTS
},
```

- Yer iki türlü yazılır: `[x, z]` ya da `{ bina: 'ETİKET' }` (etiketler aşağıda).
- `baslangic` yazılmazsa görev, önceki görev bittikten 7 saniye sonra kendiliğinden başlar.
- Yolda bir yere uğratmak için `ugrak` ekleyin (örnek: "Kahve molası" görevi önce kafeye uğratır, sonra DK'ya gönderir).
- Görev motoru `src/oyun/Gorevler.tsx`, görev kutusu `src/arayuz/Arayuz.tsx` içindeki `GorevKutusu`'dur.
  Şimdilik taşınan nesne yalnızca `'kahve'`; başka bir nesne (kitap, paket) için `tipler.ts` dosyasındaki `tasinan`
  türüne bir ad ekleyin ve `Gorevler.tsx` içindeki `Fincan` bileşenine benzer küçük bir model yazın.

### Yeni bina: `src/icerik/yeniBinalar.ts`

```ts
{ ad: 'Kulüpler Binası', etiket: 'KULÜP', merkez: [120, -95], en: 24, boy: 14, aci: 0, kat: 2, gorunum: 'sosyal' },
```

Dikdörtgen bir bina kurulur; çarpışma, radar, büyük harita ve ad tabelası kendiliğinden gelir. `gorunum`,
`binalar.json` içindeki `gorunumler` adlarından biridir: akademik, dk, turuncu, mavi, bordo, yurt, lojman, sosyal, kafe, spor, diger.
Boş bir yer seçin (yol, bina ve ağaç olmasın); yerini oyunda H kartındaki koordinatla bulun.
Var olan bir OpenStreetMap binasının görünüşünü değiştirmek için `binalar.json` içindeki satırını düzenleyin
(alanlar `README.md` dosyasında ve `src/veri.ts` içindeki `Gorunum` türünde açıklanır).

### Konuşan, yürüyen öğrenci: `src/icerik/kisiler.ts`

```ts
{ ad: 'Ali', model: 'male-b', yol: [[56, 28.8], [76, 28.2]], soz: 'Merhaba! Ben Ali, bu dönem web tasarımı alıyorum.' },
```

Öğrenci `yol` noktaları arasında gidip gelir (tek nokta yazarsanız orada durur). Oyuncu yanına gelince durur,
oyuncuya döner ve sözü ekranın altında bir konuşma kutusunda çıkar. Modeller: `female-a` … `female-f`, `male-a` … `male-f`
(`public/varliklar/karakter/`, Kenney, CC0). Noktaları kaldırımın ya da yolun üstünden seçin.
Kendi kendine dolaşan sessiz öğrenciler `src/oyun/Yayalar.tsx` içinde kendiliğinden seçilir (şimdilik 10 kişi);
sayıyı artırmak kare hızını düşürür.

### Toplanacak nesne: `src/icerik/penguenler.ts`

Her satır bir penguenin yeri: `[x, z]`. Satır ekleyince sayaç (0/10, 0/11...) kendiliğinden güncellenir.
Hepsi bulununca verilen ödül `hepsiBulununcaOdul`. Penguen modeli `src/oyun/Penguenler.tsx` içinde kodla çizilir;
penguenden başka bir toplanacak nesne türü (örneğin kitap) için bu bileşeni örnek alıp yeni bir bileşen yazın,
`App.tsx` içine ekleyin ve sayacını `src/arayuz/Arayuz.tsx` içindeki `sayilar` kutusuna koyun.

### Kendi görselinizle afiş: `src/icerik/afisler.ts`

Görseli `public/ogrenci/` klasörüne koyun, sonra bir satır yazın:

```ts
{ resim: 'afisim.png', yer: [-138.1, 75.4], yon: 294, genislik: 3 },
```

`yon` afişin yüzünün baktığı yöndür, derece: 0 kuzey, 90 doğu, 180 güney, 270 batı. Yükseklik görselin oranından
hesaplanır. Dosya bulunamazsa pano çizilmez ve konsolda bir uyarı çıkar.
Bir binanın duvarına kendi dokunuzu koymak daha zordur: cephe dokuları `src/dunya/cephe.ts` içinde kodla çizilir
ve tek bir atlasta toplanır. Bunun yerine binanın önüne bir afiş koymak çoğu zaman yeterlidir.

### Kendi fotoğraflarınızla polaroid kart

Proje klasöründe `kendi-fotograflar/` adlı bir klasör açıp `lmf.jpg`, `dk.jpg`, `sfl.jpg` gibi dosyalar koyarsanız
oyuncu o binaya yaklaşınca fotoğraf sağ altta bir kart olarak çıkar (dosya adı binanın etiketidir, küçük harfle).
Yalnızca hakkı size ait fotoğraflar; içinde tanınan bir yüz ya da okunan bir plaka varsa önce bulanıklaştırın.

## Bina etiketleri

Görevlerde `{ bina: '...' }` ile kullanılır (büyük küçük harf fark etmez):

LMF, DMF, AMF, DK, SFL, KAFE, YEMEK, MARKET, SOSYAL MERKEZ, SPOR SALONU, MAVİ YURT, BORDO A, BORDO B, BORDO C,
BORDO D, TURUNCU A, TURUNCU B, TURUNCU C, TURUNCU D, TURUNCU E, TURUNCU F, TURUNCU G, TURUNCU H, ŞENOL YURDU.
Birden çok binanın aynı etiketi varsa (KAFE, MAVİ YURT) ilki seçilir; kesin bir yer için `[x, z]` yazın.
`yeniBinalar.ts` dosyasına eklediğiniz binaların etiketleri de kullanılabilir.

## Tuşlar

W A S D ya da oklar: yürü, sür · fare: kamera · Shift: koş · Boşluk: zıpla, el freni · F: arabaya bin, in ·
M: büyük harita · N: gündüz, gece · P: fotoğraf modu · G: grafik (düşük, normal, yüksek) · K: ses · R: nizamiyeye dön ·
H: tuş kartı ve konum. Boş tuşlar: E, Q, T, Y, U, I, O, J, L, Z, X, C, V, B. Tuşlar `src/arayuz/Arayuz.tsx` (`Tuslar`)
ve `src/oyun/Denetim.tsx` içinde okunur; yeni bir oyun tuşunu `src/oyun/girdi.ts` içindeki `oyunTuslari` listesine de ekleyin.

## Çalıştırma ve derleme

```
npm install        bir kez: kitaplıkları indirir (node_modules/)
npm run dev        geliştirme sunucusu: http://localhost:5173 (dosyayı kaydedince oyun kendini yeniler)
npm run oyna       aynısı, tarayıcıyı da açar
npm run build      TypeScript denetimi + yayın derlemesi: dist/ klasörü
npm run preview    dist/ klasörünü yerelde sunar (yayından önce son kontrol)
```

`npm run build` göreli yollarla derler: `dist/` klasörünün içindekiler GitHub Pages'te hangi depo adının altına
yüklenirse yüklensin çalışır. `npm run build:kampus` yalnızca ders sitesi içindir (taban yolu `/kampus/`).

Test ve hata ayıklama için tarayıcı konsolunda `window.__oyun` vardır. Örneğin oyuncuyu bir yere ışınlamak için:
`__oyun.isinla(28, 55)`. Oyunun durumu: `__oyun.arayuz.getState()` (görev numarası, AKTS, penguen sayısı).
