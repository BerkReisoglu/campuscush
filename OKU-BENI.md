# Şile Hikâyeleri: projeniz için başlangıç rehberi

Hocanızın kampüs oyununu alıp geliştirmek de proje sayılır. Bu durumda yalnızca sizin eklediğiniz kısım değerlendirilir: en az üç yeni görev ve oyunda kendi ürettiğiniz görseller olmalı. Raporunuzda neyi sizin eklediğinizi ayrı bir başlıkta yazın.

Bu klasör oyunun bütün kaynağıdır. Oyunu bilgisayarınızda çalıştıracak, Antigravity'deki ajana yeni görevler ve
görseller ekletecek, sonunda GitHub Pages'te yayınlayacaksınız. Git ya da npm bilmeniz gerekmiyor; aşağıdaki
adımlardaki komutları olduğu gibi yazmanız yeterli.

## 1. Node.js'i kurun (bir kez)

Oyun, Node.js ile çalışan araçlarla derleniyor. Uzun süreli destek sürümünü (LTS) kurun.

**Windows:** Başlat menüsünde "Terminal" ya da "PowerShell" yazıp açın ve şunu yazın:

```
winget install OpenJS.NodeJS.LTS
```

**Mac:** Homebrew kuruluysa Terminal'de şunu yazın:

```
brew install node
```

Homebrew yoksa https://nodejs.org adresinden "LTS" yazan sürümün Mac kurulum dosyasını indirip kurun.

Kurulum bitince terminali kapatıp yeniden açın ve `node -v` yazın. `v26` ile başlayan bir sürüm numarası
görüyorsanız tamam. "komut bulunamadı" gibi bir hata alırsanız bilgisayarı yeniden başlatıp tekrar deneyin.

## 2. Oyunu çalıştırın

1. `sile-hikayeleri-kaynak.zip` dosyasını bir klasöre çıkarın. Masaüstü gibi, yolunda boşluk ve Türkçe harf olmayan bir yer seçin.
2. Çıkan klasörü Antigravity'de açın.
3. Ajana şunu yazın:

```
AGENTS.md dosyasını oku. Sonra bu oyunu çalıştır: npm install, ardından npm run dev. Bana açmam gereken adresi söyle.
```

Ajan yerine kendiniz de çalıştırabilirsiniz: klasörde bir terminal açıp sırayla `npm install` ve `npm run dev`
yazın, sonra tarayıcıda http://localhost:5173 adresini açın. `npm install` ilk seferde birkaç dakika sürebilir.

Oyunda **H** tuşu tuşların listesini açar. Kartın altında o an durduğunuz yerin koordinatı yazar, örneğin
`[-146.3, 61.5]`. Yeni bir görevin ya da afişin yerini ajana söylerken bu sayıları kullanın.

## 3. Ajanla geliştirin: üç örnek istem

Görevler, penguenler, konuşan öğrenciler, afişler ve yeni binalar `src/icerik/` klasöründeki listelerdedir.
Ajana ne istediğinizi açıkça söyleyin; her isteğin sonunda oyunu tarayıcıda açıp deneyin.

**Yeni bir görev:**

```
AGENTS.md dosyasını oku. src/icerik/gorevler.ts dosyasına yeni bir görev ekle: adı "Kütüphaneye yetiş" olsun,
SFL binasının önünden başlasın, oyuncu 90 saniyede DK binasına ulaşsın, ödülü 4 AKTS olsun.
Sonra npm run build çalıştır, hata varsa düzelt ve görevin nerede başladığını bana söyle.
```

**Kendi ürettiğiniz bir görsel (afiş):** Önce görselinizi (png ya da jpg) `public/ogrenci/` klasörüne kopyalayın.
Dosya adında boşluk ve Türkçe harf olmasın, örneğin `afisim.png`.

```
AGENTS.md dosyasını oku. public/ogrenci/afisim.png görselimi kampüse afiş olarak koy: src/icerik/afisler.ts
dosyasına bir satır ekle. Afiş [-120, 60] noktasında dursun, yüzü yola baksın, 4 metre genişliğinde olsun.
Sonra npm run build çalıştır ve hata varsa düzelt.
```

**Yürüyen ve konuşan bir öğrenci:**

```
AGENTS.md dosyasını oku. src/icerik/kisiler.ts dosyasına yeni bir öğrenci ekle: adı Ali olsun, male-b modelini
kullansın, DK binasının önündeki kaldırımda gidip gelsin. Oyuncu yanına gelince "Merhaba! Ben Ali, bu dönem
web tasarımı alıyorum." desin. Sonra npm run build çalıştır ve hata varsa düzelt.
```

Kurallar (ajan da bilir, siz de bilin): yalnızca kendi ürettiğiniz ya da CC0 gibi açık lisanslı görseller ve modeller;
silah ve şiddet yok; marka adı, logo ve gerçek kişi yok; her yeni varlık `CREDITS.md` dosyasına yazılır.
Oyun yavaşlarsa (H kartında kare/sn 50'nin altına düşerse) ajandan son değişikliği hafifletmesini isteyin.

## 4. GitHub Pages'te yayınlayın

1. Klasörde bir terminal açıp şunu yazın (ya da ajandan isteyin):

   ```
   npm run build
   ```

   Bitince klasörde `dist` adında bir klasör oluşur. Yayınlanacak olan yalnızca bu klasörün içindekilerdir.
2. GitHub'da `proje` adında bir depo oluşturun (Public). Adımlar 9. haftadaki gibidir: https://web.meozkan.com/hafta/9
3. Depoda **uploading an existing file** bağlantısına tıklayın (ya da adresin sonuna `/upload` yazın).
4. Bilgisayarınızda `dist` klasörünü açın, içindeki her şeyi seçin ve yükleme alanına sürükleyin: `index.html`,
   `assets`, `varliklar` ve `ogrenci`. `dist` klasörünün kendisini değil, içindekileri sürükleyin; `index.html` en üstte durmalı.
5. Yeşil **Commit changes** düğmesine basın.
6. **Settings** > **Pages** sayfasında Branch olarak `main` seçip **Save**'e basın. Birkaç dakika sonra oyununuz
   `https://kullaniciadiniz.github.io/proje/` adresinde açılır.

Sınırlar: Tarayıcıdan tek seferde en çok 100 dosya yüklenir ve bir dosya en çok 25 MiB olabilir. Oyunun derlemesi
şu an 48 dosya ve en büyük dosyası yaklaşık 2 MB, yani tek seferde sığar. Kendi görsellerinizle dosya sayısı 100'ü
geçerse klasör klasör yükleyin: önce `index.html` ile `assets`, sonra `varliklar`, sonra `ogrenci`; her seferinde
**Commit changes**'e basın. 25 MiB'tan büyük bir görseli yüklemeden önce küçültün (ajandan isteyebilirsiniz).

Oyunu değiştirip yeniden yayınlamak için: `npm run build` çalıştırın, `dist` içindekileri aynı şekilde yeniden yükleyin.
Eski dosyalar depoda kalsa da oyun bozulmaz.

## Daha fazlası

- `AGENTS.md`: oyunun nasıl çalıştığı, klasörler, görev, bina, öğrenci ve penguen eklemenin ayrıntıları.
- `CREDITS.md`: kullanılan her şeyin kaynağı ve lisansı.
- `LICENSE`: kod MIT lisanslıdır; harita verisi OpenStreetMap'ten gelir ve "© OpenStreetMap katkıda bulunanlar" yazısı oyunda kalmalıdır.
