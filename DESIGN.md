# RACIK Design System & Visual Specification

<!-- antislop:design-schema 1 -->

## 1. Identity & Brand Soul

**Concept:** Clean Technical Brew
Racik adalah platform sosial dan laboratorium digital bagi peracik minuman, barista rumahan, dan mixologist. Di sinilah seni seduhan bertemu presisi parameter ekstraksi: rasio gramasi, suhu air, durasi ekstraksi, dan profil aroma/rasa.

**Mood & Tone:**
- Precise, Technical, High-Contrast, Tactile
- Bukan kafe vintage bernuansa nostalgia semata, melainkan *modern beverage testing ledger* yang berani, bersih, dan fungsional.
- Menghargai sains di balik setiap tetes: rasio gram ke air, yield ekstraksi, kurva suhu, dan pemetaan rasa.

## 2. Antislop Dials

- **ENERGY: 3 (Bold & Expressive)**
  Tipografi display berkontras tajam, headline teknis yang berkarakter kuat tanpa basa-basi marketing kosong.
- **RHYTHM: 3 (Asymmetric & Varied)**
  Setiap bagian memiliki arsitektur dan ritme ruang yang bervariasi, mendobrak rutinitas AI (tidak ada bento-grid atau kartu seragam yang monoton).
- **MOTION: 2 (Tactile & Purposeful)**
  Animasi transisi mikro yang responsif terhadap interaksi pengguna (state kalkulator rasio, filter porsi, hover elevasi data, feedback tombol), bebas dari efek melayang (floating) atau bouncing generik.

## 3. Color Strategy & Tokens

**Strategy:** Monochromatic Technical Precision with Functional Extraction Accent.
Dibatasi pada 2 warna inti netral + 1 aksen fungsional terarah (memenuhi aturan antislop R-29).

- **Ground / Base:**
  - Light Ground: `#F7F8FA` (Clean Laboratory Ground)
  - Card / Panel Surface: `#FFFFFF` (Crisp Solid White)
  - Dark Ground: `#090A0D` (Obsidian Charcoal)
  - Dark Panel Surface: `#11141A` (Deep Technical Slate)
- **Ink / Typography:**
  - Primary Ink: `#0D1117` (Deep Espresso Charcoal, rasio kontras > 14:1 terhadap base)
  - Secondary Ink: `#4B5563` (Muted Technical Slate, rasio kontras > 5.5:1 terhadap base)
  - Dark Mode Text: `#F3F4F6` (rasio kontras > 15:1)
  - Dark Mode Muted: `#9CA3AF` (rasio kontras > 5:1)
- **Functional Accent:**
  - `Amber Extraction`: `#D97706` / `#B45309` (Warna karamel seduhan matang, digunakan secara terukur pada metrik rasio, slider aktif, dan indikator ekstraksi)
  - `Accent Surface`: `rgba(217, 119, 6, 0.08)`
- **Datum & Border Lines:**
  - Border Hairline: `rgba(13, 17, 23, 0.12)` (light) / `rgba(243, 244, 246, 0.14)` (dark)
  - Technical Grid Divider: `rgba(13, 17, 23, 0.06)`

## 4. Typography System

- **Display Headline:**
  - Font: Sans Grotesque Display dengan `letter-spacing: -0.035em` dan `font-weight: 800`.
  - Karakter: Lugas, presisi, tanpa em dash (`—`).
- **Telemetry & Metrics (Tabular Numbers):**
  - Font: Monospace / Tabular Sans (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`).
  - Digunakan khusus untuk rasio (`1:15`), suhu (`92°C`), gramasi (`15g`, `225ml`), dan waktu ekstraksi (`3m 15s`).
- **Body & Controls:**
  - Font: Clean System Humanist/Grotesque Sans (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`).
  - Ukuran nyaman, leading proporsional, keterbacaan tinggi (WCAG AA compliant).

## 5. UI Architecture & Sections

1. **Header Navigation:**
   - Wordmark teknis "RACIK", navigasi jangkar langsung (`#simulator`, `#ledger`, `#taksonomi`, `#protokol`), language switcher, dan tombol aksi autentikasi.
2. **Hero: Interactive Brew Simulator & Tasting Ledger:**
   - Headline teknis berenergi tinggi ("Presisi Setiap Tetes. Catatan Seduh Komunitas.").
   - Simulator interaktif live: pemilih resep (Artisan Pour-Over, Cold Brew Pandan, Ceremonial Matcha Oat), pengubah porsi takaran (1 Gelas, 2 Gelas, Teko 4x) dengan kalkulasi gramasi dinamis seketika, display rasio, suhu, dan catatan sensori.
3. **The Peracik Ledger (Curated Real Brews):**
   - Bukan kartu duplikat seragam; format lembar seduh asimetris yang menampilkan data ekstraksi nyata (biji/bahan, metode, rasio, waktu, peracik asli).
4. **Sensory Taxonomy (8 Drink Categories):**
   - Matriks kategori minuman terstruktur dengan indikator temperatur dan filter rute langsung ke katalog pencarian.
5. **The Open Protocol (Workflow):**
   - Tiga tahap alur racik yang ditampilkan layaknya dokumentasi alur kerja sains rasa: Input Takaran -> Kalibrasi Rasa -> Berbagi Jurnal Seduh (menghindari template 3-bulatan klise).
6. **Closing Invitation & High-Contrast Footer:**
   - Ajakan bergabung ke komunitas peracik dengan tautan rute yang valid dan semantik HTML lengkap.

## 6. Antislop Quality Locks

- [x] R-02: Tidak ada em dash (`—`) di seluruh salinan teks.
- [x] R-03: Tata letak responsif penuh, ukuran target sentuh minimum 44px, tanpa overflow horizontal.
- [x] R-17 & R-36: Tidak ada statistik atau klaim palsu (tidak ada "10k users" / "99.9% uptime").
- [x] R-18: Tidak ada testimoni palsu atau foto profil buatan AI.
- [x] R-24 & R-26: Semua tombol dan tautan memiliki fungsi nyata (ke rute atau section yang ada).
- [x] R-25: Seluruh teks memenuhi rasio kontras WCAG AA (minimum 4.5:1 untuk teks normal).
- [x] R-32 & R-39: Aksesibilitas keyboard lengkap (`:focus-visible`, `cursor: pointer`, ARIA yang valid).
