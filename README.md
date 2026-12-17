# Şile Hikâyeleri

Işık Üniversitesi Şile kampüsünün tarayıcıda oynanan açık dünya demosu.
Harita OpenStreetMap verisinden, arazi (yükseklik) Mapzen Terrain Tiles karolarından üretilir; modeller CC0.

## Çalıştırma

```
npm run oyna        # geliştirme sunucusu + tarayıcıyı açar (http://localhost:5173)
npm run build       # üretim derlemesi (dist/, göreli yollarla: her depo adında çalışır)
npm run preview     # derlemeyi yerelde sunar
npm run build:kampus  # ders sitesi için /kampus/ taban yoluyla derleme
```


## Veriyi yenileme

```
npm run osm         # Overpass'tan indir -> data/osm-raw.json
npm run dunya       # src/veri/kampus.json üret, binalar.json'u güncelle (elle düzeltmeler korunur), sonra araziyi yeniden üret
npm run arazi       # yalnızca arazi: data/terrarium-*.png + kampus.json + meydanlar.json -> src/veri/arazi.json
npm run plan        # hata ayıklama planı: test-ciktilari/plan.png (yollar türüne göre renkli)
npm run harita      # harita.png çiz
```

## Elle düzeltilecek dosyalar

- `ayarlar.json`: nizamiye kapısının numarası (`harita.png` üzerindeki numara), başlangıç noktası, görev süresi.
- `binalar.json`: binaların görünüşü. `gorunumler` ortak görünüşleri tutar (duvar ve çatı rengi, çatı biçimi, aks genişliği, kat kat cephe stili); her bina satırı `ad`, `etiket`, `kat` (yokuşun üst tarafından görünen), `gorunum`, `giris` (kenar no, konum, tabela), `kenarlar` (kenara özel cephe), `ayrinti` (kule, balkon, cam kutu, revak...) ve `taninma` (uzaktan neyle tanınır) ile bunları ezer. `renk` yalnızca harita ve radar rengidir. Kenar numaraları için: `node scripts/hata-ayiklama-harita.mjs <x0,z0,x1,z1> <ölçek> k <ad>`. Cephe stillerinin adları `src/dunya/cephe.ts` içindedir.
- `meydanlar.json`: haritada olmayan kaplamalı meydanlar (fotoğraflardan); değiştirince `npm run arazi`.
- `kendi-fotograflar/`: kendi çektiğiniz `nizamiye.jpg`, `lmf.jpg`, `dmf.jpg`, `amf.jpg`, `dk.jpg`, `sfl.jpg`, `kafe.jpg`, `genel.jpg` (isteğe bağlı; oyunda polaroid kart olur; klasör yoksa kart da yoktur). `fotograflar/` yalnızca bakmak içindir, oyuna girmez.
- `modeller/nizamiye.glb`: varsa kodla kurulan kapının yerine kullanılır (isteğe bağlı).

## Genişletmek

Görevler, penguenler, konuşan öğrenciler, afişler ve yeni binalar `src/icerik/` klasöründeki listelerdedir.
Ayrıntılar `AGENTS.md` (ajan ve geliştirici için) ve `OKU-BENI.md` (öğrenci için) dosyalarında.
`npm run build` göreli yollarla derler; `dist/` hangi klasörün altında açılırsa açılsın çalışır.

Lisanslar: kod MIT (`LICENSE`), varlıklar ve veri `CREDITS.md`'de.
