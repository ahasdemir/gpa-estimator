# GPA Estimator — Hacettepe transkripti

Tek sayfalık, tarayıcıda çalışan uygulama: Hacettepe Üniversitesi "Not Durum Belgesi (Transkript)" PDF'ini okur, dersleri ve harf notlarını çıkarır, dönem/Genel Not Ortalamasını (ANO/AGNO) hesaplar ve **dönem sonu GPA tahmini** yapmayı sağlar.

## Girdi formatı (gerçek transkriptten)

- Sayfa başlığı: `T.C. HACETTEPE ÜNİVERSİTESİ / Not Durum Belgesi (Transkript)`
- Bölüm başlıkları: `2024-2025 Güz`, `2024-2025 Bahar`, `2025-2026 Güz`, ... ve `... Muafiyet` varyantları.
- Ders satırı: `DERSKODU  DERS ADI  [Eşd/Yrn]  [Ders Durumu]  Kredi  AKTS  Puan  HarfNotu`
  - Ders kodu: 2-4 harf + 3 rakam (İNG127, EKO141, AİT203, ECO335, TKD104, ÜNİ101).
  - Kredi: tam sayı; AKTS: tam sayı ya da ondalık (virgüllü).
  - Puan: 100'lük sistem, ondalık virgülle (32, 22,5) — hesaplamada kullanılmaz.
  - Harf notu: `A1 A2 A3 B1 B2 B3 C1 C2 C3 D F1 F2 F3 F4 F6 G K M` ya da `--` (not açıklanmamış).
- Bölüm altı özet satırları: `ANO <değer> ... Dönem AKTS'si <n>`, `AGNO <değer> ... Toplam Dönem AKTS'si <n>`.
- Not ölçeği (sayfanın altında): A1 4,00 · A2 3,75 · A3 3,50 · B1 3,25 · B2 3,00 · B3 2,75 · C1 2,50 · C2 2,25 · C3 2,00 · D 1,75 · F3 0,00. F1/F2/F4/F6 başarısız (0,00). G (geçti) ve M (muaf) not ortalamasına **kredi ile girmez** (AGNO'yu değiştirmez); K (kaldı) 0,00 sayılır.

## İkinci format: e-Devlet Not Döküm Belgesi

e-Devlet'ten alınan transkript aynı bilgiyi farklı bir düzenle verir; uygulama **her iki formatı da** okumalıdır (`fixtures/edevlet.txt`).

- Başlık: `HACETTEPE ÜNİVERSİTESİ / NOT DÖKÜM BELGESİ(TRANSCRIPT)`, sağ üstte belge kodu ve tarih.
- Künye satırları: `Öğrenci No`, `T.C. Kimlik No`, `Genel Not Ortalaması : 3.48`, `Başarılan Kredi : 121`.
- Bölüm başlıkları: `2024-2025 Güz Dönemi` ya da `2024-2025 Güz Diğer` (muafiyet/diğer), İngilizce karşılığı alt satırda.
- Ders satırı: `KOD  DERS ADI (TR)  [İngilizce adı alt satırda]  Statü(Z)  Dil  T  U  UK  AKTS  Not  Puan  Açıklama`
  - **Kredi = UK** (T ve U ayrı sütunlar; UK = ulusal kredi). AKTS ayrı sütun.
  - **Harf notu = `Not` sütunu**, `Puan` sütunu 100'lük sistem (A1 için 32) — hesaplamada kullanılmaz.
- Bölüm özeti: `DNO:3.75  GNO:3.75  TUK:3  TAKTS:3` → DNO = dönem ANO, GNO = AGNO, TUK = dönem kredisi, TAKTS = dönem AKTS'si.

Parse kuralları: iki formatı da otomatik tanı (dosyada `NOT DÖKÜM BELGESİ` varsa e-Devlet, `Not Durum Belgesi` varsa BİLSİS). Ders satırlarında İngilizce ad ve `(BASIC ENGLISH I)` gibi parantezli satırlar ders satırı sayılmamalı; `DNO/GNO` satırları özet olarak okunmalı.

## Hesaplama

- Dönem ANO = Σ(puan × kredi) / Σ(kredi), yalnızca harf notu olan dersler.
- AGNO = tüm dönemlerin aynı formülle toplamı.
- Uygulama, PDF'teki ANO/AGNO ile kendi hesabını karşılaştırıp farkı gösterir (doğrulama satırı).

## Tahmin

- Notu `--` olan (devam eden dönem) dersler otomatik listelenir; her biri için beklenen harf notu seçilir (varsayılan: B2).
- "Tahmini dönem ANO" ve "tahmini yeni AGNO" canlı hesaplanır; mevcut AGNO'ya göre Δ gösterilir.
- Senaryo: kullanıcı sahte ders ekleyebilir (ad, kredi, harf notu) veya bir dersi listeden çıkarabilir.
- "Hedef AGNO" alanı: istenen AGNO'ya ulaşmak için kalan derslerde gereken ortalama harf notunu (ve hangi harfin yettiğini) hesaplar.

## Teknik

- Statik site: `index.html` + `app.js` + `styles.css`; derleme adımı yok.
- PDF metni `pdf.js` ile çıkarılır (CDN ya da `vendor/` altında yerel kopya; çevrimdışı çalışsın diye yerel tercih).
- Türkçe arayüz, mobil uyumlu (390px ve masaüstü).
- Sunum: `serve.sh` → `python3 -m http.server 8099 --bind 0.0.0.0`.
- Test: `node tests/parse.test.mjs` — `fixtures/` altındaki örnek transkript metniyle ders sayısı, dönem ANO ve AGNO değerlerini doğrular.

## Kısıtlar

- Kişisel veri: `fixtures/` ve gerçek transkript git'e girmez (`.gitignore`).
- Hiçbir veri sunucuya gitmez; her şey tarayıcıda.

## Yayın (deploy)

Canlı adres: https://gpa.hasdemir.me (Cloudflare Pages projesi `gpa-estimator`).

`main` dalına yapılan her push GitHub Actions ile otomatik yayınlanır (`.github/workflows/deploy.yml`): `bash build.sh` çalışır, `dist/` Cloudflare Pages'e yüklenir. Gerekli secret'lar: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

Elle yayınlamak için:

```bash
./build.sh
npx wrangler pages deploy dist --project-name gpa-estimator --branch main
```
