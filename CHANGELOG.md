# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

---

## [1.249.0] - 2026-12-31

### Detail Versi 1.249.0

#### ✨ Header aplikasi: tombol tema dan bahasa digabung dalam satu menu ⌄

- **Deskripsi:**

  - **Latar belakang:** header di semua halaman aplikasi berisi 5 tombol di kanan (tema, bahasa, asisten, notifikasi, profil). Deretannya panjang, dan di HP bagian atas terasa penuh.
  - **Perubahan:**
    - Tombol tema (ikon bulan) dan tombol bahasa (`ID`) diganti satu tombol panah **⌄** di kiri ikon asisten. Saat diklik, panah berputar ke atas dan panel kecil terbuka **ke bawah**, rata kanan dengan tombolnya.
    - Isi panel: **Mode gelap** dengan sakelar (seluruh baris bisa diklik), dan **Bahasa** dengan pilihan **ID | EN** (yang aktif tampak ditekan; mengklik pilihan yang sudah aktif tidak mengubah apa pun). Panel tetap terbuka setelah memilih; tertutup dengan klik di luar atau Escape.
    - Pilihan tema dan bahasa tetap tersimpan seperti sebelumnya, dan bahasa tetap sama dengan pilihan di situs publik.
    - Kalau tema atau bahasa disembunyikan lewat flag, barisnya tidak tampil dan nama tombol menyesuaikan ("Tema" atau "Bahasa"); kalau keduanya disembunyikan, tombol ⌄ tidak tampil.
    - Header halaman publik (login, landing) tidak berubah.
  - **Technical Notes:**
    - Baru: `components/layout/DisplayMenu.tsx` (tombol + `Popover` MUI dengan `Switch` dan `ToggleButtonGroup`), `components/layout/displayMenuRows.ts` (`displayMenuRows()` menentukan baris dari flag `themeSwitch`/`languageSwitch` dan `isDarkReadyPath`, `displayMenuLabelKey()`, urutan bahasa ID lalu EN)
    - `Topbar.tsx` memakai `<DisplayMenu />`; `LanguageSwitch.tsx` dihapus karena hanya dipakai di sana. `ThemeSwitch.tsx` tetap untuk halaman publik (hanya komentarnya diperbarui)
    - Teks baru id/en: `topbar.displayMenu`, `topbar.theme`, `topbar.darkMode`
  - **Rilis:** tidak butuh API baru. Flag `languageSwitch` dan `themeSwitch` tetap menentukan apakah tiap baris tampil.

- **🧪 Testing:**

  - **Tes baru:** 14 (`components/layout/displayMenu.test.ts`: baris menurut flag dan halaman, nama tombol, letak di kiri asisten, tombol lama hilang, panel terbuka ke bawah, sakelar dan pilihan bahasa, urutan ID/EN, teks id/en)
  - **Kesalahan sengaja:** 16 dicoba (mis. panel terbuka ke atas, sakelar terbalik, pilihan bahasa bisa dikosongkan, tombol tampil tanpa isi, EN di depan), semua 16 tertangkap
  - **Seluruh tes:** 2709 dari 2718 lulus. Yang gagal: 2 tes lama `languageSwitch`/`themeSwitch`, dan 7 tes `lib/api/omnichannel.credentials.test.ts` dari perubahan lain yang sudah ada di dev. tsc: hanya 5 error dari perubahan lain itu
  - **Browser** (API tiruan, data karangan, laptop 1440 dan HP 390×844): deretan tombol kanan header 274px → 197px (5 → 4 tombol), tidak meluber. Panel terbuka 9px di bawah tombol dan tetap di dalam layar di HP. Klik tulisan "Mode gelap" mengganti tema dan panel tetap terbuka; EN mengganti bahasa ("Dark mode", "Language", judul halaman "Notes"); setelah dimuat ulang tema gelap dan EN tetap terpilih; Escape menutup panel. Tampilan mode gelap rapi

---

## [1.248.0] - 2026-12-31

### Detail Versi 1.248.0

#### ✨ Catatan: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Catatan (`/notes`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Catatan hanya terlihat oleh pemiliknya, bukan oleh rekan satu perusahaan (API menyimpan catatan per pengguna, tanpa izin khusus)
    - Pengingat dikirim ke Notifikasi (ikon lonceng) mulai sehari sebelum waktunya; tanggal dan jam pengingat otomatis berisi waktu sekarang
    - Pencarian hanya membaca judul, bukan isi; Urutkan menyusun menurut waktu catatan dibuat, dan kalau belum dipilih, yang terbaru di atas
  - **Perubahan:** tombol **Panduan** di samping judul halaman, dan panduan yang terbuka sendiri sekali, sama seperti halaman lain:
    - **Ada catatan (6 langkah):** selamat datang, Tambah Catatan (dengan gambar jendela Tambah Catatan), cari dan urutkan, label pengingat kuning (catatan pertama), klik catatan (dengan gambar jendela Ubah Catatan, judul dan isi berupa bar abu-abu), ikon tempat sampah
    - **Belum ada catatan (4 langkah):** selamat datang, Tambah Catatan, cari dan urutkan, lalu tempat catatan akan muncul, dengan gambar contoh kartu catatan tanpa satu kata pun (semua isinya bar abu-abu)
    - Kalau daftar gagal dimuat, panduan tidak terbuka dan tombol **Panduan** nonaktif
    - Yang sudah menyelesaikan versi tanpa catatan melihat panduan lengkap sekali lagi setelah punya catatan
  - **Technical Notes:**
    - Baru: `lib/tours/notes.ts` (kunci `notes`, versi 2 lengkap / 1 tanpa catatan), `components/tour/previews/NotePreviews.tsx` (jendela Tambah/Ubah Catatan dan contoh kartu)
    - `app/(app)/notes/page.tsx`: penanda `note-add`, `note-search`, `note-sort`, `note-reminder`, `note-row`, `note-delete`, `note-empty`; `loadState` mencatat apakah muat terakhir berhasil (`response.ok`) untuk menentukan kapan panduan boleh mulai. Tampilan halaman tidak berubah
    - Teks panduan id/en di `t.tour.notes`; `previewChecks.ts` mengenal panduan `notes`
  - **Rilis:** tidak butuh API baru selain API panduan yang sudah dipakai halaman lain.

- **🧪 Testing:**

  - **Tes baru:** 24 (`NotePreviews.test.ts` 13: teks dan urutan gambar jendela sama dengan jendela aslinya, gambar Ubah tanpa placeholder, contoh kartu tanpa kata; `highlight.test.ts` 11: langkah, penanda di bagian yang benar, panduan menunggu daftar berhasil dimuat, versi, kunci, teks id/en)
  - **Kesalahan sengaja:** 19 kesalahan dicoba (mis. pengingat di dua kartu, muat gagal dianggap berhasil, gambar Ubah memakai "Simpan Catatan", ada kata di contoh kartu), semua 19 tertangkap
  - **Browser** (API tiruan, data karangan): 6 langkah di layar 1440 (id), 1366×650 (en, gelap), dan ponsel 390×844, tanpa tumpang tindih dan semua di dalam layar. Gambar tidak terpotong di laptop; di ponsel gambar jendela terpotong 111px, sama seperti gambar jendela di panduan lain. Tanpa catatan: 4 langkah, gambar contoh tidak terpotong. Daftar gagal: panduan tidak terbuka dan tombol **Panduan** nonaktif. Setelah ditutup, tombol **Panduan** membuka lagi dari "1 dari 6"

---

## [1.247.0] - 2026-12-31

### Detail Versi 1.247.0

#### ✨ Panduan Perusahaan: langkah Cari dan urutkan

- **Deskripsi:**

  - **Latar belakang:** saat panduan Perusahaan dibuat (1.241.0), tombol **Urutkan** belum berfungsi, jadi panduannya sengaja tidak menunjuknya. Sejak 1.244.0 tab Jelajahi, Tersimpan, dan Daftar sudah diurutkan oleh API.
  - **Perubahan:** langkah "Cari perusahaan" menjadi **Cari dan urutkan**. Sorotannya mencakup kolom cari dan tombol **Urutkan**, dengan gambar menu Urutkan tab Jelajahi (7 kolom, dua per baris). Teksnya menyebut bahwa Cari dan Urutkan hanya memakai perusahaan yang sudah ada di SmartSales, tidak mencari ke luar (API memang hanya membaca data tersimpan saat ada `sort_by`). Jumlah langkah tidak berubah.
  - **Technical Notes:**
    - `lib/tours/companies.ts`: `COMPANY_TABLE.sortable`, langkah `search` menunjuk `table-search` + `table-sort`
    - `CompanyPreviews.tsx`: gambar `search` memakai `SortPreview` (dua kolom, seperti panduan Kampanye)
    - Teks id/en `t.tour.companies.search` (judul, isi, keterangan gambar)
    - Versi panduan tidak dinaikkan: panduan ini belum dirilis ke staging/PROD
  - **Rilis:** tidak butuh API baru selain yang dibutuhkan 1.244.0.

- **🧪 Testing:**

  - **Tes:** 1 tes diganti (langkah cari menunjuk Urutkan, kolom gambar = kolom Urutkan tab Jelajahi, urutan dan namanya sama dengan judul kolom tabel) dan 1 tes teks diubah (isi dan gambar menyebut Urutkan dan SmartSales); `CompanyPreviews.test.ts` 29/29, `highlight.test.ts` 199/199
  - **Kesalahan sengaja:** 5 kesalahan dicoba, 4 tertangkap; 1 lolos karena tidak mengubah arti: kata "Urutkan" dihapus dari satu kalimat, tapi kalimat berikutnya ("Cari dan Urutkan …") masih menyebutnya
  - **Browser:** 12 langkah, semua gambar tidak terpotong; kotak "Cari dan urutkan" berada di bawah kolom cari dan tombol **Urutkan** sekaligus

---

## [1.246.1] - 2026-12-31

### Detail Versi 1.246.1

#### 🐛 Beranda (Dasbor): jawaban lama tidak lagi menimpa angka periode yang baru

- **Deskripsi:**

  - **Root Cause:** setiap bagian Beranda (kartu angka dan Deal Teratas, Funnel Penjualan, Performa Produk) menulis jawaban API apa pun yang datang, dalam urutan datangnya. Kalau **30 Hari Terakhir** lalu **Bulan Ini** diklik cepat, atau asisten menyimpan deal saat halaman sedang memuat, jawaban yang lebih lama bisa datang terakhir dan menimpa angka periode yang baru, padahal tombol **Bulan Ini** yang menyala. Tanda memuat juga bisa hilang terlalu cepat, karena muat yang lama ikut mematikannya.
  - **Perubahan:** setiap bagian mencatat muat terbarunya. Hanya jawaban muat terbaru yang mengisi angka, pesan gagal, dan mematikan tanda memuat; jawaban lama yang datang belakangan diabaikan. Ini juga berlaku untuk ganti periode Performa Produk dan tombol Mingguan/Bulanan di Funnel. Saat rentang khusus Performa Produk baru setengah dipilih, muat periode tidak lagi menyalakan tanda memuat produk.
  - **Technical Notes:**
    - Baru: `components/dashboard/latestRequest.ts` (`latestRequest()`: `start()` memberi nomor muat, `isLatest()` mengecek apakah masih yang terbaru)
    - `DashboardClient.tsx`: satu pencatat per bagian (`cardsLoad`, `funnelLoad`, `productsLoad`) di `fetchAll`, `fetchProductsOnly`, dan `fetchFunnelOnly`
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 13 (`latestRequest.test.ts`: pencatat muat, simulasi dua muat dengan jawaban lama datang terakhir, dan setiap tulisan/tanda memuat di `fetchAll`, `fetchProductsOnly`, `fetchFunnelOnly` memakai pencatatnya)
  - **Kesalahan sengaja:** 16 kesalahan dicoba (mis. kartu, funnel, atau produk ditulis oleh muat lama, muat lama mematikan tanda memuat, pesan gagal lama tampil), semua 16 tertangkap
  - **Browser:** **30 Hari Terakhir** diklik (jawabannya sengaja ditahan 2,5 detik dan berisi Rp 777.000.000), lalu **Bulan Ini** (Rp 200.000.000). Kode baru: kartu menampilkan Rp 200.000.000 sejak 0,5 detik dan tetap begitu setelah jawaban lama datang. Kode sebelumnya (dev): kartu berubah menjadi Rp 777.000.000 saat jawaban lama datang, padahal **Bulan Ini** yang menyala

---

## [1.246.0] - 2026-12-30

### Detail Versi 1.246.0

#### ✨ Bantuan › QA › Review baru: cari tiket atau percakapan, tidak perlu menempel ID

- **Deskripsi:**

  - **Latar belakang:** form **Review baru** meminta **ID subjek**, yaitu UUID tiket atau percakapan yang harus disalin dari URL-nya.
  - **Perubahan:**
    - Kolom **ID subjek** diganti kotak cari **Subjek** yang mengikuti **Jenis subjek** (Tiket atau Percakapan)
    - Saat dibuka langsung tampil 20 yang terbaru. Ketik untuk mencari di seluruh perusahaan: tiket menurut nomor, judul, atau nama pelanggan; percakapan menurut nama, email, nomor, judul, atau pesan terakhir. Percakapan dari semua kanal ikut, termasuk widget website
    - Tiap pilihan dua baris: nomor dan judul tiket (percakapan: judul atau pesan terakhirnya), lalu pelanggan, kanal, agen, dan tanggal dibuat. Nama tampil apa adanya dari API; kanal memakai label yang sama dengan Workspace
    - Mengganti **Jenis subjek** mengosongkan pilihan (tiket bukan percakapan)
    - Simpan tanpa memilih: "Pilih tiket dulu." atau "Pilih percakapan dulu."
    - Dibuka dari detail tiket atau dari Workspace: subjeknya tetap terkunci seperti sebelumnya
  - **Technical Notes:**
    - API baru `searchQaSubjects` (`GET /support/qa/subjects?subject_type=&q=&limit=`), kata kunci dipotong 200 karakter; hook `useQaSubjects` (cache per jenis dan kata kunci; daftar lama tetap tampil selama mencari, tapi tidak pernah daftar jenis yang lain)
    - Komponen baru `QaSubjectPicker.tsx` dan helper `qaSubjects.ts`; `id` yang dipilih dikirim sebagai `subject_id`
    - Teks lama `subjectIdPlaceholder` dan `subjectIdHint` dihapus
  - **Rilis:** butuh API ≥ 1.204.0 (ada di DEV). Dengan API lama (staging/PROD sekarang) kotak cari hanya menampilkan pesan gagal dari API, jadi **Review baru** dari halaman QA tidak bisa dipakai. Jangan dirilis ke staging/PROD sebelum API-nya ada di sana.

- **🧪 Testing:**

  - **Tes baru:** 22 tes di `components/support/qa/qaSubjectSearch.test.ts`: alamat permintaan (jenis, kata kunci dipangkas dan dipotong 200, limit 20, tanpa `q` kalau kosong), pesan gagal dari API diteruskan, daftar lama hanya dipakai untuk jenis yang sama, mengetik mencari tapi memilih tidak, pilihan tetap ada di daftar, teks baris (judul kosong, kanal, agen, tanggal rusak), dan form (id terpilih disimpan, ganti jenis mengosongkan, pesan "Pilih … dulu", mode terkunci tetap)
  - **Kesalahan sengaja:** 18, semua tertangkap
  - **Browser:** (API palsu dengan data karangan, Chrome tanpa layar, 1440×900): saat dibuka tampil 20 tiket terbaru, masing-masing dua baris; ketik "tck-0028" → dikirim sebagai `q`; setelah dipilih kolom berisi "TCK-0028 · (tanpa judul) · Pelanggan Uji 3" tanpa pencarian baru; ganti ke Percakapan mengosongkan pilihan; kanal tampil Web Widget, WhatsApp, Email, dan nilai yang tidak dikenal ("telegram") apa adanya; Simpan draf tanpa subjek → "Pilih percakapan dulu.". Diperbaiki setelah dilihat: placeholder percakapan terpotong (dipendekkan menjadi "Cari nama, email, nomor, atau pesan"), dan baris kedua yang panjang memotong tanggal (sekarang turun ke baris berikutnya).

---

## [1.245.0] - 2026-12-30

### Detail Versi 1.245.0

#### ✨ Beranda: Funnel Penjualan mengikuti tahapan Pipeline perusahaan

- **Deskripsi:**

  - **Latar belakang:** Funnel Penjualan selalu menampilkan enam tahap tetap (Prospek, Terkualifikasi, Negosiasi, Proposal, Closed - Won, Closed - Lost). Perusahaan yang mengubah tahapannya (ganti nama, tambah, atau hapus tahap) melihat tahap yang tidak ada di Pipeline mereka, dan deal di tahap tambahan tidak terhitung.
  - **Perubahan:**
    - Satu batang per tahap dari daftar `stages` di API, dengan urutan dan nama yang sama persis dengan halaman Pipeline. Nama tidak diterjemahkan, sama seperti di Pipeline (contoh katalog bawaan: "Prospect", bukan "Prospek")
    - Jumlah tiap tahap dijumlahkan dari semua periode yang dikirim API
    - Tahap yang tidak aktif atau sudah dihapus hanya muncul kalau masih ada deal-nya, di tempat yang diberikan API
    - Enam angka lama tidak ditambahkan lagi, jadi tidak ada deal yang terhitung dua kali
    - API yang belum mengirim `stages`: tetap enam tahap lama dengan label terjemahan, seperti sebelumnya
  - **Technical Notes:** helper baru `components/dashboard/funnelStages.ts` (`funnelBars`) menggantikan penjumlahan enam kolom di `DashboardClient.tsx`; tipe `FunnelPeriodData` dapat `stages?`
  - **Rilis:** tahapan sendiri butuh API ≥ 1.204.0 (ada di DEV); API lama tetap jalan dengan enam tahap. Tim BE minta dikabari sebelum dirilis (untuk artikel panduan). Pilihan Mingguan/Bulanan tidak berubah.

- **🧪 Testing:**

  - **Tes baru:** 11 tes di `components/dashboard/funnelStages.test.ts`: urutan dan nama dari API tanpa terjemahan, jumlah dari semua periode, enam angka lama tidak ditambahkan, tahap dengan 0 deal tetap ada, tahap yang hanya ada di periode lain tetap di tempatnya, data rusak dilewati, cadangan enam tahap untuk API lama, Beranda memakai helper ini
  - **Kesalahan sengaja:** 7, semua tertangkap
  - **Browser:** (API palsu dengan data karangan, Chrome tanpa layar, 1440×900), dua periode: batangnya Prospect, Demo Produk, Tahap Lama, Proposal, Closed - Won, Closed - Lost dengan jumlah dari kedua periode (8, 5, 1, 4, 16, 2); API tanpa `stages`: Prospek, Terkualifikasi, Negosiasi, Proposal, Closed - Won, Closed - Lost seperti sebelumnya.

---

## [1.244.0] - 2026-12-30

### Detail Versi 1.244.0

#### ✨ Data Intelligence › Perusahaan: urutkan kolom di tab Jelajahi, Tersimpan, dan Daftar

- **Deskripsi:**

  - **Latar belakang:** judul kolom di ketiga tab bisa diklik dan panah urutnya muncul, tapi urutan baris tidak berubah: tabel menunggu server mengurutkan, dan halaman tidak pernah mengirim urutannya.
  - **Perubahan:**
    - Klik judul kolom untuk mengurutkan (teks mulai dari A, angka mulai dari yang terbesar), klik lagi untuk membalik, klik ketiga kembali ke urutan bawaan. Server yang mengurutkan semua data, bukan hanya baris yang sudah tampil. Menu **Urutkan** di atas tabel hanya menampilkan kolom yang bisa diurutkan
    - Kolom yang bisa diurutkan: **Nama Perusahaan**, **Industri**, **Lokasi**, **Karyawan**, **Status**, **Sumber**; tab **Jelajahi** juga **Keyakinan**. Di **Tersimpan** dan **Daftar**, Keyakinan tidak lagi menampilkan panah urut (API tidak bisa mengurutkannya di sana)
    - Urutan bawaan: **Jelajahi** paling cocok, **Tersimpan** terakhir disimpan, **Daftar** terakhir ditambahkan. Perusahaan tanpa nilai di kolom itu selalu di bawah
    - Ekspor "semua baris" di **Jelajahi** dan **Tersimpan** ikut urutan yang dipilih
    - Catatan perilaku API: di **Jelajahi**, saat diurutkan (sama seperti saat mencari atau membuka halaman 2 ke atas) API hanya mengambil dari perusahaan yang sudah tersimpan, paling banyak 300 yang paling cocok, tanpa pencarian baru ke sumber luar
  - **Technical Notes:**
    - Helper baru `companySort.ts` (`companySortParams`, kolom per tab); `CompanyTable` dapat prop `sortableColumns` (bawaan: tidak ada)
    - `sort_by`/`sort_order`: di body pencarian **Jelajahi**, di query `my-target-companies` dan `company-lists/{id}/members`; kunci cache anggota daftar ikut urutan
    - Filter banyak pilihan di **Tersimpan** sudah jalan tanpa perubahan di FE
  - **Rilis:** butuh API ≥ 1.204.0 (ada di DEV). Dengan API lama urutan diabaikan server, sama seperti sekarang.

- **🧪 Testing:**

  - **Tes baru:** 23 tes di `components/data-intelligence/companies/companySort.test.ts`: urutan yang dikirim (kosong, naik/turun, hanya kolom pertama, Keyakinan hanya di Jelajahi), kolom yang bisa diklik, alamat dan body permintaan ketiga API, kunci cache, dan sambungan di halaman (pencarian dan ekspor, guard di tab Daftar); diubah: 1 tes di `companiesListsPermission.test.ts` (anggota daftar dimuat dengan urutannya) dan 1 tes di `CompanyPreviews.test.ts` (panduan Perusahaan tetap tidak menunjuk Urutkan; pernyataan bahwa halaman tidak mengirim urutan dihapus)
  - **Kesalahan sengaja:** 18, semua tertangkap
  - **Browser:** (API palsu dengan data karangan, Chrome tanpa layar, 1440×900):
    - **Jelajahi** (45 perusahaan): 7 kolom berpanah. Karyawan klik 1 → terbesar dulu (104, 101, 100, …), klik 2 → terkecil dulu (5, 11, 12, …), klik 3 → urutan bawaan lagi; Lokasi → A–Z. Permintaan berisi `sort_by`/`sort_order`, dan urutannya tersimpan di alamat halaman
    - **Tersimpan:** 6 kolom berpanah (tanpa Keyakinan); Lokasi naik lalu turun
    - **Daftar:** Nama Perusahaan dan Industri terurut; tidak ada permintaan berulang saat halaman diam

---

## [1.243.4] - 2026-12-30

### Detail Versi 1.243.4

#### 🐛 Data Intelligence › Kepatuhan › Daftar Pengecualian: cari, filter jenis, dan halaman lewat API

- **Deskripsi:**

  - **Root Cause:** halaman hanya memuat 20 entri pertama, lalu mencari dan menyaring di browser. Entri ke-21 dan seterusnya tidak pernah tampil dan tidak bisa ditemukan lewat pencarian.
  - **Perubahan:**
    - Pencarian dikirim ke API dan mencocokkan kolom **Alasan** saja (nilainya disimpan sebagai hash, jadi email atau nomor tidak bisa dicari). Placeholder "Cari alamat atau domain" menjadi "Cari alasan"
    - Filter **Jenis** dikirim ke API (email, phone, domain, organization_id)
    - Menggulir memuat 25 entri berikutnya; jumlah total dari API
    - Tidak ada hasil karena pencarian atau filter: "Tidak ada entri yang cocok", dengan penjelasan bahwa yang dicari hanya Alasan
    - Urut kolom dimatikan (API tidak mengurutkan)
    - Setelah menambah atau menghapus entri, daftar dimuat ulang dari atas
  - **Technical Notes:** `fetchSuppressionEntries` dapat `search` (dipotong 200 karakter) dan `entry_type`; helper baru `suppressionParams.ts`; halaman memakai `useListRefresh` dan `markListsStale` seperti tabel lain
  - **Rilis:** butuh API ≥ 1.204.0 (ada di DEV). Dengan API lama, server mengabaikan pencarian dan filter (semua entri tampil).

- **🧪 Testing:**

  - **Tes baru:** 13 tes di `components/data-intelligence/compliance/suppressionSearch.test.ts`
  - **Kesalahan sengaja:** 13, semua tertangkap
  - **Browser:** (API palsu dengan data karangan, Chrome tanpa layar, 1440×900): awalnya 25 baris; digulir memuat halaman 2 dan 3 (60 baris); cari "nomor" → dikirim sebagai `search`, 12 baris dan semuanya "Nomor salah"; kata yang tidak ada → "Tidak ada entri yang cocok"; tidak ada panah urut di judul kolom.

---

## [1.243.3] - 2026-12-30

### Detail Versi 1.243.3

#### 🐛 Pengaturan › Pengguna: pesan undangan menjadi "sedang dikirim"

- **Deskripsi:**

  - **Root Cause:** API sekarang mengirim email undangan di latar belakang, jadi saat pesan muncul emailnya belum tentu sudah terkirim. Pesan lama berbunyi seolah sudah terkirim ("Undangan dikirim ke …", "Undangan dikirim ulang"), dan mengubah email pengguna yang masih Pending (yang juga mengirim undangan baru) hanya berbunyi "Pengguna diperbarui".
  - **Perubahan:**
    - **Tambah pengguna:** "Undangan sedang dikirim ke {email}. Minta penerimanya mengecek folder spam juga."
    - **Kirim ulang undangan** (menu ⋮ pengguna): judul "Undangan sedang dikirim", isi "Undangan baru sedang dikirim ke {email}. Tautan sebelumnya tidak berlaku lagi."
    - **Edit pengguna** yang masih Pending dan emailnya diganti: "Pengguna diperbarui" dengan isi "Undangan baru sedang dikirim ke {email}. Tautan sebelumnya tidak berlaku lagi." Edit lainnya tetap "Pengguna diperbarui"
    - Bahasa Inggris ikut diganti ("is being sent")
  - **Technical Notes:** helper baru `components/users/invitationOnEdit.ts`. Undangan yang dikirim API karena pindahan pengguna yang belum selesai tidak bisa dikenali dari FE, jadi pesannya tetap "Pengguna diperbarui".
  - **Rilis:** hanya teks; aman dengan API lama.

- **🧪 Testing:**

  - **Tes baru:** 8 tes di `components/users/invitationMessages.test.ts`
  - **Kesalahan sengaja:** 7, semua tertangkap
  - **Browser:** belum dicek (hanya teks pesan).

---

## [1.243.2] - 2026-12-30

### Detail Versi 1.243.2

#### 🐛 Analitik › Dasbor: bagian yang gagal dimuat menampilkan kotak gagal dan tombol Coba lagi

- **Deskripsi:**

  - **Root Cause:** kalau permintaan ke API gagal (misalnya server error atau koneksi putus), bagian itu tampil seperti tidak ada data: kartu ringkasan menunjukkan 0, Tren Penjualan menulis belum ada data. Pengguna mengira memang belum ada penjualan.
  - **Perubahan:**
    - Tiap bagian punya kotak gagal sendiri: kartu ringkasan, **Tren Penjualan**, **Ringkasan Performa Tim**, **Peringkat Performa**, **Aktivitas Terbaru**
    - Kotaknya merah, berisi "⚠️ Gagal memuat data", pesan dari API apa adanya (tidak diterjemahkan), dan tombol **Coba lagi** yang memuat ulang bagian itu saja (nonaktif selama memuat)
    - Bagian lain tetap tampil seperti biasa
    - Panduan halaman tidak muncul sendiri selama ada bagian yang gagal
  - **Technical Notes:** komponen baru `components/analytics/SectionError.tsx`; tiap query di `AnalyticsDashboardClient.tsx` memakai `isError`, `error`, `refetch`, `isFetching`
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 15 tes di `components/analytics/analyticsSectionErrors.test.ts` (urutan kotak per bagian, tombol Coba lagi, pesan API, tampilan); 1 tes diubah di `lib/tours/highlight.test.ts` (panduan menunggu tanpa bagian yang gagal)
  - **Kesalahan sengaja:** 7, semua tertangkap
  - **Browser:** (API palsu dengan data karangan, Chrome tanpa layar, 1440×900): Tren Penjualan gagal → kotak merah dengan pesan API ("Analytics service unavailable"), kartu dan bagian lain tetap tampil, panduan tidak muncul sendiri; **Coba lagi** setelah API pulih → grafik tampil; kartu ringkasan gagal → kotak di tempat kartu, tombol **Panduan** nonaktif.

---

## [1.243.1] - 2026-12-30

### Detail Versi 1.243.1

#### 🐛 Analitik › Dasbor: subjudul Tren Penjualan menjadi "per hari"

- **Deskripsi:**

  - **Root Cause:** subjudulnya "Tren performa per minggu, {dari} – {sampai}" (sejak 1.240.2), padahal tiap titik grafik adalah satu hari. Halaman meminta API dengan periode `weekly`, dan API memberi satu titik per hari dari tanggal awal sampai akhir. Contoh Bulan Ini: 01 Dec, 02 Dec, … 30 Dec.
  - **Perubahan:** subjudul menjadi "Tren performa per hari, 1 Des 2026 – 30 Des 2026" (bahasa Inggris: "Daily performance trend, Dec 1, 2026 – Dec 30, 2026"). Grafik dan permintaan ke API tidak berubah.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes:** 1 tes baru dan 1 tes diubah di `components/analytics/salesTrendRange.test.ts`: subjudul bahasa Indonesia memakai "per hari", bahasa Inggris "Daily", tanpa kata minggu/week
  - **Kesalahan sengaja:** 3, semua tertangkap
  - **Browser:** belum dicek setelah perubahan teks ini (hanya teks di kamus bahasa).

---

## [1.243.0] - 2026-12-30

### Detail Versi 1.243.0

#### ✨ Analitik › Dasbor: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** Dasbor Analitik (`/analytics/dashboard`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Angkanya hanya dari deal yang Won, dihitung pada perkiraan tanggal tutup. File Ekspor memakai tanggal terakhir deal berubah, sama seperti Beranda
    - Tren Penjualan paling banyak 3 sales
    - Ringkasan Performa Tim punya periode sendiri (awalnya tanggal 1 bulan ini sampai hari ini) dan paling banyak 20 orang
    - Peringkat Performa dihitung sepanjang waktu (10 sales), dan Aktivitas Terbaru (5 terakhir) juga tidak mengikuti periode
  - **Perubahan:**
    - Tombol **Panduan** di samping judul **Dasbor Analitik**, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 11 langkah:
      - Pengenalan, termasuk aturan cabang: angka hanya mencakup sales di cabang sendiri, kecuali perannya boleh melihat semua cabang
      - Pilih periode: 30 Hari Terakhir, Bulan Ini, Pilih Rentang Tanggal; bagian mana yang mengikutinya; perbedaan tanggal dengan Beranda
      - Pilih Format dan Ekspor: file-nya sama dengan Ekspor di Beranda
      - Total Penjualan (jumlah unit × harga produk), beserta arti angka dalam kurung (hijau naik, merah turun, abu-abu tetap)
      - Tingkat Konversi: Won dibagi Won dan Lost
      - Performa Terbaik (tidak dibandingkan dengan periode sebelumnya)
      - Rata-rata Nilai Deal
      - Tren Penjualan: satu garis per sales, paling banyak 3
      - Ringkasan Performa Tim dan periodenya sendiri
      - Peringkat Performa: arti Tingkat Konversi dan Deal Ditutup di tabel itu
      - Aktivitas Terbaru
    - Langkah Ekspor muncul untuk semua orang. Halaman ini memang butuh izin `analytics`, begitu juga Ekspor
    - **Belum ada deal Won dalam periode itu:** langkah Tren Penjualan diganti satu langkah yang menunjuk tempat grafik akan muncul, dengan gambar contoh grafiknya. Setelah ada deal Won, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Data sedang dimuat atau angka gagal dimuat:** panduan tidak muncul dan tombol Panduan tidak aktif
    - **Gambar:** contoh kartu Tren Penjualan dengan 3 garis karangan dan warna garis yang sama dengan grafik asli. Nama dan total tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/analytics.ts` dengan key `analytics.dashboard`. Belum ada deal Won memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru di `AnalyticsDashboardClient.tsx`: `analytics-date-range`, `analytics-quick-filter`, `analytics-export-format`, `analytics-export`, `analytics-stat-sales/-conversion/-top/-average`, `analytics-trend` (atau `analytics-trend-empty` kalau kosong), `analytics-team`, `analytics-ranking`, `analytics-activity`. Tampilan halaman tidak berubah
    - Gambar ada di `components/tour/previews/AnalyticsPreviews.tsx`
  - **Temuan, belum diperbaiki:**
    - **Subjudul Tren Penjualan "Tren performa per minggu" tidak tepat:** tiap titik di grafik adalah satu hari. Diperbaiki di 1.243.1. Teks panduan menyebut "pada tanggal itu", tanpa "per minggu" atau "per hari"
    - **Kalau API Analitik gagal, tidak ada pesan gagal:** kartu angka hilang, bagian lain bertuliskan "Belum ada data"
    - Label tanggal di sumbu grafik berbahasa Inggris (02 Dec), langsung dari API, jadi tidak diterjemahkan
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per catatan terakhir belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.

- **🧪 Testing:**

  - **Tes baru:** 20 tes (13 di `lib/tours/highlight.test.ts`, 7 di `components/tour/previews/AnalyticsPreviews.test.ts`). Yang dicek:
    - Jumlah langkah 11, dengan dan tanpa deal Won; versi kosong dan lengkap; panduan muncul lagi setelah ada deal Won
    - Panduan menunggu semua bagian dimuat dan tidak muncul tanpa angka; dipilih dari Tren Penjualan
    - Urutan langkah kartu sama dengan urutan kartu di halaman; angka 3, 20, 10 dan 5 di teks sama dengan yang diminta halaman ke API
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, kartu dan kolom di teks (id dan en)
    - Gambar: warna garis sama dengan grafik, 3 garis, judulnya, tanpa data dan tanpa yang bisa diklik
  - **Kesalahan sengaja:** 24, semua tertangkap
  - **Seluruh tes (sekali jalan untuk 1.242.1–1.243.0):** 2550 dari 2552 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Kesalahan sengaja dijalankan dari PowerShell (40 untuk semua versi ini; 39 tertangkap, 1 tidak mengubah perilaku, lihat 1.242.1), dengan cek awal bahwa tesnya lulus
  - **Browser (Chrome),** dengan data karangan dan API tiruan, dari salinan proyek terpisah (server dev di port 3100 tidak disentuh):
    - Dengan deal: 11 langkah, urutan dan penanda benar
    - Belum ada deal Won: 11 langkah, langkah ke-8 menunjuk grafik kosong dengan gambar contoh (tidak terpotong)
    - Angka gagal dimuat: panduan tidak muncul, tombol Panduan tidak aktif
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap), serta HP 390×844
    - Masih kurang: di layar pendek dan HP, kartu langkah menutupi sebagian bagian yang besar (filter, Tren Penjualan, Peringkat Performa), karena kartunya lebih tinggi dari ruang yang tersisa; judul bagiannya tetap terlihat. Sama seperti panduan sebelumnya
  - **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.242.3] - 2026-12-30

### Detail Versi 1.242.3

#### 🐛 Detail Mailing List dan detail Grup WA: tab yang dibuka tetap ada setelah halaman dimuat ulang

- **Deskripsi:**

  - **Root Cause:** sama seperti Perusahaan di 1.241.13. Halaman menulis `?tab=` ke alamat lewat navigasi router, yang menunggu jawaban server dulu. Tabel yang terbuka bersama tab baru menulis alamat yang masih ia lihat (tab lama, atau tanpa tab), dan navigasi halaman dibatalkan. Ini terjadi kalau jawaban server lambat, seperti di jaringan HP:
    - **Email Marketing › Mailing List › detail:** klik **Kampanye Terkirim**, lalu muat ulang (F5): yang terbuka **Subscriber**
    - **WhatsApp Marketing › Grup › detail:** dibuka di tab kampanye, klik **Penerima**, lalu muat ulang: yang terbuka tab kampanye lagi
  - **Perubahan:** tab langsung ditulis ke alamat. Memuat ulang membuka tab yang sama, dengan pencarian tabelnya.
  - **Technical Notes:**
    - `MailingListDetailClient.tsx` dan `app/(app)/whatsapp-marketing/group-broadcasting/[id]/page.tsx`: `window.history.replaceState` menggantikan `router.replace` di `handleTabChange`
    - Sinkronisasi alamat tabel bersama (`useUrlSync`) tidak diubah
    - Dicek, tidak terpengaruh: Pengaturan › Custom Fields (tab dibaca dari alamat, tabelnya tidak dibuka ulang). Smart Capture memakai satu tabel untuk kedua tab, jadi menurut kodenya aman; tidak dites di browser
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 8 tes di `components/ui/super-table/tabInAddress.test.ts` (4 per halaman): alamat ditulis langsung, bukan lewat router; pencarian dan halaman tabel tetap ada di samping tab; tab dibaca lagi saat halaman dibuka; halaman memang punya tabel yang menulis alamat
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Browser,** dengan jaringan dilambatkan 500 ms per permintaan:
    - Kode lama: klik **Kampanye Terkirim**, alamat tetap tanpa `?tab=` bahkan 9 detik kemudian, dan setelah dimuat ulang terbuka **Subscriber**. Di Grup WA, klik **Penerima**, alamat tetap `?tab=campaigns`. Di jaringan lokal yang cepat masalahnya tidak muncul
    - Kode baru: kedua halaman, dua arah, tab tetap sama setelah dimuat ulang (`?tab=campaigns` / `?tab=subscribers`, `?tab=recipients` / `?tab=campaigns`). Perusahaan (1.241.13) juga lulus dengan jaringan lambat.

---

## [1.242.2] - 2026-12-30

### Detail Versi 1.242.2

#### 🐛 Breadcrumb: halaman awal disebut "Beranda" di semua halaman

- **Deskripsi:**

  - **Root Cause:** breadcrumb pertama tidak sama di semua halaman. Notifikasi, Profil dan Beranda menulis **Beranda**, tetapi:
    - **Kontak** menulis **Dasbor**
    - **Catatan** menulis **Dashboard** dalam bahasa Inggris walaupun bahasa Indonesia dipilih, karena nama menu "Dashboard" tidak ada di daftar terjemahan menu
    - **Inbox** memakai judul halaman Dasbor (**Dasbor**)
  - **Perubahan:** di ketiga halaman itu breadcrumb pertama menjadi **Beranda** (bahasa Inggris: **Home**). Tujuan klik tidak berubah.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 8 tes di `components/layout/homeBreadcrumb.test.ts`: breadcrumb pertama Kontak, Catatan, Inbox, Notifikasi, Profil, Pengaturan Profil dan Beranda adalah Beranda / Home; tidak ada halaman yang memakai nama menu yang tidak ada di daftar terjemahan
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Browser:** bahasa Indonesia dan Inggris, di `/contact`, `/notes`, `/inbox`, `/notifications` dan `/dashboard`: semuanya Beranda / Home. Sebelumnya: Kontak "Dasbor", Catatan "Dashboard".

---

## [1.242.1] - 2026-12-30

### Detail Versi 1.242.1

#### 🐛 Beranda (Dasbor): ganti periode memuat data sekali, bukan dua kali

- **Deskripsi:**

  - **Root Cause:** `DashboardClient.tsx` punya dua efek: satu bereaksi pada tombol periode (30 Hari Terakhir / Bulan Ini), satu pada tanggal dan juga tombol periode. Klik tombol periode menjalankan keduanya, jadi keempat permintaan (angka, funnel, performa produk, deal teratas) dikirim dua kali. Sama halnya klik tombol periode saat rentang tanggal terpilih. Hasilnya benar, hanya permintaannya dobel. Di mode pengembangan (`npm run dev`) halaman bahkan dimuat 3 kali saat dibuka.
  - **Perubahan:** satu kali muat untuk setiap ganti periode: klik tombol periode, rentang tanggal lengkap, atau menghapus rentang. Tanggal pertama saja belum memuat apa-apa (sama seperti sebelumnya). Tampilan tidak berubah.
  - **Technical Notes:**
    - `components/dashboard/quickFilter.ts`: `cardPeriodKey()` (periode sebagai satu kunci: rentang lengkap, kalau tidak ada tombol periode; `null` selama rentang baru setengah dipilih) dan `periodToLoad()`
    - `DashboardClient.tsx`: dua efek lama diganti satu efek pada kunci itu; `loadedPeriod` mengingat periode yang angkanya sedang tampil. Muat pertama tetap dari efek saat halaman dibuka
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 16 tes di `components/dashboard/quickFilter.test.ts`: kunci periode (3); simulasi klik dan pilih tanggal, menghitung berapa kali dimuat (9); halaman hanya punya satu efek periode, mengingat periode yang dimuat, dan tidak memuat ulang saat dibuka (4). Satu cek impor lama ditulis ulang
  - **Kesalahan sengaja:** 8, 7 tertangkap. Yang lolos (menghapus cek `key !== null` di `periodToLoad`) tidak mengubah perilaku, karena hasilnya tetap `null`. Dua cek ditambahkan setelah putaran pertama menemukan celah: halaman harus mengingat periode yang dimuat (kalau tidak, Bulan Ini → 30 Hari Terakhir → Bulan Ini tidak memuat ulang di klik terakhir), dan efeknya bereaksi pada kunci periode
  - **Browser,** menghitung permintaan angka ke API tiruan (sebelum → sesudah):
    - Membuka halaman (mode pengembangan): 3 → 1
    - Klik **30 Hari Terakhir**: 2 → 1
    - Pilih tanggal 1: 0 → 0; pilih tanggal 15: 1 → 1 (alamat permintaan dan teks "01 Des - 15 Des 2026" benar, tombol periode tidak menyala)
    - Klik **Bulan Ini** saat rentang terpilih: 2 → 1, tombol **Bulan Ini** menyala, permintaan memakai tanggal 1–30 Desember.

---

## [1.242.0] - 2026-12-30

### Detail Versi 1.242.0

#### ✨ Beranda (Dasbor): panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** Beranda (`/dashboard`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Angka dihitung dari deal yang Won, menurut tanggal terakhir deal berubah
    - Angka dalam kurung membandingkan dengan periode sebelumnya yang sama panjang
    - Kartu Nilai Deal Teratas berhenti di 50 Deal
    - Performa Produk punya pilihan periode sendiri, tidak mengikuti filter di atas
  - **Perubahan:**
    - Tombol **Panduan** di samping judul **Dasbor**, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 10 langkah:
      - Pengenalan
      - Pilih periode: 30 Hari Terakhir, Bulan Ini, Pilih Rentang Tanggal; bagian mana yang mengikutinya
      - Pilih Format dan Ekspor
      - Total Nilai Penjualan, beserta arti angka dalam kurung (hijau naik, merah turun, abu-abu tetap)
      - Nilai Deal Teratas (jumlah deal Won, berhenti di 50)
      - Rata-rata Nilai Deal
      - Funnel Penjualan
      - Performa Produk dan periodenya sendiri
      - Tombol Detail, dengan gambar jendela Performa Produk
      - Deal Teratas
    - **Tanpa izin `analytics`:** langkah Ekspor tidak muncul (9 langkah), karena tombolnya memang tersembunyi untuk mereka
    - **Belum ada deal Won dalam periode itu:** langkah Deal Teratas diganti satu langkah yang menunjuk tempat deal akan muncul, dengan gambar contoh tabelnya. Setelah ada deal Won, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Data sedang dimuat atau gagal dimuat:** panduan tidak muncul dan tombol Panduan tidak aktif
    - Judul **Dasbor** dan breadcrumb **Beranda** sekarang digambar oleh halaman Dasbor sendiri (sebelumnya oleh file halaman). Tampilannya sama
    - **Gambar:** jendela Performa Produk (setelah Detail diklik) dan contoh tabel Deal Teratas. Nama dan nilai tampil sebagai garis abu-abu, tanpa data
    - Panduan tidak menyebut tombol Mingguan/Bulanan di Funnel Penjualan, karena keputusannya masih menunggu PO
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/dashboard.ts` dengan key `dashboard`. Belum ada deal Won memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru di `DashboardClient.tsx`: `dashboard-date-range`, `dashboard-quick-filter`, `dashboard-export-format` dan `dashboard-export` (hanya dengan `analytics`), `dashboard-stat-sales/-deals/-average`, `dashboard-funnel`, `dashboard-products`, `dashboard-product-detail`, `dashboard-top-deals` (atau `dashboard-top-deals-empty` kalau kosong). Tampilan halaman tidak berubah
    - `app/(app)/dashboard/page.tsx` tinggal membungkus `DashboardClient`, yang sekarang memasang `PageHeader` beserta tombol Panduan
    - Gambar ada di `components/tour/previews/DashboardPreviews.tsx`
  - **Temuan, belum diperbaiki:**
    - **Nilai Deal Teratas** berhenti di 50 (API: `top_deals_limit`, bawaan 50, maksimal 50), tetapi persen perubahannya dihitung dari jumlah deal Won yang sebenarnya. Contoh: 80 deal Won bulan ini dan 40 bulan lalu tampil "50 Deal (+100%)". Perlu keputusan BE/PO
    - **Klik 30 Hari Terakhir atau Bulan Ini memuat semua data dua kali**, karena dua efek di `DashboardClient.tsx` sama-sama bereaksi pada perubahan tombol. Hasilnya benar, hanya permintaannya dobel
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per catatan terakhir belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.

- **🧪 Testing:**

  - **Tes baru:** 22 tes (12 di `lib/tours/highlight.test.ts`, 10 di `components/tour/previews/DashboardPreviews.test.ts`). Yang dicek:
    - Jumlah langkah: 10 lengkap, 9 tanpa `analytics`; versi kosong dan lengkap; panduan muncul lagi setelah ada deal Won
    - Panduan menunggu semua data (angka, funnel, produk) dan tidak muncul saat gagal; dipilih dari Deal Teratas
    - Urutan langkah kartu sama dengan urutan kartu di halaman; Ekspor hanya dengan `analytics`
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol dan bagian di teks (id dan en); teks tidak menyebut Mingguan/Bulanan
    - Gambar sama dengan kodenya: kolom jendela Performa Produk dan periode awalnya, kolom tabel Deal Teratas, warna hijau status Won
    - Tidak ada data dan tidak ada yang bisa diklik di gambar
  - **Kesalahan sengaja:** 14, semua tertangkap
  - **Seluruh tes (sekali jalan untuk 1.241.10–1.242.0):** 2499 dari 2501 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Kesalahan sengaja dijalankan dari PowerShell (36 untuk semua versi ini, semua tertangkap), dengan cek awal bahwa tesnya lulus
  - **Browser (Chrome),** dengan data karangan dan API tiruan, dari salinan proyek terpisah (server dev di port 3100 tidak disentuh):
    - Dengan deal: 10 langkah; tanpa izin `analytics`: 9 langkah
    - Belum ada deal Won: 10 langkah, langkah terakhir menunjuk tabel kosong dengan gambar contoh
    - Data gagal dimuat: panduan tidak muncul, tombol Panduan tidak aktif
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap), serta HP 390×844
    - Masih kurang: di layar pendek dan HP, kartu langkah menutupi sebagian bagian yang besar (filter, Funnel, Performa Produk, Deal Teratas), karena kartunya lebih tinggi dari ruang yang tersisa; judul bagiannya tetap terlihat. Di HP gambar Detail terpotong 77px di bawah. Sama seperti panduan sebelumnya
  - **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.241.14] - 2026-12-30

### Detail Versi 1.241.14

#### 🐛 Inteligen Data › Perusahaan › Tersimpan: ekspor yang gagal tidak lagi "tidak ada data"

- **Deskripsi:**

  - **Root Cause:** ekspor **Semua baris** di tab Tersimpan menelan kegagalan API dan mengembalikan daftar kosong, jadi yang muncul "tidak ada data", bukan pesan gagal. Ekspor juga meminta 50 baris per permintaan dan tidak menampilkan kemajuan.
  - **Perubahan:**
    - Kalau API gagal, muncul pesan **Ekspor gagal** dengan pesan dari API
    - Ekspor mengambil semua halaman pencarian dan filter tab Tersimpan, 100 baris per permintaan (batas API), dengan kemajuan di jendela ekspor
  - **Technical Notes:** `CompaniesWorkspaceClient.tsx`: `handleSavedExport` memakai `exportAllPages` (sama seperti Jelajahi di 1.241.3), tanpa `try/catch`.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 4 tes di `components/data-intelligence/companies/companiesSavedTab.test.ts`: terpasang di tabel Tersimpan; semua halaman dengan pencarian dan filter, 100 per permintaan; kegagalan diteruskan; halaman yang ditolak API menjadi error
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Browser:** API menolak permintaan `limit=100`: muncul "Ekspor gagal — Internal Server Error".

---

## [1.241.13] - 2026-12-30

### Detail Versi 1.241.13

#### 🐛 Inteligen Data › Perusahaan: tab yang dibuka tetap ada setelah halaman dimuat ulang

- **Deskripsi:**

  - **Root Cause:** halaman menulis `?tab=` ke alamat lewat navigasi router, yang menunggu jawaban server dulu. Selama itu sinkronisasi alamat milik tabel menulis alamat dari keadaan sebelumnya, sehingga `?tab=` hilang. Akibatnya memuat ulang (F5) di tab Tersimpan atau Daftar selalu kembali ke Jelajahi.
  - **Perubahan:** tab dan filter langsung ditulis ke alamat. Memuat ulang membuka tab yang sama, dengan pencarian tabelnya.
  - **Technical Notes:**
    - `CompaniesWorkspaceClient.tsx`: `window.history.replaceState` menggantikan `router.replace` (Next.js membaca alamat baru ke `useSearchParams` saat itu juga)
    - Sinkronisasi alamat tabel bersama (`useUrlSync`) tidak diubah
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 3 tes di `components/data-intelligence/companies/companiesSavedTab.test.ts`: alamat ditulis langsung, bukan lewat router; tab dan filter tetap ada; dibaca lagi saat halaman dibuka
  - **Kesalahan sengaja:** 1, tertangkap
  - **Browser:** buka Tersimpan → alamat `?tab=saved`; cari "Uji" → `?tab=saved&companies-saved_q=Uji`; muat ulang → tab Tersimpan dengan pencarian "Uji"; kembali ke Jelajahi → `?tab=discover`.

---

## [1.241.12] - 2026-12-30

### Detail Versi 1.241.12

#### 🐛 Beranda (Dasbor): tombol 30 Hari Terakhir / Bulan Ini tidak menyala saat rentang tanggal dipakai

- **Deskripsi:**

  - **Root Cause:** sama seperti Analytics sebelum 1.241.2. Setelah memilih rentang tanggal sendiri di Beranda (`/dashboard`), tombol "Bulan Ini" tetap menyala, padahal angka sudah mengikuti rentang tanggal.
  - **Perubahan:** selama rentang tanggal lengkap dipakai, tidak ada tombol yang menyala. Menghapus rentang tanggal menyalakan lagi tombol terakhir. Klik tombol tetap menghapus rentang tanggal.
  - **Technical Notes:**
    - `components/dashboard/quickFilter.ts`: `highlightedQuickFilter()`, dipakai Beranda dan Analytics
    - `AnalyticsDashboardClient.tsx`: `usesDateRange` dari 1.241.2 diganti helper ini; perilakunya sama
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 9 tes di `components/dashboard/quickFilter.test.ts` (menggantikan 4 tes Analytics di `analyticsQuickFilter.test.ts`): aturan helper, rentang setengah terisi tetap memakai tombol; untuk Beranda dan Analytics: memakai helper, data mengikuti aturan yang sama, klik tombol menghapus rentang
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Belum dites:** memilih rentang tanggal di browser. Langkahnya ada di tes manual.

---

## [1.241.11] - 2026-12-30

### Detail Versi 1.241.11

#### 🐛 Bantuan › Dasbor Tiket: Rata-rata Penyelesaian yang naik tampil "(+12%)" merah

- **Deskripsi:**

  - **Root Cause:** waktu penyelesaian yang naik 12% tampil "(-12%)" merah. Warnanya benar (lebih lama = buruk), tetapi tandanya terbaca seolah waktunya turun. Kartu belum bisa memisahkan tanda dari warna (temuan di 1.241.1).
  - **Perubahan:**
    - Tanda mengikuti arah angka: naik "+", turun "-"
    - Warna mengikuti baik atau buruknya: di Rata-rata Penyelesaian naik merah, turun hijau; 0% tetap abu-abu tanpa tanda
    - Kartu lain tidak berubah: naik hijau, turun merah
  - **Technical Notes:**
    - `components/ui/card-stat.tsx`: prop baru `lowerIsBetter` (bawaan `false`); warna dari `statTrendTone()`, tanda tetap dari `statTrendSign()`
    - `lib/utils/statTrend.ts`: `statTrendTone(trend, lowerIsBetter)` baru; `statTrendLowerIsBetter` dari 1.241.1 dihapus
    - `TicketDashboardClient.tsx`: Rata-rata Penyelesaian memakai `statTrend` dan `lowerIsBetter: true`
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 11 tes di `components/support/analytics/supportStatCards.test.ts` (tes Dasbor Tiket ditulis ulang): kartu dirender dengan `lowerIsBetter`: naik "(+12%)" merah, turun "(-12%)" hijau, 0% abu-abu tanpa tanda, kartu lain tetap; nilai `statTrendTone`; hanya Rata-rata Penyelesaian yang `lowerIsBetter`. 1 tes di `dashboardFixes.test.ts` disesuaikan
  - **Kesalahan sengaja:** 6, semua tertangkap
  - **Browser:** API mengirim waktu penyelesaian naik 12%: Total Tiket "(+10%)" hijau, Tiket Terbuka tanpa angka perubahan, Rata-rata Penyelesaian "(+12%)" merah, Kepatuhan SLA "(0%)" abu-abu.

---

## [1.241.10] - 2026-12-30

### Detail Versi 1.241.10

#### 🐛 Kontak: daftar yang gagal dimuat tidak lagi "Belum ada kontak"

- **Deskripsi:**

  - **Root Cause:** kalau daftar kontak gagal dimuat (misalnya API error 500), halaman menampilkan "Belum ada kontak" beserta tombol Tambah Kontak. Pemuatan tabel tidak memeriksa status jawaban API (temuan di 1.241.9).
  - **Perubahan:** daftar yang gagal dimuat menampilkan pesan gagal dari API dan tombol **Coba lagi**. Pesan dari API tidak diterjemahkan.
  - **Technical Notes:**
    - `components/contact/contactListQuery.ts`: `fetchContactPage()` meminta satu halaman dan melempar error kalau jawabannya gagal, bukan JSON, atau `success: false`. Dipakai tabel dan ekspor di `ContactClient.tsx`, jadi keduanya membaca jawaban API dengan cara yang sama
    - Total dari halaman pertama tetap dipakai saat halaman berikutnya tidak menghitung ulang
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 12 tes di `components/contact/contactListLoad.test.ts`: error 500 dengan dan tanpa pesan, halaman error yang bukan JSON, jawaban 200 yang bukan JSON, `success: false`, baris dan total, daftar polos, total kosong, alamat dan token; tabel memakai permintaan yang sama dengan ekspor, kegagalan menjadi pesan gagal, total pertama dipertahankan. 1 tes di `contactsBacklog.test.ts` disesuaikan
  - **Kesalahan sengaja:** 7, semua tertangkap
  - **Browser:** API daftar kontak error 500: ikon, "Internal Server Error", dan tombol Coba lagi.

---

## [1.241.9] - 2026-12-30

### Detail Versi 1.241.9

#### 🐛 Kontak: ekspor mengikuti filter, Hapus Semua memberi hasil, avatar tanpa layanan luar

- **Deskripsi:**

  - **Root Cause:**
    - **Ekspor "Semua baris":** jendela ekspor menulis "Semua baris yang cocok dengan pencarian dan filter saat ini", tetapi yang diambil semua kontak, tanpa pencarian, urutan, dan filter. Kalau gagal, ekspor diam-diam menghasilkan "tidak ada data".
    - **Hapus Semua:** setelah konfirmasi tidak ada pesan apa pun, baik berhasil maupun gagal. API sebenarnya menjawab berapa kontak yang dihapus dan berapa yang tidak dihapus (masih terhubung ke calon klien atau pipeline).
    - **Avatar di halaman detail kontak** diambil dari layanan luar (ui-avatars.com). Nama setiap kontak yang dibuka ikut terkirim ke layanan itu.
  - **Perubahan:**
    - Ekspor **Semua baris** mengambil baris yang sama dengan tabel: pencarian, urutan, dan filter (Tipe Pelanggan, Wilayah, Tag, Sumber). Jendela ekspor menampilkan kemajuannya. Kalau API gagal, muncul pesan ekspor gagal.
    - Setelah **Hapus Semua**:
      - "{N} kontak dihapus." (hijau)
      - "{N} kontak tidak dihapus karena masih terhubung ke calon klien atau pipeline." (kuning), kalau ada
      - "Tidak ada kontak untuk dihapus.", kalau memang kosong
      - "Gagal menghapus semua kontak." dengan pesan dari API, kalau gagal
    - Avatar di halaman detail kontak berisi inisial (maks. 2 huruf) dengan warna biru yang sama, dibuat di halaman sendiri. Tidak ada lagi nama yang dikirim ke luar.
  - **Technical Notes:**
    - `components/contact/contactListQuery.ts`: `contactListQuery()` membuat query pencarian/urutan/filter, dipakai `loadData` dan ekspor di `ContactClient.tsx`. Ekspor memakai `exportAllPages` (500 baris per permintaan, API menerima sampai 1000) dan `include_total=false` setelah halaman pertama
    - `ContactTable.tsx`: prop `onExportRequest` meneruskan `onProgress`
    - `lib/utils/initials.ts`: `getInitials` dipindah dari `workspaceHelpers.ts` (yang sekarang mengekspor ulang dari sana), dipakai `ContactHeader.tsx`
    - Teks baru `contacts.deleteAll.deleted/skipped/nothing/failed` (id dan en)
  - **Temuan, belum diperbaiki:** kalau daftar kontak gagal dimuat (API error 500), halaman menampilkan "Belum ada kontak", bukan pesan gagal dan tombol Coba lagi. `loadData` tidak memeriksa status jawaban API. Terlihat saat tes browser.
  - **Rilis:** tidak butuh API baru (jumlah hapus dan `include_total` sudah ada di API 1.174.1).

- **🧪 Testing:**

  - **Tes baru:** 12 tes di `components/contact/contactsBacklog.test.ts`: query membawa pencarian, urutan, dan semua filter (tag berulang), sama untuk tabel dan ekspor; ekspor memakai keadaan tabel saat ini, helper bersama, dan melempar kegagalan; pesan Hapus Semua untuk dihapus, tidak dihapus, kosong, dan gagal; teks id/en dan bentuk tunggal/jamak; avatar tanpa ui-avatars, inisial 2 huruf, workspace tetap memakai fungsi yang sama
  - **Kesalahan sengaja:** 8, semua tertangkap
  - **Belum dites:** di browser (ekspor dan Hapus Semua butuh data dan login). Langkahnya ada di tes manual.

---

## [1.241.8] - 2026-12-30

### Detail Versi 1.241.8

#### 🐛 Tabel: pesan kosong dan pesan gagal tampil utuh

- **Deskripsi:**

  - **Root Cause:** tabel yang lebar dan dimuat bertahap (Kontak, Subscriber, Perusahaan) memakai tata letak grid. Saat tidak ada baris:
    - Kotak pesannya selebar semua kolom (Kontak sekitar 2000px), jadi isinya berada di tengah kolom-kolom itu, jauh di kanan
    - Badan tabel setinggi 0px (minimal 100px dari library), jadi pesan terpotong di bawah ikonnya
    - Hasilnya hanya ikon yang terlihat, tanpa judul, keterangan, dan tombol (misalnya "Tambah Kontak" atau "Coba lagi")
  - **Perubahan:** pesan kosong dan pesan gagal berada di tengah bagian tabel yang terlihat, setinggi isinya. Pesan tetap terlihat saat tabel digeser ke samping, dan di HP. Tabel yang berisi baris tidak berubah.
  - **Technical Notes:**
    - `components/ui/super-table/components/EmptyRowsArea.tsx`: kotak `position: sticky; left: 0` selebar area gulir tabel (diukur, ikut berubah saat ukuran layar berubah)
    - `useTableConfig.tsx`: `renderEmptyRowsFallback` membungkus `ErrorState` dan empty state dengan `EmptyRowsArea`; `muiTableBodyProps` memberi `height: auto` saat tidak ada baris
    - Berlaku untuk semua tabel SuperTable. Penanda panduan `table-empty` sekarang menyorot pesannya saja, bukan seluruh lebar kolom
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 4 tes di `components/ui/super-table/emptyRowsArea.test.ts`: isi kotak tampil; pesan kosong dan pesan gagal dibungkus; badan tabel tanpa baris tidak 0px; kotak sticky dan mengikuti lebar area gulir
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Browser (Chrome),** dengan data karangan dan API tiruan, dari salinan proyek terpisah (server dev di port 3100 tidak disentuh). Diukur posisi setiap teks terhadap kotak tabel yang terlihat:
    - Kontak kosong 1440×900: ikon, "Belum ada kontak", keterangan, dan tombol Tambah Kontak semuanya di dalam kotak, di tengah
    - Kontak kosong 1280×800 (EN, gelap) setelah tabel digeser 900px ke kanan: pesan tetap utuh di tengah
    - Kontak kosong di HP 390×844: utuh, teks terlipat rapi
    - Subscriber kosong dan Subscriber gagal (API 500): pesan, keterangan, dan tombol Coba lagi utuh
    - Perusahaan (Jelajahi) kosong: utuh
    - Kontak dengan 40 baris: tabel tampil seperti biasa

---

## [1.241.7] - 2026-12-30

### Detail Versi 1.241.7

#### 🐛 Email Marketing › Tambah Subscriber: semua mailing list bisa dicari

- **Deskripsi:**

  - **Root Cause:**
    - Pilihan **Tambahkan ke Mailing List** hanya berisi 10 list terbaru. List yang lebih lama tidak bisa dipilih.
    - Dibuka dari halaman sebuah list (Mailing List › detail › Tambah Subscriber), list itu hanya terpilih kalau termasuk 10 terbaru.
  - **Perubahan:**
    - Pilihan berisi 50 list terbaru. Mengetik nama mencari ke server (setelah jeda 0,4 detik), jadi list lama pun bisa ditemukan.
    - Dibuka dari halaman sebuah list, list itu selalu terpilih.
  - **Technical Notes:**
    - `AddSubscriberModal.tsx`: `useMailingLists(1, 50, pencarian)` dengan `useDebounce`; prop `defaultListId` diganti `defaultList` (objek list dari `MailingListDetailClient.tsx`). Form tidak di-reset saat halaman memuat ulang list-nya (bergantung pada id)
  - **Rilis:** tidak butuh API baru (`search` di `GET /mailing-lists` sudah ada di API 1.174.1).

- **🧪 Testing:**

  - **Tes baru:** 6 tes di `components/email-marketing/subscribers/modals/addSubscriberLists.test.ts`: 50 list dan pencarian nama, jeda ketik, pencarian kosong saat jendela dibuka, list dari halaman detail selalu terpilih, form tidak terhapus saat list dimuat ulang
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Browser:** dengan 60 list karangan, jendela meminta `limit=50`; mengetik "Lama" mengirim `search=Lama` dan menampilkan "Daftar Lama 01" (list paling lama). Dibuka dari halaman detail list belum dites di browser.

---

## [1.241.6] - 2026-12-30

### Detail Versi 1.241.6

#### 🐛 Menu samping Bantuan › Analytics hanya untuk yang bisa membuka tabnya

- **Deskripsi:**

  - **Root Cause:** menu samping memakai daftar izin sendiri, berbeda dengan halaman Analytics:
    - Menu tampil untuk role yang hanya punya izin lama `tickets`. Halamannya lalu bilang tidak punya akses (sejak 1.240.4 halaman mengecek izin persis seperti API).
    - Menu tidak tampil untuk role yang hanya punya `support:csat:view` atau `omnichannel:setup`, padahal mereka bisa membuka tab CSAT atau Percakapan.
  - **Perubahan:** menu **Analytics** tampil kalau role bisa membuka minimal satu tab, dengan cara cek yang sama dengan halamannya.
  - **Technical Notes:**
    - `lib/config/supportAnalyticsTabs.ts`: daftar tab dan izinnya (dipindah dari `SupportAnalyticsClient.tsx`) dan `SUPPORT_ANALYTICS_PERMISSIONS` (gabungan semua izin tab)
    - `sidebarNav.ts`: item menu bisa diberi `exactPermission: true`; `Sidebar.tsx` lalu memakai `canExactly`. Hanya menu Analytics yang memakainya; menu lain tidak berubah
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 5 tes di `components/support/supportPermissions.test.ts` (4 tes lama ditulis ulang karena daftar tab pindah file): menu memakai gabungan izin tab dan cek persis, tersembunyi untuk role tiket saja, tampil untuk setiap izin tab (termasuk CSAT dan `omnichannel:setup`), menu lain tetap
  - **Kesalahan sengaja:** 4, semua tertangkap
  - **Browser:** role dengan `tickets` + `tickets:read:my`: menu Bantuan tanpa Analytics. Role dengan hanya `support:csat:view`: Analytics tampil. Role dengan `tickets:reports:view`: Analytics tampil.

---

## [1.241.5] - 2026-12-30

### Detail Versi 1.241.5

#### 🐛 Catatan: pencarian dengan "&", "#", atau "+"

- **Deskripsi:**

  - **Root Cause:** teks pencarian di halaman Catatan ditempel langsung ke alamat permintaan. Mencari "Rapat A&B" hanya mengirim "Rapat A"; "#" dan "+" juga memotong atau mengubah teksnya.
  - **Perubahan:** teks pencarian dikirim utuh (di-encode).
  - **Technical Notes:** `app/(app)/notes/page.tsx` memakai `URLSearchParams` untuk `search` dan `sort_order`.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 3 tes di `components/modal/notesSearch.test.ts`: query di-encode, teks tidak lagi ditempel langsung, "Rapat A&B #2 + C" sampai utuh (cara lama memotongnya jadi "Rapat A")
  - **Kesalahan sengaja:** 1, tertangkap
  - **Belum dites:** di browser. Langkahnya ada di tes manual.

---

## [1.241.4] - 2026-12-30

### Detail Versi 1.241.4

#### 🐛 Inteligen Data › Perusahaan: Daftar hanya untuk yang punya izin daftar

- **Deskripsi:**

  - **Root Cause:** tab **Daftar**, tombol **Simpan sebagai Daftar**, **Tambah ke Daftar** (Tersimpan), dan **Buat Daftar** tampil untuk semua orang. Semua API daftar butuh izin `data_intelligence:lists`, jadi tanpa izin itu membuat atau membuka daftar ditolak. Halaman juga selalu meminta daftar ke API, sehingga ditolak di setiap kunjungan.
  - **Perubahan:**
    - Tanpa `data_intelligence:lists`: hanya tab Jelajahi dan Tersimpan; tanpa Simpan sebagai Daftar, Tambah ke Daftar, dan Buat Daftar; tidak ada permintaan daftar ke API
    - Tautan ke tab Daftar (`?tab=lists`) membuka Jelajahi untuk mereka
    - Panduan halaman melewati langkah Simpan sebagai Daftar dan tab Daftar untuk mereka: 10 langkah (dengan izin daftar tetap 12). Role baca saja (`companies:read`) tanpa izin daftar: 7 langkah
    - Dengan izin daftar tidak ada yang berubah
  - **Technical Notes:**
    - `CompaniesWorkspaceClient.tsx`: `canUseLists = can("data_intelligence:lists")`, `tabs`; pindah ke Jelajahi hanya setelah profil dimuat (sebelumnya semua izin terbaca kosong)
    - `useCompanyLists(params, { enabled })`: bisa dimatikan; default tetap menyala
    - Jendela Buat Daftar, Tambah Perusahaan, dan Tambah ke Daftar tidak dipasang tanpa izin
    - Tes lama yang menandai potongan kode halaman ikut disesuaikan (`companiesPermission.test.ts`, `CompanyPreviews.test.ts`)
  - **Temuan, belum diperbaiki:** tab yang dibuka tidak tersimpan di alamat halaman (tetap kosong saat pindah tab), walaupun kodenya menulis `?tab=`. Kemungkinan ditimpa sinkronisasi alamat milik tabel. Sudah begitu sebelum perubahan ini.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 9 tes di `components/data-intelligence/companies/companiesListsPermission.test.ts`: izin yang dicek, tab Daftar, Simpan sebagai Daftar, Tambah ke Daftar (tanpa bilah kalau tidak ada tombol), Buat Daftar, jendela daftar, permintaan daftar dimatikan, pindah ke Jelajahi hanya setelah profil dimuat
  - **Kesalahan sengaja:** 6, semua tertangkap
  - **Browser:**
    - Tanpa izin daftar, dibuka dengan `?tab=lists`: tab Jelajahi dan Tersimpan saja, Jelajahi terbuka, tanpa Simpan sebagai Daftar, tidak ada permintaan ke `/company-lists`
    - Panduan tanpa izin daftar: 10 langkah, tidak ada yang menutupi sorotan
    - Dengan izin daftar: tiga tab, Simpan sebagai Daftar ada, daftar diminta sekali

---

## [1.241.3] - 2026-12-30

### Detail Versi 1.241.3

#### 🐛 Inteligen Data › Perusahaan › Jelajahi: filter kembali ke halaman 1, ekspor semua baris

- **Deskripsi:**

  - **Root Cause:**
    - Mengubah filter di Jelajahi tetap di halaman yang sedang dibuka. Di halaman 2 ke atas API hanya membaca data tersimpan, jadi filter baru tidak mencari perusahaan baru dari luar, dan halaman itu bisa kosong untuk hasil yang lebih sedikit. Tab Tersimpan sudah kembali ke halaman 1.
    - Ekspor **Semua baris (N)** di Jelajahi hanya mengekspor baris yang sudah dimuat.
  - **Perubahan:**
    - Mengubah filter (rail atau chip) kembali ke halaman 1.
    - Kalau dua pencarian berjalan bersamaan (halaman lama, lalu halaman 1), hanya jawaban terbaru yang dipakai.
    - **Semua baris** mengambil semua halaman pencarian yang sedang aktif (filter dan kata cari), maksimal 300 sesuai API, dengan kemajuan di jendela ekspor. Ekspor hanya membaca data tersimpan, jadi tidak memicu pencarian baru ke luar. Kalau gagal, muncul pesan ekspor gagal.
  - **Technical Notes:**
    - `CompaniesWorkspaceClient.tsx`: `resetPageKey` dari payload pencarian; `discoverRequestRef` untuk jawaban terbaru; `handleDiscoverExport` dengan `exportAllPages` (100 per halaman, batas API)
    - `searchCompanyIntelligence(token, payload, { storedOnly: true })` mengirim `?db_only=true`
    - `exportAllPages` menerima ukuran halaman sebagai argumen ketiga (default tetap 500)
  - **Rilis:** butuh API dengan paging pencarian (`page`, `q`), yaitu API 1.199.0 ke atas. Sudah di DEV; API 1.174.1 di staging dan PROD belum punya. Halaman Jelajahi sebelumnya sudah memakainya, jadi tidak ada syarat baru. `db_only` sudah ada di API 1.174.1.

- **🧪 Testing:**

  - **Tes baru:** 14 tes. 10 di `components/data-intelligence/companies/companiesDiscover.test.ts`: kembali ke halaman 1, jawaban lama dibuang (baris dan error), ekspor terpasang, semua halaman 100 per permintaan, hanya data tersimpan, kegagalan diteruskan, `db_only=true` hanya saat diminta. 4 di `lib/utils/exportAllPages.test.ts`: ukuran default, ukuran lebih kecil (250 baris = 3 permintaan dengan kemajuan), berhenti di halaman pendek, kegagalan diteruskan
  - **Kesalahan sengaja:** 6, semua tertangkap
  - **Belum dites:** di browser. Langkahnya ada di tes manual.

---

## [1.241.2] - 2026-12-30

### Detail Versi 1.241.2

#### 🐛 Analytics: tombol 30 Hari Terakhir / Bulan Ini tidak menyala saat rentang tanggal dipakai

- **Deskripsi:**

  - **Root Cause:** setelah memilih rentang tanggal sendiri, tombol "Bulan Ini" (atau "30 Hari Terakhir") tetap menyala, padahal data sudah mengikuti rentang tanggal.
  - **Perubahan:** selama rentang tanggal lengkap dipakai, tidak ada tombol yang menyala. Menghapus rentang tanggal menyalakan lagi tombol terakhir, dan datanya kembali ke tombol itu. Klik tombol tetap menghapus rentang tanggal.
  - **Technical Notes:** `AnalyticsDashboardClient.tsx`: `usesDateRange`, dan `Tabs value={usesDateRange ? false : quickFilter}`.
  - **Temuan, belum diperbaiki:** Beranda (`/dashboard`) punya tombol dan bug yang sama (`DashboardClient.tsx`).
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 4 tes di `components/analytics/analyticsQuickFilter.test.ts`
  - **Kesalahan sengaja:** 1, tertangkap
  - **Belum dites:** di browser. Langkahnya ada di tes manual.

---

## [1.241.1] - 2026-12-30

### Detail Versi 1.241.1

#### 🐛 Bantuan › Analytics dan Dasbor Tiket: kartu tanpa pembanding tidak lagi "(+-)", 0% bukan naik

- **Deskripsi:**

  - **Root Cause:**
    - Kartu di tab Percakapan (5 kartu) dan CSAT (4 kartu), serta kartu Tiket Terbuka di Dasbor Tiket, menampilkan "(+-)" hijau. API tidak mengirim perbandingan untuk kartu itu.
    - Kartu Total Tiket, Rata-rata Penyelesaian, dan Kepatuhan SLA menganggap perubahan 0% ("flat") sebagai membaik (hijau).
  - **Perubahan:**
    - Kartu tanpa pembanding hanya menampilkan angka dan keterangannya, tanpa angka perubahan (sama seperti Top Performer di Analytics sejak 1.240.5).
    - Perubahan 0% tampil abu-abu tanpa tanda, "(0%)".
    - Rata-rata Penyelesaian: naik tetap merah, turun tetap hijau.
  - **Technical Notes:**
    - `ConversationsTab.tsx`, `CsatTab.tsx`: `trend`/`trendNumber` tidak diisi
    - `TicketDashboardClient.tsx`: `statTrend`; untuk Rata-rata Penyelesaian `statTrendLowerIsBetter` (baru di `lib/utils/statTrend.ts`: naik = merah, turun = hijau, flat = abu-abu)
  - **Temuan, belum diperbaiki:** di Rata-rata Penyelesaian, waktu yang naik 12% tampil "(-12%)" merah. Warnanya benar (lebih lama = buruk), tetapi tandanya terbaca seolah waktunya turun. Sudah begitu sebelum perubahan ini; kartu belum bisa memisahkan tanda dari warna.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 10 tes di `components/support/analytics/supportStatCards.test.ts`: kartu Percakapan dan CSAT tanpa angka perubahan, kartu tanpa pembanding dirender tanpa kurung dan tanpa "(+-)", Tiket Terbuka tanpa angka perubahan, Total dan SLA memakai `statTrend`, Rata-rata Penyelesaian memakai `statTrendLowerIsBetter`, nilai `statTrendLowerIsBetter`
  - **Kesalahan sengaja:** 6, semua tertangkap
  - **Seluruh tes (sekali jalan untuk 1.241.1–1.241.9):** 2449 dari 2451 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Kesalahan sengaja dijalankan dari PowerShell (40 untuk semua versi ini, semua tertangkap), dengan cek awal bahwa tesnya lulus
  - **Belum dites:** di browser. Langkahnya ada di tes manual.

---

## [1.241.0] - 2026-12-30

### Detail Versi 1.241.0

#### ✨ Inteligen Data › Perusahaan: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Perusahaan (`/data-intelligence/companies`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Mengubah filter juga mencari perusahaan baru dari luar (misalnya Google Maps), sedangkan kolom cari hanya melihat perusahaan yang sudah ada di SmartSales
    - Hasil diurutkan dari yang paling cocok
    - Arti tingkat Keyakinan, dari Terverifikasi sampai Ditambah Manual
    - Simpan ke CRM memperbarui perusahaan dengan domain atau nama yang sama, tidak membuatnya dua kali; perusahaan di daftar Kepatuhan tidak bisa disimpan
    - Simpan sebagai Daftar membuat daftar Dinamis dari filter Jelajahi yang sedang aktif
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 12 langkah:
      - Pengenalan: tab Jelajahi, Tersimpan, dan Daftar
      - Filter, urutan hasil, dan pencarian ke luar saat filter berubah
      - Impor CSV: Unduh template, Nama Perusahaan wajib, langkah Unggah sampai Hasil
      - Simpan sebagai Daftar (tipe Dinamis)
      - Cari (nama, domain, industri; tidak mencari ke luar)
      - Baris membuka profil: angka utama, tab Orang & Organisasi, Sinyal, Sumber, Cari Facebook/Instagram
      - Arti Keyakinan
      - Centang lalu Simpan yang Dipilih
      - Menu ⋮: Simpan ke CRM
      - Atur tampilan
      - Tab Tersimpan: ringkasan, filter, Cetak PDF, Ekspor data, Tambah ke Daftar, Hapus
      - Tab Daftar: Buat Daftar, Statis dan Dinamis, Tambah Perusahaan, Daftar Saya, Keluarkan
    - **Tanpa izin mengubah data perusahaan** (`companies`): langkah Impor CSV, centang, dan menu ⋮ tidak muncul (9 langkah), karena tombol itu memang tersembunyi untuk mereka
    - **Belum ada perusahaan yang cocok:** langkah baris diganti satu langkah yang menunjuk tempat perusahaan akan muncul, dengan gambar contoh tabelnya (9 langkah). Setelah ada perusahaan, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Panduan berjalan di tab Jelajahi.** Klik **Panduan** dari tab Tersimpan atau Daftar: halaman pindah ke Jelajahi, lalu panduan mulai setelah perusahaannya dimuat. Memilih tab lain selama memuat membatalkannya
    - **Pencarian sedang berjalan atau gagal:** panduan tidak muncul dan tombol Panduan tidak aktif
    - **Gambar:** jendela Impor, jendela Buat Daftar, profil perusahaan, bilah centang, menu ⋮, contoh tabel, menu tampilan, tab Tersimpan, dan tab Daftar. Nama dan nilai perusahaan tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/companies.ts` dengan key `data-intelligence.companies`. Belum ada perusahaan memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru di `CompaniesWorkspaceClient.tsx`: `company-filters`, `company-import` (hanya untuk `companies`), `company-save-list`, `company-tab-saved`, `company-tab-lists`. Di `CompanyTable.tsx`: `company-confidence` (span di sekitar chip Keyakinan). Tampilan halaman tidak berubah
    - `CompaniesWorkspaceClient.tsx`: `discoverLoaded` menandai pencarian Jelajahi terakhir sudah dijawab; panduan dipilih dari hasil itu. `guideAfterLoad` menjalankan panduan setelah pindah dari tab lain
    - Tidak ada langkah Urutkan, karena urutan tidak berpengaruh (lihat Temuan)
    - Gambar ada di `components/tour/previews/CompanyPreviews.tsx`
  - **Temuan, belum diperbaiki:**
    - **Urutkan tidak berpengaruh** di Jelajahi, Tersimpan, dan Daftar. API pencarian (`POST /company-intelligence/search`) dan Tersimpan (`GET /company-intelligence/my-target-companies`) tidak menerima urutan, dan halaman tidak mengirimnya. Perlu BE, atau Urutkan disembunyikan
    - **Ekspor di Jelajahi** menulis "Semua baris (N)", tetapi yang diekspor hanya baris yang sudah dimuat. Tersimpan sudah mengambil semua halaman; Jelajahi belum. Panduan tidak mengarahkan ke Ekspor di Jelajahi
    - **Simpan sebagai Daftar dan tab Daftar** tampil untuk semua orang, padahal semua API daftar butuh izin `data_intelligence:lists` (dicek di kode BE). Tanpa izin itu, membuat dan membuka daftar ditolak API
    - **Kolom Status** menampilkan nilai API apa adanya (misalnya "success"), dan memakai Status Keuangan jika status kosong (misalnya "Unknown"). Sesuai aturan, nilai API tidak diterjemahkan; dicatat untuk PO
    - **Tabel kosong** hanya menampilkan ikon, tanpa judul dan keterangannya. Ini bug lama tabel bersama yang sama dengan di Kontak dan Subscribers
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per catatan terakhir (28 Des 2026) belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.

- **🧪 Testing:**

  - **Tes baru:** 40 tes (28 di `CompanyPreviews.test.ts`, 12 di `lib/tours/highlight.test.ts`). Yang dicek:
    - Jumlah langkah: 12 lengkap, 9 tanpa izin mengubah, 9 tanpa perusahaan; panduan muncul lagi setelah ada perusahaan, kecuali untuk yang menolaknya
    - Panduan dipilih dari pencarian terakhir yang sudah dijawab, hanya di Jelajahi; tombol tidak aktif selama memuat; dari tab lain pindah ke Jelajahi lalu mulai setelah dimuat; memilih tab lain membatalkannya
    - Impor, centang, dan menu ⋮ hanya untuk `companies`; langkah baris dan Keyakinan menyorot baris pertama saja; tidak ada langkah yang menunjuk Urutkan
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, filter, tab, dan tingkat Keyakinan di teks (id dan en); teks HP tanpa tombol "/"; langkah tampilan tidak menyebut Ekspor
    - Gambar sama dengan kodenya: kolom tabel, menu tampilan, langkah dan isi jendela Impor, jendela Buat Daftar (dibuka dengan Dinamis), angka dan tab profil, Simpan ke CRM, ringkasan dan tombol Tersimpan, tombol tab Daftar
    - Tidak ada data dan tidak ada yang bisa diklik di gambar
  - **Kesalahan sengaja:** 28, semua tertangkap, diulang pada kode final. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2382 dari 2384 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Browser (Chrome),** dengan data karangan dan API tiruan, dari salinan proyek terpisah (server dev di port 3100 tidak disentuh):
    - Dengan perusahaan: 12 langkah, muncul sendiri; tidak muncul lagi setelah Selesai
    - Tanpa izin mengubah: 9 langkah
    - Belum ada perusahaan: 9 langkah, lalu muncul lagi lengkap ("1 dari 12") setelah ada perusahaan
    - Pencarian gagal: panduan tidak muncul, tombol Panduan tidak aktif
    - Dari tab Tersimpan: pindah ke Jelajahi, "1 dari 12". Memilih tab lain saat memuat: panduan batal, tetap di tab itu
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap, dengan dan tanpa perusahaan), serta HP 390×844
    - Jendela Impor, Buat Daftar, menu ⋮, tab Tersimpan, dan tab Daftar yang asli dibandingkan dengan gambarnya
    - Diperbaiki setelah dilihat: gambar Impor (baris langkah terlipat dan bagian bawah terpotong; tombol Batal/Lanjut dan subjudul dihilangkan dari gambar), gambar Buat Daftar (Deskripsi yang opsional dihilangkan) dan Tersimpan terpotong di layar pendek, chip Keyakinan terpotong di gambar contoh
    - Masih kurang: di HP, gambar yang tinggi terpotong 33–104px di bawah, sama seperti panduan sebelumnya. Di HP panel filter lebih tinggi dari layar, jadi kartu langkah Filter menutupi bagian bawahnya (bagian atasnya tetap terlihat)
  - **Belum dites:** API asli dari BE, profil perusahaan dan menu tampilan yang asli di browser (dibandingkan lewat kode), Safari/iPhone, dan `next build`.

---

## [1.240.5] - 2026-12-30

### Detail Versi 1.240.5

#### 🐛 Analytics: perubahan 0% tidak lagi tampil naik, Top Performer tanpa angka perubahan

- **Deskripsi:**

  - **Root Cause:**
    - Kartu Total Penjualan, Tingkat Konversi, dan Rata-rata Nilai Deal menganggap semua yang bukan "turun" sebagai naik. API mengirim "flat" untuk perubahan 0%, jadi tampil hijau "(+0%)".
    - Kartu Top Performer selalu menulis "(+0%)" hijau. API tidak mengirim perbandingan apa pun untuk Top Performer, jadi angka itu karangan.
  - **Perubahan:**
    - Perubahan 0% tampil abu-abu tanpa tanda, "(0%)", sama seperti di Dashboard sejak 1.238.8.
    - Kartu Top Performer tidak menampilkan angka perubahan. Nama, total penjualan, dan jumlah deal tetap tampil.
  - **Technical Notes:**
    - `AnalyticsDashboardClient.tsx` memakai `statTrend` (`lib/utils/statTrend.ts`), sama dengan Dashboard. `trendMap` dihapus
    - `CardStatistik` (`components/ui/card-stat.tsx`): `trend` dan `trendNumber` boleh tidak diisi. Tanpa `trendNumber`, angka perubahan tidak ditampilkan; tanpa `trend`, dianggap tidak berubah. Kartu lain (Dashboard, Support) tetap mengisi keduanya, jadi tampilannya tidak berubah
    - Lain-lain: nama file tugas dihapus dari entri CHANGELOG lama (1.123.1, 1.126.2, 1.218.0, 1.230.1, 1.231.0, 1.231.1, 1.238.2, 1.238.3, 1.238.4, 1.238.8) dan dari komentar kode (`magnetRules`, `recipientRules`, `importJobUpload.ts`, `dashboardFixes.test.ts`, `lib/tours/rules.test.ts`). Isi lainnya tidak berubah
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 7 tes di `components/analytics/analyticsTrend.test.ts`. Kartu dirender ke HTML: naik "(+12%)", turun "(-3%)", tidak berubah "(0%)" tanpa tanda, tanpa pembanding tidak ada angka perubahan sama sekali. Kode Analytics: tiga kartu memakai `statTrend`, tidak ada lagi anggapan flat = naik, Top Performer tanpa angka perubahan
  - **Kesalahan sengaja:** 8, semua tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2342 dari 2344 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login. Langkahnya ada di tes manual.

---

## [1.240.4] - 2026-12-29

### Detail Versi 1.240.4

#### 🐛 Support: tab Analytics dan tombol QA mengikuti izin yang dicek API

- **Deskripsi:**

  - **Root Cause:**
    - **Tab Tiket di Support › Analytics:** web menampilkannya juga untuk role yang hanya punya izin lama `tickets`, karena pengecekan izin di web menganggap `tickets` sama dengan semua izin `tickets:*`. API laporan tiket hanya menerima `tickets:reports:view`, jadi role itu melihat tab yang isinya gagal dimuat. Hal yang sama terjadi pada tab Agen.
    - **QA › Review baru:** tombolnya hanya muncul untuk `support:qa:review`. API juga menerima `support:qa:manage`, jadi manajer QA tidak bisa membuat review dari web.
  - **Perubahan:**
    - Tab Support › Analytics dicek persis seperti API: Tiket butuh `tickets:reports:view`; Agen butuh `tickets:reports:view`, `conversations:reports:view`, atau `omnichannel:use`. Izin lama `tickets` tidak lagi membuka tab itu.
    - Kalau tidak ada tab yang boleh dilihat, halaman menampilkan pesan tidak punya akses (sudah ada sebelumnya).
    - Tombol **Review baru**, mengisi nilai review draf, dan **Terbitkan** muncul untuk `support:qa:review` atau `support:qa:manage`.
  - **Technical Notes:**
    - `usePermission()` punya `canExactly`, yaitu `can` tanpa anggapan `tickets` = `tickets:*`. Logikanya di `lib/utils/permissionMatch.ts` (`holdsAnyExactly`). `can` dan halaman lain tidak berubah
    - `qaShared.tsx`: `QA_VIEW_PERMISSIONS` dan `QA_REVIEW_PERMISSIONS`, dipakai `QaClient.tsx` dan `QaReviewDetailDialog.tsx`
    - Belum diubah: menu samping "Analytics" di Support masih tampil untuk role yang hanya punya `tickets` (halamannya lalu bilang tidak punya akses). Review yang sudah terbit masih tidak bisa diubah di web, walaupun API mengizinkan `support:qa:manage` mengubahnya.
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 12 tes. 4 di `lib/utils/permissionMatch.test.ts` (cek persis, `tickets` tidak dianggap `tickets:reports:view`, daftar kosong). 8 di `components/support/supportPermissions.test.ts` (izin tab Tiket dan Agen, tab dicek dengan `canExactly`, izin QA untuk melihat dan membuat review, dipakai tombol Review baru dan jendela review)
  - **Kesalahan sengaja:** 9, semua tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2335 dari 2337 lulus (sekali jalan untuk 1.240.2–1.240.4). 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser, butuh login dengan role yang izinnya berbeda. Langkahnya ada di tes manual.

---

## [1.240.3] - 2026-12-29

### Detail Versi 1.240.3

#### 🐛 Companies: Save to CRM, Import, dan Hapus hanya untuk izin `companies`

- **Deskripsi:**

  - **Root Cause:** tombol Save to CRM, Import CSV, dan Hapus tampil untuk semua yang bisa membuka halaman Companies, termasuk role yang hanya punya `companies:read`. API meminta izin `companies` untuk ketiganya, jadi role baca-saja menekan tombol lalu ditolak.
  - **Perubahan:**
    - **Discover:** tombol **Import**, aksi baris **Simpan ke CRM**, dan tombol simpan untuk baris terpilih hanya muncul dengan izin `companies`. Tanpa izin itu kotak centang baris juga tidak muncul, karena tidak ada yang bisa dilakukan dengan baris terpilih.
    - **Tersimpan:** aksi baris **Hapus** dan tombol hapus untuk baris terpilih hanya muncul dengan izin `companies`. **Tambah ke list** tetap ada.
    - **Halaman detail perusahaan:** tombol **Simpan ke CRM** juga hanya muncul dengan izin `companies`. Tanda "Tersimpan di CRM" tetap tampil setelah disimpan.
    - **Simpan sebagai list** dan tab **List** tidak berubah, karena API list memakai izin lain (`data_intelligence:lists`).
  - **Technical Notes:**
    - `CompaniesWorkspaceClient.tsx`: `canManage = can("companies")`. Tanpa izin, `rowActions` dan `renderBulkActions` diberi `undefined` (bukan daftar kosong), supaya kolom aksi tidak muncul kosong
    - `CompanyProfile360Client.tsx`: `canSaveToCrm`
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 10 tes di `components/data-intelligence/companies/companiesPermission.test.ts`: izin yang dicek, Import, Simpan ke CRM per baris dan terpilih, kotak centang, Hapus per baris dan terpilih, Tambah ke list dan Simpan sebagai list tetap, tab List tidak berubah, tombol di halaman detail dan tanda tersimpan
  - **Kesalahan sengaja:** 9, semua tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2335 dari 2337 lulus (sekali jalan untuk 1.240.2–1.240.4). 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser, butuh login dengan role `companies:read`. Langkahnya ada di tes manual.

---

## [1.240.2] - 2026-12-29

### Detail Versi 1.240.2

#### 🐛 Analytics: subjudul Tren Penjualan menyebut rentang tanggal yang dipilih

- **Deskripsi:**

  - **Root Cause:** subjudul grafik Tren Penjualan selalu tertulis "Tren performa (Minggu Ini)", padahal grafiknya memakai rentang dari filter halaman (bulan ini, 30 hari terakhir, atau tanggal pilihan).
  - **Perubahan:** subjudul menyebut rentang yang dipakai grafik, misalnya "Tren performa per minggu, 1 Des 2026 – 29 Des 2026". Ikut berubah saat filter diganti, dan mengikuti bahasa yang dipilih.
  - **Technical Notes:**
    - Tanggal yang ditampilkan sama dengan yang dikirim ke `useSalesTrend`, dibentuk dengan `formatDateShort`
    - Teks diubah (ID/EN): `analyticsDashboard.salesTrendSubtitle`, sekarang dengan `{from}` dan `{to}`
  - **Rilis:** tidak butuh API baru.

- **🧪 Testing:**

  - **Tes baru:** 4 tes di `components/analytics/salesTrendRange.test.ts`: tanggal subjudul sama dengan tanggal permintaan grafik, tidak ada lagi "Minggu Ini"/"This Week", kedua bahasa membawa dua tanggal, bentuk kalimatnya
  - **Kesalahan sengaja:** 3, semua tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2335 dari 2337 lulus (sekali jalan untuk 1.240.2–1.240.4). 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login. Langkahnya ada di tes manual.

---

## [1.240.1] - 2026-12-29

### Detail Versi 1.240.1

#### 🐛 Subscriber: jendela Ubah menampilkan mailing list yang diikuti

- **Deskripsi:**

  - **Root Cause:** sejak 1.240.0, daftar Subscriber menampilkan mailing list tiap orang, tetapi jendela Ubah Subscriber tidak. Jendela itu memang belum pernah punya bagian mailing list, jadi terlihat kosong.
  - **Perubahan:**
    - Jendela Ubah Subscriber punya bagian **Mailing List** setelah Alamat. Isinya semua mailing list yang diikuti, sebagai chip.
    - Klik chip membuka halaman mailing list itu di tab baru, supaya isian yang belum disimpan tidak hilang. Chip hanya bisa diklik oleh user yang punya izin `mailing_lists`.
    - Kalau tidak ikut mana pun, tertulis "Belum masuk mailing list mana pun."
    - Di bawahnya tertulis "Untuk memasukkan atau mengeluarkan dari mailing list, buka menu Mailing List." Bagian ini hanya menampilkan, karena API ubah subscriber tidak mengubah mailing list. Keputusan user: tampilkan saja.
    - Dengan API lama (tanpa `mailing_lists`), bagian ini tidak muncul.
    - Panduan halaman Subscriber: gambar jendela Ubah ikut menampilkan bagian Mailing List, dan teks langkah "Klik baris" menyebutnya.
  - **Technical Notes:**
    - `LinkedNames` punya `variant="field"`: semua nama, boleh turun baris, dan link dibuka di tab baru. Tabel tetap memakai bentuk sel (2 nama lalu "+N")
    - Alamat dan izin halaman mailing list dan grup dipindah ke satu tempat, `lib/config/marketingLinks.ts`, dipakai `SubscribersTable.tsx`, `RecipientsTable.tsx`, dan `EditSubscriberModal.tsx`
    - Teks baru (ID/EN): `emailSubscribers.form.mailingLists`, `noMailingLists`, `mailingListsHint`. Teks diubah: `tour.emailSubscribers.row.body`
  - **Rilis:** butuh API 1.200.0 (DEV sudah), sama dengan 1.240.0.

- **🧪 Testing:**

  - **Tes baru:** 5 tes di `components/ui/linkedNames.test.ts`: alamat dan izin bersama, bagian Mailing List di jendela Ubah (letak, semua nama, izin, teks kosong dan petunjuk, tidak ikut disimpan), bentuk `field` (semua nama, turun baris, tab baru)
  - **Tes diubah:** `linkedNames.test.ts` (izin lewat `marketingLinks`), `SubscriberPreviews.test.ts` (isian jendela Ubah dan gambarnya), `highlight.test.ts` (teks langkah "Klik baris" menyebut Mailing List sebelum Tambah Kolom Kustom)
  - **Kesalahan sengaja:** 11. Satu sempat lolos (kalimat panduan bahasa Inggris dihapus), lalu tesnya diperketat dan sekarang tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2309 dari 2311 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login. Langkahnya ada di tes manual.

---

## [1.240.0] - 2026-12-29

### Detail Versi 1.240.0

#### ✨ Subscriber dan Penerima WhatsApp: kolom Mailing List dan Grup

- **Deskripsi:**

  - **Latar belakang:** permintaan BE untuk API 1.200.0. `GET /subscribers` dan `GET /subscribers/{id}` sekarang mengirim `mailing_lists`, dan `GET /recipients` serta `GET /recipients/{id}` mengirim `broadcast_groups`. Isinya `[{"id": "...", "name": "Newsletter"}, ...]`, sudah urut nama, dan `[]` kalau tidak ikut mana pun.
  - **Root Cause:** di daftar Subscriber tidak terlihat seseorang ikut mailing list mana, dan di daftar Penerima tidak terlihat seseorang ikut grup mana. Untuk tahu, user harus membuka halaman Kontak orang itu atau membuka mailing list dan grup satu per satu.
  - **Perubahan:**
    - Halaman Subscriber punya kolom baru **Mailing List** di ujung kanan, dan halaman Penerima punya kolom baru **Grup**.
    - Yang tampil 2 nama pertama, misalnya "Newsletter" dan "VIP". Kalau ada lebih, muncul "+3", dan saat kursor diarahkan ke situ (atau diketuk di HP), nama sisanya terlihat.
    - Nama bisa diklik untuk membuka halaman mailing list atau grupnya. Klik nama atau "+3" tidak membuka jendela Ubah.
    - Nama hanya jadi link kalau user boleh membuka halaman itu: izin `mailing_lists` untuk mailing list, `broadcast_groups` untuk grup. Tanpa izin, nama tampil biasa.
    - Kalau tidak ikut mana pun, isinya "-".
    - Kolom ini tidak bisa diurutkan, karena API belum bisa.
    - File Ekspor (Excel/CSV) berisi semua namanya, dipisah koma, misalnya "Newsletter, VIP, Promo".
    - Panduan halaman Subscriber dan Penerima: gambar tabel, Ekspor, dan Tampilan ikut punya kolom baru. Gambar Urutkan tidak, karena kolom ini tidak bisa diurutkan.
  - **Technical Notes:**
    - Komponen bersama `components/ui/linked-names.tsx` (`LinkedNames`, `NAMES_SHOWN = 2`), dipakai `SubscribersTable.tsx` dan `RecipientsTable.tsx`
    - `lib/utils/namedItems.ts`: `firstItems` (nama pertama dan sisanya) dan `joinNames` (untuk Ekspor). `visibleChips` di `broadcastAudience.ts` sekarang memakai `firstItems`
    - Kolom memakai `accessorFn` (bukan `accessorKey`) supaya file Ekspor berisi nama, bukan `[object Object]`, dan `enableSorting: false`
    - `mailing_lists` di tipe `Subscriber`, `broadcast_groups` di tipe `WaRecipient`
    - Panduan: `EMAIL_SUBSCRIBER_TABLE` dan `WA_RECIPIENT_TABLE` punya daftar `sortable` untuk gambar Urutkan. Versi panduan tidak dinaikkan
    - Teks baru (ID/EN): `emailSubscribers.columns.mailingLists` ("Mailing List" / "Mailing Lists"), `waRecipients.columns.groups` ("Grup" / "Groups")
  - **Rilis:** butuh API 1.200.0 (DEV sudah). Dengan API lama (staging/PROD 1.174.1), kolomnya tampil "-" dan tidak ada yang rusak.

- **🧪 Testing:**

  - **Tes baru:** 12 tes di `components/ui/linkedNames.test.ts`: 2 nama lalu sisanya, isi file Ekspor, "-" kalau kosong, link hanya dengan alamat dan kliknya tidak membuka jendela Ubah, "+N" lewat hover atau ketuk, kolom di kedua tabel (paling kanan, tidak bisa diurutkan, isi Ekspor, link hanya dengan izin, alamat halaman yang benar), teks ID/EN
  - **Tes diubah:** `SubscriberPreviews.test.ts` dan `RecipientPreviews.test.ts` (kolom baru di gambar tabel, gambar Urutkan memakai `sortable`)
  - **Kesalahan sengaja:** 16. Satu sempat lolos (gambar Urutkan memakai semua kolom), lalu tesnya ditambah dan sekarang tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2304 dari 2306 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login. Langkahnya ada di tes manual.

---

## [1.239.1] - 2026-12-29

### Detail Versi 1.239.1

#### 🐛 Dasbor Analitik, Catatan, dan Omnichannel: perbaikan dari daftar tugas BE

- **Deskripsi:**

  - **Latar belakang:** BE mengirim daftar perbaikan FE yang dicek terhadap web 1.238.8. Bagian Broadcast ada di 1.238.9, tanda Subscriber dan keterangan tanggal Analitik di 1.239.0.
  - **Root Cause:**
    - **Dasbor Analitik:** kalau unduhan Ekspor gagal, tidak ada pesan apa pun. Dasbor di Beranda sudah memberi pesan sejak 1.238.8.
    - **Catatan:** asisten AI bisa membuat, mengubah, dan menghapus catatan, tetapi halaman Catatan yang sedang terbuka tidak memuat ulang daftarnya.
    - **Catatan:** Judul dan Isi tidak dibatasi, padahal API menolak lebih dari 255 huruf (422).
    - **Catatan:** kotak "Cari Catatan" hanya mencari di judul (API), tetapi tulisannya tidak bilang begitu.
    - **Omnichannel:** CC dan BCC bisa diisi, tetapi tidak pernah dikirim. Subjek yang diisi saat membalas juga tidak dikirim: balasan selalu memakai subjek percakapan.
    - **Omnichannel:** pesan WhatsApp pertama ke kontak (tanpa lampiran) terkirim, tetapi teksnya tetap di kotak ketik, jadi bisa terkirim dua kali.
  - **Perubahan:**
    - **Dasbor Analitik:** unduhan yang gagal memberi pesan yang sama dengan Dasbor, termasuk "tidak punya akses" untuk 403.
    - **Catatan:** daftar dimuat ulang setelah asisten menyimpan, mengubah, atau menghapus catatan.
    - **Catatan:** Judul dan Isi berhenti di 255 huruf, dengan hitungan di bawahnya, misalnya "120/255". Catatan lama yang lebih panjang tetap tampil utuh, dan hitungannya merah.
    - **Catatan:** kotak cari sekarang bertulisan "Cari berdasarkan judul" / "Search by title".
    - **Omnichannel:** baris CC dan BCC dihapus dari form email. Baris Subjek hanya muncul untuk email pertama ke kontak (belum ada percakapan). Saat membalas, yang ada hanya Kepada dan isi pesan.
    - **Omnichannel:** kotak ketik dikosongkan setelah pesan pertama terkirim.
    - **Panduan Omnichannel:** gambar "Balas lewat Email" tidak lagi menampilkan CC, BCC, dan Subjek. Teksnya: "tulis pesannya, lalu klik Kirim Email; Subjek hanya diisi di email pertama." Versi panduan tidak dinaikkan, jadi panduan tidak muncul lagi untuk yang sudah selesai.
  - **Technical Notes:**
    - `components/dashboard/exportFailure.ts` (`exportFailureDescription`, `notifyExportFailed`), dipakai `DashboardClient.tsx` dan `AnalyticsDashboardClient.tsx`
    - Jenis baru `note` di `SalesRecordKind` (`lib/store/salesChanges.ts`) dan `SALES_RELOADS` (`lib/utils/assistantSalesReload.ts`); halaman `app/(app)/notes/page.tsx` memakai `useSalesChanged(["note"], loadDataAgain)`. Asisten mengirim `entity: "note"` (BE `assistant_tools/notes`)
    - `components/modal/noteLimits.ts` (`NOTE_MAX_CHARS = 255`, sama dengan BE `note_schema.py`), dipakai `AddNote.tsx` dan `EditNote.tsx`
    - `EmailComposer.tsx`: prop `showSubject`, tanpa `cc`/`bcc`; `ConversationPanel.tsx` mengirim `showSubject={!activeConversationId}`; state `emailCc`/`emailBcc` dihapus dari `OmnichannelClient.tsx`
    - Teks dihapus (ID/EN): `omnichannel.email.cc`, `bcc`, `ccPlaceholder`, `bccPlaceholder`. Teks diubah: `notes.search`, `tour.omnichannel.reply.body` dan `bodyPhone`
  - **Catatan untuk BE:** API balasan (`SendMessageRequest`) sebenarnya sudah menerima `cc`, `bcc`, dan `subject`, tetapi API percakapan baru (`CreateConversationRequest`) belum menerima `cc`/`bcc`. Versi ini mengikuti permintaan BE (disembunyikan). Kalau nanti diputuskan memakainya untuk balasan, form bisa dikembalikan.
  - **Rilis:** tidak butuh API baru. Muat ulang Catatan setelah asisten hanya terasa di tempat yang punya modul catatan asisten (DEV).

- **🧪 Testing:**

  - **Tes baru:** 16 tes. `components/modal/noteFixes.test.ts` (7): muat ulang setelah asisten, batas 255 dan hitungannya, merah untuk catatan lama yang lebih panjang, kedua form, teks cari ID/EN. `components/omnichannel/composerFixes.test.ts` (5): tanpa CC/BCC (kode dan teks), Subjek hanya dengan `showSubject`, Subjek hanya sebelum ada percakapan, Subjek email baru tetap dikirim, kotak ketik kosong setelah pesan pertama. `lib/utils/assistantSalesReload.test.ts` (+3): jenis `note`. `components/dashboard/dashboardFixes.test.ts` (+1): pesan gagal di Dasbor Analitik
  - **Tes diubah:** `OmnichannelPreviews.test.ts` (baris email: Kepada dan Subjek saja), `highlight.test.ts` (teks panduan tanpa CC/BCC), `dashboardFixes.test.ts` (pesan gagal lewat helper bersama, teks keterangan Analitik)
  - **Kesalahan sengaja:** 17, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2292 dari 2294 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login. Langkahnya ada di tes manual.

---

## [1.239.0] - 2026-12-29

### Detail Versi 1.239.0

#### ✨ Subscriber: tanda untuk alamat yang tidak dikirimi kampanye, dan keterangan tanggal di Dasbor dan Dasbor Analitik

- **Deskripsi:**

  - **Latar belakang:** permintaan BE untuk API 1.199.0 (29 Des).
    - `GET /subscribers` dan `GET /subscribers/{id}` sekarang mengirim `suppression_reason`: `unsubscribed`, `complained`, `hard_bounced`, atau `null`, sesuai usulan FE untuk bug Subscriber.
    - Angka Dasbor dan Dasbor Analitik untuk periode yang sama bisa berbeda, dan itu disengaja.
  - **Root Cause:**
    - Subscriber yang berhenti berlangganan, melaporkan spam, atau emailnya ditolak permanen tetap ada di daftar dan tidak dikirimi kampanye, tetapi terlihat sama dengan yang lain.
    - Dasbor (dan file Ekspornya) menghitung deal pada tanggal deal terakhir berubah (`Pipeline.updated_at`), sedangkan Dasbor Analitik memakai perkiraan tanggal tutup (`expected_close_date`). Tidak ada keterangan di layar.
    - Tombol Ekspor di Dasbor Analitik mengunduh file yang sama dengan Dasbor, jadi isi filenya juga ikut tanggal deal terakhir berubah, bukan angka di layar Analitik.
  - **Perubahan:**
    - Di daftar Subscriber, alamat seperti itu diberi tanda setelah emailnya: "Berhenti berlangganan" (kuning), "Melaporkan spam" atau "Email ditolak" (merah). Arahkan kursor ke tanda untuk melihat "Tidak dikirimi kampanye lagi". Kolom Email sedikit dilebarkan.
    - Jendela Ubah Subscriber untuk alamat itu menampilkan pesan di atas, misalnya "Berhenti berlangganan: alamat ini tidak dikirimi kampanye lagi."
    - Alasan yang belum dikenal web ditampilkan apa adanya dari API.
    - Di bawah judul Filter, Dasbor menulis bahwa angkanya dan file Ekspor dihitung dari tanggal deal terakhir berubah. Dasbor Analitik menulis bahwa angka di layarnya dihitung dari perkiraan tanggal tutup, sedangkan file Ekspornya dan Dasbor di Beranda memakai tanggal deal terakhir berubah, jadi angkanya bisa berbeda.
  - **Technical Notes:**
    - `suppressionMark(reason, labels)` di `components/email-marketing/subscribers/suppression.ts`, dipakai `SubscribersTable.tsx` dan `EditSubscriberModal.tsx`; `suppression_reason` di tipe `Subscriber`
    - `components/dashboard/DateBasisNote.tsx`, dipakai `DashboardClient.tsx` dan `AnalyticsDashboardClient.tsx`
    - Teks baru (ID/EN): `emailSubscribers.suppression` (`unsubscribed`, `complained`, `hard_bounced`, `tooltip`, `notice`), `dashboard.dateBasis`, `analyticsDashboard.dateBasis`
  - **Rilis:** tanda Subscriber butuh API 1.199.0 (DEV sudah). Dengan API lama, tanda tidak muncul dan tidak ada yang rusak. Keterangan tanggal tidak butuh API.

- **🧪 Testing:**

  - **Tes baru:** 7 tes. `components/email-marketing/subscribers/suppression.test.ts` (5): nama dan warna ketiga alasan, tanpa alasan, alasan yang belum dikenal, teks ID/EN, tanda di daftar, pesan di jendela Ubah. `components/dashboard/dashboardFixes.test.ts` (+2): keterangan di bawah Filter di kedua halaman, isi teksnya ID/EN
  - **Kesalahan sengaja:** 9, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2276 dari 2278 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login. Langkahnya ada di tes manual.

---

## [1.238.9] - 2026-12-29

### Detail Versi 1.238.9

#### 🐛 WA Broadcast: Ubah tidak lagi membuang penerima, kotak pilihan mencari ke server, alasan berhenti tampil, dan tanpa akun WhatsApp tidak buntu

- **Deskripsi:**

  - **Latar belakang:** 4 masalah lama ditemukan saat membuat panduan Broadcast (1.230.0) dan dikonfirmasi BE pada 29 Des (rencana F1–F5 disetujui). Broadcast yang macet di Dalam antrean diperbaiki BE di API 1.198.1, termasuk field baru `error_message`.
  - **Root Cause:**
    - Jendela Buat/Ubah memuat sekali 1.000 penerima, 1.000 grup, dan 100 template, lalu kotak pilihan hanya menyaring data itu. Sisanya tidak bisa ditemukan.
    - Jendela Ubah mencocokkan penerima dan grup draf dengan data yang dimuat itu saja. Saat disimpan, yang tidak cocok hilang tanpa pemberitahuan, misalnya pada salinan Duplikat dari broadcast besar.
    - Tanpa akun WhatsApp, isian template mati bertulisan "Pilih akun dulu" tanpa tempat memilih akun. Halaman Buat Template baru menolak saat Buat diklik.
    - Kotak cari Status Penerima bertulisan "Cari nomor penerima", padahal API juga mencari nama, email, perusahaan, dan lainnya.
  - **Perubahan:**
    - **Ubah (F2):** semua penerima draf dimuat per halaman, 1.000 per permintaan, dari daftar penerima broadcast. Grup draf dimuat satu per satu. Selama memuat, kotak pilihan dan tombol **Perbarui Draf** / **Perbarui & Kirim** mati, bertulisan "Memuat penerima terpilih...". Kalau gagal, muncul pesan dengan tombol **Coba lagi**, dan draf tidak bisa disimpan sampai semuanya termuat.
    - Yang dimuat hanya sumber yang tersimpan. Draf dengan Grup Broadcast dibuka dengan Kontak Satu per Satu kosong (dulu terisi sebagian anggota grup).
    - **Kotak pilihan (F3):** Kontak Satu per Satu, Grup Broadcast, dan Template mencari ke server setelah pengguna berhenti mengetik 0,4 detik: 50 kontak atau grup, dan 100 template per pencarian. Template sekarang kotak cari, bukan daftar pilih; template yang belum Approved tetap terlihat tapi tidak bisa dipilih.
    - Kalau penerima terpilih banyak, yang tampil 20 pertama, lalu "+N lainnya".
    - **Alasan berhenti (F1):** jendela Detail & Statistik menampilkan alasan dari API di bawah Status: merah "Alasan gagal" untuk Gagal, kuning "Catatan pengiriman" untuk status lain (BE: alasan bisa ada juga saat Terkirim, misalnya sisa penerima tidak dikirim setelah terputus lebih dari 24 jam). Teks alasannya dari API dalam bahasa Inggris dan tidak diterjemahkan. Langkah panduan "Status broadcast" ditambah "Alasannya ada di jendela Detail."
    - **Tanpa akun WhatsApp (F4):** jendela Buat Broadcast dan halaman Buat Template menampilkan "Belum ada akun WhatsApp yang terhubung". Yang punya izin `omnichannel:setup` mendapat tautan ke Pengaturan › WhatsApp; yang lain diminta menghubungi admin. **Kirim Broadcast**, **Simpan sebagai Draf**, dan **Buat Template** mati, dan peringatan "Pilih template..." tidak muncul.
    - **Kotak cari Status Penerima (F5):** "Cari nama, nomor, atau email".
  - **Tidak berubah:** penerima yang dihapus saat jendela Ubah terbuka tetap membuat penyimpanan ditolak 404 (keputusan BE 2.2); pesan API tampil di jendela.
  - **Technical Notes:**
    - `components/whatsapp-marketing/broadcasting-wa/modals/BroadcastPickers.tsx`: `RecipientPicker`, `GroupPicker`, `TemplatePicker`, dipakai jendela Buat dan Ubah
    - `broadcastAudience.ts` (fungsi murni: `loadAllPages`, `pickerOptions`, `onlyResults`, `visibleChips`) dan `useChosenAudience.ts` (`useChosenRecipients`, `useChosenGroups`; dimuat ulang setiap jendela dibuka, `gcTime: 0`, tidak dimuat ulang selama terbuka)
    - `fetchGroupBroadcastDetail` di `lib/hooks/useGroupBroadcasts.ts` sekarang di-export
    - `components/whatsapp-marketing/NoWhatsAppAccountNotice.tsx` dan `whatsappAccount.ts` (`hasNoWhatsAppAccount`, tautan dan izin halaman WhatsApp)
    - `broadcastErrorNote` di `broadcastStatus.ts`; `error_message` di tipe `BroadcastCampaign`
    - Teks baru: `waNoAccount` (ID/EN), `waBroadcasts.form.moreChosen`, `loadingChosen`, `chosenLoadFailed`, `retry`, `waBroadcasts.stats.failReason`, `sendNote`. Dihapus karena tidak dipakai lagi: `loadingTemplates`, `loadingContacts`, `loadingGroups`
  - **Rilis:** F1 butuh API 1.198.1 atau lebih baru (DEV sudah 1.199.0). Dengan API lama, alasan tidak tampil karena field-nya tidak ada, dan tidak ada yang rusak. F2–F5 memakai endpoint yang sudah ada.

- **🧪 Testing:**

  - **Tes baru:** 22 tes di `components/whatsapp-marketing/broadcasting-wa/modals/broadcastFixes.test.ts`: muat semua halaman (berhenti di halaman terakhir dan di halaman kosong), ukuran halaman 1.000 tanpa `is_limit=false`, dimuat ulang setiap dibuka, hanya sumber yang tersimpan, diisi sekali per pembukaan, tombol simpan mati selama memuat atau gagal, pencarian ke server untuk ketiga kotak dengan jeda ketik, opsi dan daftar hasil, chip "+N", kotak template tidak mencari nama yang dipilih, deteksi tanpa akun, tautan hanya untuk izin `omnichannel:setup`, tombol mati tanpa akun, teks ID/EN, alasan berhenti (Gagal dan Terkirim, kosong, spasi), dan kalimat panduan. Disesuaikan: penanda kode di `BroadcastPreviews.test.ts`
  - **Kesalahan sengaja:** 33, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2269 dari 2271 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login dan data broadcast. Langkahnya ada di tes manual.

---

## [1.238.8] - 2026-12-29

### Detail Versi 1.238.8

#### 🐛 Dasbor (Beranda): Ekspor hanya untuk izin `analytics`, persen Top Deals, dan perubahan 0% tidak lagi tampil naik

- **Deskripsi:**

  - **Latar belakang:** tugas dari tim AI BE. Sejak API 1.198.0, `GET /sales/dashboard/export` butuh izin `analytics` (tanpa izin: 403), dan `top-deals` tanpa izin itu dibatasi 5 baris.
  - **Root Cause:**
    - Pilihan format dan tombol **Ekspor** tampil untuk semua orang, dan unduhan yang gagal hanya ditulis ke console, tanpa pesan.
    - Kartu **Top Deals Value**: perubahannya (`top_deals_growth.percent`) adalah persen, tapi ditulis sebagai jumlah deal, misalnya "(+100 Deal)".
    - Ketiga kartu menganggap `trend: "flat"` (perubahan 0%) sebagai naik: hijau dengan "+".
  - **Perubahan:**
    - Tanpa izin `analytics` (misalnya Staff), **Pilih Format** dan **Ekspor** tidak ditampilkan; tab 30 Hari Terakhir / Bulan Ini pindah ke kanan. Admin/Manager dengan izin itu tetap bisa mengunduh CSV dan Excel.
    - Unduhan yang gagal sekarang memunculkan pesan "Ekspor gagal". Kalau API menolak dengan 403: "Peran Anda tidak punya izin "analytics" untuk mengunduh data Dasbor." Selain itu: "File tidak bisa dibuat. Silakan coba lagi." Nama izin ditulis apa adanya, sama seperti di halaman Peran.
    - Perubahan Top Deals ditulis dalam persen, misalnya "(+100%)".
    - Perubahan 0% ditulis abu-abu tanpa tanda, misalnya "(0%)". Naik tetap hijau dengan "+", turun tetap merah dengan "-".
  - **Tidak berubah:** daftar Top Deals di Dasbor memang meminta 5 baris, jadi batas 5 dari API tidak mengubah apa pun.
  - **Belum diubah (di luar tugas ini):** Analytics (Dukungan) dan Dasbor Tiket juga menampilkan perubahan 0% sebagai naik, dan ekspor di Analytics juga gagal tanpa pesan.
  - **Technical Notes:**
    - `statTrend(apiTrend)` dan `statTrendSign(trend)` di `lib/utils/statTrend.ts`: `up` → `positive`, `down` → `negative`, lainnya → `neutral`
    - `CardStatistik` (`components/ui/card-stat.tsx`) menerima `trend: "neutral"` (warna `text.secondary`, tanpa tanda). Pemakai lain kartu ini tidak berubah karena belum mengirim `neutral`
    - `usePermission().can("analytics")` di `DashboardClient.tsx`; teks baru `exportFailed`, `exportFailedDescription`, `exportNoAccess` di blok `dashboard` (ID/EN)
  - **Rilis:** sebaiknya bersama API 1.198.0, seperti yang diminta di tugas. Staging dan PROD masih API 1.174.1: di sana Staff masih bisa mengekspor, jadi kalau FE ini naik lebih dulu, tombolnya hilang lebih awal. Perbaikan kartu aman kapan saja.

- **🧪 Testing:**

  - **Tes baru:** 10 tes di `components/dashboard/dashboardFixes.test.ts`: izin yang diperiksa, pilihan format dan tombol Ekspor hanya dengan izin, posisi tab tanpa izin, pesan gagal (403 dan lainnya), teks ID/EN, pemetaan `up`/`down`/`flat`, tanda +/-/kosong, ketiga kartu memakai pemetaan, persen Top Deals, dan warna abu-abu
  - **Kesalahan sengaja:** 15, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2247 dari 2249 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login dengan peran berbeda. Langkahnya ada di tes manual.

---

## [1.238.7] - 2026-12-29

### Detail Versi 1.238.7

#### 🐛 Omnichannel: SMS hanya ditawarkan untuk membalas, kontak baru langsung terlihat setelah dibuat

- **Deskripsi:**

  - **Latar belakang:** dua masalah ditemukan saat mengetes perbaikan SMS dari BE (API 1.194.1):
    - **Mulai Percakapan SMS** selalu gagal dengan error 400 "Conversation creation with contact is unsupported for this channel".
    - Kontak yang dibuat dari tab **SMS** tidak pernah muncul di tab itu.
  - **Root Cause:** dua aturan BE yang disengaja:
    - Memulai percakapan dengan kontak hanya diizinkan untuk WhatsApp dan Email (`create_conversation` di `omnichannel_service.py`). SMS hanya bisa membalas SMS yang masuk.
    - Tab SMS hanya menampilkan kontak yang sudah punya percakapan SMS. Nomor HP saja dihitung sebagai WhatsApp, jadi kontak baru masuk ke `channel_types` `["email", "whatsapp"]`.
  - **Perubahan:**
    - Kartu **Mulai Percakapan SMS** dan tombol **SMS** di atas chat hanya tampil untuk kontak yang sudah punya percakapan SMS, sama seperti Chat Website. Kontak lain melihat 2 kartu, WhatsApp dan Email.
    - Tab SMS yang kosong sekarang bertuliskan "Belum ada kontak SMS": kontak muncul setelah mereka mengirim SMS ke nomor SMS perusahaan, dan SMS baru belum bisa dimulai dari Omnichannel. Tombol **Tambah Kontak** tetap ada.
    - Setelah **Tambah Kontak**, daftar pindah ke saringan yang menampilkan kontak itu: tab SMS pindah ke **Semua**, dan periode 1 Hr, 1 Mg, atau 1 Bln kembali ke Semua (periode hanya menghitung pesan). Tab WhatsApp tetap kalau kontaknya punya nomor, dan tab Email tetap kalau punya email; tanpa itu juga pindah ke Semua.
    - Teks panduan langkah "Mulai chat atau pindah kanal" dan gambarnya (2 kartu) disesuaikan. Teks sambutan "untuk memulai percakapan lewat WhatsApp, SMS, atau Email" menjadi "untuk chat lewat ...".
  - **Catatan:** di tab Semua, kontak yang belum punya chat diurutkan setelah kontak yang punya chat (aturan urutan BE, tidak diubah). Di perusahaan dengan banyak chat, kontak baru ada jauh di bawah: gulir atau cari namanya.
  - **Belum diubah:** kontak yang hanya pernah ber-SMS bisa terbuka dulu di tab WhatsApp yang kosong. Kartu SMS di sana membuka chat SMS-nya.
  - **Technical Notes:**
    - `hasSmsChat(contact)` di `components/omnichannel/smsChannel.ts`, dipakai `ConversationHeader.tsx` dan `ConversationPanel.tsx`. Kalau nanti BE mengizinkan memulai SMS, cukup ubah di satu tempat ini
    - `filtersShowingNewContact` di `components/omnichannel/newContactFilters.ts`, dipakai `OmnichannelClient.tsx` setelah kontak tersimpan. `refetchContacts()` di sana diganti `invalidateQueries` untuk semua daftar kontak (`["omnichannels", "inbox", "contacts"]`), supaya daftar Semua yang mungkin masih tersimpan ikut diminta ulang
    - State baru `"sms"` di `contactListEmptyState.ts` (tab SMS, semua periode, tanpa pencarian), teks `emptySmsTitle` dan `emptySmsDescription` (ID/EN)
    - `START_CARDS` di `OmnichannelPreviews.tsx` tanpa SMS
  - **Rilis:** aman, tidak butuh perubahan API.

- **🧪 Testing:**

  - **Tes baru:** 9 tes. `components/omnichannel/smsStart.test.ts` (8): kapan SMS ditawarkan, tombol dan kartu SMS, saringan setelah tambah kontak (SMS, periode, WhatsApp/Email dengan dan tanpa nomor/email, nomor berisi spasi saja), dan halaman yang memakainya. `contactListEmptyState.test.ts` (+1): teks tab SMS. Disesuaikan: teks daftar kosong, kartu di gambar panduan (`OmnichannelPreviews.test.ts`), dan teks panduan yang tidak lagi menawarkan Mulai Percakapan SMS (`highlight.test.ts`)
  - **Kesalahan sengaja:** 17, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2237 dari 2239 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** di browser. Halaman ini butuh login, dan server uji terpisah tidak bisa dijalankan di samping dev server yang sedang dipakai. Langkahnya ada di tes manual.

---

## [1.238.6] - 2026-12-29

### Detail Versi 1.238.6

#### 🐛 SmartSales Assistant: saran pertanyaan tidak lagi tampil dobel

- **Deskripsi:**

  - **Latar belakang:** setelah satu saran diklik, saran di bawah jawaban lama tetap tampil bersama saran jawaban baru, jadi pertanyaan yang sama terlihat dua kali.
  - **Root Cause:** saran hanya disembunyikan di jawaban terakhir, saat diganti saran halaman. Jawaban sebelumnya selalu menampilkan sarannya.
  - **Perbaikan:** saran hanya tampil di bawah jawaban paling akhir, dan langsung hilang saat user mengirim pesan. Tombol 👍/👎 di jawaban lama tetap ada.
  - **Technical Notes:** `replyFollowUps` di `lib/utils/assistantChat.ts`, dipakai `components/assistant/AssistantMessages.tsx`.
  - **Rilis:** aman, tidak butuh perubahan API.

- **🧪 Testing:**

  - Vitest: `lib/utils/assistantChat.test.ts` (`replyFollowUps`).

## [1.238.5] - 2026-12-28

### Detail Versi 1.238.5

#### 🐛 Halaman publik: tidak ada lagi error "Text content does not match server-rendered HTML" dengan pilihan EN tersimpan

- **Deskripsi:**

  - **Latar belakang:** dengan pilihan bahasa EN tersimpan di browser, membuka `/login` di `npm run dev` langsung memunculkan jendela error Next.js: "Text content does not match server-rendered HTML. Server: "Satu platform untuk sales, chat, dan tiket pelanggan" Client: "One platform for sales, chats, and customer tickets"". Di build produksi error ini tidak muncul di layar, tetapi tercatat di konsol, dan React membuang HTML dari server lalu menggambar ulang bagian itu di browser.
  - **Root Cause:** muncul sejak 1.222.1. Semua halaman berada di dalam Suspense dari `app/loading.tsx`, dan React baru menghidrasi isi Suspense itu **setelah** efek `LanguageProvider` memasang pilihan tersimpan. Efek itu langsung menulis "en" ke `strings` (satu objek teks bersama yang dibaca saat menggambar). Akibatnya halaman dihidrasi dengan teks Inggris di atas HTML server yang berbahasa Indonesia.
  - **Perbaikan:** `strings` sekarang hanya diubah saat menggambar, tidak lagi dari efek atau klik:
    - `useLanguage()` memasang bahasa yang dilihat komponen itu sebelum komponen itu membaca `strings`. Bagian yang dihidrasi belakangan memakai bahasa HTML server-nya, lalu langsung berganti ke bahasa pilihan.
    - `LanguageProvider` tetap memasang bahasanya saat menggambar, jadi perbaikan 1.222.1 (pilihan tersimpan langsung tampil, tidak menunggu ketikan) tetap berlaku.
  - **Hasil:** Masuk, Daftar, Lupa password, dan Beranda dengan pilihan EN tersimpan langsung tampil dalam bahasa Inggris tanpa error. Tanpa pilihan, atau dengan pilihan ID, tetap bahasa Indonesia.
  - **⚠️ PROD:** saat ini tidak terkena, karena tombol bahasa disembunyikan di sana (`HIDDEN_FEATURES.languageSwitch`) dan pilihan tersimpan tidak dibaca. Akan terkena begitu tombol itu dibuka, jadi perbaikan ini perlu ikut sebelum itu.
  - **Technical Notes:** `lib/context/LanguageContext.tsx`. `apply` dihapus; efek pilihan tersimpan, event `storage` dari tab lain, dan tombol ID/EN sekarang hanya memanggil `setChoice`.
  - **Rilis:** aman, tidak butuh perubahan API.

- **🧪 Testing:**

  - **Tes baru:** 2 tes di `lib/context/LanguageContext.test.ts`: efek pilihan tersimpan tidak mengubah `strings` sebelum render berikutnya, dan bagian yang dihidrasi belakangan membaca bahasa HTML server-nya lalu bahasa baru. 6 tes 1.222.1 tetap lulus.
  - **Kesalahan sengaja:** 5, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan.
  - **Seluruh tes:** 2224 dari 2226 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih.
  - **Browser:** Chrome dengan profil uji baru di `npm run dev`, layar 1366×768, semua permintaan ke luar komputer diblokir:
    - **Sebelum perbaikan:** `/login` dengan EN tersimpan menghasilkan 3 error hidrasi, sama seperti laporan.
    - **Sesudah perbaikan:** `/login`, `/register`, `/forgot-password`, dan `/` dengan EN tersimpan tampil dalam bahasa Inggris dan `<html lang="en">`, dengan 0 error hidrasi. Tanpa pilihan dan dengan ID: bahasa Indonesia, 0 error.

---

## [1.238.4] - 2026-12-28

### Detail Versi 1.238.4

#### 🐛 Email Marketing: mailing list di Tambah Subscriber dipakai, Kolom Kustom yang dihapus benar-benar hilang

- **Deskripsi:**

  - **Latar belakang:** dua masalah lama ditemukan saat membuat panduan halaman Subscriber (1.233.0). Keduanya dikonfirmasi BE, dan bagian BE selesai di API 1.196.2.
  - **Masalah 1, pilihan mailing list diabaikan:** di halaman Subscriber, **Tambah Subscriber** dengan mailing list yang dipilih di **Tambahkan ke Mailing List (Opsional)** menyimpan subscriber-nya, tetapi orang itu tidak masuk ke mailing list tersebut. Hal yang sama terjadi di mode **Impor dari Kontak**.
    - **Root Cause:** halaman Subscriber selalu mengirim `target: "subscriber"`. API hanya membaca `mailing_list_ids` kalau `target` = `"mailing_list"`, tanpa pesan error.
    - **Perbaikan:** target sekarang ditentukan dari pilihan di jendela itu: ada mailing list yang dipilih → `"mailing_list"`, tidak ada → `"subscriber"` (API menolak `"mailing_list"` tanpa mailing list dengan 400). Aturan yang sama dipakai di halaman detail mailing list, jadi halaman itu tidak lagi memberi target sendiri. Akibatnya, kalau mailing list yang sudah terpilih di sana dihapus dari pilihan, orang itu disimpan sebagai subscriber saja; sebelumnya permintaan itu ditolak API.
  - **Masalah 2, Kolom Kustom yang dihapus muncul lagi:** di **Ubah Subscriber**, menghapus satu kolom kustom (ikon tempat sampah) lalu menyimpan tetap memunculkan kolom itu lagi. Kalau semua kolom dihapus, tidak ada yang berubah. **Ubah Kontak** punya masalah yang sama (ditemukan BE).
    - **Root Cause:** API menggabungkan `custom_fields` dengan data lama, jadi kolom yang tidak dikirim tetap disimpan. Form hanya mengirim kolom yang tersisa, dan tidak mengirim `custom_fields` sama sekali kalau semuanya dihapus.
    - **Perbaikan:** sejak API 1.196.2, kolom yang dikirim dengan nilai `null` dihapus. Form sekarang mengirim kolom yang dihapus pengguna sebagai `null`, dan kalau semua dihapus, semuanya dikirim `null` (tidak pernah `{}`). Kolom yang dikosongkan (bukan dihapus) tetap dikirim sebagai isi kosong, seperti sebelumnya.
  - **Tidak berubah di FE:** **Hapus semua subscriber** yang tidak melepas orang dari mailing list diperbaiki seluruhnya oleh BE di API 1.196.2.
  - **Technical Notes:**
    - Helper bersama `customFieldsUpdate(stored, current)` di `lib/utils/customFieldValues.ts`: isi `custom_fields` untuk PUT, dengan `null` untuk kolom yang ada di data lama tetapi tidak ada lagi di form. Dipakai `EditSubscriberModal.tsx` dan `EditContactModal.tsx`
    - `subscriberTarget(mailingListIds)` di `components/email-marketing/subscribers/modals/subscriberTarget.ts`, dipakai `AddSubscriberModal.tsx` untuk mode manual dan Impor dari Kontak. Prop `target` di `AddSubscriberModal` dihapus
    - Tipe `UpdateSubscriberData.custom_fields` sekarang `Record<string, string | null>`
    - Form Ubah Penerima (WhatsApp) tidak punya Kolom Kustom, jadi tidak terkena
  - **Rilis:** perbaikan mailing list aman di API mana pun. Perbaikan Kolom Kustom butuh API **1.196.2** (sudah di DEV, dicocokkan dengan kode BE commit `8e09e9e`). Di API lama (staging dan PROD masih 1.174.1), kolom yang dihapus tersimpan sebagai isi kosong: kolomnya tetap tampil tanpa isi. Jadi naik ke staging/PROD bersama atau setelah API 1.196.2.

- **🧪 Testing:**

  - **Tes baru:** 14 tes. `lib/utils/customFieldsUpdate.test.ts` (8): kolom dihapus jadi `null`, semua dihapus jadi semua `null`, kolom diubah atau baru, kolom dikosongkan tetap isi kosong, nilai bertipe, tidak ada yang dikirim kalau tidak ada kolom, data asli tidak berubah. `components/email-marketing/subscribers/subscriberFixes.test.ts` (6): target dari pilihan mailing list, dipakai di kedua mode, tidak ada target tetap dari halaman, kedua form Ubah memakai helper, tipe menerima `null`
  - **Kesalahan sengaja:** 12, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2222 dari 2224 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. ESLint tidak bisa jalan (konfigurasi `next/typescript` tidak ditemukan, masalah lama)
  - **Belum dites:** di browser dan dengan API asli di DEV. Langkahnya ada di tes manual.

---

## [1.238.3] - 2026-12-28

### Detail Versi 1.238.3

#### 🐛 Omnichannel: daftar kontak memuat kontak berikutnya saat digulir

- **Deskripsi:**

  - **Latar belakang:** daftar kontak di `/omnichannel` hanya memuat 20 kontak teratas, karena permintaannya tanpa `page` dan `limit`. Kontak ke-21 dan seterusnya hanya bisa ditemukan lewat kotak cari. Memuat halaman berikutnya dengan `page` tidak aman: urutan daftar berubah setiap ada pesan baru, sehingga kontak bisa terlewat atau tampil dua kali. Karena itu BE menambahkan cursor di BE 1.195.0, sesuai rencana yang disetujui BE.
  - **Perubahan:**
    - Daftar memuat 50 kontak. Saat ujung daftar tinggal sekitar empat baris, 50 kontak berikutnya ikut dimuat, terus sampai habis.
    - Selama memuat, di bawah daftar tertulis "Memuat kontak berikutnya...", dan kontak yang sudah tampil tetap di tempatnya.
    - Kalau gagal, tertulis "Kontak berikutnya gagal dimuat." dengan tombol **Coba lagi**. Halaman tidak mencoba sendiri berulang-ulang. Kalau API menolak cursor-nya (400, `details.field = "cursor"`), Coba lagi memuat ulang dari kontak pertama, sesuai aturan BE.
    - Kontak yang muncul lagi di halaman berikutnya (aktivitas terakhirnya mundur, misalnya percakapannya dihapus) hanya tampil sekali.
    - Pesan baru: kontak yang sudah termuat langsung naik ke atas, seperti sebelumnya, sekarang dari halaman mana pun. Kontak yang belum termuat masuk lewat pemuatan ulang 2,5 detik setelah pesan, yang meminta lagi semua halaman yang sudah termuat dari awal, dengan cursor baru. Halaman berikutnya tidak akan pernah membawanya, karena kontak itu sekarang ada di urutan teratas.
    - Ganti tab kanal, periode, atau kata pencarian: daftar mulai lagi dari 50 kontak pertama. Setiap saringan punya daftarnya sendiri, karena cursor hanya berlaku untuk saringan tempat cursor itu dibuat.
  - **Root Cause pemicu (ditemukan saat tes browser):** di layar 1366×768, bagian bawah kolom daftar kontak berada di bawah batas jendela, karena halaman Omnichannel sedikit lebih tinggi dari layar (sudah begitu sejak dulu). Pemicu yang mengukur terhadap jendela tidak pernah aktif. Sekarang pemicu mengukur terhadap kotak daftar itu sendiri.
  - **Perubahan lain:** pemicu "muat lagi saat ujung daftar terlihat" sekarang satu helper bersama (`lib/hooks/useEndOfList.ts`). Daftar chat SmartSales Assistant ikut memakainya; perilakunya sama seperti sebelumnya.
  - **Technical Notes:**
    - `useOmnichannelContacts` (`lib/hooks/useOmnichannel.ts`) memakai `useInfiniteQuery`: `limit=50`, `cursor` = `next_cursor` jawaban sebelumnya. Halaman pertama tanpa `cursor`, dan `cursor` kosong tidak pernah dikirim (API menolaknya)
    - Aturan halaman tanpa React di `lib/utils/omnichannelContactPages.ts`: `nextContactCursor`, `contactsOf` (buang dobel lewat `inbox_key`), `withContactOnTop` (pesan baru), `isCursorRejected`
    - `fetchOmnichannelContacts` (`lib/api/omnichannel.ts`) menerima `{ limit, cursor }`. Tipe `next_cursor` ditambahkan di `OmnichannelContactsResponse`
    - `useOmnichannelRealtime.ts` menggeser kontak di data halaman-halaman (`withContactOnTop`). Pemuatan ulang 2,5 detik tetap seperti sebelumnya
    - `ContactListSidebar.tsx`: ref kotak daftar, `LOAD_AHEAD = "300px"`, baris memuat/gagal, dan penanda ujung daftar. `OmnichannelClient.tsx` hanya meminta kontak berikutnya kalau tidak ada permintaan lain yang sedang berjalan, supaya permintaan itu tidak terbatalkan
    - Tunggu-muat di tengah daftar hanya muncul kalau belum ada kontak yang tampil. Kontak yang sudah tampil tidak ditutup lagi saat kontak berikutnya diminta ulang
  - **Rilis:** butuh API **1.195.0** untuk memuat kontak berikutnya. API itu sudah ada di DEV, dan kontraknya dicocokkan dengan kode BE commit `fc6492a`. Dengan API lama (staging dan PROD masih 1.174.1), daftar menampilkan 50 kontak (sebelumnya 20) lalu berhenti, tanpa error. Jadi aman naik lebih dulu.

- **🧪 Testing:**

  - **Tes baru:** 31 tes. `lib/utils/omnichannelContactPages.test.ts` (15): cursor berikutnya, berhenti saat habis atau API lama, buang dobel, pesan baru dari halaman lain, cursor ditolak. `lib/api/omnichannel.contacts.test.ts` (5): alamat halaman pertama dan berikutnya, cursor kosong tidak dikirim. `components/omnichannel/contactPaging.test.ts` (11): hook, halaman, kolom daftar, update langsung, helper bersama, teks ID/EN. 1 tes lama disesuaikan (`contactListEmptyState.test.ts`)
  - **Kesalahan sengaja:** 23, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan
  - **Seluruh tes:** 2208 dari 2210 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Browser:** dengan API tiruan dan data karangan, 120 kontak, profil Chrome sementara, tanpa satu pun permintaan ke luar komputer:
    - gulir sampai habis: 50 → 100 → 120 kontak, 3 permintaan (yang pertama tanpa cursor), tidak ada yang dobel;
    - "Memuat kontak berikutnya..." tampil selama menunggu;
    - gagal (EN, mode gelap): 50 kontak tetap tampil, tidak mencoba sendiri, Try again memuat 100;
    - cursor ditolak: Coba lagi mulai dari kontak pertama;
    - kontak ke-111 mendapat pesan lalu Muat ulang: kontak itu paling atas, tetap 100 kontak tanpa dobel;
    - pencarian: satu permintaan tanpa cursor;
    - API lama tanpa `next_cursor`: berhenti di 50 tanpa error;
    - HP 390×844: gulir memuat 100.
  - **Belum dites:** update langsung lewat WebSocket di browser (API tiruan tidak punya WebSocket; aturannya dites di `omnichannelContactPages.test.ts`), dan API asli di DEV.

---

## [1.238.2] - 2026-12-28

### Detail Versi 1.238.2

#### 🐛 Omnichannel: Sinkron Penuh benar-benar mengambil email lama

- **Deskripsi:**

  - **Latar belakang:** tombol **Sinkron Penuh** mengirim `{"full_sync": true}` di body. API membaca `full_sync` hanya dari alamat (query parameter `POST /omnichannels/emails/refresh?full_sync=true`) dan mengabaikan body, jadi nilainya selalu `false`. Akibatnya Sinkron Penuh hanya menjalankan Muat ulang biasa, padahal di layar muncul "Sinkronisasi penuh dimulai", dan email lama tidak pernah diambil.
  - **Perubahan:** `full_sync` dikirim di alamat: `?full_sync=true` untuk Sinkron Penuh dan `?full_sync=false` untuk Muat ulang. Metodenya tetap POST, tanpa body.
  - **Tidak diubah (keputusan user):** kedua tombol tetap tampil untuk semua orang. Yang tidak punya izin `omnichannel:setup` tetap mendapat pesan dari API "You don't have permission to access this resource".
  - **Technical Notes:**
    - `refreshEmail` di `lib/api/omnichannel.ts`
    - Tipe `EmailRefreshRequest` (`lib/types/omnichannel.ts`) dihapus. Tipe itu menggambarkan body yang tidak dibaca API, dan tidak dipakai di mana pun
  - **Rilis:** tidak butuh perubahan BE. Cara API membaca `full_sync` dicek dari kode BE `origin/dev` v1.192.1 (`app/api/v1/endpoints/omnichannels.py`, baris 758 dan 769). Konfirmasinya sudah ditanyakan ke BE.

- **🧪 Testing:**

  - **Tes baru:** 3 tes (`lib/api/omnichannel.refresh.test.ts`): alamat untuk Sinkron Penuh dan Muat ulang, metode POST tanpa body, dan error 401/403 tetap diteruskan seperti sebelumnya
  - **Kesalahan sengaja:** 5, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan: kembali memakai body, selalu `false`, memakai GET, body tetap ikut dikirim, error ditelan
  - **Seluruh tes:** 2177 dari 2179 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Belum dites:** belum dicek di browser maupun dengan API asli. Bagian halaman yang memanggil fungsi ini tidak berubah, dan alamat yang dikirim diperiksa oleh tes. Perlu dicek di DEV: di DevTools, Response Sinkron Penuh harus berisi `"queued": true`.

---

## [1.238.1] - 2026-12-28

### Detail Versi 1.238.1

#### 🐛 Omnichannel: tulisan daftar kontak kosong dan jeda pencarian

- **Deskripsi:**

  - **Latar belakang:** dua masalah lama di daftar kontak `/omnichannel`, ditemukan saat membuat panduan 1.238.0:
    - Daftar yang tidak berisi kontak selalu menulis `Tidak ada kontak untuk ""`, juga saat perusahaan belum punya kontak dan saat daftar gagal dimuat
    - Setiap huruf yang diketik di kotak cari langsung dikirim ke API. Mengetik "Budi Santoso" mengirim 12 permintaan
  - **Perubahan:**
    - Tulisan sesuai keadaannya:
      - Belum ada kontak (tanpa cari dan saringan): **Belum ada kontak**, dengan penjelasan dari mana kontak datang, dan tombol Tambah Kontak
      - Cari tanpa hasil: **Tidak ada kontak untuk "Budi"**, seperti sebelumnya. Kalau tab kanal atau periode juga dipilih, keterangannya menyarankan memilih **Semua**
      - Tab kanal atau periode tanpa kontak: **Tidak ada kontak dengan saringan ini**
      - Gagal dimuat: **Daftar kontak gagal dimuat** dengan tombol **Coba lagi**. Selama dimuat ulang, tanda memuat tampil
    - Pencarian baru dikirim setelah pengguna berhenti mengetik **1 detik** (permintaan user). Ketikan tetap langsung tampil di kotak. Pencarian dari link percakapan (notifikasi) tetap langsung jalan, tanpa menunggu
    - Teks Indonesia dan Inggris
  - **Technical Notes:**
    - Aturan pemilihan tulisan ada di `components/omnichannel/contactListEmptyState.ts`. Penanda panduan `omni-empty` sekarang hanya ada saat belum ada kontak; sebelumnya juga saat daftar gagal dimuat
    - Kotak cari memakai `createSearchDraft` yang sama dengan kotak cari tabel (`components/ui/super-table/components/searchDraft.ts`), dengan jeda `SEARCH_DELAY = 1000` di `ContactListSidebar.tsx`. Kotak cari tabel lain tidak berubah
    - `ContactListSidebar` mendapat prop `isError` dan `onRetry`. `OmnichannelClient` meneruskan error daftar kontak dan `refetch`
  - **Rilis:** tidak butuh perubahan BE.

- **🧪 Testing:**

  - **Tes baru:** 9 tes (`contactListEmptyState.test.ts`). Yang dicek:
    - Tulisan yang dipilih untuk setiap gabungan cari, tab kanal, periode, dan gagal dimuat; gagal dimuat selalu menang
    - Tulisan id dan en: setiap keadaan punya judul dan keterangan sendiri, tanpa `""`; nama tab **Semua** / **All** dan **All time**, serta menu Kontak, sama dengan yang dipakai aplikasi
    - Kode: tulisan dipilih dari teks yang sudah dicari; Coba lagi memuat ulang; jeda 1 detik; link percakapan langsung mencari
    - Mengetik "Budi Santoso" per huruf mengirim 1 permintaan; link yang mengisi kotak cari membatalkan ketikan yang belum dikirim
  - **Kesalahan sengaja:** 17, semuanya tertangkap. Dijalankan dari PowerShell, dengan cek awal bahwa tesnya lulus tanpa kesalahan. Termasuk 3 kesalahan untuk tes panel data kontak di HP dari 1.238.0, yang sebelumnya dijalankan dengan cara yang salah:
    - Aturan: gagal dimuat tidak didahulukan, cari mengabaikan tab, periode diabaikan; penanda panduan di semua daftar kosong
    - Coba lagi membuka form; halaman tidak meneruskan error; tidak ada tanda memuat saat Coba lagi
    - Jeda 400 ms; kotak menampilkan teks yang sudah dicari; teks dari link tidak tampil
    - Teks: tanpa nama tab, tanpa nama menu, dua keadaan dengan keterangan yang sama, tombol Coba lagi kosong
    - Panel data kontak HP: tidak terbuka sendiri, tombol silang hilang, teks HP tanpa tanda silang
  - **Seluruh tes:** 2174 dari 2176 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih
  - **Browser (Chrome),** dengan data karangan dan API tiruan, bahasa Indonesia terang dan bahasa Inggris gelap:
    - Kelima tulisan tampil sesuai keadaannya; penanda panduan hanya ada saat belum ada kontak
    - Mengetik "zzzz": setengah detik setelah huruf terakhir belum ada permintaan, setelah jeda tepat 1 permintaan (`q=zzzz`)
    - Gagal dimuat, lalu Coba lagi setelah API pulih: 20 kontak tampil
    - Diulang: panduan tanpa kontak (8 langkah, sisa tumpang-tindih 58px di 1366×650 sama seperti 1.238.0) dan link percakapan (chat langsung terbuka)
  - **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.238.0] - 2026-12-28

### Detail Versi 1.238.0

#### ✨ Omnichannel: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Omnichannel (`/omnichannel`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Chat dari widget website tidak ada di sini, tetapi di Bantuan › Workspace
    - Tab WhatsApp dan Email juga menampilkan kontak yang punya nomor atau email walau belum pernah di-chat
    - Email masuk dengan sendirinya setiap beberapa menit; Muat ulang dan Sinkron Penuh hanya boleh dipakai oleh yang bisa mengatur Omnichannel
    - Chat, pilihan kanal, balasan email, dan panel data kontak baru terlihat setelah kontak diklik
    - Menghapus percakapan juga menghapus semua pesannya dan tidak bisa dibatalkan; Selesaikan dan Tutup mengirim survei kepuasan jika survei CSAT aktif
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 9 langkah:
      - Pengenalan: kanal di halaman ini, dan chat widget website ada di Bantuan › Workspace
      - Cari (nama, email, nomor telepon, perusahaan; beberapa kata harus ada semuanya)
      - Tab kanal (Semua, WhatsApp, SMS, Email) dan periode (1 Hr, 1 Mg, 1 Bln)
      - Kontak Baru: isi form, lalu Buat; kontak yang sudah ada bisa digabungkan
      - Muat ulang dan Sinkron Penuh (email)
      - Daftar kontak: angka belum dibaca, ikon kanal, ikon api, dan Belum ada percakapan
      - Memulai percakapan: pilih kanal, ganti kanal, buat tiket, hapus percakapan
      - Membalas: Enter, lampiran, Balas lewat Email, AI Copilot
      - Panel data kontak: Ditugaskan Ke, Status, Prioritas, Tag, Catatan
    - **Tanpa izin mengatur Omnichannel** (`omnichannel:setup`): langkah Muat ulang dan Sinkron Penuh tidak muncul (8 langkah), karena API menolak tombol itu untuk mereka
    - **Belum ada kontak:** langkah Kontak Baru dan langkah daftar diganti satu langkah yang menunjuk tempat kontak akan muncul, dengan gambar contoh daftarnya (8 langkah). Setelah ada kontak, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Daftar gagal dimuat:** panduan tidak muncul dan tombol Panduan tidak aktif
    - **Link ke percakapan** (misalnya dari notifikasi): chatnya terbuka dan panduan tidak muncul sendiri. Klik **Panduan** saat chat terbuka menutup chat itu dulu, lalu panduan mulai dari langkah 1
    - **HP:** area chat tersembunyi sampai kontak dipilih, jadi 3 langkah terakhir menunjuk kontak pertama di daftar. Teks HP menjelaskan bahwa data kontak muncul menutupi chat dan ditutup dengan tanda silang
    - **Gambar:** form Tambah Kontak, chat berisi pesan, chat baru dengan 3 pilihan Mulai Percakapan, balasan email, panel data kontak, dan contoh daftar kontak. Nama, isi pesan, dan data kontak tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/omnichannel.ts` dengan key `omnichannel`. Belum ada kontak memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Pilihan baru di kerangka panduan: `fallbackTargets` (`lib/tours/types.ts`, `lib/tours/highlight.ts`). Langkah menyorot penanda ini hanya jika tidak satu pun penanda utamanya terlihat. Panduan lain tidak memakainya, jadi tidak berubah
    - Penanda baru di `ContactListSidebar.tsx`: `omni-search`, `omni-channels`, `omni-period`, `omni-new-contact`, `omni-sync` (hanya untuk `omnichannel:setup`), `omni-contact`, dan `omni-empty` (hanya saat daftar tidak disaring). Di `ConversationPanel.tsx`: `omni-chat` (ikon di tengah area chat yang masih kosong). Tampilan halaman tidak berubah
    - `OmnichannelClient.tsx` sekarang juga membaca `isError` dari daftar kontak, supaya panduan tidak muncul saat daftar gagal dimuat
    - Teks Sinkron Penuh menjelaskan cara kerja yang dimaksud API. Saat ini tombol itu mengirim `full_sync` di body, padahal API membacanya dari query, jadi hasilnya sama dengan Muat ulang. Ini belum diperbaiki di versi ini
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV (1.192.1); per 28 Des 2026 belum di staging dan PROD (1.174.1). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.

- **🧪 Testing:**

  - **Tes baru:** 34 tes. Yang dicek:
    - Jumlah langkah: 9 lengkap, 8 tanpa izin mengatur, 8 tanpa kontak; panduan muncul lagi setelah ada kontak, kecuali untuk yang menolaknya
    - Panduan dipilih dari daftar yang sudah dimuat dan tidak gagal; tidak muncul sendiri saat chat terbuka atau dari link percakapan; Panduan menutup chat yang terbuka
    - Langkah Muat ulang hanya untuk `omnichannel:setup`; langkah daftar hanya menyorot kontak pertama; di HP 3 langkah terakhir menunjuk kontak pertama, dan panel data kontak memang terbuka sendiri dan menutupi chat
    - Kerangka: `fallbackTargets` dipakai hanya jika penanda utama tidak terlihat
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, kanal, tab, form, dan panel di teks (id dan en), termasuk 30 hari untuk ikon api (sama dengan API) dan teks HP tanpa Enter
    - Gambar sama dengan kodenya: kolom dan baris form Tambah Kontak, urutan kanal di atas chat, warna dan urutan pilihan Mulai Percakapan, kolom balasan email, urutan panel data kontak beserta tombol Status
    - Tidak ada data dan tidak ada yang bisa diklik di gambar
  - **Kesalahan sengaja:** 33, semuanya tertangkap:
    - Penanda dihapus (cari, kontak, chat); penanda Muat ulang untuk semua orang; izin `omnichannel:use` untuk Muat ulang; penanda kosong tetap ada saat disaring periode
    - Panduan muncul dari link percakapan; Panduan tidak menutup chat; panduan muncul saat daftar gagal; panduan kosong/lengkap ditukar; versi kosong sama dengan lengkap; key tidak valid
    - Langkah daftar menyorot semua kontak; langkah kosong hilang; urutan langkah ditukar; `fallbackTargets` hilang; kerangka tidak pernah atau selalu memakai `fallbackTargets`
    - Baris form, warna kartu, urutan kanal, kolom panel kurang, urutan tombol Status; nama karangan di gambar; gambar tanpa keterangan
    - Teks tanpa Prioritas, tanpa Bantuan › Workspace, 7 hari bukan 30, "Full sync" huruf kecil, teks HP menyebut Enter; panel data kontak tidak terbuka sendiri, tombol silangnya hilang di layar yang panelnya masih menutupi chat, atau teks HP tanpa tanda silang
  - **Seluruh tes:** 2165 dari 2167 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Dengan kontak: 9 langkah, muncul sendiri; tidak muncul lagi setelah Selesai
    - Tanpa izin mengatur Omnichannel: 8 langkah, tanpa Muat ulang
    - Belum ada kontak: 8 langkah, lalu muncul lagi lengkap ("1 dari 9") setelah ada kontak
    - Daftar gagal dimuat: panduan tidak muncul. Link `?conversation=`: chat terbuka, panduan tidak muncul
    - Klik Panduan saat chat terbuka: chat tertutup, panduan mulai dari langkah 1
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap, dengan dan tanpa kontak), serta HP 390×844
    - Form Tambah Kontak, chat, pilihan Mulai Percakapan, balasan email, dan panel data kontak yang asli dibandingkan dengan gambarnya
    - Masih kurang: di layar pendek tanpa kontak, kartu langkah "tempat kontak akan muncul" menutupi sekitar 58px bagian bawah area yang disorot (judul dan tombol Tambah Kontak tetap terlihat). Di HP, gambar yang tinggi terpotong 83–105px di bawah, sama seperti panduan sebelumnya
  - **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.237.0] - 2026-12-23

### Detail Versi 1.237.0

#### ✨ WhatsApp Marketing › Groups: keluarkan orang dari grup

- **Deskripsi:** di halaman satu grup, tab Penerima, sekarang ada **Keluarkan dari grup** di menu tiap baris, serta **Keluarkan** dan **Keluarkan semua** setelah mencentang orangnya. Caranya sama dengan halaman Mailing List. Orangnya hanya keluar dari grup, dan tetap ada di Recipients. Panduan halaman Recipients dan Groups ikut disesuaikan. API-nya sudah ada, tidak butuh versi BE baru.
- **Perubahan lain:** setelah menambah, mengimpor, atau mengeluarkan orang, daftar di halaman grup dimuat ulang dari awal. Menggulir ke bawah juga tidak lagi mengganti seluruh halaman dengan tanda memuat.
- **🧪 Testing:** tes request, gagal, dan penyegaran daftar. Tes manual belum.

#### 🐛 SmartSales Assistant: tabel Marketing langsung berubah setelah klik Ya

- **Deskripsi:** data yang disimpan lewat kartu asisten baru muncul di tabel setelah halaman dimuat ulang. Sekarang Recipients, Groups, Broadcasts, Subscribers, Mailing Lists, dan Campaigns langsung ikut berubah. Kartu WhatsApp Marketing butuh BE **1.192.0**.
- **🧪 Testing:** tes daftar yang dimuat ulang untuk 6 jenis data baru. Tes manual belum.

---

## [1.236.0] - 2026-12-23

### Detail Versi 1.236.0

#### ✨ Email Marketing › Mailing List: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Mailing List (`/email-marketing/mailing-lists`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Mailing list dipakai saat membuat kampanye (Penerima › Mailing List), dan orang yang ada di beberapa list yang dipilih hanya dikirimi sekali
    - Angka Subscriber hanya menghitung anggota yang masih ada di daftar Subscriber; kampanye ke list tidak dikirim ke orang yang sudah berhenti berlangganan
    - Klik baris membuka halaman list, tempat anggota ditambah, diimpor, dan dikeluarkan
    - Hapus hanya menghapus list-nya: anggotanya tetap subscriber, dan kampanye yang sudah terkirim tetap ada
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 7 langkah:
      - Pengenalan: apa itu mailing list dan di mana dipakai
      - Tambah Mailing List: Nama, lalu Buat List
      - Cari (nama) dan urutkan (nama, jumlah subscriber, tanggal dibuat)
      - Arti angka Subscriber
      - Klik baris untuk membuka list: Tambah Subscriber, Impor, Riwayat, Keluarkan, Keluarkan semua, dan tab Kampanye Terkirim
      - Menu ⋮ setiap baris: Ubah dan Hapus
      - Ekspor dan atur tampilan
    - Tidak ada langkah filter dan centang, karena tabel ini memang tidak punya keduanya
    - **Belum ada mailing list:** langkah tentang baris diganti satu langkah yang menunjuk tempat mailing list akan muncul, dengan gambar contoh barisnya (5 langkah). Setelah ada mailing list, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Daftar gagal dimuat:** panduan tidak muncul dan tombol Panduan tidak aktif, sama seperti di halaman Kampanye
    - **Gambar:** jendela Tambah Mailing List, Urutkan, halaman list (tombol, tab, dan bilah centang dengan Keluarkan dan Keluarkan semua), menu ⋮, contoh baris, serta ekspor dan tampilan. Nama list, angka, dan data subscriber tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/emailMailingLists.ts` dengan key `email-marketing.mailing-lists`. Belum ada mailing list memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `mailing-list-add` (tombol Tambah Mailing List, `MailingListsClient.tsx`) dan `mailing-list-count` (angka Subscriber, `MailingListsTable.tsx`). Tampilan halaman tidak berubah
    - Langkah baris memakai `startWhenSmall` (1.233.0), supaya di layar 1366×650 kartu tidak menutupi baris pertama
    - `bulkButtonClass` di `components/tour/previews/TablePreviews.tsx` sekarang diekspor, supaya gambar halaman list bisa menggambar tombol bilah centang dengan warna yang sama. Gambar panduan lain tidak berubah
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per 23 Des 2026 belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.

- **🧪 Testing:**

  - **Tes baru:** 28 tes. Yang dicek:
    - Jumlah langkah dengan dan tanpa mailing list, panduan muncul lagi setelah ada mailing list, panduan dipilih dari daftar yang sudah dimuat, dan langkah baris hanya menyorot baris pertama
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, kolom, tab, dan menu di teks (id dan en)
    - Gambar sama dengan kodenya: kolom tabel (semua bisa diurutkan oleh API), aksi menu ⋮, tidak ada filter dan centang, ekspor dan tampilan, jendela Tambah, serta halaman list (tab, tombol beserta tampilannya, kolom subscriber, dan tombol bilah centang)
    - Tidak ada data dan tidak ada yang bisa diklik di gambar
  - **Kesalahan sengaja:** 25, semuanya tertangkap:
    - Penanda dihapus (Tambah, angka Subscriber); langkah angka menyorot semua baris
    - Panduan kosong/lengkap ditukar; key panduan lain; cara halaman mengirim urutan diubah
    - Dua kolom ditukar; aksi menu dikurangi; Hapus tidak lagi merah; kerapatan atau CSV dimatikan; tabel mendapat centang
    - Kolom jendela Tambah; urutan tab, tampilan tombol Riwayat, tampilan Keluarkan semua, centang satu saja, dan kolom subscriber di halaman list; urutan tombol di gambar
    - Nama karangan di gambar; tombol sungguhan di dalam gambar; gambar baris hilang
    - Teks tanpa Keluarkan semua, tanpa Subscriber; teks HP masih menyebut tombol /
  - **Seluruh tes:** 2104 dari 2106 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Dengan mailing list: 7 langkah, muncul sendiri; tidak muncul lagi setelah Selesai
    - Belum ada mailing list: 5 langkah, lalu muncul lagi lengkap ("1 dari 7") setelah ada mailing list
    - Daftar gagal dimuat: panduan tidak muncul
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap, dengan dan tanpa mailing list), serta HP 390×844. Di semua langkah, kartu tidak menutupi bagian yang disorot
    - Jendela Tambah, menu ⋮ (Ubah, Hapus), dan halaman list yang asli dibandingkan dengan gambarnya; klik baris membuka halaman list
    - Masih sedikit terpotong di layar pendek: bagian bawah gambar ekspor dan tampilan (5px, kolom terakhir masih terbaca)
  - **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.235.0] - 2026-12-23

### Detail Versi 1.235.0

#### ✨ Email Marketing › Kampanye: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Kampanye (`/email-marketing/campaigns`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Isi menu ⋮ berubah menurut status: Hentikan pengiriman hanya untuk In Queue dan Processing, Kirim ulang hanya untuk Failed, Ubah hanya untuk Draft dan Failed
    - Kirim ulang tidak mengirim dua kali ke yang sudah menerima, sedangkan salinan dari Duplikat dikirim ke semua penerimanya lagi
    - Terkirim dan Dibuka datang dari laporan server pengirim; tanpa laporan itu angkanya 0 dan Tingkat Dibuka menampilkan —
    - Klik baris membuka halaman hasil kampanye, dan kartunya bisa diklik untuk mengunduh daftar subscriber
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 10 langkah:
      - Pengenalan: apa itu kampanye dan dari mana penerimanya
      - Tambah Kampanye: subjek, isi, Kirim dari, Penerima (Mailing List atau Kontak (Subscriber)), Buat & Kirim atau Simpan sebagai Draft
      - Filter status
      - Cari (subjek) dan urutkan (semua kolom)
      - Arti status, dengan gambar perjalanan sebuah kampanye
      - Arti angka Penerima, Terkirim, Dibuka, dan Tingkat Dibuka
      - Klik baris untuk melihat hasilnya
      - Centang beberapa: Duplikat dan Hapus
      - Menu ⋮ setiap baris
      - Ekspor dan atur tampilan
    - **Belum ada kampanye:** langkah tentang baris diganti satu langkah yang menunjuk tempat kampanye akan muncul, dengan gambar contoh barisnya (6 langkah). Setelah ada kampanye, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Daftar gagal dimuat:** panduan tidak muncul dan tombol Panduan tidak aktif, sama seperti di halaman Broadcast
    - **Gambar:** halaman Kampanye Baru, filter, Urutkan, perjalanan status, halaman hasil kampanye, bilah centang, menu ⋮ kampanye In Queue dan Failed berdampingan, contoh baris, serta ekspor dan tampilan. Subjek, angka, dan isi email tampil sebagai garis abu-abu, tanpa data. Status tetap kata dari API (Sent, Failed, …), sama seperti chip di tabel
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/emailCampaigns.ts` dengan key `email-marketing.campaigns`. Belum ada kampanye memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `campaign-add` (tombol Tambah Kampanye, `CampaignsClient.tsx`), `campaign-status` (chip status) dan `campaign-numbers` (4 angka, `CampaignsTable.tsx`). Penanda angka hanya dipasang di baris pertama lewat komponen kecil `Count`, supaya kolom yang disembunyikan tidak membuat sorotan meluas ke baris kedua. Tampilan halaman tidak berubah
    - Langkah status, angka, dan baris memakai `startWhenSmall` (1.233.0), supaya di layar 1366×650 kartu tidak menutupi baris pertama
    - Gambar halaman Kampanye Baru dan perjalanan status diambil dari `EmailOverviewPreviews.tsx` (diekspor sebagai `CampaignComposerPreview` dan `CampaignStatusFlowPreview`), jadi panduan Ringkasan dan Kampanye memakai gambar yang sama
    - `SortPreview` di `components/tour/previews/TablePreviews.tsx` mendapat `twoColumns`: dua arah urutan satu kolom berdampingan, untuk tabel dengan banyak kolom. Dipakai Kampanye (8 kolom). Panduan lain tidak memakainya dan gambarnya tidak berubah
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per 23 Des 2026 belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.

- **🧪 Testing:**

  - **Tes baru:** 34 tes. Yang dicek:
    - Jumlah langkah dengan dan tanpa kampanye, panduan muncul lagi setelah ada kampanye, dan panduan dipilih dari daftar yang sudah dimuat
    - Penanda angka hanya di baris pertama, dan keempat kolom angkanya berdampingan
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, kolom, kartu, status, dan menu di teks (id dan en)
    - Gambar sama dengan kodenya: kolom tabel (semua bisa diurutkan oleh API), aturan tampil/nonaktif setiap aksi menu ⋮, filter status, tombol bilah centang beserta tampilannya, ekspor dan tampilan, serta halaman hasil (tombol untuk kampanye Sent, kartu yang bisa diunduh, kolom dan warna status subscriber)
    - Tidak ada data dan tidak ada yang bisa diklik di gambar
  - **Kesalahan sengaja:** 25, semuanya tertangkap:
    - Penanda dihapus (Tambah, status); penanda angka di semua baris; langkah angka mengambil 4 penanda pertama
    - Panduan kosong/lengkap ditukar; key panduan lain; versi kosong sama dengan versi lengkap
    - Dua kolom ditukar; kolom yang tidak bisa diurutkan; Hapus tidak lagi merah; Ubah mengikuti aturan Hapus; Kirim ulang mengikuti aturan Hentikan; tampilan tombol Hapus di bilah centang; layar penuh dimatikan
    - Urutan kartu, warna status subscriber, dan urutan kolom contoh salah
    - Nama karangan di gambar; tombol sungguhan di dalam gambar
    - Teks tanpa Kontak (Subscriber), tanpa (duplicate), tanpa —; teks HP masih menyebut tombol /; keterangan gambar Filter hilang; keterangan gambar menu tanpa statusnya
  - **Seluruh tes:** 2072 dari 2074 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Dengan kampanye: 10 langkah, muncul sendiri; tidak muncul lagi setelah Selesai
    - Belum ada kampanye: 6 langkah, lalu muncul lagi lengkap ("1 dari 10") setelah ada kampanye
    - Daftar gagal dimuat: panduan tidak muncul
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap, dengan dan tanpa kampanye), serta HP 390×844. Di semua langkah, kartu tidak menutupi bagian yang disorot
    - Menu ⋮ asli kampanye In Queue dan Failed, serta halaman hasil kampanye Sent yang asli, dibandingkan dengan gambarnya
    - Masih sedikit terpotong di layar pendek: bagian bawah gambar Kampanye Baru (18px, tombolnya masih terbaca) serta gambar ekspor dan tampilan (43px), seperti gambar ekspor di panduan lain
  - **Belum dites:** API asli dari BE, laporan pengiriman asli (angka Terkirim/Dibuka), Safari/iPhone, dan `next build`.

---

## [1.234.1] - 2026-12-23

### Detail Versi 1.234.1

#### 💄 SmartSales Assistant: 4 saran pertanyaan di bawah chat

- **Deskripsi:** saran pertanyaan halaman di bawah chat yang sudah ada isinya sekarang 4 (sebelumnya 3). Saat chat masih kosong tetap 5. Yang pertama "Bisa bantu apa di ...?", lalu pertanyaan umum. Pertanyaan pertama itu dikirim BE **1.191.0** setelah artikelnya di-sync.
- **🧪 Testing:** tes jumlah dan urutan saran disesuaikan. Tes manual belum.

#### 💄 SmartSales Assistant: kotak catatan 👎 lebih lega

- **Deskripsi:** jarak antara judul "Apa yang kurang?", kotak isian, dan tombolnya ditambah. Sebelumnya judul menempel ke kotak isian.
- **🧪 Testing:** hanya gaya tampilan, tanpa tes otomatis. Tes manual belum.

---

## [1.234.0] - 2026-12-23

### Detail Versi 1.234.0

#### ✨ Leads: pilihan industri Keuangan, Teknologi, dan Lainnya

- **Deskripsi:**

  - **Latar belakang:** pilihan industri di web berbeda dengan API. "Layanan Pelanggan" bisa dipilih tetapi ditolak API, dan "Keuangan" diterima API tetapi tidak bisa dipilih.
  - **Perubahan:** form Tambah Lead dan Detail Lead sekarang punya 8 industri, sama dengan API: Kesehatan, Keuangan, Logistik, Manufaktur, SaaS, Layanan Pelanggan, Teknologi, dan Lainnya.
  - **🧪 Testing:** 1 tes baru untuk 8 pilihan dan labelnya di dua bahasa. Tes manual belum.

#### 💄 SmartSales Assistant: scrollbar hanya tampil saat kursor di dalam kotak chat

- **Deskripsi:** scrollbar di isi chat dan daftar chat tersembunyi, dan muncul saat kursor masuk ke kotak chat, sama seperti sidebar. Lebar isi chat tidak bergeser.
- **🧪 Testing:** hanya gaya tampilan, tanpa tes otomatis. Tes manual belum.

#### ✨ SmartSales Assistant: catatan saat jawaban tidak membantu

- **Deskripsi:**

  - **Perubahan:** setelah klik 👎, muncul kotak "Apa yang kurang? (opsional)" dengan tombol **Kirim** dan **Lewati**. 👎 sudah tersimpan saat diklik, jadi catatannya boleh dilewati. Catatan yang belum dikirim tidak hilang saat panel ditutup.
  - **Rilis:** butuh BE minimal **1.191.0** dengan migration `assistantfb01`. Dengan BE lama, 👎 tetap tersimpan tetapi catatannya tidak.
- **🧪 Testing:** 3 tes baru: kapan kotaknya muncul dan tertutup, isi yang dikirim ke API, dan penolakan dari API. Tes manual belum.

---

## [1.233.0] - 2026-12-23

### Detail Versi 1.233.0

#### ✨ Email Marketing › Subscriber: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Subscriber (`/email-marketing/subscribers`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Subscriber yang ditambahkan atau diimpor juga tercatat di Kontak. Kalau email atau nomor teleponnya sudah dipakai kontak lain, kontak itu yang dipakai
    - Orang yang berhenti berlangganan dari email tetap tampil di daftar, tetapi tidak dikirimi kampanye lagi
    - Menu ⋮ di samping Tambah Subscriber berisi Hapus semua subscriber, yang mengosongkan seluruh daftar, bukan hanya yang dicentang
    - Hapus mengeluarkan orang dari daftar Subscriber dan dari semua mailing list; datanya di Kontak atau Penerima tetap ada
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 10 langkah:
      - Pengenalan: apa itu subscriber, hubungannya dengan Kontak, dan orang yang berhenti berlangganan
      - Tambah Subscriber: Manual (Email dan Nama wajib) atau Impor dari Kontak (kontak yang punya nama dan email)
      - Impor dari file (Nama dan Email wajib) dan Riwayat impor
      - Menu ⋮: Hapus semua subscriber
      - Cari dan urutkan
      - Klik baris untuk mengubah: email tidak dapat diubah, Tambah Kolom Kustom, mailing list diatur di menu Mailing List
      - Centang beberapa: Simpan Sebagai (Penerima atau Kontak), Duplikat, Hapus
      - Ikon tempat sampah dan menu ⋮ di setiap baris
      - Ekspor dan atur tampilan
    - **Belum ada subscriber:** langkah ⋮ dan langkah tentang baris diganti satu langkah yang menunjuk tempat subscriber akan muncul, dengan gambar contoh barisnya (7 langkah). Setelah ada subscriber, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Daftar gagal dimuat:** panduan tidak muncul dan tombol Panduan tidak aktif, sama seperti di halaman Penerima
    - **Gambar:** jendela Tambah dan Ubah Subscriber, jendela Impor dan Riwayat Impor, menu ⋮, Urutkan, bilah centang, menu baris, contoh baris, serta ekspor dan tampilan. Isi baris dan formulir tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/emailSubscribers.ts` dengan key `email-marketing.subscribers`. Belum ada subscriber memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru di `SubscribersClient.tsx`: `subscriber-history`, `subscriber-import`, `subscriber-add`, dan `subscriber-more` (tombol ⋮, hanya kalau ada subscriber). Tabelnya memakai penanda SuperTable yang sudah ada. Tampilan halaman tidak berubah
    - Pilihan langkah baru `startWhenSmall` (`lib/tours/types.ts`, dipakai `scrollToTargets` di `lib/tours/highlight.ts`): di layar kecil, elemen yang disorot digulir dulu ke atas supaya kartu muat di bawahnya. Dipakai langkah baris Subscriber, karena di layar 1366×650 baris pertama ada di bawah header halaman dan kartunya menutupi baris itu. Langkah baris di panduan lain belum memakainya dan tidak berubah
    - Gambar menu baris dan contoh baris pindah dari `RecipientPreviews.tsx` ke `components/tour/previews/QuickRowPreviews.tsx`, dipakai bersama oleh Penerima dan Subscriber. Gambar Penerima tidak berubah: HTML kesembilan gambarnya sebelum dan sesudah dibandingkan
    - `FormField` di `components/tour/previews/parts.tsx` mendapat `empty`: isian formulir baru yang tidak punya placeholder digambar kosong, bukan garis abu-abu (yang berarti data)
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per 23 Des 2026 belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:**

  - **Tes baru:** 34 tes. Yang dicek:
    - Jumlah langkah dengan dan tanpa subscriber, penanda ⋮ hanya kalau ada subscriber, dan panduan muncul lagi setelah ada subscriber
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, jendela, dan menu di teks (id dan en)
    - Gambar sama dengan kodenya: kolom tabel (semua bisa diurutkan oleh API), aksi baris dan ikon hapus, tombol bilah centang beserta tampilannya, isian jendela Tambah dan Ubah (email terkunci, Tambah Kolom Kustom), dan menu ⋮ dengan satu itemnya
    - Tidak ada data dan tidak ada yang bisa diklik di gambar
    - `startWhenSmall` hanya menggulir ke atas di layar kecil, dan hanya untuk langkah yang memintanya
  - **Kesalahan sengaja:** 23, semuanya tertangkap:
    - Penanda dihapus (Tambah, ⋮); kondisi penanda ⋮ dibalik; panduan kosong/lengkap ditukar
    - Key yang ditolak API; key sama dengan panduan Ringkasan; versi kosong sama dengan versi lengkap
    - Urutan kolom gambar salah; ikon hapus tidak lagi di baris; kolom yang tidak bisa diurutkan API; tampilan tombol Duplikat salah; urutan isian formulir salah; email bisa diubah; item lain di menu ⋮
    - Teks tanpa Impor dari Kontak; judul langkah ⋮ bahasa Inggris berbeda dari menunya; keterangan gambar hilang; teks HP masih menyebut tombol /; teks Inggris tanpa (duplicate)
    - Nama karangan di gambar; tombol sungguhan di dalam gambar
    - `startWhenSmall` diabaikan, atau dipakai di semua ukuran layar
  - **Seluruh tes:** 2038 dari 2040 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Dengan subscriber: 10 langkah, muncul sendiri; tidak muncul lagi setelah Selesai
    - Belum ada subscriber: 7 langkah, lalu muncul lagi lengkap ("1 dari 10") setelah ada subscriber
    - Daftar gagal dimuat: panduan tidak muncul
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap, dengan dan tanpa subscriber), serta HP 390×844. Di semua langkah, kartu tidak menutupi bagian yang disorot
    - Jendela Tambah dan Ubah Subscriber yang asli dibandingkan dengan gambarnya
  - **Belum dites:** API asli dari BE, Safari/iPhone, `next build`, dan langkah baris panduan lain di layar pendek.

---

## [1.232.0] - 2026-12-23

### Detail Versi 1.232.0

#### ✨ Email Marketing › Ringkasan: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Ringkasan Email Marketing (`/email-marketing`) belum punya panduan. Beberapa hal tidak terlihat dari layarnya:
    - Kartu **Terkirim 30 hari terakhir** hanya menghitung kampanye berstatus Sent, sedangkan Total di bawahnya menghitung semua kampanye
    - Tingkat dibuka dihitung dari email yang sampai, dan bisa tetap "—" kalau server pengirim tidak melaporkan email sampai dan dibuka
    - Baris di Kampanye terbaru tidak bisa diklik; mengubah, menghentikan, atau melihat hasil kampanye dilakukan di halaman Kampanye
    - Arti status kampanye (Draft, In Queue, Processing, Sent, Failed, Stopped)
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 7 langkah:
      - Pengenalan tiga bagian modul: Subscriber, Mailing List, Kampanye
      - Tambah Kampanye: Subjek email, Isi email (Editor Sederhana atau Visual Builder), Kirim dari, Penerima (Mailing List atau Kontak), Buat & Kirim atau Simpan sebagai Draft
      - Kartu Subscriber dan Mailing list, kartu Terkirim 30 hari terakhir, dan kartu Tingkat dibuka
      - Kampanye terbaru dan tombol Lihat semua
      - Arti setiap status kampanye
    - **Belum ada kampanye:** langkah Kampanye terbaru dan status diganti satu langkah yang menunjuk tempat kampanye akan muncul, dengan gambar contoh barisnya (6 langkah). Setelah ada kampanye, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Angka gagal dimuat:** langkah kartu dilewati, karena kartunya tidak tampil
    - **Gambar:** halaman Kampanye Baru, perjalanan status (Draft → Buat & Kirim → In Queue → Processing → Sent/Failed, dan Hentikan pengiriman → Stopped), dan contoh baris. Subjek, tanggal, jumlah penerima, isi email, dan nama mailing list tampil sebagai garis abu-abu, tanpa data. Status ditulis apa adanya seperti dari API, sama seperti chip di halaman
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/emailOverview.ts` dengan key `email-marketing.overview`. Belum ada kampanye memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru di `OverviewClient.tsx`:

      - `email-add-campaign`: tombol Tambah Kampanye
      - `email-stat-audience`, `email-stat-sent`, `email-stat-open-rate`: kartu angka (lewat prop `tour` di `StatCard`)
      - `email-latest-head` dan `email-latest-row`: judul daftar dan barisnya, hanya kalau ada kampanye
      - `email-latest-empty`: kotak daftar saat belum ada kampanye
      - `email-campaign-status`: chip status

      Tampilan halaman tidak berubah
    - Di layar pendek, langkah Kampanye terbaru hanya menyorot judul daftar dan baris pertama, supaya kartunya muat di atasnya
    - Cek penanda di tes (`expectAnchorsInCode`) sekarang juga mengenali prop `tour="..."` milik komponen yang meneruskannya ke `data-tour`
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per 23 Des 2026 belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi. Halaman ini ada di menu semua pengguna, sama seperti sebelumnya, jadi panduannya juga.
- **🧪 Testing:**

  - **Tes baru:** 21 tes. Yang dicek:
    - Jumlah langkah dengan kampanye, tanpa kampanye, dan saat angka gagal dimuat, serta panduan muncul lagi setelah ada kampanye
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman, termasuk kondisi kosong/ada kampanye
    - Nama tombol, isian, kartu, dan status di teks (id dan en)
    - Gambar sama dengan kodenya untuk: isian dan tombol halaman Kampanye Baru, tab editor, pilihan sumber penerima (Mailing List terpilih di awal), semua status kampanye, dan status yang bisa dihentikan
    - Tidak ada data di gambar, dan tidak ada yang bisa diklik di gambar
  - **Kesalahan sengaja:** 17, semuanya tertangkap:
    - Penanda dihapus atau dipindah (chip status, kartu, baris, `data-tour` di StatCard); penanda kosong/ada kampanye dibalik; panduan kosong/lengkap ditukar
    - Key yang ditolak API; versi kosong sama dengan versi lengkap
    - Urutan tombol halaman Kampanye Baru ditukar; tab editor hilang; Stopped hilang dari gambar status
    - Nama karangan di gambar contoh; tombol sungguhan di dalam gambar
    - Processing dihapus dari teks Indonesia; judul gambar Inggris hilang; nama tombol Buat & Kirim salah di teks
  - **Seluruh tes:** 2004 dari 2006 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Dengan kampanye: 7 langkah, muncul sendiri; tidak muncul lagi setelah Selesai
    - Belum ada kampanye: 6 langkah, lalu muncul lagi lengkap setelah ada kampanye
    - Angka gagal dimuat: 4 langkah
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap, dengan dan tanpa kampanye), serta HP 390×844
    - Halaman Kampanye Baru yang asli dibandingkan dengan gambarnya
    - Di layar 1366×650, kartu langkah "Kampanye Anda akan muncul di sini" menyentuh beberapa piksel tepi atas sorotan; isinya tetap terlihat
  - **Belum dites:** API asli dari BE, membuat dan mengirim kampanye sungguhan setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.231.1] - 2026-12-23

### Detail Versi 1.231.1

#### 🐛 WhatsApp Marketing › Penerima: perbaikan dari jawaban BE (F1–F6)

- **Deskripsi:**

  - **Latar belakang:** saat membuat panduan Penerima (1.227.0) ditemukan 6 masalah lama. BE sudah menjawab dan menyetujui rencana FE pada 23 Des 2026. BE 1.186.0 menambah pemeriksaan Nama dan Nomor Telepon saat mengubah, dan angka hapus untuk penerima yang dicentang.
  - **Perubahan:**
    - **F1, Ekspor "Semua baris":** dulu hanya berisi baris yang sudah dimuat tabel. Contoh: dengan 60 penerima dan 25 yang sudah dimuat, filenya hanya berisi 25. Sekarang semua halaman diambil dari server dengan pencarian dan urutan yang sedang dipakai, 500 baris per permintaan dan berurutan, jadi filenya berisi 60
    - **F2, aturan Tambah dan Ubah Penerima:**

      - **Wajib diisi:** Nama (minimal 3 huruf) dan Nomor Telepon, keduanya bertanda *
      - **Boleh kosong:** Email
      - **Tidak lagi dibatasi:** Jabatan, yang dulu minimal 3 huruf
      - **Tetap:** Perusahaan minimal 3 huruf dan Alamat minimal 6

      Dulu formulir meloloskan isian yang ditolak BE, misalnya hanya email atau nama 2 huruf, lalu muncul pesan gagal berbahasa Inggris. Kalau BE menolak sebuah isian, misalnya nomor yang tidak sah, pesan BE tampil di bawah isian itu apa adanya dan notifikasinya "Periksa isian yang ditandai merah."
    - **F3, mengosongkan isian di Ubah Penerima:** Email, Jabatan, Perusahaan, atau Alamat yang dikosongkan sekarang benar-benar terhapus. Dulu nilai lamanya tetap tersimpan, padahal muncul pesan berhasil
    - **F4, Impor dari Kontak:** kontak tanpa nama atau tanpa nomor telepon tetap tampil, tetapi abu-abu dengan alasannya ("Tidak punya nomor telepon", "Tidak punya nama", atau "Tidak punya nama dan nomor telepon"), dan tidak bisa dipilih. Di bawah kolomnya ada keterangan "Kontak tanpa nama atau nomor telepon tidak bisa dipilih. Lengkapi dulu di menu Kontak." Dulu satu kontak seperti itu membuat semua kontak terpilih gagal diimpor
    - **F5, Hapus Semua Data:** dulu selalu "Semua penerima berhasil dihapus." Sekarang memakai angka dari BE, misalnya "58 penerima berhasil dihapus." Kalau ada yang dilewati, ditambah peringatan "2 tidak dihapus karena masih terhubung ke calon klien atau deal."
    - **F6, Hapus untuk 2 penerima atau lebih yang dicentang:** pesannya sama dengan F5. Menghapus satu penerima tetap seperti dulu: berhasil, atau pesan gagal dari BE
    - **F7, teks panduan Duplikat:** tidak diubah, karena BE memutuskan Duplikat tetap menyalin nomor (BE yang menyaring nomor ganda saat broadcast)
    - Aturan F2–F4 juga berlaku di tempat lain yang memakai jendela yang sama: tambah anggota di halaman Grup, dan ubah penerima dari jendela statistik Broadcast
  - **Technical Notes:**
    - Aturan bersama di `components/whatsapp-marketing/recipients/recipientRules.ts`:
      - `validateRecipientForm`: aturan isian
      - `newRecipientFields`: data untuk penerima baru
      - `recipientUpdatePayload`: data untuk Ubah; isian kosong dikirim `null`
      - `serverFieldErrors`: membaca `error.details[{field, message}]` dari 422
      - `contactBlock`: alasan kontak tidak bisa dipilih
      - `deleteToast`: pesan setelah hapus
    - Pengambil semua halaman untuk ekspor ada di `lib/utils/exportAllPages.ts`, dengan `EXPORT_PAGE_SIZE` dan `EXPORT_MAX_PAGES` yang sama dengan Subscriber. Subscriber, Kampanye, dan Mailing List masih punya perulangan sendiri, dan tidak diubah di versi ini
    - `fetchWaRecipients` diekspor dari `useWaRecipients.ts`. Response hapus memakai tipe `WaRecipientsDeleteResult`, dan `UpdateWaRecipientData` menerima `null`
    - `extractFieldErrors` di `lib/api/catalog-http.ts` sengaja tidak diubah. Tag Kontak dan Ubah Harga Massal ikut memakainya, dan pesan untuk isian yang tidak ada di layar itu bisa hilang
    - Teks `waRecipients.toasts.deletedAll` dan `form.errors.identityRequired` dihapus
  - **Rilis:**
    - F1, F2, F4, dan F5 aman dengan BE mana pun
    - F3 dan F6 lengkap dengan BE ≥ 1.186.0 (sudah di DEV; staging dan PROD belum per 23 Des 2026)
    - Dengan BE lama, mengosongkan isian tetap berhasil, dan Hapus untuk yang dicentang menampilkan pesan lama (jumlah yang diminta)
- **🧪 Testing:**

  - **Tes baru:** 25 tes di `components/whatsapp-marketing/recipients/recipientRules.test.ts`. Yang dicek:
    - Ekspor: semua halaman, 500 baris, satu per satu, berhenti di halaman pendek dan di batas halaman, dengan pencarian dan urutan saat ini
    - Aturan isian, termasuk contoh dari BE (hanya email, nama "Al", jabatan "IT"), dan tanda * di Nama dan Nomor Telepon
    - Pesan 422 BE masuk ke isiannya apa adanya
    - Isian kosong di Ubah dikirim `null` bersama Nama dan Nomor Telepon
    - Kontak tanpa nama atau nomor diblokir beserta alasannya, dan tidak bisa masuk pilihan
    - Pesan hapus dari angka BE (id dan en), dan pesan lama kalau BE tidak mengirim angka
  - **Kesalahan sengaja:** 14, semuanya tertangkap:
    - Ekspor tetap memakai baris yang dimuat; ekspor mengabaikan pencarian; ekspor tidak berhenti di halaman pendek
    - Nama boleh kosong; nama 2 huruf lolos; Jabatan minimal 3 dikembalikan; isian kosong di Ubah tidak dikirim
    - Pesan 422 tidak ditaruh di isian; kontak tanpa nomor bisa dipilih; alasan kontak tidak tampil
    - Hapus terpilih menulis jumlah yang diminta; peringatan dilewati hilang; tanda * Nama hilang
    - Nama tab Smart Capture kembali Nonaktif (1.230.1)
  - **Seluruh tes:** 1983 dari 1985 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Ekspor CSV "Semua baris" saat tabel memuat 25 dari 60: satu permintaan `limit=500`, notifikasi "60 baris diekspor", dan file berisi 60 baris
    - Tambah:
      - Hanya email: muncul "Nama wajib diisi" dan "Nomor Telepon wajib diisi", tanpa permintaan ke server
      - Nama "Al": muncul "Minimal 3 karakter"; jabatan "IT" lolos
      - Nomor "0812" ditolak 422: pesan BE tampil di bawah Nomor Telepon, dan hilang begitu nomornya diubah
      - Nomor yang benar tersimpan, lalu jendelanya tertutup
    - Ubah:
      - Email dan Jabatan dikosongkan: dikirim `null`
      - Nama dan Nomor Telepon dikosongkan: ditolak di formulir
    - Impor dari Kontak:
      - Dari 4 kontak, 3 abu-abu dengan alasannya
      - Klik mouse pada kontak tanpa nomor tidak memilihnya; kontak lengkap terpilih
    - Hapus:
      - 2 yang dicentang: "1 penerima berhasil dihapus." dengan peringatan 1 dilewati
      - Hapus Semua Data: "58 penerima berhasil dihapus." dengan peringatan 2 dilewati
    - Bahasa Inggris gelap 1366×650, dan HP 390×844
  - **Belum dites:**
    - API asli dari BE dan nomor luar negeri sungguhan
    - Menghapus satu penerima yang masih terhubung ke calon klien (BE menolak dengan pesannya sendiri)
    - Safari/iPhone dan `next build`

---

## [1.231.0] - 2026-12-23

### Detail Versi 1.231.0

#### ✨ Smart Capture: alasan nomor telepon tidak valid di tabel Calon Klien

- **Deskripsi:**

  - **Latar belakang:** di halaman detail magnet, kolom **Pesan Error** di tabel Calon Klien Terbaru kosong kalau nomor teleponnya tidak valid. Pengguna hanya melihat Status Telepon "Invalid" tanpa tahu sebabnya. BE 1.185.0 menambahkan field `phone_error` berisi kode alasannya, dan meminta FE menampilkannya.
  - **Perubahan:** kolom **Pesan Error** sekarang menampilkan alasannya:

    | `phone_error`                                | Indonesia                              | Inggris                                  |
    | ---------------------------------------------- | -------------------------------------- | ---------------------------------------- |
    | `too_short`                                  | Nomor telepon terlalu pendek           | Phone number is too short                |
    | `too_long`                                   | Nomor telepon terlalu panjang          | Phone number is too long                 |
    | `invalid_characters`                         | Nomor telepon berisi huruf atau simbol | Phone number contains letters or symbols |
    | `invalid`, atau kode baru yang belum dikenal | Nomor telepon tidak valid              | Phone number is not valid                |
    | kosong                                         | tidak ada pesan                        | tidak ada pesan                          |


    - Kalau email juga gagal, alasan nomor tampil di baris pertama dan pesan email dari BE di baris kedua. Pesan email tetap tampil apa adanya, tidak diterjemahkan
    - Kolom **Status Telepon** tidak berubah, dan urutan menurut Pesan Error tetap memakai pesan email saja (sesuai permintaan BE)
  - **Technical Notes:** teksnya di `smartCapture.submissions.phoneErrors` (`id.ts`, `en.ts`), dipilih lewat `phoneErrorText()` di `components/smart-capture/magnetRules.ts`. Kode diterjemahkan FE karena BE hanya mengirim kode, bukan kalimat.
  - **Rilis:** butuh BE ≥ 1.185.0 (sudah di DEV). Dengan BE lama, field-nya tidak ada dan kolomnya tampil seperti sebelumnya.
- **🧪 Testing:** dihitung bersama 1.230.1 di bawah.

---

## [1.230.1] - 2026-12-23

### Detail Versi 1.230.1

#### 🐛 Smart Capture: perbaikan dari jawaban BE (F1–F8)

- **Deskripsi:**

  - **Latar belakang:** saat membuat panduan Smart Capture (1.225.0) ditemukan 6 masalah lama. BE sudah menjawab dan menyetujui rencana FE pada 23 Des 2026. Bug `valid_leads` dan `stats` diperbaiki BE di 1.185.0.
  - **Perubahan:**
    - **F1, tulisan di bawah Total Dilihat:** "Total pengunjung unik ke tautan/formulir magnet" menjadi "Berapa kali formulir dibuka". BE memang menghitung setiap pembukaan, bukan pengunjung unik
    - **F2, jendela Ubah Status di daftar:** pilihan **Diarsipkan** dihapus, karena BE selalu menolaknya (422). Tinggal Aktif dan Nonaktif
    - **F3, tombol Ubah di halaman detail:** hanya tampil untuk Draf. Untuk magnet Aktif dan Nonaktif tombolnya diganti keterangan "Isi magnet yang sudah terbit tidak bisa diubah. Pakai Duplikat di daftar magnet untuk membuat versi baru." Sebelumnya pengguna bisa mengisi formulir ubah sampai habis, lalu ditolak BE (400) saat menyimpan
    - **F4, tombol Hapus di halaman detail:** dulu hanya menampilkan "Fitur hapus akan segera tersedia". Sekarang membuka jendela konfirmasi, menghapus lewat endpoint yang sama dengan daftar, lalu kembali ke daftar
    - **F5, jendela konfirmasi hapus (detail dan daftar):** ditambah "Semua calon klien dari magnet ini ikut terhapus." Kalau ada magnet Aktif yang ikut dihapus, juga "{jumlah} magnet masih aktif, jadi tautannya tidak bisa dibuka lagi."
    - **F6, panduan langkah ⋮:** "Hapus menghapus magnetnya beserta semua calon kliennya, dan tidak bisa dibatalkan."
    - **F7, panduan langkah Ringkasan:** kalimat "Angkanya dihitung dari magnet yang tampil di tabel di bawah" dihapus, karena BE sekarang menjumlah semua magnet. Arti Calon Klien Tervalidasi disesuaikan dengan F8
    - **F8, tulisan di bawah Calon Klien Valid:** "Calon klien yang info kontaknya sudah terverifikasi" menjadi "Calon klien yang emailnya berhasil terkirim", sesuai definisi baru BE
    - **Tab Nonaktif menjadi Draf & Nonaktif** (usulan BE, ditambahkan setelah versi ini masuk dev): tab itu berisi magnet Draf dan Nonaktif, jadi namanya sekarang menyebut keduanya, supaya draf mudah ditemukan. Inggris: **Draft & Inactive**. Teks panduan langkah tab dan langkah daftar kosong ikut disesuaikan. Isi tabnya tidak berubah
    - Semua teks ada dalam bahasa Indonesia dan Inggris
  - **Technical Notes:**
    - Aturan bersama di `components/smart-capture/magnetRules.ts`: `SETTABLE_STATUSES` (status yang boleh dipilih), `canEditContent()` (hanya Draf), dan `deleteDescription()` (teks konfirmasi hapus, dipakai detail dan daftar)
    - `SmartCaptureStatus` sekarang `Draft | Active | Inactive`, karena API tidak punya Archived
    - Versi panduan tidak dinaikkan, karena hanya teksnya yang berubah (seperti 1.228.1)
  - **Belum diperbaiki:**
    - Membuka alamat `/smart-capture/edit/{id}` langsung untuk magnet terbit masih menampilkan formulir ubah, dan BE menolaknya saat disimpan. Dari aplikasi tombolnya sudah tidak ada
  - **Rilis:** F2–F6 aman dengan BE mana pun. F1, F7, dan F8 menjelaskan angka versi BE 1.185.0 (sudah di DEV; staging dan PROD belum per 23 Des 2026). Rilis ke PROD sebaiknya bersama atau setelah BE 1.185.0, supaya teksnya cocok dengan angkanya.
- **🧪 Testing (1.230.1 dan 1.231.0):**

  - **Tes baru:** 19 tes di `components/smart-capture/magnetRules.test.ts`. Yang dicek:
    - Pilihan status hanya Aktif dan Nonaktif, di kode dan di kamus
    - Tombol Ubah hanya untuk Draf, dan keterangan kunci untuk yang lain
    - Teks konfirmasi hapus, termasuk jumlah magnet aktif, dan tanpa peringatan tautan untuk magnet Nonaktif
    - Detail menghapus lewat endpoint daftar lalu kembali ke daftar, dan teks "segera tersedia" sudah tidak ada
    - Teks alasan nomor telepon (id dan en), kode tidak dikenal menjadi "tidak valid", dan kolomnya memakai teks itu
    - Tulisan di kartu angka dan teks panduan
  - **Kesalahan sengaja:** 12, semuanya tertangkap:
    - Diarsipkan dikembalikan; Nonaktif boleh diubah; tombol Ubah tampil untuk semua status
    - Kalimat calon klien ikut terhapus hilang; jumlah magnet aktif menghitung semua magnet; hapus di detail tidak kembali ke daftar
    - Kode tidak dikenal menjadi kosong; alasan nomor tidak tampil di kolom; tulisan "pengunjung unik" dikembalikan
    - Panduan Inggris tanpa calon klien; label Diarsipkan di kamus; daftar memakai teks hapus lama
  - **Seluruh tes:** 1955 dari 1957 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Detail Aktif: tanpa tombol Ubah, keterangan kunci tampil, Hapus → konfirmasi dengan kedua kalimat → `DELETE /smart-captures` dengan id magnet itu → kembali ke daftar
    - Detail Draf: tombol Ubah tampil, tanpa keterangan kunci
    - Daftar: Ubah Status hanya Aktif dan Nonaktif; hapus 2 magnet Aktif menyebut "2 magnet masih aktif"; hapus Draf + Nonaktif tanpa peringatan tautan
    - Tabel Calon Klien: keempat jenis alasan, dan alasan + pesan email di satu sel
    - Laptop 1440×900, layar pendek 1366×650 bahasa Inggris gelap, dan HP 390×844 (tidak ada yang melebar ke samping)
  - **Nama tab (ditambahkan kemudian):** 3 tes baru di file yang sama (nama tab dan teks panduan, id dan en, dan tab tetap berisi Draf dan Nonaktif). 1 kesalahan sengaja (nama tab dikembalikan ke Nonaktif) tertangkap. Dicek di Chrome: tab tampil **Draf & Nonaktif** dan **Draft & Inactive**, dan di HP 390×844 halaman tidak melebar
  - **Belum dites:** API asli dari BE, menghapus magnet sungguhan, Safari/iPhone, dan `next build`.

---

## [1.230.0] - 2026-12-23

### Detail Versi 1.230.0

#### ✨ WhatsApp Marketing › Broadcast: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Broadcast belum punya panduan. Banyak hal penting tidak terlihat dari layarnya:
    - Hanya template Approved yang bisa dipilih, dan penerimanya diambil dari menu Penerima atau Grup
    - Variabel bisa diisi placeholder dengan kata cadangan (`{{contact.name||Tamu}}`)
    - Status **Terkirim** berarti setidaknya satu pesan keluar, jadi angka Gagal tetap perlu dilihat
    - Angka Sampai dan Dibaca bisa naik setelah broadcast selesai
    - Klik baris membuka hasil per penerima, dan setiap kotak angka bisa diunduh (daftar Gagal berisi alasannya)
    - Hanya Draf yang bisa diubah dan dihapus
    - Mengirim ulang dilakukan lewat **Duplikat** lalu **Perbarui & Kirim**
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. 10 langkah:
      - Buat Broadcast: Nama Broadcast, Pilih Template, Pilih Penerima (Kontak Satu per Satu atau Grup Broadcast), variabel, Kirim Broadcast atau Simpan sebagai Draf
      - Filter, lalu cari dan urutkan
      - Arti setiap status, dan arti angka K/S/B/G serta Target
      - Klik baris: jendela Detail & Statistik Broadcast
      - Centang beberapa broadcast
      - Menu ⋮ (Lihat, Duplikat, Ubah, Hapus)
      - Ekspor dan tampilan
    - **Daftar kosong:** langkah status, angka, baris, centang, dan aksi diganti satu langkah yang menunjuk tempat broadcast akan muncul, dengan gambar contoh barisnya (6 langkah). Setelah ada broadcast, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Gambar:** jendela Buat Broadcast, filter Status, urutkan, perjalanan status (Draf → Dalam antrean → Terkirim/Gagal), jendela Detail & Statistik (4 kotak angka 2×2, Pratinjau Pesan, Status Penerima), bilah centang, menu ⋮ untuk Draf dan untuk yang sudah terkirim (Ubah dan Hapus mati beserta alasannya), contoh baris, serta ekspor dan tampilan. Nama, angka, isi pesan, dan penerima tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya ada di `lib/tours/waBroadcasts.ts` dengan key `whatsapp-marketing.broadcasts`. Daftar kosong memakai versi 1, yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru:

      - `broadcast-create`: tombol Buat Broadcast
      - `broadcast-status`: chip status di baris pertama
      - `broadcast-stats`: angka pengiriman di baris pertama

      Tampilan tabel tidak berubah
    - Teks langkah Buat broadcast dan Status dibuat pendek agar kartunya muat di layar 1366×650 tanpa menutupi tombol atau chip yang disorot
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0. API itu sudah di DEV; per 23 Des 2026 belum di staging dan PROD. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi. Halaman ini hanya untuk pengguna dengan izin `broadcasts`, sama seperti sebelumnya.
- **🧪 Testing:**

  - **Tes baru:** 30 tes. Yang dicek:
    - Jumlah langkah dengan broadcast dan dengan daftar kosong, dan panduan muncul lagi setelah ada broadcast
    - Key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman
    - Nama tombol, isian, status, angka, menu, dan aksi di teks (id dan en)
    - Gambar sama dengan kodenya untuk: kolom dan kolom yang bisa diurutkan (sama dengan kunci urut API), aksi baris dan aturan hanya-Draf, pilihan filter Status, tombol bilah centang, isian, pilihan penerima, dan tombol jendela Buat Broadcast, kotak angka, kolom, dan warna status penerima, serta isi menu tampilan
    - Tidak ada data di gambar
  - **Kesalahan sengaja:** 11, semuanya tertangkap:
    - Penanda diganti; urutan tombol bilah centang ditukar; Layar penuh dinyalakan di tabel
    - Nama karangan di gambar statistik; urutan kotak angka ditukar; kolom statistik dibuat bisa diurutkan
    - Hapus tidak dibatasi ke Draf; Simpan sebagai Draf dihapus dari teks; tombol jendela Buat Broadcast ditukar
    - Warna status read diganti; huruf K/S/B/G dihapus dari teks Inggris
  - **Seluruh tes:** 1936 dari 1938 lulus. 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57)
  - **Browser (Chrome),** dengan data karangan dan API tiruan:
    - Dengan broadcast: 10 langkah; tidak muncul lagi setelah Selesai
    - Daftar kosong: 6 langkah, lalu muncul lagi lengkap setelah ada broadcast
    - Ukuran layar: laptop 1440×900, layar pendek 1366×650 (bahasa Indonesia terang, dan bahasa Inggris gelap), serta HP 390×844
    - Jendela Buat Broadcast, jendela Detail & Statistik, dan menu tampilan yang asli dibandingkan dengan gambarnya
    - Di layar 1366×650, kartu langkah baris menutupi sebagian besar baris yang disorot, sama seperti panduan Kontak, Penerima, Template, dan Grup. Di laptop dan HP tidak tertutup
  - **Belum dites:** API asli dari BE, membuat dan mengirim broadcast sungguhan setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.229.0] - 2026-12-22

### Detail Versi 1.229.0

#### ✨ WhatsApp Marketing › Grup: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Grup Broadcast belum punya panduan. Beberapa hal penting tidak terlihat dari layarnya: grup dipakai saat membuat broadcast (menu Broadcast → **Pilih Penerima** → **Grup Broadcast**), orang yang ada di lebih dari satu grup terpilih hanya dikirimi sekali, angka **Penerima** hanya menghitung anggota yang masih ada di daftar Penerima, anggota ditambahkan dari halaman grup tetapi dikeluarkan dari menu Kontak (tab WhatsApp), **Duplikat** menyalin anggotanya dengan akhiran (duplicate), dan **Hapus** hanya menghapus grupnya (anggotanya tetap di Penerima dan Kontak).
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: Tambah Grup (Nama Grup Broadcast, nama tidak boleh sama, grup baru masih kosong), cari dan urutkan, jumlah penerima, klik baris (tab Penerima dengan Tambah Penerima, Impor, dan Riwayat Impor; tab Broadcast (kampanye) terkirim dengan Terkirim, Sampai, Dibaca, dan Gagal; cara mengeluarkan anggota), centang beberapa grup, menu ⋮ (Duplikat, Ubah, Hapus), serta tampilan. 8 langkah. Halaman ini tidak punya filter dan ekspor
    - **Daftar kosong:** langkah jumlah penerima, baris, centang, dan aksi diganti satu langkah yang menunjuk tempat grup akan muncul, dengan gambar contoh barisnya (5 langkah). Setelah ada grup, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - Gambar jendela Tambah Grup, urutkan, halaman grup (tab, tombol, dan kolom anggota), bilah centang, menu ⋮, contoh baris, dan menu tampilan. Nama grup, jumlah, dan anggota tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya di `lib/tours/waGroups.ts`, key `whatsapp-marketing.groups`. Tanpa grup memakai versi 1 dan yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `group-add` (tombol Tambah Grup) dan `group-count` (angka Penerima di baris pertama). Tampilan tabel tidak berubah
    - Gambar menu tampilan (`ViewPreview` di `TablePreviews.tsx`) bisa tanpa bagian Kepadatan dan Layar penuh (`density`, `fullScreen`), karena tabel Grup tidak menyalakannya. Gambar panduan lain tidak berubah
    - `bulkButtonLook` di `previewChecks.ts` menganggap `color="primary"` sama dengan tanpa warna, karena itu warna bawaan AppButton (tombol Duplikat di bilah centang Grup)
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 22 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi. Halaman ini hanya untuk pengguna dengan izin `broadcast_groups`, sama seperti sebelumnya.
- **🧪 Testing:** 26 tes baru: jumlah langkah dengan grup dan daftar kosong; muncul lagi setelah ada grup; key diterima pola API dan tidak sama dengan panduan lain; penanda ada di kode halaman; nama tombol, isian, tab, angka broadcast, menu, dan aksi di teks (id dan en); kolom, kolom yang bisa diurutkan (sama dengan kunci urut API), aksi baris, tombol bilah centang beserta gayanya, tombol jendela Tambah Grup, isi menu tampilan, serta tab, tombol, dan kolom halaman grup di gambar sama dengan kodenya; tidak ada data di gambar. 10 kesalahan sengaja (penanda diganti, urutan tombol bilah centang, Kepadatan dinyalakan di tabel, nama karangan di gambar halaman grup, urutan tombol halaman grup, menu Kontak dihapus dari teks baris, kalimat Penerima 1.228.1 dikembalikan, nama aksi Ubah diganti, kolom dibuat tidak bisa diurutkan, urutan tombol jendela Tambah Grup) semuanya tertangkap. Seluruhnya 1906 dari 1908 lulus: 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: dengan grup (8 langkah), daftar kosong (5 langkah, lalu muncul lagi lengkap setelah ada grup), laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844; jendela Tambah Grup dan menu tampilan asli dibandingkan dengan gambarnya. Di layar 1366×650, kartu langkah baris menutupi sebagian besar baris yang disorot, sama seperti panduan Kontak, Penerima, dan Template; di laptop dan HP tidak tertutup. **Belum dites:** API asli dari BE, membuat grup dan menambah anggota sungguhan setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.228.1] - 2026-12-22

### Detail Versi 1.228.1

#### 🐛 WhatsApp Marketing › Penerima: kalimat tentang grup di panduan

- **Deskripsi:**

  - **Masalah:** langkah klik baris di panduan Penerima (1.227.0) menulis bahwa penerima dimasukkan atau dikeluarkan dari grup broadcast lewat menu Grup. Yang benar: halaman grup hanya bisa menambah anggota (Tambah Penerima dan Impor). Untuk mengeluarkan seseorang dari grup, bukanya di menu Kontak, tab WhatsApp (**Keluarkan dari Grup Broadcast**). BE punya API untuk mengeluarkan anggota dari grup, tetapi halaman grup belum memakainya.
  - **Perubahan:** kalimat itu diganti (id dan en): masuk grup lewat menu Grup, keluar grup lewat menu Kontak, tab WhatsApp. Versi panduan tidak dinaikkan, karena yang berubah hanya kalimatnya, jadi panduan tidak muncul lagi untuk yang sudah menyelesaikannya.
- **🧪 Testing:** kalimatnya dicocokkan dengan halaman grup (`group-broadcasting/[id]/page.tsx`, tanpa aksi keluarkan) dan `ContactWhatsAppTab.tsx`. Tes nama di panduan Penerima diperluas: teks baris harus memuat nama menu Kontak dan tab WhatsApp, dan kalimat lama yang dikembalikan dengan sengaja tertangkap. Tidak ada tes baru.

---

## [1.228.0] - 2026-12-22

### Detail Versi 1.228.0

#### ✨ WhatsApp Marketing › Template: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Template belum punya panduan. Beberapa hal penting tidak terlihat dari layarnya: hanya template berstatus **Approved** yang bisa dipakai untuk broadcast, pengajuan persetujuan ada di halaman detail (**Ubah** → **Kategori WhatsApp** → **Ajukan Persetujuan**), WhatsApp meminta contoh untuk setiap variabel, **Duplikat** membuat salinan berakhiran `_duplicate` yang harus diajukan lagi, dan template Approved tidak bisa dihapus.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: Buat Template (Nama Template, Bahasa Template, Jenis Konten, Tambah Variabel, Pratinjau Pesan, contoh variabel), filter Status Persetujuan dan Bahasa, cari dan urutkan, alur status persetujuan (Not submitted → Received → Pending → Approved/Rejected, serta Paused/Disabled dari WhatsApp), klik baris (halaman Detail Template dan cara mengajukan), centang beberapa template, menu ⋮ (Duplikat, Hapus), serta tampilan. 9 langkah
    - **Lebih dari satu akun WhatsApp:** satu langkah tambahan untuk pilihan akun di atas tabel (10 langkah). Pilihan itu memang hanya tampil kalau perusahaan punya lebih dari satu akun
    - **Daftar kosong:** langkah status, baris, centang, dan aksi diganti satu langkah yang menunjuk tempat template akan muncul, dengan gambar contoh barisnya (6 langkah). Setelah ada template, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Belum ada akun WhatsApp:** tidak ada panduan dan tidak ada tombol Panduan, karena template belum bisa dibuat. Sama seperti Pipeline yang belum punya tahapan
    - Gambar halaman Tambah Template beserta pratinjau HP, filter, urutkan, alur status, halaman Detail Template dengan formulir Ubah, bilah centang, menu ⋮ untuk template Not submitted dan Approved, dan contoh baris. Nama template, SID, dan tanggal tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya di `lib/tours/waTemplates.ts`, key `whatsapp-marketing.templates`. Tanpa template memakai versi 1 dan yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `template-create` (tombol Buat Template), `template-status` (status persetujuan di baris pertama), dan `template-account` (pilihan akun)
    - Warna status persetujuan sekarang satu sumber, `TEMPLATE_STATUS_CLASSES` di `TemplateApprovalBadge.tsx`, dipakai badge di tabel dan gambar panduan. Tampilan badge tidak berubah
    - Gambar menu (`MenuPreview` di `TablePreviews.tsx`) bisa menampilkan alasan di bawah aksi yang tidak bisa dipakai, seperti menu aslinya (`RowActionsCell`). Gambar menu panduan lain tidak berubah
    - Pratinjau HP di gambar memakai warna WhatsApp lewat style, bukan class `bg-white`/`bg-[#F0F2F5]`: di mode gelap class itu digelapkan di seluruh aplikasi (`globals.css`), sehingga teks pesan tidak terlihat. Halaman Tambah Template aslinya juga tetap berwarna WhatsApp di mode gelap
    - `checkNoRecordData` di `previewChecks.ts` menerima daftar kata dari API (status dan jenis konten) yang boleh tampil apa adanya
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 22 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi. Halaman ini hanya untuk pengguna dengan izin `omnichannel:setup`, sama seperti sebelumnya.
- **🧪 Testing:** 32 tes baru: jumlah langkah dengan satu akun, dengan dua akun, dan daftar kosong; tanpa akun tidak ada panduan; muncul lagi setelah ada template; key diterima pola API; penanda ada di kode halaman; nama tombol, isian, status, dan aksi di teks (id dan en); kolom, kolom yang bisa diurutkan, filter (dropdown atau pilihan sesuai jumlah opsinya), aksi baris, tombol bilah centang beserta gayanya, jenis konten, isian halaman detail, dan tombol formulir Ubah di gambar sama dengan kodenya; warna WhatsApp pada pratinjau HP tetap di mode gelap; tidak ada data di gambar. 9 kesalahan sengaja (penanda diganti, urutan tombol bilah centang, jenis konten dibuat bisa diurutkan, nama karangan di gambar detail, urutan isian detail, nama tombol Ajukan Persetujuan diganti, panduan tanpa akun, urutan jenis konten, gelembung pesan kembali ke `bg-white`) semuanya tertangkap. Seluruhnya 1880 dari 1882 lulus: 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: satu akun (9 langkah), dua akun (10 langkah), daftar kosong (6 langkah, lalu muncul lagi lengkap setelah ada template), tanpa akun (tidak ada panduan dan tombol), laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844. Di layar 1366×650, kartu langkah baris menutupi sebagian besar baris yang disorot, sama seperti panduan Kontak dan Penerima; di laptop dan HP tidak tertutup. **Belum dites:** API asli dari BE, membuat dan mengajukan template sungguhan setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.227.0] - 2026-12-22

### Detail Versi 1.227.0

#### ✨ WhatsApp Marketing › Penerima: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Penerima belum punya panduan. Ada beberapa hal yang tidak terlihat dari layarnya: penerima yang ditambahkan atau diimpor juga tercatat di Kontak, **Hapus** hanya mengeluarkan orang itu dari daftar Penerima (datanya tetap di Kontak atau Subscriber), **Hapus Semua Data** di bilah centang mengosongkan seluruh daftar, dan ikon tempat sampah di setiap baris ada di luar menu ⋮.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: Tambah Penerima (Buat Manual atau Impor dari Kontak, Nama dan Nomor Telepon, Grup Broadcast), Impor beserta empat langkahnya, Riwayat Impor (termasuk impor ke Grup Broadcast), cari dan urutkan, klik baris (formulir Ubah Penerima), centang beberapa penerima, ikon tempat sampah dan menu ⋮, serta ekspor dan tampilan. 9 langkah. Halaman ini tidak punya filter
    - **Daftar kosong:** langkah baris, centang, dan aksi diganti satu langkah yang menunjuk tempat penerima akan muncul, dengan gambar contoh barisnya (7 langkah). Setelah ada penerima, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - Gambar jendela Tambah Penerima, Impor, Riwayat Impor, formulir Ubah Penerima, bilah centang, ikon baris beserta menu ⋮, dan contoh baris. Nomor, nama, perusahaan, dan nama file tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya di `lib/tours/waRecipients.ts`, key `whatsapp-marketing.recipients`. Tanpa penerima memakai versi 1 dan yang lengkap versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `recipient-add`, `recipient-import`, dan `recipient-history` (tombol desktop dan tombol ikon HP), serta `row-quick` di ikon aksi yang disematkan di luar ⋮ (`RowActionsCell`, dipakai juga Subscriber; tampilannya tidak berubah). Langkah aksi menyorot ikon tempat sampah dan ⋮ di baris pertama sekaligus
    - Panduan sekarang menggulir ke elemen terakhir yang disorot, lalu ke yang pertama (`scrollToTargets`). Di HP, tabel yang lebar menyembunyikan ⋮ di luar layar; dengan cara ini ikon tempat sampah dan ⋮ terlihat bersama. Langkah lain yang menyorot lebih dari satu elemen (cari dan urutkan, dua kotak centang) tetap sama
    - Gambar jendela Impor dan Riwayat Impor pindah dari gambar Kontak ke `ImportPreviews.tsx`, dengan pilihan modulnya, supaya dipakai Kontak dan Penerima (nanti Subscriber). Gambar Kontak tidak berubah
    - Fungsi bantu test untuk membaca tombol bilah centang dari kode halaman pindah ke `previewChecks.ts` (`bulkButtonsIn`), dipakai test gambar Kontak dan Penerima
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 22 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 33 tes baru: jumlah langkah dengan penerima dan daftar kosong; muncul lagi setelah ada penerima; key diterima pola API; penanda ada di kode halaman; langkah aksi menyorot ikon tempat sampah lalu ⋮; urutan guliran (elemen terakhir dulu, lalu yang pertama); nama tombol, langkah impor, status, menu, dan aksi di teks (id dan en); kolom, kolom yang bisa diurutkan, aksi baris dan aksi yang disematkan, tombol bilah centang beserta gayanya, dan dua kolom formulir di gambar sama dengan kodenya; langkah impor dan nama modul di gambar impor bersama; tidak ada data di gambar. 7 kesalahan sengaja (penanda diganti, urutan tombol bilah centang, Hapus tidak lagi disematkan, nama karangan di gambar, urutan isian formulir, label Tinjau duplikat diganti, hanya satu ikon yang disorot) semuanya tertangkap. Seluruhnya 1848 dari 1850 lulus: 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: dengan penerima (9 langkah), daftar kosong (7 langkah, lalu muncul lagi lengkap setelah ada penerima), laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844. Di layar 1366×650, kartu langkah baris menutupi sebagian besar baris yang disorot (kartunya lebih tinggi dari ruang di atas dan di bawah), sama seperti panduan lain; di laptop dan HP tidak tertutup. **Belum dites:** API asli dari BE, impor dan Riwayat Impor sungguhan setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.226.1] - 2026-12-22

### Detail Versi 1.226.1

#### 🐛 Kontak: kalimat langkah Periksa di panduan

- **Deskripsi:**

  - **Masalah:** langkah Impor di panduan Kontak (1.226.0) menulis bahwa langkah Periksa menunjukkan baris yang sama dengan kontak lama. Yang benar: Periksa hanya membaca file sebelum dikirim, yaitu baris yang muncul lebih dari sekali di file, baris yang tidak valid, dan baris tanpa email maupun telepon. Pencocokan dengan kontak lama terjadi saat impor berjalan, dan terlihat di Riwayat Impor sebagai **Menunggu tinjauan**, yang sudah dijelaskan di langkah berikutnya.
  - **Perubahan:** kalimat itu diganti (id dan en). Versi panduan tidak dinaikkan, karena yang berubah hanya kalimatnya, jadi panduan tidak muncul lagi untuk yang sudah menyelesaikannya.
- **🧪 Testing:** kalimatnya dicocokkan dengan `ImportCheckStep.tsx` dan `importFileDuplicates.ts`. Tes panduan Kontak yang ada tetap lulus. Tidak ada tes baru.

---

## [1.226.0] - 2026-12-22

### Detail Versi 1.226.0

#### ✨ Kontak: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** Produk, Calon Klien, Pipeline, Penawaran, Persetujuan Penawaran, dan Smart Capture sudah punya panduan. Di Kontak, langkah impor dan Riwayat Impor (termasuk status Menunggu tinjauan) tidak dijelaskan di mana pun, filter Tipe Pelanggan, Wilayah, dan Tag baru muncul setelah pilihannya dibuat, pencarian beberapa kata tidak terlihat, dan **Hapus Semua Data** di bilah centang menghapus semua kontak perusahaan, bukan hanya yang dicentang.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: Tambah Kontak (hanya Nama wajib, Data Komersial, Gabungkan ke kontak lama), Impor beserta empat langkahnya, Riwayat Impor beserta tombol di kolom Aksi, Filter, cari dan urutkan, klik baris (lima tab halaman kontak), centang beberapa kontak, menu ⋮, serta ekspor dan tampilan. 10 langkah
    - **Daftar kosong:** langkah baris, centang, dan menu ⋮ diganti satu langkah yang menunjuk tempat kontak akan muncul, dengan gambar contoh barisnya (8 langkah). Setelah ada kontak, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - Langkah centang memperingatkan bahwa **Hapus Semua Data** menghapus semua kontak perusahaan; hanya kontak yang terhubung ke calon klien atau deal yang dilewati
    - Gambar jendela Tambah Kontak, Impor (langkah Unggah), Riwayat Impor (status, progres, tombol Aksi), Filter beserta daftar Sumber, halaman kontak, bilah centang, dan contoh baris. Nama, tipe pelanggan, wilayah, tag, dan nama file tampil sebagai garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya di `lib/tours/contacts.ts`, key `contacts`. Tanpa kontak memakai versi 1 dan yang lengkap versi 2, sama seperti Pipeline, Penawaran, dan Smart Capture. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Daftar kontak dimuat dengan `fetch` biasa dan `loading` awalnya `false`, jadi `ContactClient` mencatat kapan jawaban pertama datang; panduan menunggu jawaban itu
    - Penanda baru: `contact-add`, `contact-import`, dan `contact-history`, di tombol desktop dan tombol ikon HP. Langkah lain memakai penanda tabel yang sudah ada
    - Ikon dan warna tombol Riwayat Impor serta warna chip statusnya pindah ke `IMPORT_ACTION_BUTTONS` dan `importStatusColor()` di `importJobState.ts`, dipakai jendela Riwayat Impor dan gambar panduan. Tampilan Riwayat Impor (Kontak, Subscriber, Penerima) tidak berubah
    - Gambar bersama: pilihan filter bisa berupa garis abu-abu atau kotak dropdown, tombol bilah centang bisa bergaya outline, hijau, atau lembut, chip bisa bergaris (`outlined`), dan formulir bisa tiga kolom (`FormFields`). Gambar halaman lain tidak berubah
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 22 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 28 tes baru: jumlah langkah dengan kontak dan daftar kosong; muncul lagi setelah ada kontak; key diterima pola API; penanda ada di kode halaman; nama tombol, langkah impor, status, tab, dan aksi di teks (id dan en); kolom, urutan, aksi baris, tombol bilah centang beserta gayanya, kolom formulir, langkah impor, dan tab halaman kontak di gambar sama dengan kodenya; tidak ada data di gambar; dan warna chip Riwayat Impor per status. 6 kesalahan sengaja (penanda diganti, urutan tombol, label diganti, nama karangan di gambar, kolom Wilayah bisa diurutkan, urutan langkah impor) semuanya tertangkap. Seluruhnya 1815 dari 1817 lulus: 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: dengan kontak (10 langkah), daftar kosong (8 langkah, lalu muncul lagi lengkap setelah ada kontak), laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844. Di layar 1366×650, kartu langkah baris menutupi sebagian besar baris yang disorot dan kartu Riwayat Impor sedikit menyentuh tombolnya (kartunya lebih tinggi dari ruang di atas dan di bawah); di laptop dan HP tidak tertutup. **Belum dites:** API asli dari BE, impor dan Riwayat Impor sungguhan setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.225.0] - 2026-12-22

### Detail Versi 1.225.0

#### ✨ Smart Capture: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** Produk, Calon Klien, Pipeline, Penawaran, dan Persetujuan Penawaran sudah punya panduan. Di Smart Capture, menu ubah status tersembunyi di chip status, aksi Duplikat dan Hapus ada di menu ⋮ dan bilah centang, Draf dan magnet nonaktif ada di tab lain, dan tidak terlihat bahwa isi magnet yang sudah terbit tidak bisa diubah lagi.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: arti tiga angka ringkasan, Tambah Magnet beserta tiga bagiannya (Atur Hadiah, Formulir Dinamis, Pesan Pembuka), tab Aktif dan Nonaktif, cari dan urutkan, klik baris (detail atau halaman ubah untuk Draf), chip status, centang beberapa magnet, dan menu ⋮. 9 langkah
    - **Tab kosong:** langkah baris, status, centang, dan menu ⋮ diganti satu langkah yang menunjuk tempat magnet akan muncul, dengan gambar contoh barisnya (6 langkah). Setelah ada magnet, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - Gambar chip status menunjukkan menu setiap status seperti di tabel: Active hanya Nonaktifkan, Inactive hanya Aktifkan, Draft keduanya
    - Teks ringkasan menyebut bahwa angkanya dihitung dari magnet yang tampil di tabel (begitu cara API menghitungnya), dan teks status menyebut bahwa isi magnet yang sudah terbit tidak bisa diubah: untuk versi baru pakai Duplikat lalu ubah Draf-nya
    - Gambar detail magnet (angka, tautan publik, calon klien terbaru) dan contoh baris hanya berisi garis abu-abu, tanpa data
  - **Technical Notes:**
    - Langkahnya di `lib/tours/smartCapture.ts`, key `smart-capture` (tanpa awalan, karena Smart Capture menu utama). Tab kosong memakai versi 1 dan yang lengkap versi 2, sama seperti Pipeline dan Penawaran. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - "Kosong" artinya tab yang sedang dibuka (Aktif atau Nonaktif) tidak punya baris
    - Penanda baru: `capture-stats`, `capture-add`, `capture-tabs`, dan `capture-status`. Langkah lain memakai penanda tabel yang sudah ada (`table-row`, `row-select`, `row-actions`, dan lainnya). Tidak ada langkah Tampilan, karena menu tampilan tabel ini dimatikan
    - Gambar bersama: tombol di bilah centang (`BulkPreview`) pindah ke baris kedua kalau tidak muat, bukan terpotong. Gambar Produk dan Calon Klien tidak berubah karena tombolnya muat satu baris. `FormPanel` bisa satu kolom
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 22 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 26 tes baru: jumlah langkah dengan magnet dan tab kosong; muncul lagi setelah ada magnet; key diterima pola API; penanda ada di kode halaman; nama tombol, tab, angka ringkasan, dan aksi di teks (id dan en); kolom, urutan, aksi baris, dan tombol centang gambar sama dengan tabel; menu chip status dan warnanya sama dengan tabel; dan tidak ada data di gambar. Seluruhnya 1787 dari 1789 lulus: 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: tab Aktif dengan magnet (9 langkah), tab kosong (6 langkah, lalu muncul lagi lengkap setelah ada magnet), tab Nonaktif dengan Draft dan Inactive, laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844. Di HP, kartu panduan sedikit menutupi bagian bawah ringkasan (tiga kotak angka bersusun setinggi setengah layar); langkah lain tidak tertutup. **Belum dites:** API asli dari BE, aksi sungguhan (ubah status, duplikat, hapus) setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.224.0] - 2026-12-22

### Detail Versi 1.224.0

#### ✨ Persetujuan Penawaran: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** Produk, Calon Klien, Pipeline, dan Penawaran sudah punya panduan. Di antrean Persetujuan Penawaran, tombol Setujui dan Tolak tersembunyi di menu ⋮, pengajuan yang sudah diputuskan tidak tampil kecuali filternya dicentang, dan akibat setiap keputusan pada penawaran (Terkirim atau kembali ke Draft) tidak terlihat di tabel.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: filter yang sudah diputuskan, cari dan urutkan, cara membaca satu baris (Pemicu, Diskon terbesar, Margin terendah), arti setiap status, Setujui atau Tolak beserta catatannya, dan opsi tampilan. 7 langkah
    - **Antrean kosong:** langkah baris, status, dan menu ⋮ diganti satu langkah yang menunjuk tempat pengajuan akan muncul, dengan gambar contoh barisnya (5 langkah). Setelah ada pengajuan, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - Gambar status menunjukkan akibat setiap keputusan pada penawarannya: Disetujui dan Disetujui sendiri menjadi Terkirim, Ditolak dan Dibatalkan kembali ke Draft
    - Gambar Setujui menampilkan menu ⋮ dan jendela konfirmasi dengan kolom catatan. Nomor penawaran di kalimatnya tampil sebagai garis abu-abu
    - Hanya pemegang hak `quotations:approve` yang melihat halaman ini, jadi panduannya sama untuk semuanya. Tanpa hak itu tampil Akses ditolak, tanpa tombol dan tanpa panduan
  - **Technical Notes:**
    - Langkahnya di `lib/tours/quotationApprovals.ts`, key `sales.quotation-approvals`. Tanpa pengajuan memakai versi 1 dan yang lengkap versi 2, sama seperti Pipeline dan Penawaran. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `approval-status` (sel status). Langkah lain memakai penanda tabel yang sudah ada (`table-row`, `row-actions`, dan lainnya)
    - Warna chip status antrean pindah ke `approvalChip()` di `lib/constants/quotation-status.ts`, dipakai tabel dan gambar panduan. Tampilan tabel tidak berubah
    - Gambar bersama: `ChipPreview` (chip berwarna MUI) pindah ke `parts.tsx`, dan `ViewPreview` bisa menyusun kolom dua-dua untuk tabel yang kolomnya banyak. Gambar Penawaran tidak berubah
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 22 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 30 tes baru: jumlah langkah dengan pengajuan, hanya yang sudah diputuskan, dan antrean kosong; muncul lagi setelah ada pengajuan; key diterima pola API; penanda ada di kode halaman; nama tombol, kolom, dan status di teks (id dan en); kolom, urutan, dan menu gambar sama dengan tabel; warna chip dari aturan yang sama; akibat keputusan sama dengan teks halaman; dan tidak ada data di gambar. Seluruhnya 1760 dari 1763 lulus: 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`, dan 1 tes Reload broadcast yang lulus 3 kali saat dijalankan sendiri (hanya kalah waktu saat semua tes berjalan bersamaan). tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: Admin dengan pengajuan (7 langkah), antrean kosong (5 langkah, lalu muncul lagi lengkap setelah ada pengajuan), pengguna tanpa hak menyetujui (Akses ditolak, tanpa panduan), laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844. Di semua langkah kartu tidak menutupi bagian yang disorot. **Belum dites:** API asli dari BE, keputusan sungguhan (Setujui/Tolak) setelah panduan, Safari/iPhone, dan `next build`.

---

## [1.223.1] - 2026-12-22

### Detail Versi 1.223.1

#### 🐛 Panduan: panduan lengkap kadang tidak muncul lagi setelah halaman berisi data

- **Deskripsi:**

  - **Latar belakang:** halaman dengan dua versi panduan (Pipeline dan Penawaran) memakai versi 1 selama datanya belum ada, dan versi 2 setelah ada data. Yang sudah menyelesaikan versi 1 seharusnya melihat versi 2 sekali. Saat halaman dimuat, browser memeriksa pilihan tersimpan untuk versi 1 ("final"), lalu data datang dan halaman berganti ke versi 2. Keputusan "buka sendiri atau tidak" diambil tepat saat itu, masih dengan hasil pemeriksaan versi 1, sehingga panduan lengkap tidak terbuka. Ditemukan saat menguji Persetujuan Penawaran, dan terjadi atau tidak bergantung pada urutan muatnya.
  - **Perubahan:** hasil pemeriksaan browser di `usePageTourStatus` hanya berlaku untuk key dan versi yang diperiksanya. Saat versinya berganti, panduan menunggu pemeriksaan ulang sebelum memutuskan.
  - **Rilis:** aman, tidak butuh perubahan API. Produk dan Calon Klien (satu versi) tidak terpengaruh.
- **🧪 Testing:** dites di browser (Chrome, data karangan, API tiruan): selesaikan panduan pada daftar kosong, lalu muat ulang dengan data. Persetujuan Penawaran: sebelum perbaikan panduan lengkap tidak terbuka, sesudahnya terbuka dengan "1 dari 7". Penawaran: sesudah perbaikan tetap terbuka dengan "1 dari 7". Tidak ada tes unit untuk hook ini (tes berjalan tanpa DOM).

---

## [1.223.0] - 2026-12-22

### Detail Versi 1.223.0

#### ✨ Penawaran: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** Produk, Calon Klien, dan Pipeline sudah punya panduan. Di halaman Penawaran, isi menu ⋮ berbeda menurut status, dan arti setiap status (misalnya kapan penawaran perlu disetujui) tidak terlihat di layar.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: Buat Penawaran, filter, cari dan urutkan, arti setiap status, isi menu ⋮, serta ekspor dan tampilan. 7 langkah, sama untuk semua peran
    - **Belum ada penawaran:** langkah status dan menu ⋮ diganti satu langkah yang menunjuk tempat penawaran akan muncul, dengan gambar contoh barisnya (6 langkah). Setelah ada penawaran, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - Gambar menu ⋮ menampilkan menu penawaran Draft dan Terkirim berdampingan. Isinya diambil dari aturan yang sama dengan tabel, jadi tindakan yang tidak bisa dipakai tampil abu-abu seperti aslinya
    - Gambar tidak memuat nama klien, nomor, tanggal, atau nilai, hanya garis abu-abu
  - **Technical Notes:**
    - Langkahnya di `lib/tours/quotations.ts`, key `sales.quotations`. Tanpa penawaran memakai versi 1 dan yang lengkap versi 2, sama seperti Pipeline. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - Penanda baru: `quotation-add` (tombol Buat Penawaran) dan `quotation-status` (sel status, bukan chip-nya, karena chip yang sama dipakai di halaman detail)
    - Gambar bersama: `FilterPreview` bisa menggambar rentang tanggal, dan `MenuPreview` bisa menggambar tindakan yang mati serta versi rapat untuk dua menu berdampingan. Gambar Produk, Calon Klien, dan Pipeline tidak berubah
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (sudah di DEV; per 21 Des 2026 belum di staging dan PROD). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 23 tes baru: jumlah langkah dengan dan tanpa penawaran, muncul lagi setelah ada penawaran, penanda di kode halaman, nama tombol dan status di teks (id dan en), kolom dan tindakan gambar sama dengan tabel, aturan setiap tindakan sama dengan tabel, dan tidak ada data di gambar. Seluruhnya 1731 dari 1733 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint tidak bisa dijalankan di mesin pengembang (config `next/typescript` tidak ditemukan ESLint 8.57). Dites di browser (Chrome) dengan data karangan dan API tiruan: Admin dengan penawaran (7 langkah), daftar kosong (6 langkah, lalu muncul lagi lengkap setelah ada penawaran), laptop 1440×900, layar pendek 1366×650 mode gelap bahasa Inggris, dan HP 390×844. Di semua langkah kartu tidak menutupi bagian yang disorot. **Belum dites:** API asli dari BE, peran Staff dengan data asli, Safari/iPhone, dan `next build`.

---

## [1.222.1] - 2026-12-22

### Detail Versi 1.222.1

#### 🐛 Halaman Masuk dan situs publik: bahasa yang dipilih langsung tampil, tidak menunggu ketikan pertama

- **Deskripsi:**

  - **Latar belakang:** dengan pilihan EN tersimpan, halaman Masuk tampil dalam bahasa Indonesia, lalu berubah sendiri ke bahasa Inggris begitu pengguna mengetik. Saat halaman dibuka, pilihan tersimpan dipasang ke teks situs (`strings`), tetapi efek lain di `LanguageContext` langsung mengembalikannya ke bahasa Indonesia sebelum halaman digambar ulang. Halaman baru membaca teks Inggris saat digambar ulang lagi, misalnya karena ketikan. Ada sejak 1.142.0.
  - **Perubahan:** bahasa `strings` dipasang saat bahasanya ditentukan, sebelum halaman di bawahnya digambar. Efeknya sekarang hanya mengatur `<html lang>`.
  - **Hasil:** Masuk, Daftar, Lupa password, verifikasi OTP, Password baru, Verifikasi email, dan halaman pemasaran langsung tampil dalam bahasa yang dipilih. Saat halaman pertama kali dimuat, bahasa Indonesia masih bisa terlihat sekilas sebelum berganti, karena server tidak tahu pilihan yang tersimpan di browser.
  - **⚠️ PROD:** tidak ada yang berubah selama tombol bahasa disembunyikan (`HIDDEN_FEATURES.languageSwitch`): pilihan tersimpan tidak dibaca, dan situs tetap mulai dalam bahasa Indonesia.
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 6 tes baru di `lib/context/LanguageContext.test.ts`, yang meniru urutan React tanpa DOM. Dengan kode lama, 2 di antaranya gagal dengan gejala yang sama ("Selamat datang kembali" padahal bahasanya en). Dites di browser (Chrome, profil uji baru): pilihan EN tersimpan langsung menampilkan "Welcome back" dan `<html lang="en">` tanpa mengetik; tanpa pilihan tampil "Selamat datang kembali".

---

## [1.222.0] - 2026-12-21

### Detail Versi 1.222.0

#### ✨ Pipeline: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** halaman Produk dan Calon Klien sudah punya panduan. Papan Pipeline punya aturan yang tidak terlihat di layar, misalnya deal kedaluwarsa dihapus permanen setelah 30 hari, dan deal Won atau Lost tidak bisa diubah lagi.
  - **Perubahan:**
    - Tombol **Panduan** di samping judul, dan panduan yang muncul sendiri untuk yang belum pernah melihatnya. Isinya: ringkasan angka, filter, cari, kelola tahapan, tambah deal, kolom, menu ⋮ kolom, klik kartu, dan memindahkan kartu. Admin 10 langkah, peran lain 8 (tanpa kelola tahapan dan menu ⋮)
    - **Belum ada deal:** langkah tentang kolom dan kartu diganti satu langkah yang menunjuk tempat deal akan muncul, dengan gambar contoh kartunya (Admin 7 langkah, lainnya 6). Setelah ada deal, panduan muncul sekali lagi dengan langkah lengkap, kecuali untuk yang memilih **Jangan tampilkan lagi**
    - **Belum punya tahapan:** panduan dan tombolnya menunggu sampai tahapannya dibuat
    - Gambar di panduan tidak memuat nama, harga, atau nama tahap, hanya garis abu-abu
    - Semua panduan: di HP, bagian yang dijelaskan selalu di atas dan kartunya di bawah, juga untuk bagian di ujung bawah halaman. Panduan juga tidak lagi muncul di atas form yang sedang terbuka, misalnya deal dari tautan notifikasi
  - **Technical Notes:**
    - Langkahnya di `lib/tours/pipeline.ts`, key `sales.pipeline`. Panduan tanpa deal memakai versi 1 dan yang lengkap versi 2, jadi yang sudah menyelesaikan versi 1 tetap mendapat versi 2. Kalau isinya nanti diperbarui untuk semua orang, naikkan versinya 2 angka
    - `PipelineBoard` memberi tahu halamannya lewat `onContentChange` saat kolomnya sudah tergambar dan apakah ada deal. Panduan baru dibuka setelah itu
    - Kerangka panduan: `data-tour-scroll` untuk papan yang digeser ke samping, `firstWhenSmall` untuk menyorot lebih sedikit di layar kecil, dan `noPreviewOnPhone` untuk gambar yang tidak berlaku di HP
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (BE 1.181.0, sudah di DEV; staging dan PROD masih 1.174.1 per 21 Des 2026). Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 29 tes baru: jumlah langkah per peran dan keadaan papan, muncul lagi setelah ada deal, penanda di kode halaman, nama tombol di teks (id dan en), isi gambar, dan panduan menunggu form yang terbuka. Seluruhnya 1702 dari 1704 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Dites di browser (Chrome) dengan data karangan dan API tiruan: Admin, Staff, tanpa deal, tanpa tahapan, deal hanya di kolom terakhir, laptop, layar pendek, HP, mode gelap bahasa Inggris, dan tautan notifikasi. Produk dan Calon Klien dicek ulang di laptop dan HP. **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.221.0] - 2026-12-21

### Detail Versi 1.221.0

#### ✨ SmartSales Assistant: tombol chat bisa disembunyikan, dan ikon chat di bar atas

- **Deskripsi:**
  - **Perubahan:**
    - Saat tombol asisten digeser, muncul setengah lingkaran merah dengan tanda X di bawah tengah layar, dan tombolnya tersedot ke sana saat didekatkan. Tombol yang dilepas di sana disembunyikan, dan tetap tersembunyi setelah refresh (per browser)
    - Pindah jendela atau tab saat tombolnya masih digeser (misalnya Alt+Tab) tidak lagi membuatnya tersangkut di tengah layar: tombolnya kembali ke sisi terdekat
    - Tombol ikon di bar atas (tema, bahasa, robot, lonceng) sekarang bulat dan lebih rapat
    - Ikon robot di bar atas, di samping lonceng, membuka dan menutup chat. Kalau tombolnya sedang disembunyikan, klik ikon ini memunculkan tombolnya lagi di posisi terakhir dan membuka chatnya. Pesan baru selama tersembunyi ditandai angka merah di ikon ini
  - **Technical Notes:**
    - Area sampah dihitung `isOverTrash` di `lib/utils/assistantPosition.ts`. Status tersembunyi disimpan di `useAssistantPanel` (localStorage `smartsales.assistant.panel`)

#### 🔧 SmartSales Assistant: pertanyaan saran dan penilaian jawaban

- **Deskripsi:**
  - **Perubahan:**
    - Pertanyaan saran di bawah pesan terakhir tidak lagi habis: yang belum pernah ditanya tampil duluan, dan kalau sudah ditanya semua, tetap ditampilkan lagi
    - Pindah halaman mengganti pertanyaan saran dengan milik halaman yang baru, dan chat menggulir ke sana kalau pengguna sedang di bagian paling bawah
    - Saran dimuat begitu halaman dibuka, jadi biasanya sudah siap saat chat dibuka. Selama belum siap tampil tanda sedang memuat
    - Pilihan 👍 atau 👎 tidak bisa diganti lagi. Kalau gagal tersimpan, bisa dipilih ulang
  - **Technical Notes:**
    - Urutan saran ada di `pageSuggestions` dan aturan penilaian di `canVote` (`lib/utils/assistantChat.ts`)

---

## [1.220.0] - 2026-12-21

### Detail Versi 1.220.0

#### ✨ Calon Klien: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** setelah halaman Produk, halaman Calon Klien juga perlu panduan untuk pengguna baru, dengan cara yang sama.
  - **Perubahan:**
    - Panduan di Penjualan › Calon Klien, dengan aturan muncul, tombol **Panduan**, dan **Jangan tampilkan lagi** yang sama seperti Produk. Statusnya disimpan terpisah dari Produk
    - 9 langkah: sambutan, Tampilan Tabel dan Kanban, Tambah Calon Klien, Filter, cari dan Urutkan, klik baris (Detail Calon Klien), centang beberapa untuk dihapus, menu ⋮, lalu ekspor dan tampilan. Kalau belum ada calon klien, tiga langkah tentang baris diganti satu langkah, jadi 7. Admin dan Staff sama
    - Panduan hanya untuk Tampilan Tabel. Kalau Tampilan Kanban sedang terbuka lalu **Panduan** diklik, halaman pindah ke Tampilan Tabel dulu
    - Delapan langkah punya gambar isi yang baru terlihat setelah diklik: papan Kanban, form Tambah Calon Klien, isi Filter, menu Urutkan, form Detail Calon Klien, tombol Hapus setelah mencentang, menu ⋮, serta Ekspor dan Opsi tampilan
    - Di HP, kartu panduan pindah ke atas layar kalau daftarnya pendek dan bagian yang disorot tetap di bawah, supaya tidak tertutup. Berlaku juga di Produk
  - **Technical Notes:**
    - Langkah di `lib/tours/leads.ts` (`key: "sales.leads"`, `version: 1`), teks di `t.tour.leads`, gambar di `components/tour/previews/LeadPreviews.tsx`. Kolom dan aksi per baris di `LEADS_TABLE`, dicek tes terhadap tabel asli
    - `usePageTour` punya pilihan baru `prepare`, dipanggil sebelum langkah dihitung. Calon Klien memakainya untuk pindah ke Tampilan Tabel. Produk tidak memakainya
    - Penanda baru `lead-views` (tab tampilan) dan `lead-add` (Tambah Calon Klien). Penanda tabel sudah ada di SuperTable
    - Gambar form (`FormPanel`, `FormButtons` di `parts.tsx`) dan cek gambar (`previewChecks.ts`) sekarang dipakai bersama oleh Produk dan Calon Klien. Gambar Produk tidak berubah
    - Daftar calon klien memakai query yang sama dengan tabel, jadi tidak ada panggilan API tambahan
  - **Rilis:** tidak butuh perubahan BE selain API `/user-profile/page-tours` yang dipakai 1.218.0 (BE 1.181.0, sudah di DEV; staging dan PROD masih 1.174.1 per 21 Des 2026), karena BE tidak menyimpan daftar key. Tanpa API itu panduan tidak muncul sendiri, tetapi tombol **Panduan** tetap berfungsi.
- **🧪 Testing:** 17 tes baru: jumlah langkah dengan data dan tanpa data, penanda di kode halaman, nama tombol di teks (id dan en), kolom dan aksi di gambar sama dengan tabel asli, urutan pilihan Filter, dan isi gambar. Seluruhnya 1660 dari 1662 lulus (setelah digabung dengan 1.219.0), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Dites di browser (Chrome) dengan data karangan dan API tiruan: laptop, layar pendek, HP, mode gelap bahasa Inggris, daftar kosong, dan Kanban lalu Panduan. Produk dicek ulang di laptop dan HP. **Belum dites:** API asli dari BE, Safari/iPhone, dan `next build`.

---

## [1.219.0] - 2026-12-21

### Detail Versi 1.219.0

#### ✨ SmartSales Assistant: klik di luar chat menutup chat

- **Deskripsi:**
  - **Perubahan:**
    - Klik di mana pun di luar panel chat menutup chat, dan tombol atau baris yang diklik tetap berjalan seperti biasa. Menggulir halaman atau menggeser tombol asisten tidak menutupnya
    - Pesan yang belum dikirim, jawaban pertanyaan yang belum selesai, dan isian "Lainnya" di kartu tetap ada saat chat dibuka lagi. Sebelumnya hilang setiap kali chat ditutup
  - **Technical Notes:**
    - Aturan kliknya ada di `lib/utils/assistantOutsideClick.ts`. Isian yang belum dikirim disimpan di widget lewat `useUnsent` (`components/assistant/unsent.ts`), dan hilang saat halaman di-refresh
    - Klik di dalam iframe (misalnya preview PDF) tidak menutup chat, karena halaman tidak menerima kliknya

#### ✨ SmartSales Assistant: data Sales langsung berubah setelah klik Ya

- **Deskripsi:**
  - **Latar belakang:** lead, deal, produk, atau penawaran yang disimpan lewat chat baru terlihat di halamannya setelah di-refresh.
  - **Perubahan:**
    - Leads, Pipeline, Products, Quotations, antrean persetujuan, dan Dashboard langsung menampilkan data baru setelah klik **Ya**. Pencarian dan filter yang sedang dipakai tetap
    - Detail produk dan detail penawaran yang sedang dibuka ikut berubah. Isian di halaman penawaran yang belum disimpan diganti dengan data terbaru, hanya kalau penawaran itu sendiri yang diubah lewat chat
    - Harga produk yang berubah juga memperbarui nilai deal di Pipeline dan Dashboard. Lead baru juga memperbarui daftar Contacts
  - **Technical Notes:**
    - Daftar yang dimuat ulang per jenis data ada di `lib/utils/assistantSalesReload.ts`. Halaman yang tidak memakai React Query mendengarkan `useSalesChanged` (`lib/store/salesChanges.ts`), sama seperti `useContactChanged` untuk kontak
  - **Rilis:** butuh API 1.181.0 atau lebih baru. Dengan API yang lebih lama tidak ada yang berubah.

#### ✨ SmartSales Assistant: daftar chat (buka lagi, ganti nama, hapus)

- **Deskripsi:**
  - **Perubahan:**
    - Tombol **☰** di kiri judul panel membuka daftar chat, yang terakhir dipakai di atas. Bisa dicari lewat judulnya, dan dimuat 20 per kali
    - Klik satu chat untuk membukanya dan melanjutkan. Kartu yang dulu sudah batal tetap batal
    - ✏️ atau klik dua kali di namanya mengganti nama langsung di barisnya. 🗑️ menghapus chat dari daftar, dengan konfirmasi. Kalau yang dihapus chat yang sedang dibuka, layar mulai kosong
    - Tombol **+ Mulai chat baru** juga ada di atas daftar. Menu ⋮ tidak berubah
    - Daftar geser masuk dari kiri dan geser balik saat ditutup, dengan isi chat di belakangnya dibuat blur
    - Panel chat lebih besar: lebar 440px (sebelumnya 380px) dan tinggi 720px (sebelumnya 560px), mengikuti tinggi layar kalau layarnya lebih pendek. Di HP tetap selayar penuh
    - Tombol asisten selalu menempel di sisi kiri atau kanan, 20px dari tepi. Digeser lalu dilepas di mana pun, tombolnya pindah ke sisi terdekat. Posisi lama yang tersimpan di tengah ikut dipindahkan
    - Ikon robot sekarang tepat di tengah tombolnya, dan ikon kirim lurus menghadap ke kanan
    - Pertanyaan saran halaman yang sedang dibuka juga muncul di bawah pesan terakhir (paling banyak 3), bukan hanya saat chat kosong
  - **Technical Notes:**
    - Setiap pesan membawa `session_id` chat yang tampil, jadi dua tab dengan chat berbeda tidak tertukar
    - Pindah chat memakai urutan tunggu yang sama dengan chat baru (`lib/utils/assistantSession.ts`). Klik dua chat dengan cepat: yang tampil yang terakhir
    - Chat yang ternyata sudah dihapus di tab lain: pesannya gagal terkirim, lalu "Coba lagi" memulai chat baru
    - Daftar tidak disimpan di cache, supaya pengguna berikutnya di komputer yang sama tidak melihatnya
  - **Rilis:** butuh API 1.181.0 atau lebih baru, dengan migration `assistantsess02`.

#### ✨ SmartSales Assistant: chat tidak hilang saat refresh, tanda perintah berhasil, dan ucapan setelah 👍/👎

- **Deskripsi:**
  - **Latar belakang:** isi chat hanya ada di halaman yang sedang terbuka, jadi hilang setiap kali halaman di-refresh atau pengguna login lagi. Balasan "sudah dihapus" juga terlihat sama dengan jawaban biasa.
  - **Perubahan:**
    - Setelah refresh, login lagi, atau pindah perangkat, chat muncul lagi: pesan, kartu, pertanyaan, form, dan 👍/👎. Kartu yang belum 10 menit masih bisa diklik; yang sudah lewat tampil "Kedaluwarsa". Pertanyaan saran di bawah jawaban lama diganti dengan saran halaman yang sedang dibuka
    - **Mulai chat baru** menutup chat lama di server, jadi setelah refresh tetap kosong. Pengguna lain di komputer yang sama tidak melihat chat ini
    - Balasan yang dipulihkan tidak dihitung sebagai pesan baru di tombol chat
    - Setelah klik **Ya**, balasannya diberi ✓ dengan latar hijau muda kalau berhasil, atau ✕ dengan latar merah muda kalau gagal. Batal dan kedaluwarsa tetap gelembung biasa
    - Setelah klik 👍 atau 👎 muncul "Terima kasih atas masukannya"
    - Label di judul panel berubah dari "Bot" menjadi "AI"
  - **Technical Notes:**
    - `GET /assistant/session` dibaca sekali saat halaman dimuat, `POST /assistant/session/new` dipanggil saat mulai chat baru. Pesan menunggu keduanya selesai (paling lama 10 detik), supaya tidak masuk ke chat yang salah. Kalau penutupan chat lama gagal, dicoba lagi sebelum pesan berikutnya
    - Chat gagal dimuat: mulai kosong seperti sebelumnya, tanpa pesan error
    - Tanda ✓ / ✕ memakai `outcome` dari balasan `confirm` dan `cancel`, bukan menebak dari kalimatnya, jadi berlaku untuk semua jenis data
    - `restoreMessages` ada di `lib/utils/assistantChat.ts`, urutan muat / tutup / kirim di `lib/utils/assistantSession.ts`
  - **Rilis:** butuh API 1.181.0 atau lebih baru. Dengan API yang lebih lama chat tetap jalan, tetapi hilang saat refresh dan tanpa tanda ✓ / ✕.

---

## [1.218.0] - 2026-12-21

### Detail Versi 1.218.0

#### ✨ Produk: panduan langkah demi langkah

- **Deskripsi:**

  - **Latar belakang:** pengguna baru yang membuka halaman Produk tidak tahu fungsi setiap tombol, dan tidak ada penjelasan di halamannya.
  - **Perubahan:**
    - Saat halaman Produk dibuka dan daftarnya sudah tampil, muncul panduan. Layar digelapkan, fitur yang dibahas disorot, dan di sebelahnya ada kartu penjelasan dengan tombol **Kembali**, **Lanjut**, dan **Jangan tampilkan lagi**
    - 9 langkah: sambutan, tombol pintas (Kategori Produk, Satuan, Daftar Harga), Tambah Produk, Filter dan tipe, cari dan Urutkan, klik baris, centang beberapa produk, menu ⋮, lalu ekspor dan tampilan. Staff melihat 8 langkah karena tidak punya tombol pintas. Kalau belum ada produk, tiga langkah tentang baris diganti satu langkah, jadi 7
    - Tujuh langkah punya **gambar isi yang baru terlihat setelah diklik**, karena halaman tidak bisa diklik selama panduan terbuka: form Tambah Produk, isi Filter dan daftar tipe, menu Urutkan, daftar varian, tombol yang muncul setelah mencentang, menu ⋮, serta Ekspor dan Opsi tampilan. Di HP gambarnya ada di bawah penjelasan, dan tidak ditampilkan kalau layarnya terlalu pendek
    - Tombol **Panduan** di samping judul halaman membuka panduan lagi kapan saja
    - **Kapan muncul sendiri:** hanya untuk yang belum pernah melihatnya. Setelah **Selesai** atau **Jangan tampilkan lagi**, panduan tidak muncul sendiri lagi, juga di browser atau HP lain. Kalau hanya ditutup dengan ✕, panduan muncul lagi paling cepat 24 jam kemudian, paling banyak 3 kali. Pilihan di dalam panduan yang dibuka lewat tombol **Panduan** juga disimpan, tetapi membukanya tidak dihitung
    - Tidak muncul selama daftar masih dimuat atau gagal dimuat, ada jendela atau asisten yang terbuka, atau pengguna sedang mengetik
    - Tabel digeser otomatis supaya tombol ⋮ terlihat, lalu dikembalikan. Di HP kartunya menempel di bawah layar
    - Keyboard: Esc menutup, panah kiri dan kanan pindah langkah. Tersedia dalam bahasa Indonesia dan Inggris, serta mode gelap
  - **Technical Notes:**
    - Langkah ditulis di `lib/tours/products.ts` (dengan `key: "sales.products"` dan `version: 1`), teksnya di `t.tour` (`en.ts` dan `id.ts`), tampilannya di `components/tour/`, dan alurnya di `lib/hooks/usePageTour.ts`
    - Status disimpan per akun lewat `GET /user-profile/page-tours` dan `POST /user-profile/page-tours/{tour_key}/events` (`lib/api/page-tours.ts`). Aturan kapan muncul ada di satu tempat, `lib/tours/rules.ts`. `GET` hanya sekali per sesi, dan semua halaman sekaligus
    - Browser menyimpan salinan status akhir di localStorage (`smartsales.page-tours.<id pengguna>`), jadi setelah selesai, ditolak, atau 3 kali, API tidak dipanggil lagi di browser itu. Pilihan yang gagal terkirim dikirim ulang saat halaman dibuka lagi (`lib/tours/savedChoice.ts`, `lib/hooks/usePageTourStatus.ts`). Hitungan dan jam terakhir hanya ada di server
    - Target ditandai dengan atribut `data-tour`. Penanda tabel dipasang di SuperTable, jadi halaman lain cukup menulis daftar langkahnya. Langkah yang targetnya tidak ada di layar dilewati
    - Gambar di kartu adalah komponen (`components/tour/previews/`), bukan berkas foto, jadi ikut bahasa dan mode gelap. Teksnya diambil dari kamus menu aslinya. Kolom dan aksi per baris ditulis di `PRODUCT_TABLE` (`lib/tours/products.ts`), dan tes akan gagal kalau tidak sama dengan `ProductTable`. Gambar untuk SuperTable (`TablePreviews.tsx`) bisa dipakai halaman lain
    - `PageHeader` punya prop baru `titleAction`. Halaman yang tidak memakainya tidak berubah
    - Tidak ada library baru
  - **Rilis:** butuh API `/user-profile/page-tours` dari BE, yang belum ada di DEV per 21 Des 2026. Tanpa API itu panduan **tidak muncul sendiri**, tetapi tombol **Panduan** tetap berfungsi, dan pilihan **Selesai** atau **Jangan tampilkan lagi** dikirim begitu API-nya ada. Jadi aman dirilis sebelum BE. Flag `pageTour` di `lib/config/featureFlags.ts` hanya untuk menyembunyikan semuanya.
- **🧪 Testing:** 57 tes baru: aturan kapan muncul, tabel perubahan status yang sama dengan BE, salinan di localStorage, panggilan API, penanda di halaman, teks tombol, dan isi gambar. Seluruhnya 1539 dari 1541 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, dan `next build` berhasil. Dites di browser (Chrome) dengan API tiruan yang dibuat sesuai rancangan API dari BE: pengguna baru, tutup ✕ lalu 24 jam dan 3 kali, Selesai lalu browser kedua, Jangan tampilkan lagi dari tombol Panduan, koneksi putus, API belum ada, dua pengguna di satu browser, dan API lambat. Tampilan dites untuk Admin, Staff, katalog kosong, HP, tablet, laptop kecil, mode gelap, bahasa Inggris, API error, data lambat, dan ubah ukuran jendela. API DEV yang belum punya alamat ini menjawab 404, dan itu sama dengan skenario "API belum ada" di atas. **Belum dites:** API asli dari BE, dan Safari/iPhone.

---

## [1.217.0] - 2026-12-18

### Detail Versi 1.217.0

#### ✨ SmartSales Assistant: form edit di dalam chat

- **Deskripsi:**

  - **Latar belakang:** untuk mengubah kontak lewat chat, asisten bertanya 3 kali berturut-turut (kontak mana → data apa → nilai barunya). Satu alur hanya bisa mengubah satu data, Jabatan dan Alamat tidak muncul sebagai pilihan, dan alur yang panjang sering kena batas kuota AI.
  - **Perubahan:**
    - "update kontak afif" sekarang memunculkan form di dalam chat, sudah terisi data lama. Pengguna mengganti yang perlu (boleh beberapa sekaligus), lalu klik **Lanjut**. Setelah itu muncul kartu konfirmasi "lama → baru" seperti biasa, dan data baru tersimpan setelah klik **Ya**
    - Kalau ada beberapa kontak yang cocok, pengguna memilihnya di atas form, dan semua kotak terisi ulang dengan data kontak itu. Kalau sudah ada yang diketik, ditanya dulu "Perubahan yang sudah diketik akan hilang. Lanjut?"
    - Kotak yang diubah diberi garis biru di kiri. Kotak yang dikosongkan bertuliskan "akan dikosongkan", dan di kartu tampil "(dikosongkan)". Spasi di awal atau akhir tidak dihitung sebagai perubahan
    - **Lanjut** mati selama belum ada yang diubah atau Nama kosong. Enter di kotak satu baris sama dengan Lanjut; Enter di kotak Alamat membuat baris baru; Esc tidak melakukan apa-apa
    - Isian yang salah (format email, email/nomor yang sudah dipakai kontak lain) ditulis merah di bawah kotaknya, dan kursor pindah ke kotak itu. Form tetap terbuka
    - **Batal** atau ✕ menutup form ("Dibatalkan"). Mengetik pesan baru juga menutupnya ("Diganti"). Setelah 10 menit form tidak bisa dikirim lagi ("Kedaluwarsa, minta lagi lewat chat ya")
    - Isian yang sudah diketik tidak hilang saat panel chat ditutup atau pindah halaman
    - Form dan kartu tidak lagi bergantung pada kontak: semua teks dan kotak datang dari API, jadi data lain (misalnya deal) nanti bisa memakai tampilan yang sama. Tautan di kartu yang berhasil sekarang bertuliskan "Lihat data"
  - **Technical Notes:**
    - Balasan `POST /assistant/chat` bisa membawa `form`. Kirim: `POST /assistant/forms/{id}/submit` dengan `record_id`, semua kotak apa adanya, dan `path`; balasannya sama dengan balasan chat (kartu baru + `user_text`). Batal: `POST /assistant/forms/{id}/cancel`
    - Arti penolakan: 422 `fields` = pesan per kotak, 422 `no_changes` = "Belum ada yang diubah kak.", 422 `record_id` / 404 = "Tidak berlaku lagi", 409 = status dari API, selain itu "Belum berhasil diproses. Coba lagi ya."
    - Isi kotak tidak masuk `history`; yang masuk hanya `user_text` dan jawaban asisten
    - Aturan form ada di `lib/utils/assistantForm.ts`, tampilannya di `components/assistant/EditForm.tsx`
    - Kartu: tautan dan muat ulang data memakai `action.result.record`. Halaman yang dimuat ulang per jenis data diatur di satu tabel (`RELOAD_AFTER_SAVE`). `action.tool` dan id pilihan kartu dianggap teks bebas. Tampilan "lama → baru" dipakai untuk kartu yang punya `target`
  - **Rilis:** butuh API 1.178.0 atau lebih baru (sudah di DEV), termasuk untuk memuat ulang halaman Contacts setelah klik Ya.
- **🧪 Testing:** 37 tes baru, termasuk form "deal" buatan untuk memastikan form tidak khusus kontak. Seluruhnya 1482 dari 1484 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. 9 kesalahan yang sengaja dimasukkan semuanya tertangkap tes. tsc bersih, build berhasil, lint tanpa error untuk file yang diubah. Tampilan dites di browser (Edge) dengan jawaban API tiruan: 44 pemeriksaan form + 151 pemeriksaan lama lulus, termasuk mode gelap dan ukuran HP. Bentuk data sudah dicocokkan dengan kode API 1.178.0. **Belum dites:** percakapan dengan AI yang asli, Safari/iPhone.

---

## [1.216.0] - 2026-12-17

### Detail Versi 1.216.0

#### ✨ SmartSales Assistant: koreksi langsung dari kartu dan penanda pilihan ganda

- **Deskripsi:**

  - **Latar belakang:** untuk membetulkan data di kartu konfirmasi, pengguna harus tahu sendiri bahwa koreksinya diketik di kotak pesan bawah.
  - **Perubahan:**
    - Kartu konfirmasi dan kartu "kontak sudah ada" punya pilihan terakhir "Lainnya (ketik sendiri)". Kalau dipilih, muncul kotak isian dan tombol Kirim, misalnya untuk menulis "nomornya salah, harusnya 081299998888"
    - Selama menunggu balasan, pilihan di kartu itu dikunci, jadi data yang sedang dikoreksi tidak bisa tersimpan. Setelah itu biasanya muncul kartu baru, dan kartu lama jadi "Diganti"
    - Pertanyaan yang boleh dijawab lebih dari satu sekarang bertuliskan "Boleh pilih lebih dari satu"
    - "Lainnya" yang dicentang tetapi dibiarkan kosong tidak lagi menahan tombol Kirim, selama ada pilihan lain yang dicentang
  - **Technical Notes:**
    - Pilihan "Lainnya" dikirim API (`kind: "other"` di `action.options`). Isinya dikirim sebagai pesan chat biasa, bukan ke `/confirm`
    - `action.hint` tidak dipakai lagi, karena kalimatnya pindah ke keterangan "Lainnya"
  - **Rilis:** pilihan "Lainnya" butuh API 1.177.1 atau lebih baru (sudah di DEV). Dengan API 1.177.0 kartunya tetap jalan, hanya tanpa "Lainnya".
- **🧪 Testing:** 1 tes baru. Seluruhnya 1445 dari 1447 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, build berhasil, lint tanpa error untuk file yang diubah. Tampilan dites di browser (Edge) dengan jawaban API tiruan: 144 pemeriksaan lulus, termasuk mode gelap dan ukuran HP. Bentuk jawabannya sudah dicocokkan dengan kode API 1.177.1. **Belum dites:** percakapan dengan AI yang asli.

---

## [1.215.0] - 2026-12-17

### Detail Versi 1.215.0

#### ✨ SmartSales Assistant: tombol chat dan panel asisten AI di dalam aplikasi

- **Deskripsi:**

  - **Latar belakang:** pengguna akan bisa bertanya cara memakai SmartSales dan menyuruh AI mengerjakan sesuatu, dimulai dari kontak (cari, lihat, buat, ubah). Versi ini berisi sisi tampilannya. API-nya (`/assistant/*`) baru ada di DEV (1.177.0), belum di staging dan PROD.
  - **Perubahan:**
    - Tombol chat bulat dengan ikon bot di kanan bawah semua halaman aplikasi. Tombol bisa digeser, dan posisinya diingat di browser itu
    - Panel chat: sapaan, rekomendasi pertanyaan sesuai halaman, pertanyaan lanjutan, tombol stop, kirim ulang kalau gagal, 👍/👎, dan "Mulai chat baru"
    - Kartu kontak hasil pencarian, yang membuka halaman detail kontak
    - Kartu konfirmasi sebelum kontak dibuat atau diubah. Data hanya disimpan setelah pengguna memilih di kartu. Pilihannya bernomor, sama seperti kotak pertanyaan, dan langsung terkirim saat diklik atau saat angkanya ditekan di keyboard. Setelah selesai, kartu berubah jadi ringkasan: status, pilihan yang diambil, dan link ke kontaknya. Kartu yang sudah kedaluwarsa, gagal, dibatalkan, atau diganti kartu baru tidak bisa diklik lagi
    - Kalau kontaknya sudah ada, kartu menampilkan kontak lama dan data yang akan berubah, lalu pengguna memilih: update kontak lama, tetap buat kontak baru, atau batal
    - Kotak pertanyaan saat asisten butuh kepastian, misalnya "Budi yang mana?". Maksimal 3 pertanyaan, dengan pilihan bernomor dan "Lainnya" untuk mengetik sendiri. Pertanyaan tanpa pilihan, misalnya "Nama kontak?", langsung berupa kotak isian. Bisa dijawab dengan mouse atau keyboard (angka, panah kiri/kanan, Enter)
    - Setelah kontak dibuat atau diubah lewat asisten, daftar Kontak dan halaman detail kontak termuat ulang sendiri
    - Kotak progres impor naik ke atas tombol chat, atau pindah ke samping panel saat panel terbuka. Kalau asisten disembunyikan, posisinya tetap seperti sekarang
  - **Bahasa:** teks panel selalu Bahasa Indonesia, juga saat aplikasi dalam mode Inggris, karena jawaban AI-nya berbahasa Indonesia.
  - **⚠️ Yang terlihat berubah di PROD:** tombol chat muncul di semua halaman aplikasi, kalau `HIDDEN_FEATURES.aiAssistant` bernilai `false` (nilai sekarang).
  - **Technical Notes:**
    - Untuk menyembunyikannya, ubah `aiAssistant` menjadi `true` di `lib/config/featureFlags.ts`
    - Komponen ada di `components/assistant/`, aturan percakapannya di `lib/utils/assistantChat.ts`, panggilan API di `lib/api/assistant.ts`. Isi panel baru diunduh saat panel pertama kali dibuka
    - Tulisan dan urutan pilihan di kartu konfirmasi dikirim API (`action.options`), tidak ditulis di FE. Baris pilihannya satu komponen dengan kotak pertanyaan (`Choice.tsx`)
    - Saat kartu baru muncul, keyboard pindah ke kartu supaya angka bisa dipakai. Huruf yang diketik tetap masuk ke kotak pesan
    - "Coba lagi" setelah AI gangguan mengirim jawaban pertanyaan sebagai teks biasa, karena API menolak jawaban yang sama dua kali
    - Riwayat chat hanya disimpan di memori halaman, jadi hilang saat halaman dimuat ulang atau pengguna keluar
    - `fetchWithTimeout` sekarang menerima `signal` dari pemanggil, dipakai tombol stop. Pemanggil lama tidak mengirim `signal`, jadi perilakunya sama
    - Dependency baru: `react-markdown` untuk menampilkan jawaban AI. HTML dan gambar di dalam jawaban tidak ditampilkan
  - **Rilis:** butuh API 1.177.0 atau lebih baru. Sebelum rilis ke staging atau PROD yang API-nya belum sampai versi itu, ubah `aiAssistant` menjadi `true`. Jalankan `npm install` karena ada dependency baru.
- **🧪 Testing:** 43 tes baru (aturan percakapan, jawaban pertanyaan, posisi tombol, pembatalan permintaan). Seluruhnya 1444 dari 1446 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, build berhasil. Lint tanpa error untuk file yang diubah. Tampilan dites di browser (Edge) dengan jawaban API tiruan: 128 pemeriksaan lulus, termasuk mode gelap dan ukuran HP. Bentuk permintaan dan jawabannya sudah dicocokkan dengan API 1.177.0. **Belum dites:** percakapan dengan AI yang asli, Safari, Firefox, dan HP sungguhan.

---

## [1.214.1] - 2026-12-16

### Detail Versi 1.214.1

#### 🐛 Lupa password: menekan Enter tidak lagi mengirim kode dua kali

- **Deskripsi:**

  - **Latar belakang:** di `/forgot-password`, satu kali Enter mengirim dua permintaan kode OTP, jadi pengguna bisa menerima dua email. Form menangani Enter sendiri, padahal browser juga mengirim form saat Enter ditekan. Enter di kolom kosong juga tetap mengirim permintaan. Bug lama, bukan dari pekerjaan bahasa.
  - **Perubahan:** form dikirim lewat satu jalur saja (tombol `type="submit"`), sama seperti halaman Masuk dan Daftar.
  - **Hasil:** satu Enter atau satu klik mengirim satu permintaan. Selama permintaan berjalan, Enter berikutnya diabaikan.
  - **⚠️ Yang terlihat berubah di PROD:** kalau kolom kosong atau isinya bukan alamat email, tidak ada permintaan yang dikirim. Untuk email yang formatnya salah, browser menampilkan pesannya sendiri.
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** dites di browser (Edge) dengan permintaan ke server dicegat, sebelum dan sesudah perbaikan. Satu Enter: 2 → 1 permintaan. Enter tiga kali cepat: 6 → 1. Enter di kolom kosong: 1 → 0. Klik tombol tetap 1, dan pengalihan ke halaman OTP serta pesan error dari API tetap sama.

---

## [1.214.0] - 2026-12-16

### Detail Versi 1.214.0

#### ✨ Halaman password, verifikasi email, Bandingkan, dan sisa teks situs publik dalam Bahasa Indonesia dan Inggris (P)

- **Deskripsi:**

  - **Latar belakang:** langkah P, langkah terakhir dari rencana bahasa. Situs publik sudah punya tombol ID/EN, tetapi beberapa halaman masih hanya satu bahasa.
  - **Perubahan:**
    - Lupa password, verifikasi OTP, password baru, dan verifikasi email: sebelumnya hanya Inggris (pesan validasinya hanya Indonesia), sekarang mengikuti pilihan bahasa
    - `/bandingkan/smartsales-vs-qontak` dan `/bandingkan/smartsales-vs-barantum`: isi halaman sekarang punya versi Inggris
    - Kotak tautan blog "Panduan…" di halaman CRM Sales, Omnichannel, solusi Sales, dan solusi Marketing
    - Keterangan pada ilustrasi di halaman Ticket, Omnichannel, CRM Services, Integrasi Sales & Marketing, dan beranda
    - `/price`: label "Recommended" menjadi "Rekomendasi" di mode Indonesia
    - Tooltip tombol mode terang/gelap
  - **Tidak diterjemahkan:** pesan error dari API, nama paket (Free Trial, Exclusive), testimoni pelanggan, nama dan chat contoh di ilustrasi, judul dan data halaman untuk Google (tetap Indonesia), serta Kebijakan Privasi dan Syarat & Ketentuan.
  - **⚠️ Yang terlihat berubah di PROD:**
    - Empat halaman password dan verifikasi email tampil dalam Bahasa Indonesia secara bawaan, sama seperti halaman Masuk dan Daftar
    - Mode Inggris, teks yang dibetulkan:
      - "Send Link Reset Password" → "Send Reset Code", dan "password reset link" → "a code to reset your password". Yang dikirim memang kode OTP, bukan link
      - "Verification your email" → "Verify Your Email", "Input OTP Code" → "Enter OTP Code"
      - "Success change password, you will be redirected to login page..." → "Password changed. You will be redirected to the login page..."
      - Pesan validasi password baru: Indonesia → Inggris
      - Ilustrasi CRM Sales: "NEW PROSPECTS" → "NEW PROSPECTS (12)", begitu juga "NEGOTIATION" dan "WON". Versi Indonesia sudah menampilkan angkanya
    - Mode Indonesia: "Recommended" → "Rekomendasi" di `/price`, dan "Centralized History on Customer Profile" → "Riwayat Terpusat di Profil Pelanggan" di halaman Ticket
  - **Technical Notes:**
    - Teks baru ada di `lib/utils/strings.ts`, bukan kamus aplikasi, jadi halaman publik tetap ringan (tambahan sekitar 3 KB gzip)
    - `ComparisonClient` menerima `data` dalam dua bahasa: `{ id, en }`
    - Tes baru `lib/utils/strings.test.ts`: teks publik harus ada di kedua bahasa dengan tempat angka (`{0}`) yang sama
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1401 dari 1403 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam kedua bahasa (158 kondisi per bahasa: kode benar dan salah, kirim ulang, token hilang, validasi, jaringan putus, ganti bahasa): data yang dikirim ke API dan pengalihan halaman identik, dan teksnya hanya berbeda seperti daftar di atas. HTML dari server tetap Bahasa Indonesia. Belum dites manual di browser.

---

## [1.213.0] - 2026-12-16

### Detail Versi 1.213.0

#### ✨ Analytics Dashboard, halaman 404 dan error, field kustom, dan pesan kecil dalam Bahasa Indonesia dan Inggris (M8i)

- **Deskripsi:**
  - **Latar belakang:** langkah M8i, langkah terakhir untuk halaman di dalam aplikasi. Setelah semua halaman diperiksa ulang, ini sisa teks yang belum mengikuti pilihan bahasa.
  - **Perubahan:**
    - Analytics Dashboard (`/analytics/dashboard`): filter, kartu, judul grafik dan tabel, dan keterangan data kosong
    - Halaman 404 (alamat tidak ditemukan) dan halaman error
    - Field kustom di form produk, penawaran, kontak, dan perusahaan: pilihan Ya, "Pilih", dan pesan saat isinya belum benar. Nilai Ya/Tidak dan angka di halaman detail juga mengikuti bahasa
    - Dialog data ganda saat impor: kolom "Existing" dan "New" yang masih berbahasa Inggris di mode Indonesia
    - Pesan umum "An error occurred", pesan belum masuk di Peran & Izin, dan label notifikasi tanpa jenis
  - **Tidak diterjemahkan (data dari API):** nama, angka, dan peringkat di Analytics, isi Aktivitas Terbaru, label dan pilihan field kustom, jenis notifikasi, dan pesan error dari API. PDF penawaran juga tetap berbahasa Indonesia.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Halaman error: "Terjadi Kesalahan" → "Something Went Wrong"
    - Form field kustom: "Ya" → "Yes", "Pilih" → "Select", "Pilih satu atau lebih" → "Select one or more"
    - Nilai field kustom di detail kontak, detail produk, baris produk penawaran, dan profil perusahaan: "Ya"/"Tidak" → "Yes"/"No", "1.234,5" → "1,234.5"
  - **Technical Notes:**
    - Grup baru di kamus: `analyticsDashboard` dan `customFieldInput`
    - `validateCustomFieldValues` menerima `messages`, dan `formatCustomFieldValue` menerima format bahasa. Tanpa keduanya hasilnya sama seperti sebelumnya, jadi PDF penawaran tidak berubah
  - **Rilis:** aman, tidak butuh perubahan API.

#### ⚡ Halaman publik tidak lagi ikut mengunduh kamus bahasa aplikasi

- **Deskripsi:**

  - **Latar belakang:** pengaturan bahasa di layout utama ikut memuat kamus Indonesia dan Inggris milik aplikasi. Akibatnya, 44 halaman publik (beranda, harga, blog, login, help center, penawaran publik, survei CSAT) mengunduh sekitar 190 KB teks yang tidak mereka pakai. Ini baru terjadi di dev, belum di PROD.
  - **Perubahan:** halaman publik hanya memuat pengaturan bahasa dan beberapa teks pendek yang memang mereka tampilkan. Tampilan dan fungsinya tidak berubah.
  - **Hasil (JavaScript saat pertama dibuka, gzip):** beranda 582 → 394 KB, harga 520 → 332 KB, login 504 → 316 KB, halaman Smart Capture publik 436 → 247 KB. Halaman di dalam aplikasi tetap (dashboard 840 → 841 KB).
  - **Technical Notes:**
    - File baru `lib/constants/i18n/settings.ts` (pilihan bahasa) dan `lib/constants/i18n/shared.ts` (teks toast, 404, dan error)
    - `lib/utils/contactDuplicate.ts` ikut dimuat di semua halaman lewat `lib/api`, jadi sekarang hanya mengambil tipe dari kamus
    - Aturannya ada di `TRANSLATION_GUIDE.md` bagian 7, dan dijaga tes baru di `lib/utils/language.test.ts`
- **🧪 Testing:** 1397 dari 1399 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (136 kondisi: data lengkap, kosong, dan loading, ekspor, semua jenis field kustom, data ditolak dan tersimpan, error, hanya baca, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda seperti daftar di atas. Ukuran diukur dengan build produksi di salinan terpisah, sebelum dan sesudah perubahan. Belum dites manual di browser.

---

## [1.212.0] - 2026-12-16

### Detail Versi 1.212.0

#### ✨ Data Intelligence › Imports, Data Sources, ICP Builder, Compliance, dan Prospecting dalam Bahasa Indonesia dan Inggris (M8h)

- **Deskripsi:**

  - **Latar belakang:** langkah M8h, halaman Data Intelligence yang terakhir. Semuanya berbahasa Inggris di kedua mode, kecuali kotak cari dan filter tabel yang selalu berbahasa Indonesia.
  - **Perubahan:**
    - Imports (`/data-intelligence/imports`): tabel job, aksi Hentikan, Lanjutkan, Rollback, dan Ulangi beserta konfirmasi dan notifikasinya, serta dialog detail job
    - Data Sources (`/data-intelligence/sources`): daftar provider, cache per sumber, dan riwayat registry loader
    - ICP Builder (`/data-intelligence/icp`): daftar profil, langkah membuat ICP, pilihan deal, dan halaman detail
    - Compliance (`/data-intelligence/compliance/...`): daftar pengecualian (Suppression List) dan permintaan subjek data (Data Subject Requests), termasuk modal tambahnya
    - Prospecting dan profil orangnya: hanya tampil jika `NEXT_PUBLIC_ENABLE_DATA_INTEL_PREVIEW=true`
  - **Tidak diterjemahkan (data dari API):** status dan pesan job impor, nama, jenis, dan detail provider, nama dimensi skor ICP, nama field dan sumber di profil orang, dan pesan error. Nama bawaan ICP ("ICP - 16/12/2026") juga tetap karena ikut disimpan.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Imports: "impor" → "imports", "Cari nama berkas" → "Search file name"; di detail job: "baris" → "rows"
    - Suppression List: "Cari alamat atau domain" → "Search address or domain", "entri" → "entries", "Tipe" → "Type"
    - Data Subject Requests: "Cari email pemohon" → "Search requester's email", "permintaan" → "requests", "Tipe" → "Type"
    - Angka memakai format Inggris. Contoh di browser berbahasa Indonesia: "12.345" → "12,345"; angka karyawan di ICP selalu "1.000" → "1,000"
  - **Technical Notes:**
    - Grup baru di kamus: `importCenter`, `dataSources`, `icp`, `compliance`, dan `prospecting`. Imports memakai ulang teks `importHistory`
    - Ganti bahasa tidak memuat ulang data, termasuk muat ulang otomatis job impor setiap 5 detik dan daftar deal yang sedang dibuka
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1384 dari 1386 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (412 kondisi: semua status job dan aksinya, muat ulang otomatis, membuat dan menghapus ICP, entri pengecualian, permintaan subjek data, kredit cukup, kurang, dan tanpa batas, error, loading, data kosong, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda seperti daftar di atas. Belum dites manual di browser.

---

## [1.211.0] - 2026-12-16

### Detail Versi 1.211.0

#### ✨ Data Intelligence › profil perusahaan dan People dalam Bahasa Indonesia dan Inggris (M8g)

- **Deskripsi:**

  - **Latar belakang:** langkah M8g. Profil perusahaan dan halaman People (`/data-intelligence/people`) berbahasa Inggris di kedua mode, kecuali kartu "Data komersial", "Atribut perusahaan", dan kotak cari People yang selalu berbahasa Indonesia.
  - **Perubahan:**
    - Profil perusahaan: header, tombol, dan keempat tab (Ringkasan, Orang & Organisasi, Sinyal, Sumber)
    - Kartu Kontak, Media Sosial, Intelijen Website, Legal & Registrasi, Data komersial, dan Atribut perusahaan, termasuk semua notifikasinya
    - Modal Cari Halaman Facebook/Instagram
    - People: tabel, filter, aksi baris, simpan sebagai kontak, dan verifikasi
  - **Tidak diterjemahkan (data dari API):** nama industri, jabatan, status keuangan, nama kelompok di bagan organisasi, judul dan isi sinyal, status verifikasi di notifikasi, sinyal teknologi, dan pesan error. Nilai Rupiah tetap berformat Indonesia.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Kartu "Data komersial" → "Commercial data" dan "Atribut perusahaan" → "Company attributes", dengan semua label, contoh isian, tombol, dan notifikasinya
    - Kartu Legal & Registry: "Kecamatan" → "District", "Kabupaten" → "Regency/City"
    - People: "Cari nama, jabatan, atau perusahaan" → "Search name, title, or company", dan satuan jumlah data "orang" → "people"
    - Angka dan tanggal memakai format Inggris. Contoh di browser berbahasa Indonesia: "12.345 followers" → "12,345 followers", "5/11/2026" → "11/5/2026"
  - **Technical Notes:**
    - Grup baru di kamus: `companyDetail` dan `people`. Kartu Data komersial memakai ulang teks `contacts.commercial`
    - Crawl website yang sedang ditunggu tidak terganggu saat ganti bahasa; notifikasi hasilnya mengikuti bahasa saat itu
    - Ganti bahasa tidak memuat ulang data
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1384 dari 1386 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (255 kondisi: semua tab, hasil pencarian dan perusahaan tersimpan, dengan dan tanpa izin ubah, verifikasi, tautan media sosial, crawl, simpan data komersial dan atribut, error, loading, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda seperti daftar di atas. Belum dites manual di browser.

---

## [1.210.0] - 2026-12-16

### Detail Versi 1.210.0

#### ✨ Data Intelligence › Companies dalam Bahasa Indonesia dan Inggris (M8f)

- **Deskripsi:**

  - **Latar belakang:** langkah M8f. Halaman Companies (`/data-intelligence/companies`) berbahasa Inggris di kedua mode, kecuali beberapa teks tabel dan bantuan filter yang selalu berbahasa Indonesia.
  - **Perubahan:**
    - Tab Jelajahi (Discover), Tersimpan (Saved), dan Daftar (Lists): tombol, kartu angka, tabel, pesan kosong, konfirmasi, dan notifikasi
    - Panel filter dan filter aktif di atas tabel
    - Impor CSV: semua langkah, hasil, dan notifikasi dari latar belakang
    - Modal Buat Daftar, Tambah Perusahaan, dan Tambah ke Daftar
    - Cetak PDF: judul dan nama kolom
    - Komponen bersama ikut berganti bahasa di halaman Data Intelligence lain: filter di ICP Builder, label keyakinan di profil perusahaan, label verifikasi kontak, dan saldo kredit di Prospecting
  - **Tidak diterjemahkan (data dari API):** nama industri, provinsi, status keuangan, status perusahaan, status job impor, dan pesan error. Isi template impor juga tetap.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks yang tadinya berbahasa Indonesia menjadi Inggris: "Cari nama, domain, atau industri" → "Search name, domain, or industry", "Kabupaten/Kota" → "Regency/City", dan bantuan pencarian Google Maps
    - Pilihan kolom di impor: "Kabupaten / City" → "Regency/City", "Kecamatan / District" → "District"
    - Angka dan tanggal memakai format Inggris. Contoh di browser berbahasa Indonesia: "12.345" → "12,345", "5/11/2026" → "11/5/2026"
  - **Technical Notes:**
    - Grup baru di kamus: `dataIntelligence` (teks bersama) dan `companies`. Impor memakai ulang teks `importWizard`
    - Warna label keyakinan dan N/A dihitung dari nilai aslinya, jadi tidak berubah saat ganti bahasa
    - Ganti bahasa tidak memuat ulang data dan tidak mengganggu impor yang sedang berjalan; notifikasi hasilnya mengikuti bahasa saat itu
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1384 dari 1386 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (310 kondisi: filter, cari, simpan, hapus, cetak, ekspor, daftar statis dan dinamis, impor 1 sampai 10.001 baris, impor gagal dan dihentikan, error, loading, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda seperti daftar di atas. Belum dites manual di browser.

---

## [1.209.0] - 2026-12-16

### Detail Versi 1.209.0

#### ✨ Inbox dalam Bahasa Indonesia dan Inggris (M8e)

- **Deskripsi:**

  - **Latar belakang:** langkah M8e. Inbox (`/inbox`, chat antar pengguna satu perusahaan) berbahasa Inggris di kedua mode.
  - **Perubahan:**
    - Daftar chat, pencarian, dan halaman Mulai Percakapan
    - Percakapan: menu chat dan menu pesan, pesan yang disematkan, kotak tulis, dan pilih beberapa pesan
    - Dialog unggah berkas, info kontak, lama sematan, hapus, dan pratinjau gambar
    - Notifikasi saat mikrofon tidak bisa diakses
  - **Tidak diterjemahkan:** isi pesan, nama, dan jabatan orang (data dari API).
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Jam dan tanggal memakai format Inggris. Contoh di browser berbahasa Indonesia: "14.05" → "02:05 PM", "15/12/2026, 14.05.00" → "12/15/2026, 2:05:00 PM"
  - **Technical Notes:**
    - Grup baru `inbox` di kamus; nama halamannya memakai `profileMenu.myInbox` yang sudah ada
    - Nilai lama sematan yang dikirim ke API tetap `24h`, `7d`, `30d`
    - Ganti bahasa tidak memutus koneksi WebSocket dan tidak memuat ulang chat. Pratinjau "Mengirim berkas" yang sudah tampil di daftar baru ikut bahasa saat ada pesan berikutnya
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1384 dari 1386 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (118 kondisi: cari, buka chat, kirim lewat WebSocket dan API, pesan masuk, unggah, rekam suara, sematkan, hapus, pilih pesan, pratinjau gambar, error, loading, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda di format jam dan tanggal. Belum dites manual di browser.

---

## [1.208.0] - 2026-12-16

### Detail Versi 1.208.0

#### ✨ Chat Omnichannel dalam Bahasa Indonesia dan Inggris (M8d)

- **Deskripsi:**

  - **Latar belakang:** langkah M8d. Halaman Omnichannel berbahasa Inggris di kedua mode, kecuali bagian analisis penjualan yang sebagian berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Daftar kontak (`/omnichannel`): pencarian, filter kanal dan waktu, form kontak baru, muat ulang, dan sinkron penuh
    - Percakapan: header, mulai percakapan baru, pesan, kotak balas WhatsApp/SMS/Email, dan semua notifikasi
    - Panel Detail Kontak: penugasan, status, prioritas, tag, catatan, dan analisis penjualan
    - Halaman satu percakapan (`/omnichannel/conversations/[id]`)
    - Bagian chat yang dipakai bersama ikut berubah di Kontak, Tiket, Inbox, dan Workspace: daftar pesan, "sedang mengetik", "juga sedang melihat", dan kotak Terima chat
    - Notifikasi saat kontak duplikat gagal disimpan (form Kontak Baru di Omnichannel dan Tambah Kontak)
    - Detail Kontak, tab Percakapan: waktu di kolom "Pesan terakhir"
  - **Tidak diterjemahkan:** nilai yang dari dulu tampil apa adanya dari API (nama kanal di "Channels: whatsapp, email", sentimen, tahap dan kondisi penjualan, kutipan pelanggan), isi pesan, serta nama layanan ("WhatsApp Business API", "Twilio SMS", "SMTP Relay").
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Waktu di daftar kontak Omnichannel, yang salah tulis sejak lama: "5 ms" → "5 m", "3 hs" → "3 h", "2 ds" → "2 d"
    - Analisis penjualan, dari Indonesia ke Inggris: "Skor" → "Score", dan tiga peringatannya. Contoh: "Butuh manusia - skor melewati ambang eskalasi." → "Needs a human - the score passed the escalation threshold."
    - Pesan saat file WhatsApp dikirim tanpa keterangan: "Media must have a description in English" → "Media must have a description", karena bahasanya memang bebas
    - Detail Kontak, tab Percakapan: tanggal di "Last message" memakai format Inggris. Contoh di browser berbahasa Indonesia: "12 Agu" → "Aug 12"
  - **Technical Notes:**
    - Grup baru `omnichannel` di kamus; status dan prioritas memakai teks `workspace` yang sudah ada
    - Waktu ringkas dipindah ke `lib/utils/shortDistance.ts` dengan tes
    - Ganti bahasa tidak memuat ulang percakapan dan tidak menghapus pesan yang sedang ditulis
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1384 dari 1386 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru halaman Omnichannel dijalankan berdampingan di luar repo dalam mode Inggris (400 kondisi: filter, kontak baru dan duplikat, kirim pesan dan file, balas email, akun ganda, status, prioritas, tag, catatan, tiket, hapus, terima chat, error, loading, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda di hal yang disebut di atas. Belum dites manual di browser.

---

## [1.207.0] - 2026-12-16

### Detail Versi 1.207.0

#### ✨ Form buat dan ubah Smart Capture dalam Bahasa Indonesia dan Inggris (M8c)

- **Deskripsi:**

  - **Latar belakang:** langkah M8c, bagian terakhir dari Smart Capture. Form buat dan ubah berbahasa Inggris di kedua mode.
  - **Perubahan:**
    - Langkah 1: server SMTP, nama kampanye, unggah dan pratinjau file, email pengiriman
    - Langkah 2: penyusun formulir, tipe kolom, opsi, dan pratinjau langsung
    - Langkah 3: template pesan dan variabel
    - Dialog setelah terbit: tautan langsung dan kode sematan
    - Semua pesan validasi dan notifikasi
  - **Tidak diterjemahkan:** isi awal yang ikut tersimpan dan dilihat pengunjung, supaya data yang disimpan tidak bergantung pada bahasa aplikasi: label pertanyaan bawaan ("Full Name", "New Question"), opsi bawaan ("Option 1"), dan template pesan bawaan ("Hello {{target_name}}, ..."). Pengguna tetap bisa mengubahnya di form.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):** tidak ada.
  - **Technical Notes:**
    - Grup `smartCapture` bertambah `editor`, `reward`, `formBuilder`, `messageTemplate`, dan `share`
    - Ganti bahasa tidak memuat ulang data kampanye dan tidak menghapus isian form
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (171 kondisi: validasi, unggah, pratinjau, hapus file, semua tipe kolom, opsi, urutan, variabel, simpan draf, terbitkan, error, loading, ganti bahasa): teks dan data yang dikirim ke API identik. Belum dites manual di browser.

---

## [1.206.0] - 2026-12-16

### Detail Versi 1.206.0

#### ✨ Smart Capture (daftar dan detail) dalam Bahasa Indonesia dan Inggris (M8b)

- **Deskripsi:**

  - **Latar belakang:** langkah M8b. Halaman Smart Capture berbahasa Inggris di kedua mode, kecuali placeholder pencarian yang berbahasa Indonesia di kedua mode. Form buat dan ubah dikerjakan di langkah berikutnya (M8c).
  - **Perubahan:**
    - Daftar (`/smart-capture`): kartu ringkasan, tab, kolom tabel, aksi per baris dan massal, konfirmasi hapus, dan notifikasi
    - Dialog ubah status massal
    - Detail (`/smart-capture/detail/[id]`): header, kartu performa dan pengiriman, konfigurasi, tabel calon klien, kirim ulang email, dan halaman "tidak ditemukan"
  - **Tidak diterjemahkan:**
    - Nilai yang dari dulu tampil apa adanya dari API: status di chip ("Active", "Draft"), status email dan telepon ("Sent", "Valid"), pesan error, nama magnet, dan nama file
    - Halaman publik magnet (`/m/[code]`), karena dilihat pengunjung
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Placeholder pencarian, dari Indonesia ke Inggris: "Cari nama lead magnet" → "Search lead magnet name", "Cari nama atau email lead" → "Search lead name or email"
    - Angka dan tanggal di halaman ini memakai format Inggris. Contoh di browser berbahasa Indonesia: "12.345" → "12,345", "15/12/2026" → "12/15/2026"
  - **Technical Notes:**
    - Grup baru `smartCapture` di kamus
    - Perilaku tabel tidak berubah; kolomnya dibuat ulang hanya saat bahasa berganti
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (248 kondisi: tab, urutan, pencarian, duplikat, hapus, ubah status, kirim ulang, error dengan dan tanpa pesan, loading, data kosong, ganti bahasa): data yang dikirim ke API identik, dan teksnya hanya berbeda di hal yang disebut di atas. Belum dites manual di browser.

---

## [1.205.0] - 2026-12-16

### Detail Versi 1.205.0

#### ✨ Catatan, Notifikasi, dan Pengaturan Profil dalam Bahasa Indonesia dan Inggris (M8a)

- **Deskripsi:**

  - **Latar belakang:** langkah M8a, bagian pertama dari halaman yang tersisa. Keempat bagian di bawah berbahasa Inggris di kedua mode.
  - **Perubahan:**
    - Catatan (`/notes`): pencarian, urutan, waktu pengingat ("2 jam lagi", "3 hari yang lalu"), form tambah dan ubah, konfirmasi hapus, dan notifikasi
    - Notifikasi (`/notifications`): judul, saringan belum dibaca, kelompok hari, tanggal, dan pesan error
    - Dropdown lonceng di header: semua teks, dan waktu ("12 menit yang lalu")
    - Pengaturan Profil (`/profile-user-setting`): tab Akun dan Keamanan, ubah kata sandi, nonaktifkan akun, dan daftar perangkat
  - **Tidak diterjemahkan:** data dari API yang dari dulu tampil apa adanya: judul, isi, dan tipe notifikasi ("Update", "Reminder"), isi catatan, nama browser, perangkat, dan lokasi, serta pesan error.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):** tidak ada.
  - **Technical Notes:**
    - Grup baru `notifications`, `notes`, dan `profileSettings` di kamus
    - `GetRelativeTime` di `lib/utils.ts` menerima teks sebagai parameter ketiga. Kamusnya hanya diimpor sebagai tipe, jadi ukuran `lib/utils.ts` tidak bertambah
    - Jam di form catatan tetap format 24 jam di kedua bahasa
    - Ganti bahasa tidak memuat ulang notifikasi atau profil, dan tidak mengulang pesan error
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (213 kondisi: daftar, form, konfirmasi, error, loading, data kosong, ganti bahasa): teks dan data yang dikirim ke API identik. Belum dites manual di browser.

---

## [1.204.0] - 2026-12-16

### Detail Versi 1.204.0

#### ✨ Settings › Web Widget dan Pusat Bantuan dalam Bahasa Indonesia dan Inggris (M7l)

- **Deskripsi:**

  - **Latar belakang:** langkah M7l, langkah terakhir untuk Settings. Kedua halaman berbahasa Inggris di kedua mode, sedangkan bagian "Tutup otomatis" di Web Widget berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Web Widget: form buat widget, pilihan widget, semua pengaturan, tombol cepat, deteksi halaman, dan panduan pemasangan
    - Bot Playground: kelima tab (Uji coba, Kumpulan uji, Tinjauan bayangan, Placeholder kosong, Aktivasi), rincian jawaban, dialog, dan notifikasi
    - Pusat Bantuan: portal publik, slug, merek, pesan validasi, dan notifikasi
  - **Tidak diterjemahkan:**
    - Teks yang dilihat pengunjung di widget. Contoh teks bawaan di kolom pengaturan tetap mengikuti "Bahasa Widget", bukan bahasa aplikasi
    - Nilai yang dari dulu tampil apa adanya dari API: syarat aktivasi bot beserta statusnya ("pass", "fail"), peringatan, kode status dan tahap penjualan, hasil uji terakhir, dan pesan error
    - Nama menu di WordPress dan Shopify ("Edit code", "Save"), karena menu itu ada di aplikasi mereka
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Bagian tutup otomatis di Web Widget, dari Indonesia ke Inggris. Contoh: "Tutup otomatis saat tidak ada balasan" → "Auto-close when there is no reply", "Aktifkan tutup otomatis" → "Enable auto-close"
    - Tooltip tombol aktivasi bot: "Selesaikan item bertanda * dulu" → "Finish the items marked * first"
    - Tanggal di Shadow review memakai format Inggris. Contoh di browser berbahasa Indonesia: "15/12/2026, 15.30.00" → "12/15/2026, 3:30:00 PM"
  - **Technical Notes:**
    - Grup baru `webWidget`, `botPlayground`, dan `helpCenterSettings` di kamus. Kata umum memakai `ticketSettings.common`
    - `followUpRows` dan `fallbackReasonHint` menerima teks sebagai parameter kedua, bawaannya Inggris
    - Nilai bawaan yang dikirim ke API ("Chat with us", "Support Assistant") tidak ikut bahasa aplikasi
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (640 kondisi: semua kolom dan sakelar, tombol cepat, semua jenis jawaban bot, kelima tab, dialog, error, loading, data kosong): data yang dikirim ke API identik, dan teksnya hanya berbeda di hal yang disebut di atas. Belum dites manual di browser.

---

## [1.203.0] - 2026-12-16

### Detail Versi 1.203.0

#### ✨ Settings › WhatsApp, SMS, Messenger, Instagram, Email, dan Integrasi dalam Bahasa Indonesia dan Inggris (M7k)

- **Deskripsi:**

  - **Latar belakang:** langkah M7k. Halaman kanal dan integrasi berbahasa Inggris di kedua mode, sedangkan kartu "Pengirim platform", teks pencarian tabel, dan nama bulan di log koneksi berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - WhatsApp, SMS, Messenger, Instagram, dan Email › Accounts: form hubungkan akun, petunjuk isian, daftar akun terhubung, ubah nama, hapus, aktifkan lagi, sakelar otomatisasi alur, dan notifikasi
    - Email › Servers: tabel, filter status, form Tambah dan Ubah, tes koneksi, log koneksi, hapus satuan dan massal, serta kartu "Pengirim platform"
    - Integrasi: tabel, form Tambah dan Ubah, tes koneksi, log koneksi, hapus, dan kartu "Segera Hadir"
    - Pilihan akun di WA Marketing: teks "No accounts available" yang terlewat di langkah M5
  - **Tidak diterjemahkan:** nilai yang dari dulu tampil apa adanya dari API, yaitu status integrasi ("Active", "Inactive", "Error"), nama akun, nomor, cabang, pesan hasil tes koneksi, dan pesan error. Istilah teknis (Page Access Token, SMTP, SSL/TLS, Region) juga tetap
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Kartu pengirim platform di Email › Servers, dari Indonesia ke Inggris, termasuk notifikasinya. Contoh: "Pengirim platform" → "Platform sender", "Jadikan default" → "Make default", "Berhenti memakai" → "Stop using"
    - Teks pencarian di tabel: "Cari nama, host, atau region" → "Search name, host, or region", "Cari nama integrasi" → "Search integration name"
    - Nama bulan di log koneksi: "16 Desember 2026" → "16 December 2026"
    - Tanggal akun ditambahkan memakai format Inggris. Contoh di browser berbahasa Indonesia: "16/12/2026" → "12/16/2026"
  - **Technical Notes:**
    - Grup baru `channelSettings`, `connectionTest`, `mailServers`, dan `integrations` di kamus. Kata umum memakai `ticketSettings.common`
    - `AccountList` dipakai bersama oleh semua kanal, jadi daftar akun di halaman Web Widget ikut diterjemahkan. Form Web Widget sendiri dikerjakan di langkah M7l
    - `PROVIDER_LABELS` diganti fungsi `providerLabel(provider, names)`, dan `placeholder` di `AccountSelect` sekarang wajib diisi (semua pemakainya sudah mengisi)
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint menunjukkan 4 error lama di dua file `ConnectionStatusModal.tsx` (hook dipanggil setelah `return`), sudah ada sebelum perubahan ini dan tidak diubah. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (495 kondisi: hubungkan, ubah, hapus, aktifkan lagi, filter, ekspor, tes koneksi, log, error, loading, data kosong): data yang dikirim ke API identik, dan teksnya hanya berbeda di hal yang disebut di atas. Belum dites manual di browser.

---

## [1.202.0] - 2026-12-16

### Detail Versi 1.202.0

#### ✨ Settings › Peran, Organisasi, dan Tagihan dalam Bahasa Indonesia dan Inggris (M7j)

- **Deskripsi:**

  - **Latar belakang:** langkah M7j. Ketiga halaman berbahasa Inggris di kedua mode, sedangkan teks pencarian di tabelnya (serta nama filter di Organisasi) berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Peran: tabel, form Tambah dan Ubah Peran, judul kelompok izin ("Conversations" → "Percakapan"), konfirmasi, dan notifikasi
    - Organisasi: daftar departemen, form tambah/ubah, hapus satuan dan massal, cetak PDF, serta halaman detail departemen dengan daftar anggotanya
    - Tagihan: paket aktif, kartu Free Trial dan Exclusive, notifikasi, dan pesan WhatsApp ke tim sales
    - Tanggal akhir periode di Tagihan mengikuti bahasa yang dipilih, bukan bahasa browser
  - **Tidak diterjemahkan:** nilai yang dari dulu tampil apa adanya dari API, yaitu nama izin ("Contacts", "Tasks Read My"), nama peran, nama departemen, cabang, dan jabatan, serta nama paket (Free Trial, Exclusive) dan pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks pencarian di tabel, dari Indonesia ke Inggris. Contoh: "Cari nama role" → "Search role name"
    - Filter di Organisasi: "Departemen" → "Department", "Cabang" → "Branch", "Semua cabang" → "All branches", "Posisi" → "Position"
    - Contoh isian cabang: "e.q Headquarters" → "e.g. Headquarters" (salah ketik)
    - Pesan WhatsApp untuk paket Exclusive, dari Indonesia ke Inggris
    - Tanggal di Tagihan memakai format Inggris. Contoh di browser berbahasa Indonesia: "31/12/2026" → "12/31/2026"
  - **Technical Notes:**
    - Grup baru `roles`, `organization`, dan `billing` di kamus. Kata umum (Ubah, Hapus, Batal, konfirmasi buang data) memakai grup `users`
    - Baris baru di kartu paket sekarang memakai `\n` di kamus dengan `whitespace-pre-line`, bukan `<br />`
    - Enam file tidak dipakai halaman mana pun dan tidak diubah: `AddPermissionsButton`, `AddPermissionsModal`, `EditPermissionsButton`, `DeleteRolesPermissionsButton`, `DepartmentsTableError`, `DepartmentsTableNotFound`
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (259 kondisi: tambah, ubah, hapus, error, loading, data kosong, keempat jenis paket): data yang dikirim ke API identik, dan teksnya hanya berbeda di hal yang disebut di atas. Belum dites manual di browser.

---

## [1.201.1] - 2026-12-16

### Detail Versi 1.201.1

#### 🐛 Header kolom rata kanan: ikon drag dan titik 3 kembali di sebelah kanan teks

- **Deskripsi:**

  - **Masalah:** di Quotation Approvals, ikon drag dan titik 3 pada header "Value" tampil di sebelah kiri teks, sedangkan di kolom lain di sebelah kanan.
  - **Penyebab:** library tabel (Material React Table) membalik seluruh isi header kalau kolomnya rata kanan.
  - **Perbaikan:** urutan header kolom rata kanan sekarang sama dengan kolom lain (teks, ikon urut, drag, titik 3), dan tetap merapat ke kanan di atas angkanya.
  - **Halaman yang ikut berubah:** semua tabel dengan kolom rata kanan, yaitu Quotations, Quotation Approvals, satuan dan varian produk, Discount Policies, dan Promotions. Isi baris dan fungsi tabel tidak berubah.
  - **Technical Notes:** satu aturan gaya di `muiTableHeadCellProps` (`components/ui/super-table/hooks/useTableConfig.tsx`), berlaku untuk sel header dengan kelas `MuiTableCell-alignRight`.
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** SuperTable asli dirender dengan kode lama dan baru di luar repo, lalu dibandingkan lewat gambar dari browser: kolom rata kanan dengan dan tanpa ikon urut, sebelum dan sesudah diurutkan, serta kolom rata kiri yang tidak berubah. Belum dites manual di aplikasi.

---

## [1.201.0] - 2026-12-16

### Detail Versi 1.201.0

#### ✨ Settings › Agen dan Pengguna dalam Bahasa Indonesia dan Inggris (M7i)

- **Deskripsi:**

  - **Latar belakang:** langkah M7i. Kedua halaman berbahasa Inggris di kedua mode, sedangkan nama data dan teks pencarian di tabelnya (serta filter jabatan di Pengguna) berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Agen: tab Daftar Agen, Grup, dan Keahlian, beserta dialog kelola agen, anggota grup, dan form tambah/ubah
    - Pengguna: kartu statistik, tabel, filter, form Tambah dan Ubah Pengguna, pemilih cabang, hapus satuan dan massal, kirim ulang undangan, serta cetak PDF
    - Angka di kartu statistik Pengguna mengikuti bahasa yang dipilih, bukan bahasa browser
  - **Tidak diterjemahkan:** nilai yang dari dulu tampil apa adanya dari API, yaitu status di tabel Pengguna ("Active"), peran anggota grup untuk yang hanya bisa melihat ("lead"), nama departemen, level, jabatan, cabang, dan nama peran, serta pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks pencarian di tabel, dari Indonesia ke Inggris. Contoh: "Cari nama grup" → "Search group name"
    - Filter di Pengguna: "Posisi" → "Position", "Semua posisi" → "All positions"
    - Angka di kartu statistik memakai format Inggris. Contoh di browser berbahasa Indonesia: "12.345" → "12,345"
  - **Technical Notes:**
    - Grup baru `ticketSettings.agents` dan `users` di kamus. Teks kapasitas di dialog kelola agen memakai `ticketSettings.routing.profile`
    - `DEPARTMENT_OPTIONS` di `userFormOptions.ts` menjadi `departmentOptions(placeholder)`, karena pilihan pertamanya berisi teks "Select department"
    - Lima file di `components/users` tidak dipakai halaman mana pun dan tidak diubah: `AddUserButton`, `ExportButton`, `TabelFilterUsers`, `UsersTableError`, `UsersTableNotFound`
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (306 kondisi: tambah, ubah, hapus, error, loading, data kosong, dengan dan tanpa hak akses): data yang dikirim ke API identik, dan teksnya hanya berbeda di hal yang disebut di atas. Belum dites manual di browser.

---

## [1.200.0] - 2026-12-16

### Detail Versi 1.200.0

#### ✨ Settings › Routing, Tanda Tangan Saya, Makro, Otomasi, Survei CSAT, Scorecard QA, dan Balasan Cepat dalam Bahasa Indonesia dan Inggris (M7h)

- **Deskripsi:**

  - **Latar belakang:** langkah M7h, lanjutan grup Bantuan di Settings. Ketujuh halaman berbahasa Inggris di kedua mode, sedangkan nama data dan teks pencarian di tabelnya berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Ketujuh halaman: penjelasan, form, tabel, validasi, konfirmasi hapus, dan notifikasi
    - Routing: profil routing pribadi, antrean, strategi pembagian, dan tombol "Bagikan sekarang"
    - Otomasi: pemicu, syarat, aksi, dan bagian tutup otomatis tiket
    - Makro: pilihan status dan prioritas memakai nama yang sama dengan di daftar tiket
    - Survei CSAT: tanggal jawaban mengikuti bahasa yang dipilih, bukan bahasa browser
  - **Tidak diterjemahkan:** nilai yang dari dulu tampil apa adanya dari API, yaitu pilihan nilai status dan prioritas di aturan Otomasi ("Solved", "High") dan kolom Channel di tabel CSAT, serta nama, isi balasan, key, kode seperti `{{customer_name}}`, dan pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks pencarian di tabel, dari Indonesia ke Inggris. Contoh: "Cari nama antrean" → "Search queue name"
    - Tanggal di tabel CSAT memakai format Inggris. Contoh di browser berbahasa Indonesia: "11/12/2026, 15.05.09" → "12/11/2026, 3:05:09 PM"
  - **Technical Notes:**
    - Grup baru di `ticketSettings`: `routing`, `signature`, `macros`, `automation`, `csat`, `qaScorecards`, dan `cannedReplies`
    - Status dan prioritas tiket dibaca dari `tickets`, prioritas percakapan dan nama tombol "Ambil berikutnya" dari `workspace`
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (288 kondisi: tambah, ubah, hapus, error, loading, data kosong, dengan dan tanpa hak akses): data yang dikirim ke API identik, dan teksnya hanya berbeda di nama data, teks pencarian tabel, dan format tanggal CSAT. Belum dites manual di browser.

---

## [1.199.0] - 2026-12-16

### Detail Versi 1.199.0

#### ✨ Settings › Kategori, Field Kustom, Formulir Tiket, Kebijakan SLA, SLA Percakapan, dan Jam Kerja dalam Bahasa Indonesia dan Inggris (M7g)

- **Deskripsi:**

  - **Latar belakang:** langkah M7g, paruh pertama grup Bantuan di Settings. Keenam halaman berbahasa Inggris di kedua mode, sedangkan nama data dan teks pencarian di tabelnya berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Keenam halaman: penjelasan, form, tabel, validasi, konfirmasi hapus, dan notifikasi
    - Field Kustom: penyusun syarat tampil ("Tampilkan field ini hanya jika…")
    - Jam Kerja: nama hari
    - Kebijakan SLA dan SLA Percakapan: target waktu "1h 30m" tampil "1 j 30 mnt" di mode Indonesia, sama dengan SLA di daftar tiket
  - **Tidak diterjemahkan:** nilai yang dari dulu tampil apa adanya dari API, yaitu kolom Tipe di tabel Field Kustom ("select"), kolom Prioritas di tabel Kebijakan SLA ("Urgent"), pilihan nilai di syarat tampil ("Open", "Question"), serta nama, key, zona waktu, dan pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):** hanya teks pencarian di tabel, dari Indonesia ke Inggris. Contoh: "Cari nama kategori" → "Search category name"
  - **Technical Notes:**
    - Grup baru `ticketSettings` di kamus. `ticketSettings.common` berisi kata yang dipakai semua halaman Bantuan. Prioritas dan nama field tiket dibaca dari `tickets`, prioritas percakapan dari `workspace`
    - `slaTargetTime` (baru) menggantikan dua salinan `formatMinutes` yang sama di kedua halaman SLA
    - `WEEKDAY_LABELS` dihapus dari `lib/types/TicketSettings.ts`, nama hari dibaca dari kamus
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1375 dari 1377 tes lulus (2 tes baru: target waktu SLA dalam kedua bahasa), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Versi lama dan baru dijalankan berdampingan di luar repo dalam mode Inggris (139 kondisi: tambah, ubah, hapus, error, data kosong, dengan dan tanpa hak akses): data yang dikirim ke API identik, dan teksnya hanya berbeda di nama data dan teks pencarian tabel. Belum dites manual di browser.

---

## [1.198.0] - 2026-12-16

### Detail Versi 1.198.0

#### ✨ Settings › Kebijakan Diskon, Promosi, dan Template Penawaran dalam Bahasa Indonesia dan Inggris (M7f)

- **Deskripsi:**

  - **Latar belakang:** langkah M7f, langkah terakhir untuk grup Penjualan di Settings. Ketiga halaman berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Kebijakan Diskon: kotak penjelasan, tabel, filter, form, validasi, konfirmasi arsip, dan notifikasi
    - Promosi: kotak penjelasan, tabel, filter, form, validasi, konfirmasi arsip, notifikasi, dan dialog Pratinjau promosi
    - Template Penawaran: kartu template, pratinjau, peringatan template default belum diatur, dan notifikasi
    - Masa berlaku promosi mengikuti bahasa: "4 Mei 2026 - selamanya" atau "May 4, 2026 - no end date". Sebelumnya nama bulan selalu Indonesia
  - **Tidak diterjemahkan:** nilai dari API, yaitu nama peran dan pengguna, label target kebijakan ("Perusahaan", "Peran: Manager"), kode dan nama promosi, alasan di pratinjau promosi ("not_stackable"), nama dan deskripsi template, dan pesan error. Isi PDF penawaran juga tetap. Rupiah dan persen tetap memakai format Indonesia
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Ketiga halaman berubah dari bahasa Indonesia ke bahasa Inggris, judulnya sama dengan menu: "Discount Policies", "Promotions", dan "Quotation Templates"
    - Cakupan kebijakan "Perusahaan", "Peran", "Pengguna" → "Company", "Role", "User"
    - Cakupan promosi "Semua produk", "Satu produk", "Satu kategori" → "All products", "One product", "One category"
    - "Tanpa batas", "Bisa digabung", "Tidak digabung", "Jadikan default" → "No limit", "Can be combined", "Not combined", "Make default"
  - **Mode Indonesia:**
    - "quotation" → "penawaran", disamakan dengan halaman lain
    - Menu dan judul halaman "Template Quotation" → "Template Penawaran", sama dengan menu "Penawaran" dan "Persetujuan Penawaran"
    - Petunjuk lokasi di Kebijakan Diskon: "Settings > Sales > Promosi" → "Pengaturan › Penjualan › Promosi", sama dengan nama menunya
  - **Technical Notes:**
    - Grup baru di `catalogSettings`: `discountPolicies`, `promotions`, `quotationTemplates`. `catalogSettings.common` bertambah `scope` dan `nextQuotations`
    - `promotion.ts`: label dan kalimat petunjuk pindah ke kamus, yang tersisa daftar nilainya (`PROMOTION_SCOPES`, `PROMOTION_DISCOUNT_TYPES`), batas, dan `promoChipLabel`
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1373 dari 1375 tes lulus (2 tes baru: label cakupan dan jenis potongan promosi, serta batas panjang kode dan nama), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint bersih. Versi lama dan baru dijalankan berdampingan di luar repo (119 kondisi: tambah, ubah, arsip, error, pratinjau promosi, dengan dan tanpa hak akses): data yang dikirim ke API identik, dan teks Indonesia hanya berbeda di istilah yang disamakan. Belum dites manual di browser.

---

## [1.197.0] - 2026-12-16

### Detail Versi 1.197.0

#### ✨ Settings › Daftar Harga dan Kurs Mata Uang dalam Bahasa Indonesia dan Inggris (M7e)

- **Deskripsi:**

  - **Latar belakang:** langkah M7e. Kedua halaman berbahasa Indonesia di kedua mode, sedangkan pesan gagal memuat dan teks tabel kosong di Daftar Harga berbahasa Inggris di kedua mode.
  - **Perubahan:**
    - Daftar Harga: penjelasan, tabel, filter, form, validasi, konfirmasi, dan notifikasi
    - Detail Daftar Harga: chip, tab Harga produk, tab Penetapan pelanggan, dialog ubah, dan dialog Ubah harga massal beserta pratinjaunya
    - Kurs Mata Uang: penjelasan arah kurs, tabel, form, validasi, dan konfirmasi hapus
    - Pencarian produk di Detail Produk › tab Isi paket ikut berganti bahasa, karena memakai komponen yang sama
    - Tanggal di kedua halaman dan di panel harga pada Detail Produk mengikuti bahasa: "4 Sep 2026" atau "Sep 4, 2026". Sebelumnya nama bulan selalu Indonesia
  - **Tidak diterjemahkan:** nilai dari API, yaitu nama, kode, SKU, satuan, nomor kontrak, sumber kurs, alasan produk dilewati di pratinjau, dan pesan error. Rupiah, mata uang lain, dan jumlah tier tetap memakai format Indonesia
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Kedua halaman dan Detail Daftar Harga berubah dari bahasa Indonesia ke bahasa Inggris, judulnya sama dengan menu: "Price Lists" dan "Exchange Rates"
    - Status harga "Aktif", "Terjadwal", "Ditutup", "Digantikan" → "Active", "Scheduled", "Closed", "Replaced"
    - Pembulatan "Tanpa pembulatan", "Rupiah terdekat", "Ratusan terdekat", "Ribuan terdekat" → "No rounding", "Nearest rupiah", "Nearest hundred", "Nearest thousand"
    - Kolom pencarian produk di Detail Produk › tab "Bundle items": "Cari nama atau SKU produk" → "Search product name or SKU"
    - Tanggal di panel harga pada Detail Produk: "1 Des 2026" → "Dec 1, 2026"
  - **Mode Indonesia:**
    - "quotation" → "penawaran", disamakan dengan halaman lain
    - Jenis target "Tipe Pelanggan" dan "Kanal Penjualan" → "Tipe pelanggan" dan "Kanal penjualan", sama dengan label field-nya
    - Jumlah baris di Ubah harga massal memakai pemisah ribuan: "1500" → "1.500"
  - **Technical Notes:**
    - Grup baru di `catalogSettings`: `priceLists`, `exchangeRates`, `productPicker`. Kata yang dipakai beberapa halaman (Prioritas, Bawaan, Jadikan bawaan, Berlaku dari, Hapus, dan lainnya) pindah ke `catalogSettings.common`, jadi Tipe Pelanggan dan Segmen Pelanggan ikut membacanya dari sana
    - `price-list.ts`: label pindah ke kamus, yang tersisa daftar nilainya (`PRICE_LIST_ROUNDINGS`, `ASSIGNMENT_TARGET_TYPES`)
    - `priceGrid.ts`: `formatDateShort` dan `formatValidityRange` menerima bahasa tanggal dan teksnya dari pemanggil. `priceWindowLabel` dan label bawaan berbahasa Indonesia dihapus, status harga dibaca dari `productDetail.prices.windows`
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1371 dari 1373 tes lulus (3 tes baru: tanggal dan masa berlaku dalam bahasa Inggris, serta label pembulatan), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint bersih. Versi lama dan baru dijalankan berdampingan di luar repo (187 kondisi: tambah, ubah, arsip, hapus, error, pratinjau massal, dan tiga mata uang perusahaan): data yang dikirim ke API identik, dan teks Indonesia hanya berbeda di istilah yang disamakan. Belum dites manual di browser.

---

## [1.196.0] - 2026-12-16

### Detail Versi 1.196.0

#### ✨ Settings › Tipe Pelanggan, Segmen Pelanggan, Kanal Penjualan, dan Wilayah dalam Bahasa Indonesia dan Inggris (M7d)

- **Deskripsi:**

  - **Latar belakang:** langkah M7d. Keempat halaman berbahasa Indonesia di kedua mode, sedangkan pesan gagal memuat dan teks tabel kosong berbahasa Inggris di kedua mode.
  - **Perubahan:**
    - Tipe Pelanggan, Segmen Pelanggan, Kanal Penjualan, dan Wilayah: penjelasan, tabel, filter, form, validasi, konfirmasi, dan notifikasi
    - Detail Segmen: penyusun syarat (field, operator, petunjuk), tab Cara kerja, dan dialog ubah
    - Wilayah: impor wilayah Indonesia dan pratinjau pencocokan dari data perusahaan
  - **Tidak diterjemahkan:** nilai dari API, yaitu nama, kode, dan jalur, nama akun omnichannel, status lead di syarat segmen ("New", "Contacted"), nama tag, label dan pilihan field kustom, serta pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Keempat halaman dan Detail Segmen berubah dari bahasa Indonesia ke bahasa Inggris, judulnya sama dengan menu: "Customer Types", "Customer Segments", "Sales Channels", "Regions"
    - Jenis kanal "Sales lapangan" dan "Langsung" → "Field sales" dan "Direct"
    - Tingkat wilayah "Negara", "Provinsi", "Kabupaten/Kota", "Kecamatan", "Wilayah khusus" → "Country", "Province", "Regency/City", "District", "Custom region"
  - **Mode Indonesia:**
    - "quotation" → "penawaran" dan "(custom)" → "(kustom)", disamakan dengan halaman lain
    - Petunjuk di Tipe Pelanggan menyebut kartu "Konteks Komersial", padahal nama kartunya "Data komersial". Sekarang disebut dengan nama yang benar
  - **Technical Notes:**
    - Grup baru di `catalogSettings`: `customerTypes`, `segments`, `channels`, `regions`. Error form yang sama (kode, nama, bilangan bulat) pindah ke `catalogSettings.errors`, dipakai juga oleh Kategori Produk
    - `commercial-context.ts`: label pindah ke kamus, yang tersisa daftar nilainya (`SALES_CHANNEL_TYPES`, `REGION_LEVELS`, `SEGMENT_FIELD_OPTIONS`). `COMMERCIAL_STATUS_LABELS` dan `COMMERCIAL_STATUS_OPTIONS` dihapus karena tidak dipakai
    - `describeCriteria` menerima teks dari kamus, bawaannya bahasa Inggris
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1368 dari 1370 tes lulus (1 tes baru, memastikan batas angka di pesan error sama dengan aturannya), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint bersih. Versi lama dan baru dijalankan berdampingan di luar repo (183 kondisi: tambah, ubah, arsip, error, impor wilayah, dan semua jenis syarat): data yang dikirim ke API identik, dan teks Indonesia hanya berbeda di istilah yang disamakan. Belum dites manual di browser.

---

## [1.195.0] - 2026-12-16

### Detail Versi 1.195.0

#### ✨ Settings › Satuan, Kategori Produk, Tag Kontak, Field Kustom, dan Asisten Penjualan dalam Bahasa Indonesia dan Inggris (M7c)

- **Deskripsi:**

  - **Latar belakang:** langkah M7c. Kelima halaman berbahasa Indonesia di kedua mode, sedangkan pesan gagal memuat dan teks tabel kosong berbahasa Inggris di kedua mode.
  - **Perubahan:**
    - Satuan, Kategori Produk, dan Tag Kontak: penjelasan, tabel, filter, form, validasi, konfirmasi, dan notifikasi
    - Field Kustom: sama seperti di atas, ditambah jenis data, tipe field, dan kondisi tampil
    - Asisten Penjualan: penjelasan, sakelar, status berjalan, dan catatan
  - **Tidak diterjemahkan:** nilai dari API, yaitu nama, kode, dan jalur, label dan key field, kode warna tag, nilai pilihan di kondisi tampil ("goods", "active"), dan pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Kelima halaman berubah dari bahasa Indonesia ke bahasa Inggris, judulnya sama dengan menu: "Units", "Product Categories", "Contact Tags", "Custom Fields", "Sales Assistant"
    - Tanggal "berjalan sejak" di Asisten Penjualan memakai format Inggris
  - **Mode Indonesia:** "quotation" → "penawaran" dan "custom field" → "field kustom", disamakan dengan halaman lain
  - **Technical Notes:**
    - Grup kamus baru: `catalogSettings` dan `salesAssistant`. `catalogSettings.common` berisi kata yang sama di semua tab (Simpan, Batal, Arsipkan, dan lain-lain) supaya bisa dipakai lagi di M7d–M7f
    - Error validasi disimpan sebagai kunci kamus, jadi pesannya ikut berganti saat bahasa diganti. Pesan dari API tampil apa adanya
    - `custom-field-entities.ts`: label pindah ke kamus, yang tersisa `CUSTOM_FIELD_ENTITY_TYPES` dan `FIELD_TYPES`
    - `validateTagDraft` mengembalikan kunci error, bukan kalimat
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1367 dari 1369 tes lulus (1 tes baru), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint bersih. Versi lama dan baru dijalankan berdampingan di luar repo (tambah, ubah, validasi, arsip, pulihkan, error API): data yang dikirim ke API sama, dan teks mode Indonesia hanya berbeda pada istilah di atas serta teks Inggris yang kini diterjemahkan. Tes manual belum.

---

## [1.194.0] - 2026-12-15

### Detail Versi 1.194.0

#### ✨ Settings › Setup Cepat dalam Bahasa Indonesia dan Inggris (M7b)

- **Deskripsi:**

  - **Latar belakang:** langkah M7b. Halaman Setup Cepat (`/settings/onboarding`) berbahasa Indonesia di kedua mode.
  - **Perubahan:**
    - Wizard Pasang Paket Industri: langkah, data perusahaan, nama modul, pratinjau, hasil pemasangan, dan notifikasi
    - Pemetaan tahapan penjualan: pilihan, alasan pilihan terkunci, error, hasil pipeline, dan rincian di pratinjau
    - Checklist Aktivasi, termasuk panel data artikel Basis Pengetahuan, dan Riwayat
  - **Tidak diterjemahkan:** nilai dari API, yaitu nama dan deskripsi blueprint, label dan satuan isian data, nama tahapan, catatan dan error per modul, serta nama dan aksi item checklist
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Seluruh halaman Setup Cepat berubah dari bahasa Indonesia ke bahasa Inggris, judulnya menjadi "Quick Setup" seperti di menu
    - Tanggal di Riwayat memakai format Inggris: "12/1/2026, 10:04:05 AM", sebelumnya "1/12/2026, 10.04.05"
    - Halaman Pipeline yang belum diatur: "…industry template in Setup Cepat" → "…industry template in Quick Setup"
  - **Mode Indonesia:** beberapa istilah disamakan dengan menu dan halaman lain: "Knowledge Base" → "Basis Pengetahuan", "Balasan siap pakai" → "Balasan cepat", "Jam operasional" → "Jam kerja", "Field khusus tiket" → "Field kustom tiket", "tahapan quotation" → "tahapan penawaran", "non-aktif" → "nonaktif", "board" → "papan"
  - **Technical Notes:**
    - Grup kamus baru: `quickSetup`
    - Aturan di `stageMappingRules.ts` dan `previewInstall.ts` menerima teks dari kamus, bawaannya bahasa Inggris. Cara memilih, memeriksa, dan mengirim tahapan tidak berubah
    - `MODULE_LABELS` pindah ke `quickSetup.modules`. Modul baru dari API tetap tampil dengan kuncinya
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1366 dari 1368 tes lulus (1 tes baru), 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint bersih. Teks mode Indonesia dibandingkan dengan versi lama lewat render di luar repo: pemetaan tahapan, pratinjau tahapan, Checklist Aktivasi, Riwayat, dan langkah pertama wizard, yang berbeda hanya istilah di atas. Tes manual belum.

---

## [1.193.0] - 2026-12-15

### Detail Versi 1.193.0

#### ✨ Settings › Perusahaan dan Tokoh Kunci dalam Bahasa Indonesia dan Inggris (M7a)

- **Deskripsi:**

  - **Latar belakang:** langkah M7a, bagian pertama Settings. Halaman Perusahaan masih bercampur: kartu pengaturan quotation berbahasa Indonesia, sisanya bahasa Inggris, di kedua mode.
  - **Perubahan:**
    - Halaman Perusahaan (`/settings/general/company`): kartu statistik, profil, struktur organisasi, tokoh kunci, sinyal terbaru, dokumen, dan pengaturan quotation, termasuk dialog, validasi, dan notifikasinya
    - Logo perusahaan: tombol, dialog potong gambar, dan pesan file yang ditolak
    - Tokoh Kunci: daftar, pencarian, status online, tombol salin, dan halaman profil orangnya
    - Kerangka semua halaman Settings: tombol menu dan pesan akses ditolak (juga dipakai Persetujuan Quotation)
    - Profil Saya (`/profile`), karena memakai kartu yang sama dengan profil Tokoh Kunci
  - **Tidak diterjemahkan:** nilai dari API, yaitu status perusahaan, tag industri, isi sinyal, nama dokumen, jabatan, level, departemen, dan pesan error
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Kartu "Pengaturan Quotation" seluruhnya menjadi bahasa Inggris: "Quotation Settings", "Default currency", "Default VAT rate (%)", "Prices include VAT", "Quotation terms & conditions", "Payment terms", beserta bantuan, validasi, dan notifikasinya
    - "Dokumen Perusahaan" → "Company Documents"
  - **Technical Notes:**
    - Grup kamus baru: `settingsShell`, `companyProfile`, `keyPeople`, dan `profile`
    - Error validasi logo, pengaturan quotation, dan potong gambar disimpan sebagai tanda, jadi pesannya ikut berganti saat bahasa diganti
    - `presenceBadge` mengembalikan `status`, bukan teks. `formatJoinedDate` menerima locale dan mengembalikan tanggalnya saja
    - `LocalizationProvider` di dalam `CompanyProfileClient` dihapus, karena menutupi bahasa kalender dari provider aplikasi
    - `CompanyAbout` juga dipakai Company 360 di Data Intelligence, jadi ikut berubah di sana
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1365 dari 1367 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Tes manual belum.

---

## [1.192.0] - 2026-12-15

### Detail Versi 1.192.0

#### ✨ Email Marketing › halaman buat dan ubah Kampanye dalam Bahasa Indonesia dan Inggris (M6d)

- **Deskripsi:**

  - **Latar belakang:** langkah M6d, bagian terakhir Email Marketing. Halaman penyusun kampanye masih bercampur: sebagian besar bahasa Inggris, sedangkan pengirim dan tab editor bahasa Indonesia, di kedua mode.
  - **Perubahan:**
    - Halaman Buat dan Ubah Kampanye: judul, breadcrumb, kolom, pesan validasi, info pengirim, draft yang dipulihkan, tombol, konfirmasi keluar, dan notifikasi
    - Pemilih penerima: sumber, pencarian, pilih semua, jumlah terpilih, dan teks kosong
    - Editor email: tab, label, dan Panduan Template Email Aman (contoh kode tetap sama)
    - Toolbar teks (tebal, miring, daftar, dan lain-lain). Toolbar ini juga dipakai penulis email di Omnichannel, jadi ikut berubah di sana
  - **Tidak diterjemahkan:** status kampanye dan pesan error dari API, nama dan alamat mail server, isi Visual Builder (editor pihak ketiga, Unlayer)
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - "Pengirim default perusahaan" → "Company default sender", beserta info di bawahnya
    - "Belum ada pengirim…" → "No sender yet…"
    - "Editor Sederhana" → "Simple Editor", "Visual Builder (Dengan AI)" → "Visual Builder (With AI)", "Isi Email" → "Email Content", tooltip "Panduan Template Email Aman" → "Email-Safe Template Guide"
    - "N subscriber(s) selected across all pages." → "1 subscriber…" atau "N subscribers…", dan "1 subscribers" → "1 subscriber" di kartu mailing list
  - **Technical Notes:**
    - Grup kamus baru: `emailComposer` dan `common.textEditor`
    - Error validasi di `CampaignComposer` disimpan sebagai kunci kamus, jadi pesannya ikut berganti saat bahasa diganti
    - `campaignEditBlockedReason` dan `campaignDeleteBlockedReason` dihapus dari `lib/constants/campaign-status.ts` karena tidak dipakai lagi
  - **Rilis:** aman, tidak butuh perubahan API.
- **🧪 Testing:** 1365 dari 1367 tes lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Teks Inggris panduan dibandingkan dengan versi lama: sama persis. Tes manual belum.

---

## [1.191.2] - 2026-12-15

### Detail Versi 1.191.2

#### ⚡ Semua tabel › Mengetik di kotak search tidak lagi berat

- **Deskripsi:**

  - **Latar belakang:** teks search disimpan sebagai state seluruh tabel, jadi setiap huruf menggambar ulang semua baris yang tampil. Jeda 500 ms yang sudah ada hanya menunda request ke server. Makin banyak baris termuat, makin berat mengetiknya. Perilaku lama, bukan dari pekerjaan bahasa.
  - **Perubahan:** teks yang sedang diketik sekarang disimpan di kotak search saja. Tabel menerimanya satu kali, setelah berhenti mengetik. Berlaku untuk semua tabel yang memakai `SuperTable` (67 berkas).
  - **Yang terlihat berubah:**
    - Huruf langsung muncul saat diketik, berapa pun jumlah barisnya
    - Tabel server: hasil tetap muncul setelah jeda 500 ms, sama seperti sebelumnya
    - Tabel client (20 berkas, misalnya tab Pengaturan Tiket, Agen, Integrasi, varian dan unit produk): hasil muncul setelah jeda 200 ms, sebelumnya di setiap huruf
    - Tombol X dan `Esc` langsung memuat semua baris tanpa menunggu jeda
    - Link dengan `?q=`: teks search dipakai segera, sebelumnya setelah 500 ms. Nomor halaman `?p=` tetap dipertahankan
    - Mengetik lalu menghapusnya lagi sebelum jeda habis tidak mengembalikan daftar ke atas
  - **Technical Notes:**
    - Logika jeda ada di `components/ui/super-table/components/searchDraft.ts`, dipakai `SearchField`
    - `useTableState`: `debouncedGlobalFilter` dihapus, tinggal `globalFilter`. `search` untuk pencarian oleh user (kembali ke halaman 1), `setGlobalFilter` untuk pemulihan dari URL
    - `features.globalFilterDebounce` tetap berlaku kalau diisi
  - **Pengukuran** (jsdom, React production, median per huruf): 25 baris 150 → 2 ms, 50 baris 255 → 2 ms, 250 baris 1.500 → 2 ms. Sel yang digambar ulang per huruf: 0.
  - **Rilis:** aman, tanpa perubahan teks atau API. Komponen bersama, jadi cek beberapa tabel dari modul berbeda sebelum ke staging.
- **🧪 Testing:** 8 tes baru di `searchDraft.test.ts`. Seluruhnya 1365 dari 1367 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error. Uji `SuperTable` asli di luar repo lulus: link `?p=3&q=`, Esc, X, tabel client, dan search setelah batch 2. Tes manual belum.

---

## [1.191.1] - 2026-12-15

### Detail Versi 1.191.1

#### 🐛 Email Marketing › Status kampanye di daftar langsung berubah tanpa F5

- **Deskripsi:**

  - **Latar belakang:** penyebabnya sama dengan 1.190.2 (Subscriber dan Mailing List). Tabel infinite scroll hanya mengganti satu batch kalau jumlah baris atau ID baris pertama/terakhirnya berubah. Hentikan pengiriman dan Kirim ulang hanya mengubah status, jadi chip tetap menampilkan status lama dan aksi Hapus tetap terkunci sampai F5. Dengan lebih dari satu batch termuat, kampanye yang dihapus bisa tetap tampil dan hasil duplikat tidak muncul. Ditemukan dari kode, bug lama.
  - **Perubahan:** di daftar Kampanye (`/email-marketing/campaigns`), setelah Hentikan pengiriman, Kirim ulang, Duplikat, dan Hapus (satu atau banyak), daftar dimuat ulang dari batch pertama.
  - **Yang terlihat berubah:** selama aksi berjalan, tabel tampil memuat sebentar. Kalau sebelumnya sudah di-scroll melewati batch pertama, daftar kembali ke atas. Sama dengan Subscriber, Mailing List, dan WA Marketing.
  - **Technical Notes:**
    - `CampaignsClient` memakai `useListRefresh` dan meneruskan `restartKey` lewat `CampaignsTable`
    - Mutation hook di `lib/hooks/useCampaigns.ts` memakai `markListsStale` untuk daftar, supaya tidak ada request ganda; `useUpdateCampaign` tetap me-refetch detail kampanyenya, karena halaman detail menampilkan status yang sama
    - Key query baru: `campaignsKey`
  - **Rilis:** aman, tanpa perubahan teks.
- **🧪 Testing:** 3 tes baru di `lib/hooks/emailMarketingListKeys.test.ts` (key daftar kampanye, mutation hanya menandai usang, update tetap me-refetch detail). Seluruhnya 1357 dari 1359 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Tes manual belum.

---

## [1.191.0] - 2026-12-15

### Detail Versi 1.191.0

#### ✨ Email Marketing › daftar dan statistik Kampanye dalam Bahasa Indonesia dan Inggris (M6c)

- **Deskripsi:**

  - **Latar belakang:** langkah M6c, lanjutan M6b (1.190.x) di branch yang sama (`feat/language-wa-marketing`). Daftar Kampanye, halaman kampanye, dan statistiknya masih bahasa Inggris di mode Indonesia, dengan beberapa teks bahasa Indonesia yang tertanam di kode (pencarian, filter status) sehingga tetap Indonesia di mode Inggris.
  - **Perubahan:**
    - **Daftar Kampanye (`/email-marketing/campaigns`):** judul, keterangan, breadcrumb, tombol Tambah Kampanye, kolom tabel, angka, persen Tingkat Dibuka, dan tanggal Dikirim ikut bahasa, pencarian, filter Status ("Semua status"), aksi baris (Hentikan pengiriman / Kirim ulang / Ubah / Duplikat / Hapus) beserta alasan saat tidak bisa diubah atau dihapus, aksi massal Duplikat (N) / Hapus (N), tampilan kosong dan hasil filter kosong, konfirmasi hapus satu dan banyak, semua notifikasi.
    - **Halaman kampanye (`/email-marketing/campaigns/[id]`):** breadcrumb, keterangan "Status · N penerima", tombol kembali, Kirim ulang / Ubah / Hapus, konfirmasi hapus, notifikasi, pesan gagal muat.
    - **Panel statistik** (di halaman kampanye dan di modal Lihat statistik dari halaman Mailing List): judul, muat ulang, Status / Tanggal Kirim / Total Target, peringatan sandbox, kartu angka (Terkirim, Dibuka, Diklik, Bounce, Tingkat Bounce, Tingkat Komplain, Dibuang, Ditandai Spam, Disimulasikan) dengan angka dan persen ikut bahasa, tooltip dan menu ekspor kartu, notifikasi ekspor, Pratinjau Pesan, tabel Status Subscriber (kolom, pencarian, pilihan filter status, tampilan kosong).
    - **Modal statistik kampanye:** tombol Kirim Ulang Kampanye / Tutup.
  - **Belum termasuk:** subjek dan isi kampanye, nama pembuat, pesan error dari server, alasan gagal (data); status kampanye (Draft, Sent, In Queue, ...) dan status kirim subscriber di chip adalah nilai dari API yang di kode lama tampil apa adanya, jadi tetap; isi dan nama berkas ekspor tetap bahasa Inggris; penyusun kampanye (`/new`, `/[id]/edit`) menyusul di M6d.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks bahasa Indonesia yang tertanam di kode menjadi bahasa Inggris: pencarian daftar "Cari nama kampanye atau subjek" menjadi "Search campaign name or subject", filter "Semua status" menjadi "All statuses", label entitas tabel "kampanye" menjadi "campaign"; di tabel Status Subscriber "Cari email penerima" menjadi "Search recipient email" dan "penerima" menjadi "recipient".
    - "campaign(s)" di notifikasi hapus banyak, gagal hapus, dilewati, dan judul konfirmasi hapus banyak menjadi bentuk tunggal atau jamak sesuai jumlah ("Delete 1 campaign?", "Delete 2 campaigns?"); "1 campaigns duplicated successfully." menjadi "1 campaign duplicated successfully.".
    - "1 recipients" di Total Target dan keterangan halaman kampanye menjadi "1 recipient".
    - Saat server tidak mengirim pesan error yang terbaca, notifikasi gagal duplikat / kirim ulang / hentikan dan pesan gagal muat daftar menjadi kalimat yang jelas ("Failed to duplicate campaign.") alih-alih "An error occurred".
  - **Technical Notes:**
    - Grup `emailCampaigns` (daftar, detail, stats, modal) di `lib/constants/i18n/en.ts` dan `id.ts`
    - `CampaignsTable` dan `CampaignDetailClient` memakai `canEditCampaign` / `canDeleteCampaign` + teks kamus, bukan `campaignEditBlockedReason` / `campaignDeleteBlockedReason` (yang pertama masih dipakai `EditCampaignClient`, menyusul di M6d)
    - Label filter status subscriber di panel statistik pindah ke kamus (`stats.statusOptions`); nilainya tetap nilai API
    - Nama sheet ekspor tetap `statusLabel(status)` (bahasa Inggris), seperti ekspor WA
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tsc dan lint bersih. Vitest: 1354 dari 1356 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. Tes manual belum.

---

## [1.190.2] - 2026-12-15

### Detail Versi 1.190.2

#### 🐛 Email Marketing › Data yang diubah langsung tampil tanpa F5 (Subscriber dan Mailing List)

- **Deskripsi:**

  - **Latar belakang:** setelah Ubah Subscriber lalu Simpan, tabel tetap menampilkan nama lama, dan modal yang dibuka lagi juga berisi data lama. Data baru muncul hanya setelah halaman di-reload (F5). BE sudah menyimpan dengan benar.
  - **Penyebab:** tabel memakai SuperTable mode infinite scroll. Mode ini menyimpan sendiri baris yang sudah dimuat per batch, dan hanya mengganti satu batch kalau jumlah barisnya atau ID baris pertama/terakhirnya berubah. Mengubah nama tidak mengubah ketiganya, jadi data baru dari API diabaikan. Dengan lebih dari satu batch termuat, baris yang dihapus atau dikeluarkan juga bisa tetap tampil, dan baris baru tidak muncul. Keterbatasan ini sudah tercatat di `useListRefresh`, dan obatnya sudah dipakai di semua tabel WA Marketing dan Kontak, tapi belum di Email Marketing. Bug lama, kemungkinan besar juga ada di PROD.
  - **Perubahan:**
    - **Subscriber (`/email-marketing/subscribers`):** setelah Tambah, Ubah, Hapus, Hapus semua, Duplikat, Simpan Sebagai, dan impor selesai, daftar dimuat ulang dari batch pertama.
    - **Daftar Mailing List (`/email-marketing/mailing-lists`):** sama, setelah Tambah, Ubah nama, dan Hapus.
    - **Halaman Mailing List (`/email-marketing/mailing-lists/[id]`), tab Subscriber:** sama, setelah Tambah Subscriber, Keluarkan (satu, banyak, semua), dan impor selesai. Jumlah subscriber di keterangan halaman ikut diperbarui.
  - **Yang terlihat berubah:** selama simpan atau hapus, tabel tampil memuat sebentar. Kalau sebelumnya sudah di-scroll melewati batch pertama, daftar kembali ke atas. Ini sama dengan perilaku tabel WA Marketing.
  - **Technical Notes:**
    - Halaman memakai `useListRefresh` (`refreshAfterSave` untuk modal, `run` + `refresh` untuk hapus/duplikat) dan meneruskan `restartKey` ke SuperTable
    - Mutation hook di `lib/hooks/useSubscribers.ts` dan `lib/hooks/useMailingLists.ts` sekarang `markListsStale` (tandai usang tanpa refetch), bukan `invalidateQueries`, supaya tidak ada request ganda
    - Key query baru: `subscribersKey`, `mailingListsKey`, `mailingListDetailKey`. Halaman memakai key yang sama persis untuk batch pertama
    - Query dan state tabel daftar Mailing List pindah dari `MailingListsTable` ke `MailingListsClient`, seperti halaman Subscriber; tabelnya sekarang hanya menampilkan data
    - Daftar kampanye (Email Marketing › Kampanye) belum disentuh; dicek di M6c
  - **Rilis:** aman, tanpa perubahan teks.
- **🧪 Testing:** tes baru `lib/hooks/emailMarketingListKeys.test.ts` (11 tes): key batch pertama sama dengan key query untuk ketiga daftar, dan semua mutation Subscriber / Mailing List hanya menandai usang tanpa refetch. Seluruhnya 1354 dari 1356 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Tes manual belum.

---

## [1.190.1] - 2026-12-15

### Detail Versi 1.190.1

#### 🔧 Email Marketing › Urutan hook di modal Subscriber dan Mailing List dirapikan

- **Deskripsi:**

  - **Latar belakang:** lint menandai 1 error dan 1 warning lama di modal Email Marketing. Di modal Ubah Subscriber dan Ubah Mailing List, `useState(showCloseConfirmation)` dipanggil sesudah `if (open && !data) return …`. React mewajibkan hook dipanggil dengan jumlah dan urutan yang sama di setiap render. Kalau modal sempat tampil tanpa data lalu datanya datang, jumlah hook berubah dan React bisa error ("Rendered more hooks than during the previous render"). Belum pernah terjadi karena modal selalu dibuka bersama datanya, tapi bisa terjadi kalau cara membukanya berubah.
  - **Perubahan:**
    - **Modal Ubah Subscriber dan Ubah Mailing List:** baris `useState(showCloseConfirmation)` dipindah ke atas, bersama `useState` lainnya, sebelum early return. Hanya urutan yang berubah.
    - **Modal Tambah Subscriber:** dependency `useEffect` pengosong form tetap `listOptions.length`, ditambah komentar `eslint-disable` beserta alasannya. `listOptions` dibuat ulang setiap render (`|| []`), jadi kalau dimasukkan ke dependency, form akan dikosongkan setiap render.
  - **Tidak ada perubahan tampilan atau perilaku.**
  - **Technical Notes:**
    - `components/email-marketing/subscribers/modals/EditSubscriberModal.tsx`
    - `components/email-marketing/mailing-lists/modals/EditMailingListModal.tsx`
    - `components/email-marketing/subscribers/modals/AddSubscriberModal.tsx`
  - **Rilis:** aman.
- **🧪 Testing:** lint ketiga file bersih (sebelumnya 1 error + 1 warning). tsc bersih. Vitest: 1343 dari 1345 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`.

---

## [1.190.0] - 2026-12-15

### Detail Versi 1.190.0

#### ✨ Email Marketing › Mailing List dalam Bahasa Indonesia dan Inggris (M6b)

- **Deskripsi:**

  - **Latar belakang:** langkah M6b modul Email Marketing, lanjutan M6a (1.189.0) di branch yang sama (`feat/language-wa-marketing`). Daftar dan halaman Mailing List masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Daftar Mailing List (`/email-marketing/mailing-lists`):** judul, keterangan, breadcrumb, tombol Tambah Mailing List, kolom tabel, jumlah dan tanggal ikut bahasa, pencarian, aksi baris (Ubah / Hapus), tampilan kosong, pesan gagal muat, konfirmasi hapus, notifikasi.
    - **Modal Tambah / Ubah Mailing List:** judul, label, placeholder, pesan wajib isi (ikut bahasa walau bahasa diganti saat pesan tampil), tombol, konfirmasi buang data, notifikasi.
    - **Halaman Mailing List (`/email-marketing/mailing-lists/[id]`):** keterangan "N subscriber di list ini.", breadcrumb, tombol kembali, Riwayat / Impor / Tambah Subscriber, tab Subscriber / Kampanye Terkirim, kolom kedua tabel (angka, persen Tingkat Dibuka, dan tanggal ikut bahasa), pencarian, tampilan kosong, aksi Pratinjau / Keluarkan dari list / Lihat statistik, aksi massal Keluarkan (N) / Keluarkan semua, ketiga konfirmasi keluarkan, notifikasi, halaman gagal muat.
  - **Belum termasuk:** nama mailing list, email dan data subscriber, subjek kampanye, pesan error dari server (data); nama berkas ekspor tetap "Mailing Lists", "<nama list></nama> Subscribers"; modal statistik kampanye (dari aksi Lihat statistik) menyusul di M6c.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Pencarian daftar "Cari nama mailing list" menjadi "Search mailing list name"; pencarian subscriber di halaman list "Cari email atau nama" menjadi "Search email or name".
    - "subscriber(s)" di keterangan halaman, notifikasi keluarkan banyak, dan konfirmasi keluarkan banyak menjadi bentuk tunggal atau jamak sesuai jumlah ("1 subscriber in this list.", "2 subscribers in this list.").
  - **Technical Notes:**
    - Grup `emailLists` (addForm, editForm, discard, detail) di `lib/constants/i18n/en.ts` dan `id.ts`
    - `detail-columns.tsx`: `subscriberColumns(labels?)` dan `campaignColumns(labels?, language?)` sekarang fungsi (default bahasa Inggris), dipanggil lewat `useMemo` di `MailingListDetailClient`
    - Kolom `MailingListsTable` pindah ke dalam komponen (`useMemo`)
    - Modal Tambah / Ubah Mailing List menyimpan pesan wajib isi sebagai kunci, bukan kalimat
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tes baru `detail-columns.test.ts` (4 tes: judul kolom Inggris dan Indonesia, format angka dan persen per bahasa, "—" saat belum ada yang terkirim); seluruhnya 1343 dari 1345 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint: 1 error lama di baris yang tidak diubah (`useState` sesudah early return di `EditMailingListModal`). Tes manual belum.

---

## [1.189.0] - 2026-12-14

### Detail Versi 1.189.0

#### ✨ Email Marketing › Ringkasan dan Subscriber dalam Bahasa Indonesia dan Inggris (M6a)

- **Deskripsi:**

  - **Latar belakang:** langkah M6a, awal modul Email Marketing (M6 dipecah: M6a Ringkasan + Subscriber, M6b Mailing List, M6c daftar dan statistik Kampanye, M6d penyusun Kampanye). Dikerjakan di branch yang sama dengan M5 (`feat/language-wa-marketing`). Halaman Email Marketing masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Ringkasan (`/email-marketing`):** judul, keterangan, breadcrumb, tombol Tambah Kampanye, 4 kartu angka (label, keterangan "Total N kampanye", "Sepanjang waktu: X dari N terkirim", "Belum ada data pengiriman"), angka dan persen ikut format bahasa, daftar Kampanye terbaru ("Dikirim <tanggal></tanggal>", "Belum dikirim", "N penerima", tanggal ikut bahasa), tampilan kosong dan pesan gagal muat.
    - **Subscriber (`/email-marketing/subscribers`):** judul, keterangan, breadcrumb, tombol Riwayat / Impor / Tambah Subscriber, menu ⋮ (Hapus semua subscriber), kolom tabel, pencarian, tampilan kosong, aksi baris dan aksi massal (Simpan Sebagai, Duplikat, Hapus), konfirmasi hapus dan hapus semua, semua notifikasi.
    - **Modal Tambah / Ubah Subscriber** (juga dibuka dari halaman Mailing List): judul, pilihan Manual / Impor dari Kontak, label, placeholder, pesan wajib isi (ikut bahasa walau bahasa diganti saat pesan tampil), Kolom Kustom, tombol, konfirmasi buang data, notifikasi.
    - **Popup pratinjau subscriber** (dari halaman Mailing List): label, tanggal ikut bahasa, chip Berlangganan / Tidak Berlangganan, Info Tambahan.
  - **Belum termasuk:** data subscriber, nama kolom kustom, nama mailing list, subjek kampanye, pesan error dari server (data); status kampanye di daftar Kampanye terbaru adalah nilai dari API yang di kode lama tampil apa adanya, jadi tetap; nama berkas ekspor tetap "Subscribers".
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Pencarian Subscriber "Cari email, nama, atau perusahaan" menjadi "Search email, name or company".
    - "subscriber(s)" di notifikasi hapus / duplikat / impor dan konfirmasi hapus menjadi bentuk tunggal atau jamak sesuai jumlah ("1 subscriber deleted successfully.", "2 subscribers deleted successfully.").
    - Ringkasan: "1 campaigns in total" menjadi "1 campaign in total", "1 recipients" menjadi "1 recipient".
  - **Technical Notes:**
    - Grup `emailOverview` dan `emailSubscribers` (form, preview) di `lib/constants/i18n/en.ts` dan `id.ts`
    - Modal Tambah / Ubah Subscriber menyimpan pesan wajib isi sebagai kunci (`{ key }`), bukan kalimat; pesan server tetap teks apa adanya
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tidak ada tes baru (tidak ada logika baru di luar komponen); seluruhnya 1339 dari 1341 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint: 1 error dan 1 warning lama di baris yang tidak diubah (`useState` sesudah early return di `EditSubscriberModal`, dependensi useEffect di `AddSubscriberModal`). Tes manual belum.

---

## [1.188.0] - 2026-12-14

### Detail Versi 1.188.0

#### ✨ WhatsApp Marketing › form Buat Template dalam Bahasa Indonesia dan Inggris (M5d)

- **Deskripsi:**

  - **Latar belakang:** langkah M5d, langkah terakhir modul WhatsApp Marketing, lanjutan M5a–M5c (1.185.0–1.187.0) di branch yang sama. Form Buat Template dan form Ubah di halaman detail Template masih campuran bahasa Inggris dan Indonesia di kedua mode.
  - **Perubahan:**
    - **Halaman Buat Template (`/whatsapp-marketing/template-broadcasting/create`):** judul, breadcrumb, tombol kembali, pilihan Akun WhatsApp, tombol Buat / Batal, semua notifikasi (nama wajib, akun wajib, berhasil, gagal).
    - **Kartu Informasi Umum:** judul, keterangan, label, placeholder, aturan nama template, pilihan bahasa ("Inggris" / "Indonesia").
    - **Kartu Jenis Konten:** judul dan tanda "Belum tersedia".
    - **Pengaturan Konten, untuk ke-12 jenis konten:** label, placeholder contoh pesan, tombol Tambah (Aksi, Item, Tombol, Kartu, Komponen, Halaman), "+ Tambah Variabel" dan tooltip-nya, contoh isi variabel, tipe tombol (URL / Nomor Telepon / Balasan Cepat; label tombol carousel tetap memakai kode tipe seperti sebelumnya), batas WhatsApp, semua catatan penjelasan (carousel, autentikasi, Flows, katalog), label aksesibilitas tombol naik / turun / hapus, Teks Cadangan.
    - **Unggah media:** tombol Unggah, pesan error (tipe tidak didukung, berkas terlalu besar, gagal unggah; ikut bahasa walau bahasa diganti saat pesan tampil), catatan batas ukuran.
    - **Pratinjau Pesan:** judul, "Nomor telepon Anda", "HARI INI", contoh isi pesan saat Body masih kosong, teks autentikasi ("123456 adalah kode verifikasi Anda", dst.), "Lihat katalog", "MEMBUKA DAFTAR / N LAYAR", "+N lainnya".
    - **Modal Tambahkan contoh untuk variabel:** judul, penjelasan, nama bagian (Isi pesan, Judul, URL, …), label, placeholder, tombol.
  - **Belum termasuk:** isi yang diketik pengguna (data); nama jenis konten (Text, Media, Card, Carousel, …), tipe komponen dan input Flows, "Flow ID", "Flow token", "Retailer ID", "Catalog ID (Meta)" (istilah Twilio/Meta); contoh variabel bawaan "Variable N" ikut tersimpan ke server, jadi tetap.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Semua teks yang tadinya bahasa Indonesia di form menjadi bahasa Inggris: catatan carousel, autentikasi, Flows, katalog; label "Kode berlaku (menit)", "Label tombol salin", "Card media (wajib)", "ID (dikirim balik saat ditekan/dipilih)", "Options (satu per baris: id|judul)"; placeholder contoh pesan Quick Reply, List Picker, Card, Carousel, WhatsApp Card, Flows, katalog; "Batas WhatsApp N tercapai"; "N dipilih — minimal 1"; "Dikembalikan di webhook…"; tombol "Unggah" dan pesan error unggah; catatan ukuran media; "Belum tersedia".
    - Pratinjau Pesan: contoh isi pesan, teks kode verifikasi, "Salin kode", "Mulai", "Lihat pilihan", "Lihat katalog", "MEMBUKA DAFTAR / N LAYAR", "+N lainnya" menjadi bahasa Inggris.
    - Quick Reply: judul baris "Reply Button 1" dan tombol "Add Reply Button" (dulu "Reply Button 1" / "Add Reply Button" dari memotong huruf "s", sekarang teks tetap; hasil sama).
    - Breadcrumb "Whatsapp Marketing › Template Broadcasting" menjadi "WhatsApp Marketing › Templates"; "Give your template unique name" menjadi "Give your template a unique name"; "Enter Sample data" menjadi "Enter sample data".
  - **Technical Notes:**
    - Grup `waTemplateForm` (page, general, contentType, samples, media, preview, form) di `lib/constants/i18n/en.ts` dan `id.ts`
    - `ActionsEditor` punya prop `itemLabel` (nama satu baris) menggantikan `label.replace(/s$/, '')`
    - `MediaUploadField` menyimpan jenis error, bukan kalimat; prop `label` default dari kamus
    - `AddVariableSamplesModal` menamai bagian dari kamus `samples.fields` (kunci field template), kunci lain tetap ditulis seperti sebelumnya
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tidak ada tes baru (tidak ada logika baru di luar komponen); seluruhnya 1339 dari 1341 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint: 2 warning lama di baris yang tidak diubah (dependensi useEffect di `AddVariableSamplesModal`, alt ikon `Image` di `ContentTypeSelector`). Tes manual belum.

---

## [1.187.0] - 2026-12-14

### Detail Versi 1.187.0

#### ✨ WhatsApp Marketing › daftar dan detail Template dalam Bahasa Indonesia dan Inggris (M5c)

- **Deskripsi:**

  - **Latar belakang:** langkah M5c modul WhatsApp Marketing, lanjutan M5a–M5b (1.185.0–1.186.0) di branch yang sama. Daftar Template dan halaman detail Template masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Daftar Template (`/whatsapp-marketing/template-broadcasting`):** judul, breadcrumb, pilihan Akun WhatsApp, kolom tabel, tanggal ikut bahasa, pencarian, label filter Status Persetujuan dan Bahasa (pilihan bahasa "Inggris" / "Indonesia"), tombol Buat Template, aksi massal dan alasan tombol Hapus dinonaktifkan (template sudah disetujui), menu ⋮, tampilan kosong, pesan gagal muat, konfirmasi hapus, semua notifikasi.
    - **Detail Template (`/whatsapp-marketing/template-broadcasting/[id]`):** judul (Detail / Ubah Template), breadcrumb, tombol kembali, kartu Informasi Umum (label, tombol Perbarui Status / Ubah, peringatan "WhatsApp menolak template ini", bahasa, tanggal), mode ubah: Kategori WhatsApp, tombol Simpan / Ajukan Persetujuan / Batal, semua notifikasi.
  - **Belum termasuk:** nama template, SID, isi pesan, alasan penolakan dari WhatsApp, pesan error dari server (data); status persetujuan (Approved, Rejected, …, juga pilihan filternya) dan kode bahasa di kolom daftar (`en` / `id`) adalah nilai dari API yang di kode lama tampil apa adanya, jadi tetap; kategori (Marketing / Utility / Authentication), jenis konten, dan nama kanal adalah istilah WhatsApp, tidak diterjemahkan; contoh variabel bawaan "Variable N" ikut tersimpan ke server, jadi tetap. Form isi template (bagian konten, pratinjau, modal contoh variabel) menyusul di M5d.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Pencarian "Cari nama template atau SID" menjadi "Search template name or SID".
    - Kolom pertama "Campaign Name" menjadi "Template Name" (isinya nama template).
    - Breadcrumb "Whatsapp Marketing" menjadi "WhatsApp Marketing"; "Broadcast Template" / "Template Broadcasting" di breadcrumb menjadi "Templates" (nama menu).
    - Bentuk jamak diperbaiki: "1 template(s) duplicated/deleted", "delete 1 selected template(s)?".
    - "Failed to duplicate/delete template(s)." menjadi "Failed to duplicate/delete the templates."
  - **Technical Notes:**
    - Grup `waTemplates` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `bulkDeleteBlockReason(rows, forms?, locale?)` di `templateDeletion.ts`: teks default bahasa Inggris; konstanta `APPROVED_DELETE_REASON` dihapus (tidak dipakai lagi)
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** 1 tes baru di `templateDeletion.test.ts` (alasan hapus massal dalam bahasa Indonesia); tes bahasa Inggris lama tidak berubah. Seluruhnya 1339 dari 1341 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint bersih. Tes manual belum.

---

## [1.186.0] - 2026-12-14

### Detail Versi 1.186.0

#### ✨ WhatsApp Marketing › Grup Broadcast dan Penerima dalam Bahasa Indonesia dan Inggris (M5b)

- **Deskripsi:**

  - **Latar belakang:** langkah M5b modul WhatsApp Marketing, lanjutan M5a (1.185.0) di branch yang sama. Halaman Grup Broadcast, detail grup, dan Penerima masih bahasa Inggris di mode Indonesia, dengan beberapa teks bahasa Indonesia di mode Inggris.
  - **Perubahan:**
    - **Grup Broadcast (`/whatsapp-marketing/group-broadcasting`):** judul, breadcrumb, tombol Tambah Grup, kolom tabel, tanggal dan angka ikut bahasa, pencarian, menu ⋮, aksi massal, tampilan kosong, konfirmasi hapus (satu / banyak), semua notifikasi.
      - **Modal Tambah / Ubah Grup:** judul, label, placeholder, pesan wajib diisi, tombol, konfirmasi buang isian/perubahan.
    - **Detail grup (`/whatsapp-marketing/group-broadcasting/[id]`):** breadcrumb, tombol kembali, chip "N Penerima", tab Penerima / Broadcast (kampanye) terkirim, kolom kedua tabel, tombol Riwayat Impor / Impor / Tambah Penerima, tampilan kosong, menu Lihat.
      - **Modal Statistik Kampanye:** judul, tooltip muat ulang, Status, Tanggal Kirim / "Belum dikirim", Total Target "N penerima", empat kartu, Detail Kampanye, Sumber Penerima, Variabel, Tutup.
    - **Penerima (`/whatsapp-marketing/recipients`):** judul, breadcrumb, kolom tabel, pencarian, tombol Riwayat Impor / Impor / Tambah Penerima (juga ikon di layar kecil), aksi massal (Simpan Sebagai, Duplikat, Hapus, Hapus Semua Data), menu ⋮, tampilan kosong, konfirmasi hapus dan hapus semua, semua notifikasi.
    - **Modal Tambah / Ubah Penerima** (juga dibuka dari detail grup dan statistik broadcast): judul, keterangan, pilihan Buat Manual / Impor dari Kontak, semua label dan placeholder, pilihan kontak, pilihan grup broadcast, pesan validasi (ikut bahasa walau bahasa diganti saat pesan tampil), tombol, notifikasi, konfirmasi buang.
  - **Belum termasuk:** nama grup, kampanye, penerima, ID akun/template, nama variabel, pesan error dari server (data); status kampanye dan sumber penerima adalah nilai dari API, tampil apa adanya. Modal Impor dan Riwayat Impor sudah diterjemahkan sebelumnya.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks yang tadinya bahasa Indonesia: pencarian ("Cari nama grup", "Cari nomor atau nama", "Cari nomor, nama, atau perusahaan"), dan pilihan "Buat Manual" / "Import dari Kontak" di modal Tambah Penerima menjadi "Create manually" / "Import from Contacts".
    - Tombol hapus massal Penerima "Deletes (N)" menjadi "Delete (N)"; breadcrumb "Whatsapp Marketing" menjadi "WhatsApp Marketing".
    - Bentuk jamak diperbaiki: "1 group(s)", "1 recipient(s)", "1 Recipients", "1 recipients".
    - Tabel kampanye di detail grup sekarang menyebut "campaign" (dulu memakai nama bawaan tabel).
  - **Technical Notes:**
    - Grup `waGroups` dan `waRecipients` di `lib/constants/i18n/en.ts` dan `id.ts`
    - Konfirmasi hapus grup menyimpan nama grup (bukan kalimat jadi) supaya teks ikut bahasa
    - `AddRecipientModal` dan modal grup menyimpan kunci error, bukan kalimat
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** tidak ada tes baru (tidak ada logika baru di luar komponen); seluruhnya 1338 dari 1340 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint: 1 warning lama (dependensi useEffect di `AddRecipientModal`). Tes manual belum.

---

## [1.185.0] - 2026-12-14

### Detail Versi 1.185.0

#### ✨ WhatsApp Marketing › Broadcast dalam Bahasa Indonesia dan Inggris (M5a)

- **Deskripsi:**

  - **Latar belakang:** langkah pertama modul WhatsApp Marketing (M5a dari M5a–M5d). Halaman Broadcast masih bahasa Inggris di mode Indonesia, dengan beberapa teks bahasa Indonesia di mode Inggris.
  - **Perubahan:**
    - **Daftar broadcast (`/whatsapp-marketing/broadcasting-wa`):** judul, breadcrumb, tombol Buat Broadcast, kolom tabel, chip status (Draf / Dalam antrean / Sedang dikirim / Terkirim / Gagal), label filter Status, kolom Statistik Pengiriman (huruf singkat + keterangan saat kursor diarahkan), tanggal ikut bahasa, pencarian, menu ⋮ (Lihat, Duplikat, Ubah, Hapus) dan alasan tombolnya nonaktif, tampilan kosong.
      - **Aksi massal:** tombol Duplikat (N) / Hapus (N), konfirmasi hapus banyak, notifikasi berhasil/gagal/dilewati dengan bentuk tunggal/jamak.
      - **Konfirmasi hapus satu broadcast** dan notifikasinya.
    - **Modal Buat / Ubah Broadcast:** judul, semua label dan placeholder, pilihan penerima (Kontak Satu per Satu / Grup Broadcast), "N penerima" di pilihan grup, isian variabel template, petunjuk placeholder dinamis, peringatan belum pilih template, semua pesan validasi, tombol, notifikasi.
    - **Modal Detail & Statistik:** judul, Muat Ulang Data, Dibuat, Status, empat kartu (Terkirim / Sampai / Dibaca / Gagal) dengan tooltip dan menu ekspor, notifikasi ekspor, Konfigurasi, Pratinjau Pesan, tabel Status Penerima (kolom, label filter, pencarian, tampilan kosong), tombol Tutup.
    - Helper `richText` (kalimat dengan bagian tebal/berwarna/kode) dipindah dari panel Flows ke `lib/utils/richText.tsx` agar bisa dipakai ulang.
  - **Belum termasuk:** nama broadcast, template, kontak, grup, pesan error dari server (data); nilai dari API yang di kode lama tampil apa adanya tetap apa adanya: pilihan filter status broadcast, status penerima (chip dan filter), sumber penerima, status persetujuan template. **Isi file ekspor** (nama file, nama sheet, judul kolom) tetap bahasa Inggris, sama seperti ekspor Email Marketing dan template impor.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Pencarian "Cari nama broadcast" / "Cari nomor penerima" menjadi "Search broadcast name" / "Search recipient number".
    - Chip status penerima yang kosong tadinya "unknown", sekarang "Unknown" (status lain tetap kode API apa adanya).
    - Bentuk jamak diperbaiki: "1 broadcasts duplicated", "1 broadcast(s) deleted", "Delete 1 broadcast(s)?", "(1 recipients)" menjadi bentuk tunggal/jamak yang benar.
  - **Technical Notes:**
    - Grup `waBroadcasts` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `StatCard` menerima `exportLabel`; `recipientExport.ts` tidak berubah
    - `broadcastStatusChip(status, labels)` dengan default bahasa Inggris (tes lama tidak berubah)
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** 1 tes baru (`broadcastStatusChip` dalam bahasa Indonesia), tes lama tetap lulus tanpa diubah; seluruhnya 1338 dari 1340 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih. Lint: 4 error + 4 warning lama di modal Buat/Ubah (`key` di `renderTags`, dependensi useEffect), tidak berasal dari perubahan ini. Tes manual belum.

---

## [1.184.0] - 2026-12-14

### Detail Versi 1.184.0

#### ✨ Support › Flows dan Flow Studio dalam Bahasa Indonesia dan Inggris (M4g)

- **Deskripsi:**

  - **Latar belakang:** langkah M4g, langkah terakhir modul Support, lanjutan M4d–M4f (1.181.0–1.183.0) di branch yang sama. Halaman Flows dan Flow Studio masih campuran: sebagian besar bahasa Inggris di mode Indonesia, sebagian bahasa Indonesia di mode Inggris.
  - **Perubahan:**
    - **Daftar alur (`/support/flows`):** judul, keterangan, breadcrumb, tombol Alur Baru, kolom tabel, nama channel dan pemicu, chip Terbit/Draf, tanggal ikut bahasa, pencarian, menu Hapus, tampilan kosong, pesan tanpa akses.
      - **Dialog Alur Baru:** semua label, placeholder, penjelasan channel, pilihan pemicu, kata kunci, tombol, notifikasi.
      - **Konfirmasi hapus** (terbit / draf).
    - **Kartu node di kanvas:** Pemicu, Kirim Pesan, Kondisi, Teruskan ke Agen, Jawaban KB, Menu, Aksi Tiket, Jeda, dan node tidak dikenal: judul, subjudul, isi, label cabang (Ya/Tidak, Ketemu/Tidak), durasi jeda.
    - **Label cabang di garis koneksi** ikut bahasa, juga untuk alur yang sudah tersimpan. Kunci opsi menu tetap apa adanya.
    - **Panel properti:** koneksi, info alur dan tips, pemicu, Kirim Pesan, Kondisi, Teruskan ke Agen, Jawaban KB, Menu, Aksi Tiket (prioritas memakai label Tiket), Jeda, node tidak dikenal, tombol Hapus node, isian kata kunci.
    - **Toolbar studio:** nama alur, chip status, "Ada perubahan belum disimpan", jumlah masalah, tombol Simpan draf / Perbarui alur aktif / Validasi / Simulasi / Analitik / Terbitkan / Batalkan terbit, semua notifikasi.
    - **Palet langkah**, daftar masalah validasi, panel **Simulasi** dan **Analitik**, tiga dialog konfirmasi (terbitkan, simpan sebelum simulasi, perbarui alur aktif).
    - Panel Simulasi dan Analitik sekarang menampilkan nama jenis node ("Kirim Pesan"), bukan kode API ("send_message").
  - **Belum termasuk:** nama alur, isi pesan, kata kunci, label opsi menu, pesan validasi dari server, status run dan hasil langkah (outcome) dari server (data).
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Teks yang tadinya bahasa Indonesia sekarang bahasa Inggris: label cabang di kartu dan garis koneksi ("Ya/Tidak/Ketemu" menjadi "Yes/No/Found/Not found"), pencarian "Cari nama flow", kartu Jawaban KB ("Publik", "Maks N artikel"), kartu Menu ("N opsi · …"), kartu Aksi Tiket ("Prioritas:", "Buat tiket …"), kartu dan panel Jeda, petunjuk Menu, Jawaban KB, Aksi Tiket dan koneksi menu di panel, placeholder contoh pesan/fallback/prompt/tag, seluruh panel Simulasi dan Analitik, dialog "Simpan perubahan sebelum simulasi?", dan kalimat "Perubahan langsung aktif untuk pelanggan" di notifikasi dan konfirmasi.
    - Pilihan Kondisi tidak berubah; kartu Kondisi tipe jam kerja sekarang berjudul "Within business hours" (dulu "Business hours").
    - "1 issues" menjadi "1 issue"; "Saved with 1 validation warning(s)." menjadi bentuk tunggal/jamak yang benar.
    - Simulasi dan Analitik menampilkan nama node, bukan kode API.
  - **Technical Notes:**
    - Grup `flows` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `flowGraph.ts`: `BRANCH_LABEL` dihapus; `branchLabel(branch, labels)` dan `edgeDisplayProps(branch, labels)` dengan default bahasa Inggris; FlowStudio menampilkan label garis lewat `displayEdges` sesuai bahasa
    - `FlowPropertiesPanel`: `TRIGGER_TYPE_OPTIONS` / `CHANNEL_LABELS` diganti `TRIGGER_TYPES` / `FLOW_CHANNELS` (nilai API saja); `richText` untuk nama cabang berwarna di dalam kalimat
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tidak ada tes baru (tidak ada logika baru di luar komponen); seluruhnya 1337 dari 1339 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.183.0] - 2026-12-14

### Detail Versi 1.183.0

#### ✨ Editor Artikel dan Galeri Template Basis Pengetahuan dalam Bahasa Indonesia dan Inggris (M4f)

- **Deskripsi:**

  - **Latar belakang:** langkah M4f modul Support, lanjutan M4d (1.181.0) dan M4e (1.182.0) di branch yang sama. Editor artikel dan Galeri Template masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Editor artikel (`/knowledge-base/articles/new` dan `/[id]`):** judul halaman, chip Hanya baca, statistik "N dilihat · N membantu", breadcrumb, tombol Riwayat / Terbitkan / Batalkan terbit / Arsipkan / Simpan draf / Simpan / Hapus, konfirmasi hapus, semua kolom (Judul, Isi, Ringkasan, Kategori, Section, Bahasa, Label, Publik), semua notifikasi.
      - **Buat dengan AI:** tombol, kotak saran (Buang / Pakai draf ini), pesan AI tidak tersedia.
      - **Editor Markdown:** tab Tulis / Pratinjau, "Mendukung Markdown", placeholder, pratinjau kosong.
      - **URL halaman:** label, penjelasan, placeholder, pesan URL sudah dipakai, pesan validasi (URL kosong, bukan URL lengkap, terlalu panjang, duplikat, maksimal 20).
      - **Tanya-jawab:** label, penjelasan, Pertanyaan/Jawaban N, tombol naik/turun/hapus, placeholder, pesan belum lengkap, tombol buat pertanyaan/jawaban dengan AI, konfirmasi ganti jawaban, notifikasi.
      - **Laporan (flag):** judul, "N terbuka", Laporkan masalah, Kirim, Selesaikan, notifikasi, tanggal ikut bahasa.
      - **Riwayat versi:** judul, "Versi N", "oleh …", tanggal ikut bahasa, pesan kosong/gagal.
    - **Galeri Template (`/knowledge-base/templates`):** judul, keterangan, kartu paket (jumlah kat/sec/art, Pasang), pesan memuat/gagal/kosong.
      - **Pratinjau paket:** versi, jumlah kategori/section/artikel, Variabel, Struktur, tombol.
      - **Wizard pasang:** langkah Bahasa / Variabel / Opsi / Tinjau, pilihan Draf (Disarankan) / Terbit, pengaturan publik paket, ringkasan tinjau, peringatan variabel kosong, layar hasil (Dibuat / Dilewati, placeholder belum terisi), tombol, notifikasi.
    - Dialog "Artikel belum bisa diterbitkan" dari editor sekarang menyebut tombol Simpan / Terbitkan sesuai bahasa.
  - **Belum termasuk:** isi artikel, nama paket, deskripsi, industri, label variabel (data). Nama bahasa di Galeri Template tetap ditulis dalam bahasanya sendiri ("Bahasa Indonesia", "English").
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Hasil pasang template: "Pack ini sudah terpasang" menjadi "This pack is already installed", dan "Placeholder berikut masih mentah di artikel — isi variabel atau edit manual:" menjadi "These placeholders are still raw in the articles — fill the variables or edit them by hand:".
    - Bentuk jamak di pratinjau paket: "1 categories" / "1 sections" / "1 articles" menjadi bentuk tunggal; "1 variables left blank" menjadi "1 variable left blank".
  - **Technical Notes:**
    - Grup `knowledgeEditor` dan `kbTemplates` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `lib/utils/pageDetection.ts`: `pageUrlError(value, current, text)` dengan default bahasa Inggris
    - `KbTemplateGallery`: `STEP_LABELS` dihapus (kamus); `CountBadge` menerima teks jadi
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** 1 tes baru (`pageUrlError` dalam bahasa Indonesia), tes lama tetap lulus tanpa diubah; seluruhnya 1337 dari 1339 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.182.0] - 2026-12-14

### Detail Versi 1.182.0

#### ✨ Basis Pengetahuan (daftar, kategori, placeholder, pencarian) dalam Bahasa Indonesia dan Inggris (M4e)

- **Deskripsi:**

  - **Latar belakang:** langkah M4e modul Support, lanjutan M4d (1.181.0) di branch yang sama. Daftar Basis Pengetahuan dan halaman pendukungnya masih campuran: sebagian bahasa Inggris di mode Indonesia, sebagian bahasa Indonesia di mode Inggris.
  - **Perubahan:**
    - **Daftar artikel (`/knowledge-base`):** judul, keterangan, tombol Galeri Template / Kategori / Artikel baru, tab status, pilihan section, kolom tabel, tanggal ikut bahasa, pencarian, menu ⋮ (Ubah, Isi placeholder), tampilan kosong.
      - **Ubah status massal:** jumlah dipilih, tombol Terbitkan / Jadikan draf / Arsipkan / Batal pilih dan tooltip-nya, konfirmasi Arsipkan dan Terbitkan semua draf, banner hasil ("3 artikel diterbitkan", dilewati, gagal), pesan error.
      - **Banner isian kosong** dan tombol "Lengkapi isian (N)".
      - **Chip status** (Draf / Terbit / Diarsipkan) dan tag "Siap diterbitkan" / "N placeholder tersisa"; chip yang sama dipakai di editor dan Galeri Template.
    - **Kategori & section (`/knowledge-base/categories`):** judul, pilih/hapus banyak kategori, isi konfirmasi hapus (jumlah section/artikel yang ikut terhapus), jumlah section/artikel per kategori, tooltip tombol, dialog kategori dan section, semua notifikasi.
    - **Lengkapi placeholder (`/knowledge-base/placeholders`):** judul, izin, tab Per placeholder / Per artikel, daftar per artikel.
    - **Form isi placeholder** (juga dipakai di Bot Playground › Content Gaps dan akhir Setup Cepat): tombol Terapkan, ringkasan "12 variabel di 5 artikel", placeholder kolom, notifikasi.
    - **Dialog "Isi placeholder — judul"** dari daftar artikel dan **dialog "Artikel belum bisa diterbitkan"**.
    - **Tombol cari Basis Pengetahuan** di kotak balasan tiket dan Workspace: tooltip, placeholder, petunjuk, hasil kosong.
    - Halaman tanpa akses dan "Memuat…" untuk semua halaman Basis Pengetahuan.
  - **Belum termasuk:** editor artikel, FAQ, flag, riwayat versi, Galeri Template (M4f); teks pengantar yang dikirim Bot Playground dan Setup Cepat ke form isi placeholder (ikut modulnya nanti). Judul artikel, nama kategori/section dan nama placeholder adalah data.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):** semua teks yang dulu bahasa Indonesia di mode Inggris sekarang bahasa Inggris:
    - Daftar artikel: bar ubah status massal ("Terbitkan", "Jadikan draft", "Arsipkan", "Batal pilih", "Terbitkan semua draft" dan konfirmasinya), banner hasil dan error, banner "artikel masih berisi isian kosong", "Lengkapi isian", menu "Isi placeholder", entitas tabel "artikel" → "articles", pencarian "Cari judul atau isi artikel" → "Search article title or content".
    - Kategori: pilih/hapus banyak, konfirmasi hapus, notifikasi "Kategori dihapus" dan hapus massal.
    - Form isi placeholder: notifikasi "N nilai diterapkan…", placeholder kolom "contoh: …" / "isi nilai sebenarnya…".
    - Dialog "Isi placeholder — …" dan "Artikel belum bisa diterbitkan" seluruhnya.
    - Bentuk jamak: "1 placeholders left" / "1 articles" kini "1 placeholder left" / "1 article".
  - **Technical Notes:**
    - Grup `knowledge` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `KbStatusBadge.tsx` kini `"use client"` (memakai `useT`); label status di kamus
    - `KnowledgeArticleListClient`: `STATUS_VERB` dihapus (kamus `bulk.changed`); `BulkAction` dapat `disabledHint`; dependensi `columns` dilengkapi (`canFill`)
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tidak ada tes baru (perubahan hanya teks di komponen); seluruhnya 1336 dari 1338 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.181.0] - 2026-12-14

### Detail Versi 1.181.0

#### ✨ Semua Pekerjaan, Analitik Bantuan dan Review QA dalam Bahasa Indonesia dan Inggris (M4d)

- **Deskripsi:**

  - **Latar belakang:** langkah M4d modul Support. Halaman Semua Pekerjaan (`/support/all`), Analitik (`/support/analytics`) dan Review QA (`/support/qa`) masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Semua Pekerjaan:** judul, keterangan, tab Semua / Tiket / Percakapan, pencarian, pilihan status (Terbuka, Menunggu, Dikerjakan, Ditahan, Ditunda, Selesai, Ditutup, Diarsipkan), "Ditugaskan ke saya", baris (chip Tiket / nama kanal, "(tanpa subjek)", Penanggung jawab, Belum ditugaskan, status, prioritas, waktu "5 mnt"), tampilan kosong dan gagal, "12 item · Halaman 1 dari 2", Sebelumnya / Berikutnya. Filter tetap mengirim nilai API yang sama.
    - **Analitik:** judul, tab Tiket / Percakapan / Agen / CSAT, rentang 7 / 30 / 90 hari, pesan tanpa akses, "Tidak ada data untuk periode ini".
      - **Tab Tiket** (juga halaman lama `/support/tickets/dashboard`): cakupan Tim Saya / Semua Cabang / Tiket Saya, kartu statistik, judul grafik, nama prioritas di grafik Volume per Prioritas, Respons Pertama / Penyelesaian.
      - **Tab Percakapan:** kartu statistik, grafik tren dan volume per kanal (nama kanal ikut bahasa), SLA Percakapan, kartu jawaban bot (Disarankan / Selesai oleh bot / Dialihkan ke agen, jumlah interaksi bot).
      - **Tab Agen:** judul tabel, semua kolom, durasi "3 j 24 mnt", tampilan kosong.
      - **Tab CSAT:** kartu statistik, judul grafik, nama seri.
    - **Review QA:** judul, keterangan, tanpa akses, tombol Review baru, tab Ringkasan / Review, tabel ringkasan, daftar review (filter agen dan subjek, status Draf / Terbit, jenis subjek, "Agen: … · Reviewer: …", tanggal ikut bahasa, halaman), dialog **Review QA Baru** (juga dibuka dari detail tiket dan Workspace) dan dialog detail review, semua notifikasi.
  - **Belum termasuk:** tanggal di sumbu grafik, nama kategori, catatan SLA dari API, nama scorecard dan kriteria (data dari API / Pengaturan).
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):**
    - Kartu Answer Bot Deflections di tab Percakapan: "Selesai tanpa agen" menjadi "Resolved without an agent", dan "80 dari 100 chat" menjadi "80 of 100 chats" (sebelumnya bahasa Indonesia di mode Inggris).
    - Tooltip grafik tab Tiket: "count" menjadi "Tickets", "avg_resolution_minutes" menjadi "Avg minutes".
    - All Work: chip status tiket "On Hold" menjadi "On-hold" (sama dengan pilihan filternya). Chip status lain tetap sama.
  - **Technical Notes:**
    - Grup `supportAnalytics`, `allWork` dan `qa` di `lib/constants/i18n/en.ts` dan `id.ts`; kunci `allWork.statuses`/`priorities` adalah nilai API huruf kecil, `supportAnalytics.agents.columns` adalah field API
    - `analytics/shared.tsx`: `formatMinutes(value, units)` dengan default bahasa Inggris
    - `lib/utils/deflectionReport.ts`: `resolvedWithoutAgentView(summary, caption)` dengan default bahasa Inggris
    - `qaShared.tsx`: `SUBJECT_TYPE_LABEL` dihapus (label di kamus); pengecekan skor yang sama di dua dialog dipindah ke satu fungsi `collectQaScores`
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** tes `deflectionReport` disesuaikan ke teks Inggris dan ditambah 1 tes bahasa Indonesia; seluruhnya 1336 dari 1338 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.180.0] - 2026-12-14

### Detail Versi 1.180.0

#### ✨ Workspace dan AI Copilot dalam Bahasa Indonesia dan Inggris (M4c)

- **Deskripsi:**

  - **Latar belakang:** langkah M4c modul Support. Workspace agen (`/support/workspace`) dan drawer AI Copilot masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Rail kiri:** judul, status agen (Online / Sedang pergi / Offline), grup dan nama tampilan (Ditugaskan ke saya, Live & belum ditugaskan, Semua terbuka, Selesai, Ditunda), Tampilan tersimpan (kosong, hapus + konfirmasi, notifikasi), "Simpan tampilan ini", Ambil pekerjaan (Ambil berikutnya, Antrean kosong, Atur routing).
    - **Dialog Simpan tampilan:** judul, keterangan, nama, chip filter (status/prioritas/kanal kini memakai label, bukan nilai mentah), bagikan ke tim, tombol, notifikasi.
    - **Antrean:** judul tampilan, jumlah percakapan, pencarian, chip filter Status / Prioritas / Kanal dan pilihannya, baris (status, prioritas, kanal, waktu "5 mnt" / "2 hr", chip SLA "RP 05:23" dan tooltip-nya), tampilan kosong dan gagal.
    - **Thread:** tampilan kosong, Tunda (pilihan 1 jam / 3 jam / Besok / Minggu depan / tanggal lain), Alihkan (dialog lengkap), Selesaikan, menu status (Buka lagi / Tutup / Arsipkan), tombol panel detail, notifikasi.
    - **Kotak balasan:** tab Balas / Catatan internal, placeholder, tooltip lampiran/emoji/balasan cepat, daftar balasan cepat, "Draf tersimpan", "untuk kirim", tombol kirim.
    - **Panel detail kanan:** Pelanggan (Nama, Kanal, Telepon/Pengunjung/ID, Email, Lihat profil lengkap), Percakapan (status + tombol, Prioritas, Ditugaskan ke, Tag, Review QA), Organisasi (statistik, percakapan lain), SLA (Respons pertama, Penyelesaian, tanggal ikut bahasa), Catatan internal.
    - **AI Copilot** (dipakai juga di balasan tiket dan Omnichannel): judul, tab Ringkas / Saran balasan / Tulis ulang, nada, petunjuk, tombol, pesan AI tidak tersedia, "Berdasarkan", "Sisipkan ke draf".
  - **Belum termasuk:** isi pesan, "sedang mengetik", "juga sedang melihat" dan penahan balasan widget (komponen Omnichannel), pencarian Basis Pengetahuan (M4e), dialog Review QA (M4d).
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):** hanya chip filter di dialog Save current view: "Status: open" menjadi "Status: Open", "Channel: web_widget" menjadi "Channel: Web widget". Teks Inggris lainnya tidak berubah.
  - **Technical Notes:**
    - Grup `workspace` dan `copilot` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `workspaceHelpers.ts`: `formatRelativeTime(iso, text, locale)` dan `getSlaTargetState(…, text)` dengan default bahasa Inggris (halaman Contact dan Semua Pekerjaan tetap sama); `STATUS_META`/`PRIORITY_META`/`CHANNEL_META` tetap menyimpan label Inggris untuk halaman Contact
    - `workspaceViews.ts`: `label` dihapus, `group` jadi kode (`myWork`/`teamQueues`); label di kamus
    - Peringatan lint `items` di `WorkspaceClient` sudah ada sebelumnya, tidak diubah
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** tes lama tetap lulus tanpa diubah; 4 tes baru (`formatRelativeTime` dan `getSlaTargetState` dalam bahasa Inggris dan Indonesia); seluruhnya 1335 dari 1337 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah baru. Tes manual belum.

---

## [1.179.0] - 2026-12-14

### Detail Versi 1.179.0

#### ✨ Halaman Detail Tiket dalam Bahasa Indonesia dan Inggris (M4b)

- **Deskripsi:**

  - **Latar belakang:** langkah M4b, lanjutan M4a (1.178.0) di branch yang sama. Halaman detail tiket (`/support/tickets/[id]`) masih bahasa Inggris di mode Indonesia.
  - **Perubahan:**
    - **Kepala halaman:** breadcrumb, tombol kembali, pemberitahuan "sudah digabungkan ke tiket lain", tombol Review QA / Tautkan / Gabungkan / Ubah / Hapus, pilihan "Terapkan Makro...", "… juga sedang melihat", konfirmasi hapus.
    - **Tab:** Ringkasan, Aktivitas, Percakapan.
    - **Ringkasan:** kartu Deskripsi, Pelanggan, Agen, Dibuat Oleh, Terakhir Diperbarui (format tanggal ikut bahasa), Field Tambahan, Lampiran (unggah, batas ukuran, hapus), Pengikut & CC, Percakapan Samping, Tiket Terkait (jenis hubungan: Terkait dengan, Duplikat dari, Menghambat, …).
    - **Aktivitas:** tombol "Balas lewat WhatsApp/Email/…" / "Balasan Publik", "Catatan Internal", keterangan kanal, placeholder, Tanda tangan, "Draf tersimpan", Kirim, daftar komentar (waktu "3 jam yang lalu", Catatan internal, Gagal terkirim, Ubah/Hapus komentar).
    - **Percakapan:** pesan "tidak dibuat dari percakapan" dan gagal memuat.
    - **Modal Tautkan Tiket Terkait** dan **Gabungkan Tiket Duplikat**, termasuk pencarian tiket dan notifikasinya.
    - Semua notifikasi berhasil/gagal di halaman ini.
  - **Belum termasuk:** dialog Review QA (M4d), pencarian Basis Pengetahuan (M4e) dan Copilot (M4c) di kotak balasan; isi pesan di tab Percakapan memakai komponen Omnichannel (nanti).
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris):** hanya bentuk jamak: "Attachment(s) uploaded" menjadi "Attachment uploaded" / "Attachments uploaded", dan tombol "Upload 2 file(s)" menjadi "Upload 2 files". Teks Inggris lainnya tidak berubah.
  - **Technical Notes:**
    - Grup `ticketDetail` di `lib/constants/i18n/en.ts` dan `id.ts`; kunci `links.types`, `thread.channels`, `thread.sentChannels` adalah nilai API
    - `lib/types/Ticket.ts`: `TICKET_LINK_TYPE_LABELS` dan `TICKET_LINK_TYPE_OPTIONS` diganti `TICKET_LINK_TYPES` (urutan pilihan); labelnya pindah ke kamus
    - `TicketCommentThread`: rantai ternary kanal diganti peta kamus (kanal yang tidak dikenal tetap "Public Reply" dan keterangan "email", seperti sebelumnya)
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** tes lama tetap lulus tanpa diubah; seluruhnya 1331 dari 1333 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.178.0] - 2026-12-14

### Detail Versi 1.178.0

#### ✨ Daftar dan Form Tiket dalam Bahasa Indonesia dan Inggris (M4a)

- **Deskripsi:**

  - **Latar belakang:** langkah M4a, awal modul Support (M4). Halaman Tickets masih bahasa Inggris di mode Indonesia, sementara sebagian filter, pencarian dan notifikasinya justru berbahasa Indonesia di mode Inggris.
  - **Perubahan:**
    - **Daftar Tickets (`/support/tickets`):** judul dan breadcrumb, tombol Tambah Tiket / Cetak PDF, kolom, "Belum ditugaskan", waktu Diperbarui ("3 jam yang lalu"), aksi baris Ubah/Hapus, tampilan kosong, pencarian, filter (Status, Prioritas, Tipe, Agen, "Semua agen"), bar aksi massal (Tugaskan, Ubah status, Hapus (n)), konfirmasi hapus, semua notifikasi, judul dan kolom hasil Cetak PDF.
    - **Chip tiket:** status (Terbuka, Menunggu, Ditahan, Dikerjakan, Terselesaikan, Ditutup), prioritas (Mendesak, Tinggi, Sedang, Rendah), tipe (Pertanyaan, Insiden, Masalah, Tugas). Chip yang sama dipakai di halaman detail tiket, jadi di sana ikut berubah.
    - **Chip SLA:** "Respons Pertama: sisa 2 j 5 mnt", "Penyelesaian: Terlambat 1 hr 3 j", "SLA Terpenuhi", "Lewat batas".
    - **Form Tambah/Ubah Tiket:** judul, keterangan, label, placeholder, pesan wajib diisi, pilihan status/prioritas/tipe, kategori, tag, formulir, "Field yang disarankan", tombol, konfirmasi buang data, notifikasi.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** di daftar Tickets, placeholder pencarian "Cari ID, subjek, atau pelanggan" menjadi "Search ID, subject or customer", nama filter "Prioritas/Tipe/Agen/Semua agen" menjadi "Priority/Type/Agent/All agents", nama baris "tiket" menjadi "tickets", dan notifikasi gagal massal ("Gagal menghapus tiket", dll.) menjadi bahasa Inggris. Notifikasi berhasil massal kini tanpa "(s)": "1 ticket deleted successfully" / "3 tickets deleted successfully".
  - **Technical Notes:**
    - Grup `tickets` di `lib/constants/i18n/en.ts` dan `id.ts`; kunci `statuses`, `priorities`, `types` adalah nilai API (filter dan data ke API tetap memakai nilai itu)
    - Helper baru `valueLabel(labels, value)` di `lib/utils/language.ts`: label nilai API, kembali ke nilai aslinya kalau belum ada di kamus
    - `lib/hooks/useCountdown.ts`: parameter `text` (default bahasa Inggris, hasil sama seperti sebelumnya); `formatDuration` diekspor dengan parameter satuan
    - `TicketTable`: dependensi `agentOptions` yang tidak perlu di `useMemo` kolom dihapus (peringatan lint lama hilang); `TicketStatusBadge`: variabel `variant` yang tidak dipakai dihapus
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** tes lama tetap lulus tanpa diubah; tes baru `valueLabel` dan `formatDuration` (satuan Inggris dan Indonesia); seluruhnya 1331 dari 1333 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.177.0] - 2026-12-11

### Detail Versi 1.177.0

#### ✨ Riwayat Impor, Progress Impor dan Save As dalam Bahasa Indonesia dan Inggris (L2c-b)

- **Deskripsi:**

  - **Latar belakang:** langkah L2c-b, lanjutan L2c-a (1.176.0). Riwayat Impor, kartu progress di kanan bawah, dialog duplikat saat impor berhenti, dan modal Save As masih bahasa Inggris di mode Indonesia; Riwayat Impor justru punya teks Indonesia ("impor", "Cari nama berkas") di mode Inggris.
  - **Perubahan:**
    - **Riwayat Impor** (Contact, Subscribers, Mailing List, Recipients, Group): judul per modul, subjudul, kolom, chip status job (Antre diproses, Diproses, Menunggu tinjauan, Selesai, Gagal, Dihentikan, Dibatalkan, …) beserta tooltip-nya, jumlah Dibuat/Diperbarui/Dilewati/Gagal, tanggal (nama bulan), tooltip aksi (Tinjau, Hentikan, Lanjutkan, Rollback, Ulangi), notifikasi aksi, Muat ulang, pilihan muat ulang otomatis, pencarian, tampilan kosong.
    - **Kartu progress (kanan bawah):** jumlah bagian, ringkasan Dibuat/Dilewati, "Impor selesai/gagal/dihentikan", "Ada duplikat …", tooltip tombol tutup dan klik kartu.
    - **Dialog duplikat saat impor berhenti:** judul ("Ada kontak duplikat — baris n"), centang "Terapkan ke semua", baris baru di file, penjelasan, tombol Lewati / Ganti / Perbarui yang dipilih (+ "semua"), pesan kontak berubah, notifikasi jawaban.
    - **Save As** (Contact, Subscribers, Recipients, Smart Capture): judul, kalimat jumlah kontak, pilihan tujuan (Kontak / Subscriber / Penerima), tombol, notifikasi.
    - Angka memakai pemisah ribuan sesuai bahasa.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** di Riwayat Impor, placeholder pencarian "Cari nama berkas" menjadi "Search file name" dan nama baris di tabel "impor" menjadi "imports". Teks Inggris lainnya tidak berubah.
  - **Technical Notes:**
    - Grup `importHistory` (termasuk `dock` dan `duplicate`) dan `saveAs` di `lib/constants/i18n/en.ts` dan `id.ts`; status job dikunci dengan nilai API
    - `components/import-history/importJobState.ts`: `importDockCard(jobs, totalParts, text, locale)` (default bahasa Inggris, hasil sama seperti sebelumnya)
    - `lib/utils/importDuplicate.ts`: `importDuplicateActionLabel(action, applyToAll, text)` (default bahasa Inggris)
    - Peringatan lint `react-hooks/exhaustive-deps` di `ImportHistoryModal` (`handleAction`) sudah ada sebelumnya, tidak diubah
  - **Rilis:** aman, dengan perubahan kecil teks bahasa Inggris di atas.
- **🧪 Testing:** tes lama tetap lulus tanpa diubah; 2 tes baru (kartu progress dan tombol duplikat dalam bahasa Indonesia); seluruhnya 1328 dari 1330 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah baru. Tes manual belum.

---

## [1.176.0] - 2026-12-11

### Detail Versi 1.176.0

#### ✨ Modal Import dalam Bahasa Indonesia dan Inggris (L2c-a)

- **Deskripsi:**

  - **Latar belakang:** langkah L2c-a. Modal Import dipakai bersama oleh Contact, Subscribers, Mailing List, Recipients dan Group, dan seluruh teksnya bahasa Inggris, juga di mode Indonesia.
  - **Perubahan:**
    - **Kerangka modal:** judul per modul (Impor Kontak / Subscriber / Penerima), nama langkah (Unggah, Petakan Kolom, Periksa, Pratinjau), deskripsi langkah, tombol Kembali / Batal / Lanjut / Impor N …, pop-up batal impor.
    - **Unggah:** area pilih/seret file, format, Hapus file, Unduh Template, pesan file salah.
    - **Petakan Kolom:** Field Tersedia, field kustom, kolom tabel, pilihan "Dipetakan ke" (nama field dan "(wajib)"), tips, pesan kolom wajib yang belum dipetakan.
    - **Periksa:** jumlah baris yang diimpor, grup duplikat dan statusnya, baris tidak valid beserta masalahnya ("Nama wajib diisi", "Email tidak valid", alasan nomor telepon ditolak), baris yang dilewati.
    - **Pratinjau:** judul kolom memakai nama field, kalimat "Menampilkan x dari y baris".
    - **Dialog baris duplikat di file:** judul, penjelasan, Gabung / Hapus semua, pesan pilihan.
    - **Notifikasi:** impor dimulai (termasuk jumlah bagian), baris dilewati/tidak valid, gagal membaca file, gagal unggah (termasuk "Bagian x dari y gagal …").
    - Angka memakai pemisah ribuan sesuai bahasa (2,000 / 2.000).
  - **Yang tidak diterjemahkan:** isi template yang diunduh (header kolom, sheet Guide, contoh baris) tetap bahasa Inggris, karena header-nya dipakai untuk memetakan kolom otomatis. Nama file bagian "(Part i/n)" yang tersimpan di Riwayat Impor juga tetap.
  - **PROD (mode Inggris):** teks bahasa Inggris tidak berubah.
  - **Technical Notes:**
    - Grup `importWizard` di `lib/constants/i18n/en.ts` dan `id.ts`; nama field memakai `contacts.fieldLabels`
    - `lib/utils/importRules.ts`: `RowIssue` punya `code` dan `values` (`message` bahasa Inggris tetap ada); `rowIssueText(issue, text, labels)`; `normalizeImportPhone` melempar `ImportPhoneError` dengan `reason` (pesannya sama seperti sebelumnya)
    - `lib/utils/importModules.ts`: `RequiredMapping` memakai `code`, `missingMappings` mengembalikan mapping yang belum ada; `importFieldOptions(rules, text)` (default bahasa Inggris)
    - `lib/utils/importJobUpload.ts`: `describeUploadError(error, text)` (default bahasa Inggris)
    - `lib/utils/importFileDuplicates.ts`: tipe `FileRowIssue`
    - `lib/utils/language.ts`: `pluralText(forms, count, locale, values)` untuk bentuk tunggal/jamak
    - Riwayat Impor, kartu progress, dialog duplikat dari server dan SaveAsModal diterjemahkan di L2c-b (1.177.0)
  - **Rilis:** aman.
- **🧪 Testing:** tes lama dengan teks Inggris tetap lulus tanpa diubah; 8 tes baru (kode masalah baris, teks Indonesia, alasan nomor telepon, kode mapping, pilihan field, pesan gagal unggah, `pluralText`); seluruhnya 1326 dari 1328 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.175.0] - 2026-12-11

### Detail Versi 1.175.0

#### ✨ Form Penawaran dan Dialognya dalam Bahasa Indonesia dan Inggris (M3g-b)

- **Deskripsi:**

  - **Latar belakang:** langkah M3g-b, bagian kedua modul Quotation. Form tambah/detail penawaran (`/sales/quotation/add`, `/sales/quotation/[id]`) bercampur Inggris dan Indonesia di kedua mode: judul kartu dan label klien bahasa Inggris, sisanya (baris produk, ringkasan, banner, dialog Kirim, pratinjau PDF, riwayat persetujuan) bahasa Indonesia.
  - **Perubahan:**
    - **Header dan banner:** judul, breadcrumb, tombol kembali, banner status untuk tiap status (menunggu persetujuan, siap dikirim, pengiriman gagal, terkirim, diterima, ditolak, kedaluwarsa, digantikan revisi) dengan tanggal sesuai bahasa, tombol Kirim / Setujui / Tolak / Batalkan pengajuan / Revisi / Tandai diterima / Tandai ditolak.
    - **Detail Klien:** label, placeholder, kanal penjualan, deal terkait, mata uang, kurs (kalimat dan tanggal kurs ikut bahasa), judul bawaan ("Penawaran untuk {nama}" / "Proposal Proyek Baru").
    - **Produk & Layanan:** kolom, pencarian produk, isi paket, satuan, chip asal harga ("Harga dari Daftar Harga …"), promo, harga manual dan alasannya, catatan, diskon, Tambah baris, akhiran "/bulan" / "/tahun".
    - **Ringkasan:** Subtotal, diskon baris/header, batas kebijakan diskon, pajak, Grand Total, catatan termasuk/belum termasuk PPN; kotak "butuh persetujuan"; "Harga sementara".
    - **Panel "Daftar harga yang berlaku":** judul, penjelasan, tingkat (Kontak, Perusahaan, Segmen, …) dan alasan dicoret.
    - **Syarat & ketentuan, Field tambahan, Template PDF** (pilihan, thumbnail, pratinjau besar, "Halaman x dari y").
    - **Riwayat persetujuan:** status, pemicu, ambang, siapa mengajukan/memutuskan, tanggal.
    - **Dialog Kirim:** kanal, nomor pengirim, nomor WhatsApp, penerima, tautan persetujuan, hasil dan riwayat pengiriman, pesan gagal, notifikasi.
    - **Lihat PDF, dialog sukses setelah kirim, pop-up** setujui/tolak/revisi/tandai/ganti daftar produk, validasi sebelum simpan dan semua notifikasi form.
    - Di mode Indonesia kata "quotation" di kalimat menjadi "penawaran".
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** semua teks Indonesia di form penawaran, dialog Kirim, pratinjau PDF, dialog sukses, riwayat persetujuan dan panel daftar harga kini bahasa Inggris. Pratinjau besar di Settings › Template Quotation juga memakai teks ini ("Close", deskripsi pratinjau).
  - **Tidak berubah:** isi PDF dan halaman publik `/q` untuk pelanggan tetap bahasa Indonesia (helper yang dipakai PDF tetap berdefault Indonesia). Judul penawaran yang sudah tersimpan tidak berubah; judul bawaan hanya dipakai untuk penawaran baru.
  - **Technical Notes:**
    - Grup `quotationForm` di `lib/constants/i18n/en.ts` dan `id.ts`; pop-up setujui/tolak/revisi/tandai memakai `quotations.governance` / `quotations.decision` dari M3g-a
    - `lib/utils/priceSource.ts`: `describePriceSource` menerima `options.text` (default `PRICE_SOURCE_TEXT_ID`), `billingPeriodSuffix(period, suffixes)`
    - `lib/utils/quotationForm.ts`: `exchangeRateNote(..., text)` (default `EXCHANGE_RATE_NOTE_ID`, termasuk locale tanggal), `quotationCurrencyOptions(base, currencies, baseLabel)`
    - `CANDIDATE_LEVEL_LABELS` / `CANDIDATE_REASON_LABELS` dihapus dari `lib/constants/price-list.ts` (hanya dipakai panel daftar harga, kini di kamus)
    - Dialog Kirim menyimpan kegagalan sebagai jenis (`noEmail`, `pdf`, baris gagal, atau pesan API), teksnya dipilih saat tampil
    - Tanggal di banner, riwayat persetujuan, riwayat pengiriman dan tanggal kedaluwarsa baca-saja memakai locale bahasa
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** 4 tes baru untuk teks bahasa Inggris di `priceSource` dan `quotationForm` (tes lama dengan teks Indonesia tetap lulus tanpa diubah); seluruhnya 1319 dari 1321 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.174.0] - 2026-12-11

### Detail Versi 1.174.0

#### ✨ Daftar Penawaran dan Persetujuan Penawaran dalam Bahasa Indonesia dan Inggris (M3g-a)

- **Deskripsi:**

  - **Latar belakang:** langkah M3g-a, bagian pertama modul Quotation. Daftar penawaran (`/sales/quotation`) bercampur Inggris dan Indonesia di kedua mode; halaman Persetujuan (`/sales/quotation/approvals`) seluruhnya bahasa Indonesia, juga di mode Inggris.
  - **Perubahan:**
    - **Daftar penawaran:** judul, breadcrumb, tombol Buat Penawaran, kolom, tanggal (nama bulan), chip status (Draft / Menunggu Persetujuan / Terkirim / Diterima / Ditolak / Kedaluwarsa), filter Status dan Kedaluwarsa, kolom pencarian, tampilan kosong.
    - **Menu aksi baris:** Lihat, Ubah, Ajukan persetujuan, Setujui, Tolak, Kirim, Revisi, Tandai diterima/ditolak, Unduh PDF, Hapus, beserta alasan saat aksi dinonaktifkan.
    - **Pop-up dan notifikasi:** hapus, tandai diterima/ditolak, ajukan/setujui/tolak/revisi, gagal membuat PDF, gagal membuka pengiriman.
    - **Persetujuan Penawaran:** judul, breadcrumb, kotak penjelasan, kolom, status (Menunggu / Disetujui / Ditolak / Dibatalkan / Disetujui sendiri), pemicu, filter, pencarian, alasan tombol nonaktif, tampilan kosong, pop-up keputusan dan catatan, notifikasi.
    - **Detail penawaran yang tidak ditemukan:** judul, pesan, tombol kembali.
    - Di mode Indonesia kata "quotation" di kalimat menjadi "penawaran", sama dengan nama menu.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** semua teks Indonesia di daftar penawaran (status, aksi baris, pop-up, notifikasi, filter Kedaluwarsa, pencarian) dan seluruh halaman Persetujuan kini bahasa Inggris. Chip status di form penawaran ikut berbahasa Inggris.
  - **Technical Notes:**
    - Grup `quotations` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `lib/constants/quotation-status.ts`: `quotationStatusMeta` / `displayQuotationStatus` menerima `labels`, `quotation*BlockedReason` menerima `text`; default bahasa Inggris. Fungsi baru `quotationStatusOptions(labels)`. Label di `QUOTATION_STATUSES` kini bahasa Inggris
    - `QuotationStatusChip` memakai `useT`, jadi chip di form penawaran juga ikut bahasa
    - Halaman detail menyimpan pesan API atau "" saat gagal; teks cadangan dipilih saat tampil
    - Form tambah/detail penawaran, dialog Kirim dan pratinjau PDF diterjemahkan di M3g-b (1.175.0)
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tes status penawaran memanggil teks Indonesia dari kamus (pesan sama dengan sebelumnya) + 2 tes baru untuk label dan alasan bahasa Inggris; seluruhnya 1315 dari 1317 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa masalah. Tes manual belum.

---

## [1.173.0] - 2026-12-10

### Detail Versi 1.173.0

#### ✨ Halaman Calon Klien (Leads) dalam Bahasa Indonesia dan Inggris (M3f)

- **Deskripsi:**

  - **Latar belakang:** langkah M3f. Halaman Calon Klien (`/lead-management`) sebelumnya seluruhnya bahasa Inggris, juga di mode Indonesia, kecuali beberapa teks Indonesia (kolom/filter "Kanal", "Sumber", kolom pencarian, "Kanal Penjualan").
  - **Perubahan:**
    - **Header:** judul (Calon Klien / Leads), breadcrumb, tab Tampilan Tabel / Tampilan Kanban, tombol Tambah Calon Klien.
    - **Tabel:** judul kolom, label status dan sumber, "Belum ditugaskan", tanggal Terakhir Dihubungi (nama bulan + "pukul"), filter, kolom pencarian, tampilan kosong, menu Hapus, hapus massal, pop-up hapus, notifikasi.
    - **Kanban:** judul kolom (status), isi kartu (Status, sumber), menu Hapus kartu, notifikasi pindah status, tampilan kosong/galat.
    - **Form Tambah Calon Klien dan Detail Calon Klien:** label, placeholder, pilihan Industri / Ukuran Perusahaan / Status / Sumber / Tag, Kanal Penjualan, pesan validasi, tombol, notifikasi, pop-up buang data.
    - **Pemilih Ditugaskan ke** dan **dialog Pilih Kontak** (judul, pencarian, kolom, tampilan kosong, "Baris per halaman").
    - Pilihan bawaan dropdown status/tahap (`SelectDealStage`, juga dipakai Pipeline): "Pilih data" dan "Cari...".
    - Di Pipeline (Tambah Deal), teks "Tidak ada lead berstatus …" kini memakai nama status Indonesia yang sama.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** "Kanal" → "Channel", "Sumber" → "Source", kolom pencarian, "Kanal Penjualan" → "Sales Channel", "Ikuti Lead Source" → "Follow Lead Source", "Tanpa kanal" → "No channel". Teks lain tetap seperti sebelumnya.
  - **Technical Notes:**
    - Grup `leads` di `lib/constants/i18n/en.ts` dan `id.ts`; `common.select` dan `common.pagination` baru
    - `components/lead-management/leadOptions.ts` baru: satu daftar status/sumber/tag/industri/ukuran perusahaan untuk kedua form (sebelumnya disalin di dua file). Nilai yang dikirim ke API tidak berubah, hanya labelnya yang diterjemahkan
    - `leadColumns(text, language)` kini fungsi; nilai sel tetap nilai API, jadi filter dan filter Kanban tetap membandingkan nilai API
    - `LOCKED_FIELD_LABELS` dihapus, label diambil dari `t.leads.form.fields`
    - Pesan validasi disimpan sebagai kunci, jadi pesan yang sedang tampil ikut berganti bahasa
    - Pilihan status/tag di-memo: `SelectDealStage` membaca ulang pilihan setiap kali `data` berubah
    - Pencarian di tabel tetap mencari nilai API (mis. "Qualified"), bukan label Indonesia
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** 4 tes baru (`components/lead-management/leadOptions.test.ts`); seluruhnya 1313 dari 1315 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error (2 peringatan lama di `add-lead-form.tsx` dan `SelectDealStage.tsx`, bukan dari baris yang diubah). Tes manual belum.

---

## [1.172.0] - 2026-12-10

### Detail Versi 1.172.0

#### ✨ Halaman Detail Produk dalam Bahasa Indonesia dan Inggris (M3e)

- **Deskripsi:**

  - **Latar belakang:** langkah M3e, menyelesaikan modul Products. Halaman detail (`/sales/product/[id]`) sebelumnya seluruhnya bahasa Indonesia, juga di mode Inggris.
  - **Perubahan:**
    - **Header:** tombol kembali, breadcrumb, Ubah produk, chip status/tipe/satuan/varian, "Varian dari …".
    - **Tab:** Detail, Varian, Isi paket, Konversi satuan, Daftar harga; isi tab Detail (Deskripsi, HPP, Meta retailer ID, Atribut produk).
    - **Varian:** tabel, penjelasan, pembuat varian (sumbu, nilai, kombinasi, SKU/Harga/HPP per baris), pesan validasi, notifikasi, tampilan kosong.
    - **Konversi satuan:** kalimat konversi ("1 Karton = 12 Pcs"), kotak penjelasan, peringatan baris harga tanpa konversi, form, pop-up nonaktifkan, notifikasi, tabel, tampilan kosong.
    - **Isi paket:** kartu harga paket / jumlah komponen / selisih, penjelasan, form, pop-up hapus, notifikasi, tabel, tampilan kosong.
    - **Panel daftar harga** (tab Daftar harga dan modal Perbarui Produk): judul, keterangan, kolom, status masa berlaku (Aktif / Terjadwal / Ditutup / Digantikan), "Sejak {tanggal}".
    - Istilah Inggris: Cost (COGS) untuk HPP, Bundle items, Unit conversions, Variant axes.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** halaman detail produk yang tadinya bahasa Indonesia kini bahasa Inggris.
  - **Technical Notes:**
    - Grup `productDetail` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `validateVariantDraft(rows, text)` dan `conversionSentence(…, text)` menerima teks kamus dengan default bahasa Inggris
    - `priceWindowLabel(state, labels)` dan `formatValidityRange(row, today, text)` menerima teks; defaultnya tetap bahasa Indonesia karena halaman Settings › Daftar Harga yang memakainya belum diterjemahkan (M7)
    - Header detail memakai `t.products.statuses` / `types` dari M3d; tipe produk di kotak "Diwarisi dari produk induk" kini memakai label, bukan nilai mentah (`goods`)
    - Belum diterjemahkan: pemilih produk komponen (`CatalogProductPicker`, milik Settings)
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tes validasi varian kini memanggil teks Indonesia dari kamus (pesan sama dengan sebelumnya) + 1 tes baru untuk bahasa Inggris; seluruhnya 1309 dari 1311 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error (2 peringatan lama di `ProductUnitsTab.tsx`, bukan dari baris yang diubah). Tes manual belum.

---

## [1.171.0] - 2026-12-10

### Detail Versi 1.171.0

#### 🌐 Tabel (SuperTable) dalam Bahasa Indonesia dan Inggris (L2a)

- **Deskripsi:**

  - **Latar belakang:** teks bawaan tabel dipakai di hampir semua halaman (±87 file) dan sebelumnya campur: sebagian bahasa Indonesia ("Urutkan", "Semua tipe", footer "Menampilkan … dari …"), sebagian bahasa Inggris ("Filters", "Actions", menu tampilan, dialog ekspor). Ditunda dari L2b ke branch sendiri, lalu dikerjakan setelah keputusan B.
  - **Perubahan (semua tabel sekaligus):**
    - **Toolbar:** pencarian (placeholder bawaan, hapus pencarian), tombol urutkan dan menunya, tombol dan panel Filter, chip filter aktif, "Semua {filter}" / "Any {filter}", Hapus semua filter, Ekspor data, Opsi tampilan (Kerapatan: Rapat / Nyaman / Longgar, Layar penuh, Kolom).
    - **Baris:** tooltip dan menu Aksi, bilah "{n} dipilih" + Hapus pilihan, tooltip Ubah pada edit baris.
    - **Footer:** "Menampilkan {n} dari {total} {kontak}" / "Showing {n} of {total} rows", Muat lebih banyak, "Semua {kontak} sudah dimuat" / "All rows loaded", Baris per muatan.
    - **Dialog dan notifikasi ekspor:** judul, pilihan baris, format, kolom, progres, hasil, gagal.
    - **Pesan gagal memuat** dan tombol Coba Lagi.
    - **Teks bawaan MRT** (menu kolom, header Aksi, tabel kosong, dll.) memakai paket bahasa Indonesia `material-react-table/locales/id` di mode Indonesia.
  - **⚠️ Yang terlihat berubah di PROD (mode Inggris, keputusan B):** teks tabel yang dulu bahasa Indonesia kini bahasa Inggris: "Urutkan" → "Sort", "Semua tipe" → "Any type", footer "Menampilkan 240 dari 12.431 kontak" → "Showing 240 of 12.431 rows", "Semua kontak sudah dimuat" → "All rows loaded", "Hapus pencarian" → "Clear search", "Baris:" → "Rows:", pilihan ekspor "Baris yang sudah dimuat" → "Rows loaded so far". Footer bahasa Inggris memakai "rows" karena `entityLabel` dari halaman bahasa Indonesia.
  - **Belum ikut:** teks yang dikirim halaman sendiri ke tabel (judul kolom, placeholder pencarian, label filter, `entityLabel`) berganti saat modulnya diterjemahkan.
  - **Technical Notes:**
    - Grup `table` di `lib/constants/i18n/en.ts` dan `id.ts`; `{entity}` diisi `entityLabel` halaman di mode Indonesia dan `rows` di mode Inggris
    - `useTableConfig`: `localization: MRT_Localization_ID` saat bahasa Indonesia
    - `ExportDialog`: prop `pageScopeLabel` (teks) diganti `pageScope: "page" | "loaded"`
    - `TableToolbarActions`: `DENSITIES` kini daftar nilai; labelnya dari kamus
    - `SearchField`, `ErrorState`: teks bawaan dari kamus bila halaman tidak mengirim teksnya sendiri
    - Isi berkas ekspor (Yes/No, format tanggal) tidak diubah
  - **Rilis:** aman, dengan perubahan teks bahasa Inggris di atas.
- **🧪 Testing:** tes kamus yang ada (key dan tanda tempat EN/ID sama, tidak ada teks kosong) mencakup grup baru; seluruhnya 1308 dari 1310 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error (2 peringatan lama di `SuperTable.tsx`, bukan dari baris yang diubah). Tes manual belum.

---

## [1.170.0] - 2026-12-10

### Detail Versi 1.170.0

#### 🌐 Mode Inggris Kini Bahasa Inggris Penuh (keputusan B)

- **Deskripsi:**

  - **Latar belakang:** sampai 1.169.0, teks yang di PROD sudah bahasa Indonesia tetap ditampilkan bahasa Indonesia di mode Inggris (keputusan A), supaya PROD tidak berubah. Akibatnya mode Inggris campur. User memutuskan B (10 Des 2026): mode Inggris selalu bahasa Inggris.
  - **Perubahan (mode Inggris):**
    - **Contact:** Customer Type, Region, placeholder pencarian, dialog tag massal, bagian Commercial Details di form, nama field di dialog kontak duplikat.
    - **Detail Contact:** label Customer Type / Region, seluruh kartu Tags.
    - **Products:** deskripsi header, tombol Product Categories / Units / Price Lists, kolom dan filter tabel, tipe (Goods, Service, Subscription, Bundle, Digital), status (Active, Archived), periode tagihan, panel varian, arsip, form produk, validasi, kolom gambar.
    - **Settings › Sales:** judul halaman Sales Stages, dan nama menu Settings yang sebelumnya bahasa Indonesia: Sales Stages, Sales Assistant, Product Categories, Units, Customer Types, Customer Segments, Regions, Sales Channels, Price Lists, Discount Policies, Promotions, Exchange Rates, Quotation Templates, Contact Tags.
  - **⚠️ Yang terlihat berubah di PROD:** selama tombol bahasa disembunyikan aplikasi tampil dalam bahasa Inggris, jadi semua teks di atas berubah dari bahasa Indonesia menjadi bahasa Inggris begitu versi ini dirilis. Mode Indonesia tidak berubah.
  - **Belum ikut:** judul dan isi halaman Settings › Sales lainnya (Kategori Produk, Satuan, Wilayah, dll.) ikut langkah Settings (M7); isi tabel ikut L2a.
  - **Technical Notes:**
    - `lib/constants/i18n/en.ts`: semua entri bertanda `// PROD: Indonesian` diganti bahasa Inggris dan tandanya dihapus; `navLabels` kini berisi nama Inggris untuk menu Settings yang namanya bahasa Indonesia
    - Tes baru: tidak ada label Inggris menu yang tertinggal dari menu yang dihapus; tes label tipe produk, nama field duplikat, dan nama menu diperbarui ke teks Inggris
    - `TRANSLATION_GUIDE.md` bagian 6: `en.ts` selalu bahasa Inggris
  - **Rilis:** aman, tapi teks bahasa Inggris di PROD berubah seperti di atas.
- **🧪 Testing:** seluruhnya 1308 dari 1310 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, `en.ts` tidak lagi berisi teks bahasa Indonesia (dicek dengan pencarian kata). Tes manual belum.

---

## [1.169.0] - 2026-12-10

### Detail Versi 1.169.0

#### ✨ Daftar Produk dalam Bahasa Indonesia dan Inggris (M3d)

- **Deskripsi:**

  - **Latar belakang:** langkah M3d dari modul Sales. Products dipecah dua: M3d daftar produk + modal Tambah/Perbarui Produk (ini), M3e halaman detail produk (varian, satuan, isi paket, daftar harga).
  - **Perubahan:**
    - **Header:** judul (Produk), breadcrumb (Penjualan › Katalog Produk), tombol pintas ke Settings.
    - **Tabel:** judul kolom, tipe dan status produk, "Varian dari …", "{n} varian", placeholder pencarian, tampilan kosong, tombol Tambah Produk (juga versi ikon di HP).
    - **Filter:** Status (Aktif / Diarsipkan / Semua), Tipe, Kategori, Tampilkan varian.
    - **Menu baris dan aksi massal:** Buka detail produk, Ubah, Duplikat, Arsipkan; pop-up dan notifikasi arsip satu dan banyak produk; notifikasi duplikat.
    - **Panel varian** di bawah baris produk induk.
    - **Modal Tambah/Perbarui Produk:** semua label, placeholder, contoh SKU, pilihan tipe/kategori/satuan/periode tagihan/status, pesan validasi, Meta retailer ID, info varian, Atribut produk, tombol, notifikasi, pop-up buang.
    - **Kolom gambar produk:** label, tombol Unggah, pesan aturan berkas dan gagal unggah, petunjuk.
    - Istilah Indonesia: Produk, Katalog Produk, Nama Produk, Harga, Modal (cost), Periode Tagihan, Deskripsi, Penawaran (pengganti "quotation" di kalimat). Tipe: Barang, Jasa, Langganan, Paket, Digital.
  - **Teks yang di PROD sudah bahasa Indonesia** (sebagian besar halaman: deskripsi header, tombol pintas, kolom Tipe/Kategori/Satuan/Harga/Varian, filter, arsip, tipe/status/periode, validasi, gambar): versi Inggrisnya tetap teks Indonesia yang sama (keputusan A), ditandai `// PROD: Indonesian` di `en.ts`.
  - **Yang terlihat berubah selama tombol bahasa disembunyikan:** tidak ada; teks Inggris sama persis dengan sebelumnya.
  - **Technical Notes:**
    - Grup `products` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `lib/store/product`: `PRODUCT_TYPE_LABELS`, `PRODUCT_STATUS_LABELS`, `BILLING_PERIOD_LABELS` kini sama dengan `en.products.*` (halaman detail masih memakainya sampai M3e)
    - `lib/constants/product-type.ts`: `PRODUCT_TYPE_OPTIONS` diganti `productTypeOptions(labels)` dengan default bahasa Inggris
    - `ProductTable`: `PRODUCT_STATUS_FILTER_OPTIONS` (tidak dipakai di tempat lain) dihapus, pilihannya dibuat dari kamus
    - `ProductImageUploadField`: `PRODUCT_IMAGE_RULE_COPY` dihapus; pesan error lokal disimpan sebagai jenis pesan, supaya ikut bahasa
    - Belum diterjemahkan: panel daftar harga di modal Perbarui (ikut M3e), isi tabel (L2a)
  - **Rilis:** aman naik ke mana pun.
- **🧪 Testing:** Vitest 3 tes baru (`lib/constants/product-type.test.ts`: label bawaan sama dengan PROD, label bahasa Indonesia dengan nilai API tetap, `readProductType`); seluruhnya 1307 dari 1309 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Tes manual belum.

---

## [1.168.0] - 2026-12-10

### Detail Versi 1.168.0

#### ✨ Editor Tahapan Pipeline dalam Bahasa Indonesia dan Inggris (M3c)

- **Deskripsi:**

  - **Latar belakang:** langkah M3c, bagian terakhir Pipeline: semua tempat tahapan diatur.
  - **Perubahan:**
    - **Papan Pipeline:** menu ⋮ kolom (Ubah / Hapus, alasan tidak bisa dihapus), pop-up dan notifikasi hapus tahap, ikon tahap penawaran beserta tooltip-nya, tampilan "Atur pipeline Anda" saat belum ada tahapan.
    - **Kelola Tahapan (gear) dan Ubah Tahap:** judul, keterangan, kotak "Sebelum mengubah tahapan", Tampilkan tahap nonaktif, label Wajib / Nonaktif / jumlah deal, Tambah Tahap, "6 dari 8 tahap", pesan batas 8 tahap, tombol aktifkan/nonaktifkan/hapus, pratinjau, Batal / Simpan, notifikasi.
    - **Kolom nama:** placeholder, "Nama sendiri…", Batal, pesan validasi nama.
    - **Pemilih warna:** Palet / Roda, Kecerahan, Hex, petunjuk warna, tooltip Ganti warna.
    - **Atur pipeline (pertama kali):** pilihan Bawaan / Sesuaikan, Pakai Bawaan, Buat Pipeline, Kembali, notifikasi.
    - **Settings › Tahapan Penjualan:** keterangan, breadcrumb (Pengaturan › Penjualan), pesan khusus Admin, "Ada perubahan yang belum disimpan", Buang / Simpan.
  - **Tidak ikut berganti:** nama tahapan dan saran nama tahapan (Prospect, Qualified, Lead, Won, …) karena menjadi data perusahaan; nama tahap di kalimat petunjuk ("Prospect tetap pertama") ikut nama bawaannya.
  - **Teks yang di PROD sudah bahasa Indonesia:** judul halaman "Tahapan Penjualan"; versi Inggrisnya tetap sama (keputusan A).
  - **Yang terlihat berubah selama tombol bahasa disembunyikan:** tidak ada; teks Inggris sama persis dengan sebelumnya.
  - **Technical Notes:**
    - Grup `stageEditor` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `stageRules.ts`: `stageCountLabel`, `stageLimitMessage`, `deleteBlockReason`, `deactivateBlockReason`, `deleteConfirmTitle`, `validateNames` menerima `text` (t.stageEditor) dengan default bahasa Inggris; `QUOTATION_STAGE_LABEL` dan `QUOTATION_STAGE_HINT` dihapus (kini dari kamus di `QuotationStageBadge`)
    - `useStageDraft` dan `useStageManager` memakai `useT()` untuk pesan validasi dan notifikasi
    - Ikut terpakai di Setup Cepat (pemetaan tahapan blueprint) karena memakai komponen yang sama; teks Setup Cepat sendiri ikut modul Settings
  - **Rilis:** aman naik ke mana pun.
- **🧪 Testing:** Vitest 2 tes baru (jumlah dan batas tahap, alasan diblokir, judul hapus termasuk tahap tanpa nama, validasi nama dalam bahasa Indonesia); tes lama `stageRules` tetap lulus tanpa diubah (bahasa Inggris sama). Seluruhnya 1304 dari 1306 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Tes manual belum.

---

## [1.167.0] - 2026-12-10

### Detail Versi 1.167.0

#### ✨ Dialog Deal Pipeline dalam Bahasa Indonesia dan Inggris (M3b)

- **Deskripsi:**

  - **Latar belakang:** langkah M3b, lanjutan papan Pipeline (M3a): dialog yang terbuka dari tombol Tambah Deal dan dari klik kartu deal.
  - **Perubahan:**
    - **Perbarui Pipeline** (klik kartu): judul, semua label dan placeholder, pesan validasi, catatan deal tertutup, tombol, pop-up buang dan pop-up simpan sebagai Won/Lost, notifikasi berhasil/gagal/deal tidak ditemukan.
    - **Tambah Deal:** langkah Klien (label, petunjuk, Lanjut, indikator langkah), langkah Produk (Ganti, Tambah Produk, daftar produk, "Lengkapi data: …", "Jml 2 · Tutup 10 Des 2026", Kembali, Simpan deal), form produk (label, placeholder, "Sudah ditambahkan", Tambahkan ke deal / Simpan produk), notifikasi dan pop-up.
    - **Pilih klien:** "Klien tanpa nama", baris kedua "Qualified · Ditugaskan ke {nama}", "Tidak ada lead berstatus Contacted atau Qualified".
    - **Rekomendasi Produk AI:** tombol, langkah "AI sedang…", jumlah rekomendasi, pesan gagal/kosong, label sumber urutan, Tambah/Ditambahkan, Muat Ulang.
    - Istilah Indonesia: Klien/Akun, Tugaskan ke, Tahap Deal, Perkiraan Tanggal Tutup, Jumlah, Probabilitas Close Won, Tambah Deal, Perbarui Pipeline. "Deal", "Won/Lost", "lead", status lead (Contacted, Qualified) tetap.
  - **Tidak ikut berganti:** nama tahap, produk, klien, dan alasan rekomendasi (teks dari AI/API).
  - **Yang terlihat berubah selama tombol bahasa disembunyikan:** tidak ada; teks Inggris sama persis dengan sebelumnya.
  - **Technical Notes:**
    - Grup `dealForm` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `validateItem(item, now, text)` dan `toLeadOption(lead, text)` menerima teks kamus dengan default bahasa Inggris; `ITEM_FIELD_LABELS` kini sama dengan `en.dealForm.itemFields`; `PAST_CLOSE_DATE_MESSAGE` dihapus (tidak dipakai lagi)
    - `AddDealModal`: teks gagal muat dibaca lewat ref, supaya ganti bahasa tidak memuat ulang deal
    - `AiRecommendationButton`: langkah "AI sedang…" dari kamus; state gagal menyimpan jenis pesan, bukan teksnya, supaya ikut bahasa
    - Belum diterjemahkan: pesan cadangan dari store (`Failed to create pipeline`, `Unexpected response`) yang muncul hanya bila API tidak memberi pesan
  - **Rilis:** aman naik ke mana pun.
- **🧪 Testing:** Vitest 3 tes baru (`validateItem` dalam bahasa Indonesia termasuk tanggal lampau, `toLeadOption` dalam bahasa Indonesia); seluruhnya 1302 dari 1304 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Tes manual belum.

---

## [1.166.0] - 2026-12-09

### Detail Versi 1.166.0

#### ✨ Papan Pipeline dalam Bahasa Indonesia dan Inggris (M3a)

- **Deskripsi:**

  - **Latar belakang:** langkah M3a, bagian pertama modul Sales. Pipeline dipecah tiga karena besar: M3a papan (ini), M3b dialog Add Deal / Update Deal, M3c editor tahapan (gear, menu kolom, Settings › Tahapan Penjualan).
  - **Perubahan:**
    - **Header:** judul dan breadcrumb (Penjualan › Pipeline Peluang).
    - **Kartu statistik:** Total Nilai Pipeline, Rata-rata Nilai Deal, Rasio Menang.
    - **Filter:** judul, placeholder keempat filter, pilihan Semua / Hari Ini / Minggu Ini / Minggu Lalu / Bulan Ini / Bulan Lalu dan Semua / Aktif / Kedaluwarsa, termasuk "Semua" di daftar penanggung jawab.
    - **Papan:** placeholder pencarian, tooltip Kelola Tahapan, tombol Tambah Deal, "Tarik deal ke sini", Muat Lagi, tooltip jumlah deal, notifikasi pindah tahap, pop-up pindah ke Won/Lost, pesan gagal muat.
    - **Kartu deal:** Kedaluwarsa, "Dihapus dalam {n} hari / besok / hari ini", "Tanpa Nama", "Tutup: {tanggal}", tooltip probabilitas. "Won:" / "Lost:" tetap.
  - **Tidak ikut berganti:** nama tahapan (data milik perusahaan, diatur di Settings), nama produk/klien, tanggal di kartu (tetap format bulan/tanggal/tahun dari `transformPipeline`).
  - **Yang terlihat berubah selama tombol bahasa disembunyikan:** tidak ada; teks Inggris sama persis dengan sebelumnya.
  - **Technical Notes:**
    - Grup `pipeline` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `lib/store/pipeline`: `Metric.label` diganti `Metric.id` (`totalValue` / `averageDealSize` / `winRate`); `PipelineStats` mengambil labelnya dari kamus. Opsi "All" di daftar penanggung jawab tetap di store, labelnya diganti saat dirender
    - `SelectDealStage` (dipakai juga di Leads) belum diubah: placeholder bawaan "Select Data" dan "Search..." ikut modul Leads
  - **Rilis:** aman naik ke mana pun.
- **🧪 Testing:** tes store diperbarui (urutan kartu statistik kini dicek lewat `id`); seluruhnya 1299 dari 1301 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc dan lint bersih. Tes manual belum.

---

## [1.165.0] - 2026-12-09

### Detail Versi 1.165.0

#### ✨ Halaman Detail Contact dalam Bahasa Indonesia dan Inggris (M2b)

- **Deskripsi:**

  - **Latar belakang:** langkah M2b, lanjutan M2a: halaman detail kontak (`/contact/detail/[id]`). Dengan ini modul Contact selesai, kecuali modal Import/Riwayat Impor/Simpan Sebagai (L2c) dan isi tabel (L2a).
  - **Perubahan:**
    - **Halaman:** breadcrumb, tombol kembali, tab (Ringkasan, Aktivitas, Email, WhatsApp, Percakapan), "{jabatan} di {perusahaan}", tombol Ubah, pesan kontak tidak ditemukan, pop-up hapus.
    - **Ringkasan:** kartu Detail Kontak (label, "diperbarui {tanggal}", nama sumber) dan kartu Tag (seluruh teks, notifikasi, dan pesan izin).
    - **Aktivitas:** catatan (tab, placeholder, Simpan Catatan, riwayat kosong, tanggal), tugas (judul, Tambah Tugas, kosong, prioritas Rendah/Sedang/Tinggi, tanggal).
    - **Modal Tambah Tugas:** judul, label, placeholder, prioritas, tombol, notifikasi, pop-up buang; jam ikut bahasa (tetap format 24 jam), kalender ikut L2b.
    - **Tab Email dan WhatsApp:** status subscriber/penerima, mailing list/grup broadcast, tampilan kosong, tambah/keluarkan beserta pop-up dan notifikasinya, panel mulai percakapan.
    - **Tab Percakapan:** judul kolom, status (Terbuka, Ditunda, Selesai, Ditutup, Diarsipkan), "Email belum diverifikasi", tanggal dibuat, filter Kanal, tampilan kosong, dialog Mulai percakapan, drawer percakapan ("Dimulai {tanggal}", gagal dimuat).
    - Istilah Indonesia: Ringkasan, Aktivitas, Percakapan, Detail Kontak, Jabatan, Catatan, Tugas, Tenggat, Prioritas, Tugaskan ke, Berlangganan, Penerima aktif, Grup broadcast, Kanal, Agen, Keluarkan.
  - **Teks yang di PROD sudah bahasa Indonesia** (kartu Tag, Tipe Pelanggan, Wilayah): versi Inggrisnya tetap teks Indonesia yang sama (keputusan A), ditandai `// PROD: Indonesian` di `en.ts`.
  - **Yang terlihat berubah selama tombol bahasa disembunyikan (aplikasi bahasa Inggris):**
    - Tanggal di daftar tugas sebelumnya mengikuti bahasa browser; sekarang mengikuti bahasa aplikasi ("Dec 9, 2026" di mode Inggris). Browser berbahasa Inggris tidak melihat perubahan.
    - Teks lain sama persis dengan sebelumnya.
  - **Technical Notes:**
    - Grup `contactDetail` di `lib/constants/i18n/en.ts` dan `id.ts`; pop-up hapus memakai `t.contacts.delete` dari M2a
    - `contactConversations.ts`: `conversationStatusLabel(status, labels)`; label status Support (`workspaceHelpers.ts`) tidak diubah, ikut modul Support (M4)
    - `AddTaskModal`: `LocalizationProvider` sendiri (jam 24 jam) kini `adapterLocale` `id` atau `enGB`; teks kalender tetap digabung dari `MuiLocalizationProvider` (MUI X menggabungkan `localeText` induk)
    - `ContactNotes`: `aria-label` tab "basic tabs example" diganti nama tab
    - Belum diterjemahkan: daftar pesan dan kotak balas (`MessageList`, `MessageInput`, milik Omnichannel), waktu relatif "5m"/"now" (milik Support)
  - **Rilis:** aman naik ke mana pun; dibangun di atas 1.164.0 (M2a) dan 1.163.0 (L2b).
- **🧪 Testing:** Vitest 2 tes baru (`conversationStatusLabel`: bahasa Inggris sama dengan label Support, bahasa Indonesia, status tak dikenal tampil apa adanya); seluruhnya 1299 dari 1301 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch`. tsc bersih, lint tanpa error (peringatan lama di `ContactDetailClient`, `ContactHeader`, `OmnichannelClient`, bukan dari baris yang diubah). Tes manual lolos 9 Des (user).

---

## [1.164.0] - 2026-12-09

### Detail Versi 1.164.0

#### ✨ Halaman Contact (daftar) dalam Bahasa Indonesia dan Inggris (M2a)

- **Deskripsi:**

  - **Latar belakang:** langkah M2a dari penerjemahan bertahap: halaman daftar Contact (`/contact`) beserta modal-modalnya. Halaman detail Contact menyusul di M2b; modal Import (dipakai juga oleh WA Recipients, Email Subscribers, dan Mailing List) jadi langkah sendiri; isi tabel (search, sort, footer) menunggu L2a.
  - **Perubahan:**
    - **Halaman:** judul dan breadcrumb, judul kolom, nama filter (Tipe Pelanggan, Wilayah, Tag, Sumber) dan pilihan Sumber, placeholder pencarian, tampilan kosong, tombol Import History / Import / Add Contact (juga versi ikon di HP), menu baris (Ubah / Duplikat / Hapus), tombol aksi massal (Tag, Simpan Sebagai, Duplikat, Hapus, Hapus Semua Data), judul cetak.
    - **Pop-up:** hapus satu kontak, hapus kontak terpilih, hapus semua kontak.
    - **Dialog tag massal** dan notifikasinya.
    - **Modal Add Contact dan Edit Contact:** judul, label, placeholder, pesan validasi di bawah field, Field Terdefinisi / Field Kustom, tombol, pop-up buang perubahan, notifikasi.
    - **Data Komersial** (bagian dari kedua modal): label, pilihan kosong, teks bantuan.
    - **Dialog "Kontak sudah ada"** (duplikat saat Add Contact dan saat membuat kontak di Omnichannel), tabel pilihan nilai, ringkasan kontak lama (tanggal ikut bahasa), dan notifikasi setelah simpan.
    - Notifikasi: hapus, duplikat, gagal memuat.
    - Istilah Indonesia: Kontak, Nama, Telepon / Nomor Telepon, Jabatan, Perusahaan, Alamat, Sumber, Riwayat Impor, Impor, Tambah Kontak, Simpan Sebagai, Kontak lama / Baru, Gabungkan ke kontak lama, Field Kustom; nama sumber: Impor, Perusahaan, Tiket, Tidak diketahui (lainnya nama kanal, tetap).
  - **Teks yang di PROD sudah bahasa Indonesia** (Tipe Pelanggan, Wilayah, Data Komersial, dialog tag massal, placeholder pencarian, "Gagal menghapus contact"): versi Inggrisnya untuk sekarang tetap teks Indonesia yang sama (keputusan A, tidak ada perubahan di PROD) dan ditandai `// PROD: Indonesian` di `en.ts`. Kalau tim memilih B, cukup ganti nilainya di `en.ts`.
  - **Yang terlihat berubah selama tombol bahasa disembunyikan (aplikasi bahasa Inggris):**
    - Notifikasi token hilang di Edit Contact: "Please login again" menjadi "Please log in again" (sama dengan Add Contact).
    - Daftar error dari API di Add Contact: field `customer_type_id`, `region_id`, `crm_company_id` kini tampil sebagai "Tipe Pelanggan", "Wilayah", "CRM Company" (sebelumnya nama key mentah).
    - Teks lain sama persis dengan sebelumnya.
  - **Ikut terpengaruh di luar halaman Contact (hanya di mode Indonesia):**
    - Omnichannel: dialog kontak duplikat dan notifikasi "Kontak ditambahkan!" saat membuat kontak baru.
    - Dialog duplikat di Import Contact: kepala tabel "Field", nama field, dan ringkasan "Kontak lama" sudah Indonesia, sisa dialognya masih Inggris sampai langkah modal Import.
  - **Technical Notes:**
    - Grup `contacts` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `components/contact/columns.tsx`: `contactColumns` kini fungsi `contactColumns(t.contacts)`, dipanggil dengan `useMemo` di `ContactTable`
    - `lib/constants/contact-source.ts`: `CONTACT_SOURCE_LABELS`, `UNKNOWN_CONTACT_SOURCE_LABEL`, dan `CONTACT_SOURCE_OPTIONS` diganti `CONTACT_SOURCES` (daftar key) + `contactSourceOptions(text)`; `contactSourceLabel(source, text)` dengan default bahasa Inggris (halaman detail Contact masih memanggil tanpa `text` sampai M2b)
    - `lib/utils/contactDuplicate.ts`: `duplicateReasonText`, `duplicateFieldLabel`, dan `duplicateSources()` menerima teks kamus dengan default bahasa Inggris; `DUPLICATE_SOURCES` tetap (bahasa Inggris) untuk dialog Import
    - `lib/hooks/useCreateContact.ts`: `contactSavedToast(kind, text)`
    - `ContactClient`: state error menyimpan pesan API atau "" dan tabel menampilkan `text.loadFailed` dalam bahasa saat ini, supaya ganti bahasa tidak memicu muat ulang data
    - `EditContactModal`: variabel lokal `text` (isi respons) diganti nama `body` karena bentrok dengan teks kamus
    - Belum diterjemahkan: `SaveAsModal` (dipakai juga oleh WA, Email, dan Smart Capture), modal Import dan Import History, isi SuperTable
  - **Rilis:** aman naik ke mana pun; butuh 1.163.0 (L2b) karena dibangun di atas branch itu.
- **🧪 Testing:** Vitest 5 tes baru (label sumber dan pilihan filter dalam bahasa Indonesia, nilai API tidak berubah; nama field, alasan duplikat, dan kolom Lama/Baru dalam bahasa Indonesia; key objek seperti `toString` tidak dianggap nama field); seluruhnya 1297 dari 1299 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch` yang memang gagal selama kedua flag `false` di dev. tsc bersih, lint bersih (3 peringatan lama di `OmnichannelClient.tsx`, bukan dari baris yang diubah). Tes manual lolos 9 Des (user).

---

## [1.163.0] - 2026-12-08

### Detail Versi 1.163.0

#### ✨ Komponen Bersama dalam Bahasa Indonesia dan Inggris (L2b)

- **Deskripsi:**

  - **Latar belakang:** potongan kecil yang dipakai banyak halaman sekaligus (kalender, pop-up konfirmasi, tombol tutup dialog, tombol kembali, dan sebagainya). Diterjemahkan sekali, semua halaman yang memakainya ikut berganti bahasa. Tabel (SuperTable) sengaja belum disentuh; dikerjakan di branch terpisah.
  - **Perubahan (hanya teks bawaan; teks yang dikirim halaman sendiri tetap sampai modulnya diterjemahkan):**
    - **Kalender (semua date picker MUI di aplikasi):** nama bulan dan hari, tombol bulan sebelumnya/berikutnya, dan tombol bawaan (Batal, Hapus, Hari ini) mengikuti bahasa.
    - **AppDatePicker:** tanggal terpilih "07 Des 2026" / "07 Dec 2026", teks bawaan "Pilih tanggal", "Pilih tanggal mulai dan akhir", tombol "Selesai"; tombol hapus tanggal kini punya label untuk pembaca layar.
    - **Pop-up konfirmasi:** tombol bawaan Batal / Hapus / Buang / Konfirmasi.
    - **AppDialog:** tooltip Perbesar / Pulihkan / Tutup.
    - **Notifikasi (AppAlert):** judul bawaan Berhasil / Gagal / Peringatan / Info; tombol tutup kini punya label untuk pembaca layar dan `type="button"` (sebelumnya bisa ikut mengirim form bila notifikasi berada di dalam form).
    - **Tombol kembali:** tooltip "Kembali".
    - **Ikon aksi tabel lama:** tooltip Ubah / Hapus / Lihat / Duplikat / Kirim Ulang / Hentikan.
    - **Kotak pilihan dengan pencarian (AppAutocomplete):** "Tidak ada pilihan", "Memuat…", Hapus / Buka / Tutup.
    - **Daftar error validasi API:** "Lihat Semua {n} Error", "Detail Error Validasi", "Ditemukan {n} masalah validasi…".
  - **Yang terlihat berubah selama tombol bahasa disembunyikan:** tidak ada. Teks Inggris sama persis dengan sebelumnya; kalender bahasa Inggris memakai teks bawaan MUI seperti sebelumnya.
  - **Technical Notes:**
    - Grup `common` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `components/providers/MuiLocalizationProvider.tsx`: `adapterLocale` dari `dateFnsLocale(language)`; `localeText` Indonesia dibuat dari kamus (MUI X 6 tidak punya paket bahasa Indonesia), bahasa Inggris tanpa `localeText`
    - `lib/utils/dateFnsLocale.ts` (baru): `id` / `enUS` dari `date-fns/locale`, terpisah dari `language.ts` supaya situs publik tidak memuat locale date-fns
    - `app/layout.tsx`: `<Toaster>` dipindah ke dalam `LanguageProvider`, karena toast `notify()` merender `AppAlert` yang kini membaca bahasa (di luar provider `useLanguage()` melempar error). `notify.error` tanpa judul tidak lagi mengirim "Failed"; judulnya diisi `AppAlert`
    - `DraftNotice` tidak dipakai di halaman mana pun, jadi tidak diterjemahkan
    - Tidak diubah: date picker yang memasang `LocalizationProvider` sendiri (AddTaskModal, AddNote, EditNote dengan `enGB`; CompanyProfileClient), ikut modulnya masing-masing
  - **Rilis:** aman naik ke mana pun.
- **🧪 Testing:** Vitest 3 tes baru (`lib/utils/dateFnsLocale.test.ts`: "07 Des 2026" / "07 Dec 2026", bahasa Inggris sama dengan bawaan date-fns sebelumnya, nama bulan/hari kalender); seluruhnya 1292 dari 1294 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch` yang memang gagal selama kedua flag `false` di dev. tsc bersih, lint bersih (`next/core-web-vitals`). HTML server `/`, `/price`, `/company` identik dengan sebelum perubahan (`lang="id"`, teks sama) setelah `<Toaster>` dipindah. Tes browser halaman aplikasi butuh login, jadi belum dilakukan otomatis; tes manual belum.

---

## [1.162.0] - 2026-12-08

### Detail Versi 1.162.0

#### ✨ Halaman Dashboard dalam Bahasa Indonesia dan Inggris

- **Deskripsi:**

  - **Latar belakang:** halaman pertama yang isinya ikut berganti bahasa (langkah M1 dari penerjemahan bertahap). Sebelumnya hanya Sidebar, menu Settings, dan Topbar yang berganti.
  - **Perubahan:**
    - Semua teks Dashboard berganti bahasa: judul dan breadcrumb, kartu Filters, tombol Export, pilihan periode, tiga kartu statistik, Sales Funnel (judul, tab, nama tahap, tooltip), Product Performance (judul, pilihan periode, tooltip, tombol Detail), tabel Top Deal, pesan kosong, dan pesan gagal memuat.
    - Modal Detail Product Performance: judul, pilihan periode, kolom tabel, pesan kosong, tombol tutup.
    - Istilah Indonesia: Dasbor (judul halaman; bentuk baku KBBI), Filter, Ekspor, 30 Hari Terakhir, Bulan Ini, Total Nilai Penjualan, Nilai Deal Teratas, Rata-rata Nilai Deal, vs periode sebelumnya, Funnel Penjualan, Mingguan/Bulanan, Prospek, Terkualifikasi, Negosiasi, Proposal, Performa Produk, Deal Teratas, Tanggal, Sales, Pelanggan, Nilai Deal, Unit Terjual. "Deal", "Won/Lost", dan "Closed - Won/Lost" tetap, sama dengan istilah Pipeline.
    - Judul halaman memakai `<T>` untuk pertama kali: halaman tetap server component dan tetap statis.
  - **Yang terlihat berubah selama tombol bahasa disembunyikan (aplikasi bahasa Inggris):**
    - Tanggal di tabel Top Deal sekarang mengikuti bahasa: "December 7, 2026" di bahasa Inggris (sebelumnya selalu "7 Desember 2026"). Angka dan Rupiah tetap format Indonesia.
    - Pesan gagal memuat yang sebelumnya bahasa Indonesia ("Gagal memuat data dashboard", "Coba lagi") kini bahasa Inggris di mode Inggris; pesan "Unknown error" diganti "Failed to load dashboard data".
    - Teks lain sama persis dengan sebelumnya.
  - **Belum ikut (langkah L2, komponen umum):** isi kalender date picker (nama bulan dan hari) dan teks bawaan tabel di modal Detail (pager, jumlah baris). Nilai dari API (status deal, nama sales, nama pelanggan, nama produk) tidak diterjemahkan karena itu data.
  - **Technical Notes:**
    - Grup `dashboard` di `lib/constants/i18n/en.ts` dan `id.ts`
    - `app/(app)/dashboard/page.tsx` tetap server component; judul dan breadcrumb lewat `<T k="dashboard.title" />`. `BreadcrumbItem.label` kini `React.ReactNode` (`lib/types/Pipeline.ts`, `page-header.tsx`, `SettingsBreadcrumb.tsx`) supaya breadcrumb bisa memakai `<T>`
    - `components/dashboard/productPerformance.ts`: `PRODUCT_RANGE_OPTIONS` diganti `PRODUCT_RANGES` + `productRangeOptions(labels)`; nama periode yang hilang menjadi error TypeScript
    - `lib/utils/language.ts`: `dateLocale(language)` (`id-ID` / `en-US`) untuk format tanggal, siap dipakai modul berikutnya
    - Pesan error Dashboard menyimpan pesan dari API saja; pesan bawaan diambil dari kamus saat tampil, jadi ikut berganti bahasa
  - **Rilis:** aman naik ke mana pun; selama `languageSwitch` `true`, yang berubah di layar hanya dua hal di atas.
- **🧪 Testing:** Vitest 2 tes baru (pilihan periode dalam dua bahasa, format tanggal id/en); seluruhnya 1289 dari 1291 lulus, 2 yang gagal adalah tes lama `languageSwitch` dan `themeSwitch` yang memang gagal selama kedua flag itu `false` di dev (sudah gagal di `origin/dev` sebelum perubahan ini). 1 dari 1 mutasi tertangkap (satu teks Indonesia dihapus, tsc gagal). tsc bersih, lint bersih (`next/core-web-vitals`). Tes browser Dashboard butuh login, jadi tidak dilakukan otomatis. Tes manual (user, 8 Des): semua bagian Dashboard dan modal Detail berganti bahasa tanpa reload (lolos); judul ID diubah dari "Dashboard" ke "Dasbor" atas permintaan user.

---

## [1.161.0] - 2026-12-07

### Detail Versi 1.161.0

#### ✨ Fondasi Terjemahan Aplikasi: Teks di Server Component dan Bahasa Bawaan Indonesia

- **Deskripsi:**
  - **Latar belakang:** aplikasi diterjemahkan ke bahasa Indonesia sedikit demi sedikit, per modul. Sebelum mulai per modul, diperlukan cara menerjemahkan teks yang ditulis di server component tanpa mengubahnya menjadi client component dan tanpa membuat halaman statis menjadi dinamis.
  - **Perubahan (tahap 2 dari penerjemahan bertahap):**
    - Komponen kecil `<T k="..." />` untuk teks di dalam server component. Server hanya menulis kunci teks; komponen kecil ini menampilkan teksnya dalam bahasa yang dipilih dan langsung berganti saat bahasa diubah, tanpa reload dan tanpa request ke server. Halaman tetap server component dan tetap statis.
    - Kunci teks diperiksa TypeScript: salah ketik kunci menjadi error saat build, bukan teks kosong di layar.
    - Bahasa bawaan aplikasi untuk user yang belum pernah memilih menjadi **Indonesia**, sama dengan website publik. Ini baru berlaku setelah tombol bahasa aplikasi ditampilkan; selama tombol disembunyikan aplikasi tetap bahasa Inggris seperti sekarang.
  - **Disembunyikan:** tombol bahasa aplikasi masih disembunyikan oleh `HIDDEN_FEATURES.languageSwitch` di `lib/config/featureFlags.ts`. Tidak ada yang berubah di layar aplikasi.
  - **Technical Notes:**
    - `components/i18n/T.tsx` (client) memakai `useT()` dan `lookup()`; hanya untuk halaman aplikasi. Website publik tetap memakai `lib/utils/strings.ts`, supaya HTML yang dibaca Google tetap bahasa Indonesia
    - `lib/utils/language.ts`: tipe `TextKey` (semua kunci teks kamus kecuali nama menu) dan `lookup(dictionary, key)`; `appLanguage` mengembalikan `APP_LANGUAGE_WHILE_HIDDEN` selama tombol disembunyikan, selain itu pilihan user atau `DEFAULT_APP_LANGUAGE`
    - `lib/constants/i18n/index.ts`: `DEFAULT_APP_LANGUAGE` = `id`, konstanta baru `APP_LANGUAGE_WHILE_HIDDEN` = `en`
  - **Rilis:** aman naik ke mana pun selama flag masih `true`. Saat tombol nanti ditampilkan, user lama yang belum pernah memilih bahasa akan melihat aplikasi dalam bahasa Indonesia.

#### 🐛 Halaman Home Tidak Ikut Berganti Bahasa

- **Deskripsi:**
  - **Masalah:** di halaman Home website publik, setelah tombol ID/EN di Navbar ditekan, Navbar dan Footer berganti bahasa tetapi tombol "Coba Gratis" di hero, teks tombol sticky, bagian "Masih ragu? Mulai dengan paket Gratis Sekarang!", dan "Dipercaya Oleh 1000+ Bisnis di Indonesia" tetap bahasa Indonesia. Halaman Price, Company, Produk, dan Solusi sudah benar.
  - **Root Cause:** teks website publik dibaca dari objek `strings` saat render. `HomeClient` membaca objek itu tetapi tidak mendengarkan perubahan bahasa, dan induknya adalah server page, sehingga Home beserta `ClientLogos` dan `PricingTrial` di dalamnya tidak dirender ulang. Hal yang sama ada di tombol WhatsApp melayang (induknya `AuthenticatedLayout` juga tidak mendengarkan), walaupun teksnya kebetulan sama di kedua bahasa.
  - **Perbaikan:** `HomeClient` dan `WhatsAppFloatingButton` kini memanggil `useLanguage()`, pola yang sudah dipakai `CTA` dan `FAQ`. Komponen lain yang membaca `strings` sudah ikut berganti lewat induknya (dicek satu per satu), jadi tidak diubah.
  - **Impact:** semua teks Home berganti bersamaan dan tetap dalam bahasa yang dipilih saat pindah ke halaman lain. HTML yang dikirim server tidak berubah: tetap `lang="id"`, judul dan teks bahasa Indonesia, jadi SEO tidak terpengaruh.

#### 💄 Nama Menu Sidebar dan Settings

- **Deskripsi:**
  - **Nama Inggris yang berubah (terlihat oleh semua user, karena aplikasi sekarang bahasa Inggris):**
    - Sidebar › Sales: "Persetujuan Quotation" menjadi **Quotation Acceptance**.
    - Menu Settings: "Setup Cepat" menjadi **Quick Setup**.
  - **Nama Indonesia (hanya terlihat setelah tombol bahasa ditampilkan):** Leads = **Calon Klien**, Quotations = **Penawaran**, Quotation Acceptance = **Persetujuan Penawaran**, Data Intelligence = **Inteligen Data**, Support = **Bantuan**, Key People = **Tokoh Kunci**, Quick Setup = **Setup Cepat**. WhatsApp Marketing dan Email Marketing tetap sama di kedua bahasa.
  - **Technical Notes:** nama Inggris di `lib/config/sidebarNav.ts` dan `lib/config/settingsNav.ts`; terjemahan di `navLabels` pada `lib/constants/i18n/id.ts` (kuncinya ikut diganti untuk dua nama Inggris yang berubah). Judul halaman Persetujuan Quotation dan Setup Cepat belum ikut berubah.

#### 🐛 Nama Menu Sidebar Terpotong

- **Deskripsi:**

  - **Masalah:** menu induk di Sidebar tampil terpotong, misalnya "WhatsApp Marketing" terbaca "WhatsApp Marketin", tanpa tanda apa pun.
  - **Root Cause:** teks menu induk (yang punya panah) dibatasi lebar tetap 140px untuk animasi buka/ciut Sidebar, padahal ruang yang tersedia di samping ikon dan panah sekitar 164px.
  - **Perbaikan:** teks menu mengambil seluruh ruang yang tersedia; nama yang masih terlalu panjang diakhiri "…". Menu tanpa panah (sebelumnya dibatasi 180px) memakai aturan yang sama. Animasi buka/ciut Sidebar tetap.
  - **Impact:** nama menu tampil utuh di kedua bahasa. Bug ini juga ada di mode Inggris sebelum terjemahan.
- **🧪 Testing:** Vitest 4 tes baru (17 tes bahasa lulus; seluruhnya 1289 dari 1290 lulus, satu yang gagal adalah tes lama `themeSwitch` yang memang gagal selama flag itu `false` di dev). 1 dari 1 mutasi tertangkap (aplikasi tidak lagi Inggris selama tombol disembunyikan), dan 3 `@ts-expect-error` membuktikan kunci yang salah ketik, kunci grup, dan nama menu ditolak TypeScript. tsc bersih, lint bersih (memakai `next/core-web-vitals` saja). Chrome headless di dev server: sebelum perbaikan, setelah tombol EN ditekan, 5 dari 5 teks Home tetap Indonesia; sesudah perbaikan, 5 dari 5 teks Home berganti ke Inggris dan tetap Inggris setelah pindah ke `/price` lewat link. HTML server `/`, `/price`, `/company` identik dengan sebelum perubahan (`lang="id"`, judul dan seluruh teks sama). `<T>` belum dipakai di halaman mana pun; pengecekan di browser dilakukan saat halaman pertama memakainya. Tes manual: semua nama menu Sidebar dan Settings di kedua bahasa sudah dicek (lolos); tes Home, perpindahan halaman, dan HTML untuk Google belum.

---

## [1.160.0] - 2026-12-03

### Detail Versi 1.160.0

#### 🛍️ Web Widget: Kartu Produk Selalu di Bawah Chat

- **Deskripsi:**

  - **Masalah (temuan PO):** di halaman produk, begitu pengunjung klik salah satu pertanyaan di kartu produk, chat terbuka dan kartu beserta pertanyaan lainnya hilang. Pengunjung tidak bisa lanjut bertanya yang lain.
  - **Sekarang:** hanya ada satu kartu, dan kartu itu selalu menjadi elemen paling bawah di chat. Kartu mengikuti halaman yang sedang dibuka pengunjung.
    - Pesan pengunjung (klik pertanyaan atau ketik sendiri) dan balasan bot atau agen masuk di atas kartu. Kartu tidak pernah disembunyikan selama menunggu balasan.
    - Kartu tidak lagi masuk ke riwayat chat sesuai waktu, jadi tidak menumpuk saat pengunjung berpindah produk.
  - **Kartu penuh dan kartu ringkas:**
    - **Penuh** ("Anda sedang melihat", nama, ringkasan, pertanyaan): di Home, dan di chat sampai pengunjung mengirim pesan di halaman produk itu.
    - **Ringkas** (nama, ringkasan produk, pertanyaan; tanpa "Anda sedang melihat", jarak lebih rapat): setelah pengunjung mengirim pesan di halaman produk itu, supaya jawaban bot tetap mudah dibaca. Informasi produk tetap tampil, tidak disembunyikan di balik tombol.
  - **Pertanyaan yang sudah diklik** hilang dari kartu selama pengunjung masih di halaman itu. Setelah pindah halaman lalu kembali (atau halaman dimuat ulang), semua pertanyaan muncul lagi.
  - Kartu menampilkan 5 pertanyaan pertama, dan sisanya dibuka dengan tombol "Lihat semua (n)". Quick action di Home tetap terlihat di bawah kartu.
  - **Tombol ✕ di kartu:**
    - Kartu disembunyikan selama pengunjung masih di halaman itu. Di Home, sapaan biasa kembali.
    - Kartu muncul lagi setelah pengunjung pindah halaman lalu kembali, atau setelah halaman dimuat ulang.
    - Pindah ke produk lain selalu memunculkan kartu produk itu, walaupun kartu sebelumnya ditutup.
  - **Berpindah halaman:** halaman tanpa penanda URL tidak menampilkan kartu; produk lain menampilkan kartunya; kembali ke produk pertama menampilkan kartunya lagi.
  - **Diingat bersama sesi chat** (`page_cards` di localStorage): produk mana yang sudah ditanya, supaya kartunya tetap ringkas saat pengunjung kembali ke produk itu dari halaman lain. Direset saat chat baru dimulai.
  - **Chat kosong tanpa Home** (Home dimatikan) sekarang juga menampilkan kartu penuh. Sebelumnya tidak ada kartu sama sekali.
  - **Chat tidak lagi melompat ke bawah sendiri** (temuan user). Sebelumnya setiap perubahan di chat (pesan terkirim, waktu "Mengirim…" berganti jam, jawaban masuk) memaksa scroll ke paling bawah.
    - Klik pertanyaan di kartu: tidak ada scroll. Pertanyaan muncul di tempat kartu tadi, kartu turun ke bawahnya.
    - Status pesan berubah dan jawaban bot/agen masuk: posisi baca pengunjung tetap.
    - Pesan yang diketik sendiri: chat digeser secukupnya hanya kalau pesan itu jatuh di luar layar.
    - Tetap ke paling bawah saat panel dibuka, saat pindah dari Home ke chat, dan saat riwayat chat pertama kali dimuat.
  - **Jawaban bot tidak muncul sampai halaman di-refresh** (temuan user di DEV). Jawaban sudah tersimpan dan terlihat di Inbox, tetapi frame WebSocket-nya tidak sampai ke widget.
    - BE menyimpan jawaban bot (jawaban pertanyaan kartu, jawaban KB/AI) sebelum `POST /public/widget/messages` membalas.
    - Sekarang widget membaca riwayat chat sekali (`GET /public/widget/conversation`) setelah setiap pesan lanjutan terkirim, jadi jawaban tetap muncul walaupun frame WebSocket hilang.
    - Frame WebSocket yang datang belakangan tidak membuat jawaban dobel (disaring berdasarkan id).
  - Hanya perubahan widget; tidak ada perubahan API.
- **🧪 Testing:**

  - `lib/utils/widgetPageContext.test.ts`: tes kartu lama (sisipan per waktu) diganti tes memori kartu, pertanyaan tersisa, dan "Lihat semua". 14 tes lulus.
  - Cek browser dengan API tiruan (widget hasil build, halaman uji):
    - Home: kartu penuh dengan 5 pertanyaan + "Lihat semua (7)", ✕ mengembalikan sapaan, quick action tetap ada;
    - klik pertanyaan: kartu ringkas menjadi elemen terakhir, ringkasan produk tetap tampil, pertanyaan tadi hilang dari kartu;
    - ketik pesan sendiri: kartu tetap terakhir, hanya satu kartu;
    - ✕ di chat, pindah ke Produk B (kartu penuh B), halaman tanpa penanda (tanpa kartu), kembali ke A (kartu ringkas A);
    - kembali ke A dan muat ulang halaman: kartu ringkas A dengan semua pertanyaan lagi;
    - scroll: setelah pengunjung menggulir ke atas, pesan yang diketik digeser masuk layar sekali lalu diam saat statusnya berubah; klik pertanyaan tidak menggeser chat sama sekali;
    - WebSocket tiruan: jawaban live tampil; saat frame jawaban kedua sengaja dihilangkan, jawaban tetap tampil dari riwayat; frame yang datang belakangan tidak membuat dobel.
  - `tsc` bersih, ESLint bersih untuk file yang berubah, `npm run build:widget` berhasil.

---

## [1.159.2] - 2026-12-02

### Detail Versi 1.159.2

#### 🌙 Dark Mode Website Publik, Tahap 3: Empat Halaman Produk

- **Deskripsi:**

  - **Masuk daftar siap gelap:** `/produk` (CRM Sales, CRM Services, Omnichannel, Ticket).
  - **Warna tetap di `sx` diganti** dengan cara yang sama seperti tahap 2 (`var(--dk-…, warnaAsli)`; mode terang tidak berubah):
    - kartu fitur, tabel perbandingan, FAQ, visual kolaborasi dan integrasi di `crm-sales`, `crm-services`, `public-omnichannel`, `ticket-public`;
    - tombol putih di panel CTA biru (`*Cta.tsx`) sengaja dibiarkan putih.
  - **Kolom unggulan tabel perbandingan** (`#F5F7FF`, tint biru sangat muda) jadi tint biru gelap. Sebelumnya kolom "SmartSales CRM Services" putih dengan teks terang, tidak terbaca.
  - **Blok "Pelajari lebih lanjut / Panduan …"** (`components/layout/RelatedReading.tsx`, dipakai di beberapa halaman) ikut gelap.
  - **Kotak ikon di kartu fitur** (temuan user: tiga kotak masih pastel terang). Warnanya datang dari data (`iconBg: '#ECFDF5'` dst.), jadi tidak tertangkap skrip.
    - Helper baru `pastelTileSx()` di `lib/constants/theme.ts`: pastel tetap di mode terang; di mode gelap warna permukaan gelap dengan sedikit rona pastelnya, satu tingkat lebih gelap dari kartu, sehingga semua kotak seragam dan ikon tetap berwarna.
    - Dipakai di `CrmSalesFeatures`, `CrmServicesFeatures`, `OmniIntegration`, `TicketFeatures`. Pola yang sama (`iconBg`, `bgTint`) ada di 14 halaman Solusi untuk tahap 4.
  - **Hotfix lint:** tanda kutip di contoh pesan pelanggan pada visual tiket (`TicketHero.tsx`) diganti `&quot;` (`react/no-unescaped-entities`, error lama). Tampilan sama.
- **🧪 Testing:**

  - `lib/utils/theme.test.ts`: `/produk/*` ikut pilihan. 9 tes lulus; 1 tes flag lama gagal seperti sebelumnya.
  - `lib/constants/theme.test.ts`: +1 tes `pastelTileSx`.
  - Screenshot satu halaman penuh keempat halaman Produk di mode gelap: tabel, FAQ, kartu, visual, dan blok Panduan terbaca.
  - `tsc` bersih, ESLint bersih untuk semua file publik yang berubah.

---

## [1.159.1] - 2026-12-02

### Detail Versi 1.159.1

#### 🌙 Dark Mode Website Publik, Tahap 2: Navbar, Beranda, Price, Company

- **Deskripsi:**

  - **Masuk daftar siap gelap:** `/` (Beranda), `/price`, `/company`.
    - Beranda dicocokkan **persis** lewat daftar baru `DARK_READY_PUBLIC_EXACT`, karena prefix `/` akan mencakup semua halaman.
    - `isDarkReadyPath()` dan skrip anti-kedip ikut.
  - **Navbar:**
    - tombol tema (ikon matahari/bulan) di samping tombol bahasa;
    - latar Navbar dan drawer mobile memakai `background.paper` dari tema MUI, bukan `#ffffff` tetap.
  - **Warna tetap di `sx` diganti otomatis.** Teks gelap (`#333`, `#1F2937`, `rgba(38, 43, 67, 0.9)`…), teks abu (`#666`, `#64748B`…), kartu putih, isian abu muda, dan garis tipis menjadi `var(--dk-…, warnaAsli)`.
    - Di mode terang warna asli dipakai (sama persis); di mode gelap token gelap yang sudah ada.
    - File: `Productivity`, `HomeClient` (bar CTA mobile), `Hero` (kartu "$13.4k" dan "Selamat…"), `FAQ`, `CTA` (form "Bagikan ide Anda"), `ClientLogos`, `PricingCards`, `PricingTabs`.
    - Tombol putih di atas panel biru (hero, Company hero/CTA) dan Footer (sudah gelap) sengaja tidak diubah.
  - **Logo klien:** kotaknya tetap terang (abu sangat muda) di mode gelap, karena file logo dibuat untuk latar putih dan tenggelam di kotak gelap.
  - **Visual di slider hero Beranda** (19 slide: Beranda, 4 Produk, 14 Solusi). Slider memakai visual dari halaman Produk dan Solusi, jadi visual itu ikut digelapkan sekarang:
    - **Sebelumnya:** kartu putih dengan isian yang ikut gelap jadi "kotak hitam di kartu putih" (contoh: kartu tiket).
    - **Sekarang:** kartu, isian, teks, dan garis ikut gelap di semua 18 visual (`*HeroVisual` di `crm-sales`, `crm-services`, `public-omnichannel`, `ticket-public`, `solution-*`, `solusi/*`).
    - Kartu kolom pastel (Negosiasi, Berhasil) tetap pastel dengan teks gelap, masih terbaca.
    - Gelembung balasan agen di visual Omnichannel memakai tint biru gelap dengan teks terang.
    - Isi lain halaman Produk/Solusi tetap untuk tahap berikutnya.
- **🧪 Testing:**

  - `lib/utils/theme.test.ts`: daftar halaman diperbarui (`/`, `/price`, `/company` ikut pilihan; `/blog`, `/solusi`, `/produk`, `/help` tetap terang; `/` tidak mencakup `/blog/x` di skrip boot). 9 tes lulus; 1 tes flag lama gagal seperti sebelumnya (`themeSwitch` `false` di dev).
  - Screenshot satu halaman penuh: Beranda, Price, Company di mode gelap (judul, FAQ, form, kartu harga, logo terbaca) dan Beranda di mode terang (tidak berubah).
  - Screenshot slide hero mode gelap: Beranda, CRM Sales, CRM Services, Omnichannel, Ticket, Keuangan sudah dilihat. 13 visual Solusi lain diproses dengan pola yang sama tetapi belum dilihat satu per satu.
  - `tsc` bersih, ESLint bersih.

---

## [1.159.0] - 2026-12-02

### Detail Versi 1.159.0

#### 🌙 Dark Mode Website Publik, Tahap 1: Login, Register, Lupa Password, Akun

- **Deskripsi:**

  - **Kebutuhan:** tema gelap juga untuk website publik, bertahap per kelompok halaman. Keputusan user:
    - tombol tema di Navbar, dengan satu pilihan yang sama untuk website dan aplikasi;
    - pengunjung baru selalu terang;
    - semua halaman publik ikut, termasuk Help Center, Quotation, CSAT, dan lead magnet;
    - urutan: Login dulu, lalu Beranda.
  - **Cara bertahapnya:** daftar baru `DARK_READY_PUBLIC_PREFIXES` + `isDarkReadyPath()` di `lib/config/appRoutes.ts`.
    - Tema gelap dan tombolnya hanya aktif di halaman aplikasi dan halaman publik yang sudah ada di daftar ini.
    - Halaman publik lain tetap terang dan tidak menampilkan tombol, sampai gilirannya.
    - `effectiveTheme()` dan skrip anti-kedip (`themeBootScript`) memakai aturan yang sama.
  - **Tahap 1 (masuk daftar):** `/login`, `/register`, `/forgot-password` (termasuk Verify OTP), `/new-password`, `/email-verification`.
    - Halaman-halaman ini tidak punya Navbar, jadi tombol tema ditaruh di pojok kanan atas lewat layout `(auth)` dan `(account)`.
    - `ThemeSwitch` sekarang tersembunyi di halaman yang belum siap gelap.
    - Latar halaman `bg-[#F5F6FA]` / `bg-[#F5F5FA]` jadi latar gelap lewat aturan global. Sisanya (kartu putih, input, teks) sudah tertangani aturan global yang ada.
  - **Navbar dan Footer pindah ke tahap 2.** Keduanya hanya tampil di halaman yang belum siap gelap, jadi warnanya baru bisa dilihat bersama Beranda.
- **🧪 Testing:**

  - `lib/utils/theme.test.ts`: tes aturan halaman diperbarui:
    - login/register/forgot/new-password/email-verification ikut pilihan;
    - `/`, `/price`, `/blog`, `/solusi` tetap terang;
    - skrip boot sama.
  - 13 tes lulus. 1 tes yang gagal adalah tes lama "the switch is hidden for now", karena `themeSwitch` sedang `false` di dev, sesuai keputusan sebelumnya.
  - Tes browser (pilihan Dark tersimpan):
    - login, register, dan lupa password gelap dengan tombol tema;
    - beranda tetap terang tanpa tombol;
    - klik tombol di login → kembali terang dan tersimpan.
  - `tsc` bersih, ESLint bersih.

---

## [1.158.3] - 2026-12-02

### Detail Versi 1.158.3

#### 🐛 Logout: "Kembali ke Beranda" Tidak Lagi Berkedip ke Dashboard

- **Deskripsi:**

  - **Masalah:** setelah logout dari menu profil, klik **Kembali ke Beranda** di halaman login hanya berkedip: URL sempat pindah ke `/dashboard` lalu kembali ke `/login`.
  - **Root Cause (dugaan kuat, belum direproduksi di browser):** logout hanya mengosongkan state lalu pindah ke `/login` lewat navigasi client-side. Router cache Next.js masih menyimpan jawaban server dari saat masih login, yaitu `/` → `/dashboard` (middleware mengalihkan user yang login). Klik `/` memakai jawaban lama itu, lalu halaman dashboard melihat user sudah logout dan mengembalikannya ke `/login`. Cookie sendiri sudah terhapus dengan benar.
  - **Perbaikan:** `logout()` di `lib/context/AuthContext.tsx` sekarang memuat ulang halaman penuh ke `/login` (`window.location.replace`), sehingga cache rute dari sesi lama ikut hilang. Ini cara yang sama dengan logout setelah deactivate akun di halaman Profile.
    - Hanya dari halaman aplikasi (`isAppPath`). Cookie kedaluwarsa yang ketahuan di halaman publik (mis. blog) tetap membiarkan pengunjung di halamannya.
  - **Impact:** logout terasa sebagai satu kali muat ulang halaman, bukan perpindahan halus.
- **🧪 Testing:**

  - `tsc` bersih, ESLint bersih.
  - **Cek manual:** login, buka beberapa halaman, logout dari menu profil, lalu di halaman login klik **Kembali ke Beranda** → halaman beranda publik terbuka tanpa berkedip ke dashboard.

---

## [1.158.2] - 2026-12-02

### Detail Versi 1.158.2

#### 🌙 Dark Mode: Data Intelligence (Companies, People), Settings › Roles, Settings › Billing

- **Deskripsi:**

  - **Masalah:** di mode gelap, beberapa bagian keempat halaman ini masih memakai warna terang yang ditulis langsung di kode, sehingga tampil seperti tempelan putih/pastel di atas latar gelap.
  - **Perbaikan:**
    - **Chip pastel** (Industry, Status, confidence di tabel Companies; seniority "C-Suite" dll. di People; peran Administrator/Manager/Support di Roles dan dialog Add Permissions): helper baru `pastelChipSx()` di `lib/constants/theme.ts`. Di mode terang chip tetap pastel yang sama; di mode gelap jadi tile tipis dengan teks lebih terang (`darkChip()`), sama seperti chip di halaman lain. Daftar status khusus di `CompanyTable` juga dirapikan jadi satu tabel warna.
    - **Tab Discover / Saved / Lists** (Companies): latar abu-abu muda dan tab terpilih putih → warna permukaan gelap, teks terang.
    - **Kotak Min / Max di filter Employee Count** (Companies): sejak awal (Feb 2026) berwarna `bg-gray-800` (hitam) di tema **terang** juga, tidak serasi dengan filter lain. Sekarang biru muda dengan angka biru (`bg-[#EEF2FD] text-[#3E63D8]`) mengikuti slider; di tema gelap otomatis jadi tint biru gelap lewat aturan global yang sudah ada. Ini satu-satunya perubahan yang juga terlihat di tema terang.
    - **Chip permission** di tabel Roles: latar, teks, dan garis memakai token gelap.
    - **Billing:** kartu Current Plan, kotak "Cycle Ends At", ikon plan, dan tombol "Current Plan" di kartu Free Trial memakai token gelap. Kartu Exclusive (biru) tidak berubah.
    - **Global (`app/globals.css`):** `text-[#262B43]/90` (12 tempat, mis. dialog Add/Edit Role) ikut jadi teks terang, dan garis pemisah `bg-[#E2E8F0]` jadi garis gelap.
  - **Mode terang tidak berubah**, kecuali kotak Min / Max di atas (warna terang lain tetap sebagai nilai cadangan).
- **🧪 Testing:**

  - `lib/constants/theme.test.ts`: +1 tes `pastelChipSx` (8 tes lulus bersama tes palet gelap).
  - Screenshot mode gelap dengan API tiruan: Billing (kartu gelap), tab Companies (gelap), Roles (tabel + header); filter Employee Count di tema terang dan gelap. Chip berwarna belum terlihat di screenshot karena data tiruannya kosong; perlu dicek manual dengan data DEV.
  - `tsc` bersih, ESLint tanpa error (1 peringatan lama `react-hooks/exhaustive-deps` di `CompaniesWorkspaceClient.tsx` baris 337, bukan dari perubahan ini).

---

## [1.158.1] - 2026-12-02

### Detail Versi 1.158.1

#### 💄 Web Widget: Avatar Bot di Chat Memakai Foto dari Settings

- **Deskripsi:**

  - **Masalah:** avatar kecil di samping pesan bot selalu ikon robot (dari redesign 1.152.0), walaupun **Bot Avatar URL** di Settings › Web Widget sudah diisi dan header sudah memakai foto itu.
  - **Perubahan:** jika Bot Avatar URL diisi, avatar di samping pesan bot memakai foto yang sama dengan header. Jika kosong, tetap ikon robot. Jika foto gagal dimuat, yang terlihat warna brand.
  - **Keamanan:** URL ketikan admin masuk ke stylesheet, jadi hanya `http(s)` dan data gambar base64 yang dipakai. Karakter yang bisa merusak `url("...")` (`"`, `'`, `(`, `)`, `\`, `<`, `>`) di-encode. Dikerjakan oleh `botAvatarCss()` di `lib/utils/widgetHeader.ts`.
  - Tombol peluncur tetap ikon chat (1.157.1).
- **🧪 Testing:**

  - `lib/utils/widgetHeader.test.ts`: +5 tes `botAvatarCss` (URL biasa, karakter berbahaya di-encode termasuk backslash, data base64, `javascript:`/relatif/kosong → ikon robot).
  - Tes browser dengan API tiruan: config dengan Bot Avatar URL → aturan CSS avatar pesan bot memakai URL itu; tanpa URL → ikon robot; peluncur tetap tanpa foto.
  - `tsc` bersih, ESLint bersih, `npm run build:widget` sukses.

---

## [1.158.0] - 2026-12-02

### Detail Versi 1.158.0

#### ✨ Web Widget: Warna Gradasi Pilihan Sendiri (Gradient Color)

- **Deskripsi:**

  - **Kebutuhan:** tenant bisa memilih warna kedua gradasi widget sendiri (BE v1.176.0, field `brand_gradient_color`, format `#RRGGBB` atau `null`).
  - **Settings › Web Widget**, di bawah Brand Color:
    - Toggle **Gradient** (mati = `null`) + color picker **Gradient Color**. Toggle menyala saat halaman dibuka jika warnanya sudah tersimpan.
    - Pertama kali dinyalakan, warnanya hijau logo `#5BC557`. Dimatikan lalu dinyalakan lagi, warna terakhir kembali.
    - Ada pratinjau batang gradasi dari Brand Color ke warna pilihan.
    - Validasi `#RRGGBB` sebelum simpan.
    - Toggle hanya tampil jika BE sudah mengirim field ini, karena API lama membuangnya saat simpan.
  - **Widget** (`widget/src/widget.ts`):
    - **Gradient menyala:** gradasi dari Brand Color ke Gradient Color di semua tempat yang bergradasi sejak 1.152.0: header, launcher, gelembung pesan pengunjung, tombol kirim, tombol "Mulai chat", "Ya, hubungkan", hover chip, dan avatar bot.
    - **Gradient mati (`null`):** semua tempat itu memakai **Brand Color polos**, tanpa gradasi.
    - ⚠️ **Dampak:** gradasi otomatis 1.152.0 (biru logo → toska) dihapus. Semua widget yang belum mengisi Gradient Color, termasuk widget lama, akan tampil polos setelah rilis.
  - **Teks tetap terbaca:** warna yang terlalu terang untuk teks putih digelapkan sedikit, dengan rona yang sama, sampai kontras minimal 3:1 (WCAG untuk teks besar/ikon). Contoh: `#5BC557` (kontras 2,2:1) menjadi `#4DA74A`. Pratinjau di Settings menampilkan warna hasil akhir yang sama.
  - Fungsi warna bersama di `lib/utils/widgetColors.ts` (`isHexColor`, `readableGradientEnd`), dipakai widget dan Settings.
  - **Beda dengan usulan BE:** BE mengusulkan gradasi hanya di header + launcher. Keputusan user: gradasi dipakai di semua tempat yang bergradasi, supaya tampilan seragam. Kalau mati, polos seperti usulan BE.
- **🧪 Testing:**

  - `lib/utils/widgetColors.test.ts`: 5 tes (format `#RRGGBB` saja, warna gelap tidak diubah, hijau logo digelapkan tetap hijau ≥ 3:1, putih/kuning aman).
  - Tes browser dengan API tiruan:
    - Settings: toggle mati tanpa picker; nyala → picker `#5BC557` + pratinjau; Save → PUT `"#5BC557"`; dimatikan → PUT `null`.
    - Widget dengan `#5BC557`: launcher dan header berakhir di `rgb(77,167,74)` (kontras ≥ 3:1).
    - Widget tanpa Gradient Color: header, launcher dan tombol "Mulai chat" polos `rgb(84,121,238)`, tanpa gradasi.
  - `tsc` bersih, ESLint bersih, `npm run build:widget` sukses.

---

## [1.157.2] - 2026-12-02

### Detail Versi 1.157.2

#### 💄 Kartu Produk Widget: Semua Pertanyaan Tampil

- **Deskripsi:**

  - **Masalah:** kartu produk hanya menampilkan 2 pertanyaan pertama, padahal artikel bisa punya sampai 20. Angka 2 berasal dari rancangan awal (kartu ringkas), bukan permintaan PO.
  - **Keputusan:** PO tidak menentukan jumlahnya, jadi tidak ada alasan membatasi. Semua pertanyaan yang diisi admin ditampilkan.
  - **Perubahan:** kartu menampilkan **semua** pertanyaan artikel, sesuai urutan di editor. Tombol-tombolnya turun ke baris berikutnya bila tidak muat.
    - `lib/utils/widgetPageContext.ts`: `PAGE_CARD_QUESTIONS` 2 → 20, sebagai batas pengaman saja (sama dengan maksimal pertanyaan per artikel).
    - Teks bantuan di form Questions & answers diganti: "They appear as buttons on the widget's product card in this order".
  - **Butuh BE:** `CARD_QUESTION_COUNT` di BE masih 2, jadi sampai BE ikut diubah, widget tetap hanya menerima 2 pertanyaan.
- **🧪 Testing:**

  - `lib/utils/widgetPageContext.test.ts`: tes diganti menjadi "semua pertanyaan, berurutan", ditambah batas 20 (7 tes, lulus). `tsc` bersih, ESLint bersih, `npm run build:widget` sukses.
  - **Cek manual (setelah BE):** artikel dengan 5 pertanyaan → kartu menampilkan 5 tombol sesuai urutan editor.

---

## [1.157.1] - 2026-12-02

### Detail Versi 1.157.1

#### 💄 Web Widget: Tombol Peluncur Kembali ke Ikon Chat

- **Deskripsi:**

  - **Masalah:** sejak widget memakai avatar bot, tombol bulat di pojok situs (saat widget tertutup) menampilkan foto avatar. Menurut user, ikon chat seperti sebelumnya lebih bagus dan lebih jelas sebagai tombol chat.
  - **Perubahan:** tombol peluncur **selalu** menampilkan ikon chat, dan berubah menjadi panah bawah saat terbuka. Avatar bot tetap tampil di **header panel saat widget dibuka**, tidak berubah.
  - **Technical Notes:** cabang foto di pembuatan `.bubble-face` serta CSS `.bubble-face.photo` dan `.bubble img` dihapus dari `widget/src/widget.ts`.
- **🧪 Testing:**

  - `tsc --noEmit` bersih, `npm run build:widget` sukses.
  - **Cek manual:** widget dengan Bot Avatar URL terisi → tombol tertutup berupa ikon chat; klik → header panel menampilkan avatar bot.

---

## [1.157.0] - 2026-12-02

### Detail Versi 1.157.0

#### ✨ Web Widget: Kartu Produk dari Halaman yang Sedang Dibuka (Mode URL)

- **Deskripsi:**

  - **Kebutuhan:** PO ingin widget tahu pengunjung sedang melihat produk/jasa apa, lalu menjelaskannya dari Knowledge Base tanpa pengunjung harus bertanya dulu.
  - **Perubahan di `widget/src/widget.ts`** (hanya jika widget memakai mode `url`; mode `off` atau API lama = widget persis seperti sebelumnya, tanpa request tambahan):
    - **Saat panel dibuka:** widget mengirim `POST /public/widget/page-context` dengan URL halaman lengkap. Pengunjung yang tidak membuka widget tidak menimbulkan request apa pun.
    - **Layar awal:** jika ada artikel untuk URL itu, sapaan + headline + subtext diganti **satu kartu produk**: "Anda sedang melihat", nama produk, Excerpt (maks. 2 baris), dan maks. 2 tombol pertanyaan. Quick actions, kartu "Butuh bantuan lain?" dan kolom ketik tidak berubah. Jika pengunjung sudah mulai mengetik, layar tidak diganti di bawah jarinya.
    - **Klik pertanyaan:** teks pertanyaan terkirim sebagai pesan pengunjung dengan `faq_article_id` + `faq_item_id`. BE membalas dengan jawaban yang tersimpan di artikel.
    - **Pesan yang diketik** membawa `context_article_id`, sehingga BE memakai artikel halaman itu sebagai acuan pertama.
    - **Pindah halaman saat panel terbuka** (situs SPA seperti React/Next): URL dicek tiap 1 detik **hanya selama panel terbuka**. Jika produknya berganti, muncul kartu kecil "Anda sekarang melihat" di chat. Kartu ini hanya tampilan, tidak disimpan sebagai pesan, dan tidak muncul lagi saat reload di produk yang sama (id produk terakhir disimpan bersama sesi).
    - **Hasil per URL disimpan di memori** selama halaman terbuka. Request yang gagal tidak pernah ditampilkan ke pengunjung (layar awal biasa).
  - Logika murni dipisah ke `lib/utils/widgetPageContext.ts`: membaca balasan BE, aturan "kartu hanya jika produk berganti", dan penempatan kartu di antara pesan menurut waktu.
  - **Butuh BE:** `page-context` serta field baru di `/start` dan `/messages`. Sebelum BE naik, mode `url` tidak bisa dipilih (lihat 1.154.0), jadi tidak ada efek ke pengunjung.
- **🧪 Testing:**

  - `lib/utils/widgetPageContext.test.ts`: 6 tes. Cek mutasi: membuang aturan "hanya jika produk berganti" membuat tesnya gagal.
  - Tes browser dengan API tiruan, halaman uji + `public/widget.js` hasil build:
    - **Mode URL, 12 cek lulus:**
      - panel tertutup → 0 request;
      - dibuka → 1 request dengan URL lengkap;
      - kartu menggantikan sapaan, Quick actions tetap;
      - klik pertanyaan → `/start` membawa id pertanyaan + konteks;
      - `pushState` ke produk lain → 1 kartu "Anda sekarang melihat";
      - pesan ketik membawa konteks produk baru;
      - URL yang sama tanpa `?utm_source` → tidak ada kartu (cocok persis);
      - panel ditutup → perubahan URL tidak memicu request.
    - **Mode Off, 4 cek lulus:** tanpa request, layar awal seperti biasa.
  - `tsc --noEmit` bersih, ESLint file baru bersih, `npm run build:widget` sukses (98 KB).

---

## [1.156.0] - 2026-12-02

### Detail Versi 1.156.0

#### ✨ Artikel KB: Form Pertanyaan & Jawaban + Generate dengan AI

- **Deskripsi:**

  - **Kebutuhan:** kartu produk di widget butuh pertanyaan yang sering ditanyakan beserta jawabannya. Field `question_variants` yang sudah ada di BE tidak bisa dipakai, karena isinya cara lain menanyakan hal yang **sama** (untuk pencarian), tanpa jawaban, dan tidak pernah tampil ke pengunjung.
  - **Form baru "Questions & answers"** di editor artikel, di bawah Excerpt (`components/knowledge/ArticleFaqEditor.tsx`). **Field yang sudah ada tidak berubah.**
    - Baris bisa ditambah sampai 20. Tiap baris berisi pertanyaan (maks. 200) + jawaban (maks. 2000), tombol naik/turun (dua teratas tampil di widget), dan hapus. Artikel baru mulai dengan 1 baris kosong.
    - **Generate questions with AI** (`POST /knowledge/articles/ai/faq-questions`): aktif jika Title dan Body terisi. AI membaca Title, Body, Excerpt dan Locale. Hasilnya **ditambahkan** sebagai baris baru, tanpa menimpa baris lama dan tanpa pertanyaan yang sudah ada (perbandingan mengabaikan huruf besar/kecil dan tanda baca).
    - **Generate answer with AI** per baris (`POST /knowledge/articles/ai/faq-answer`): jawaban yang sudah ada hanya diganti setelah konfirmasi. Jika artikel tidak membahasnya, tampil peringatan dan jawaban tidak diubah.
    - **AI belum diatur** (`available: false`): toast yang sama dengan tombol "Generate with AI" di Body.
    - Keduanya membaca isi form saat itu, jadi bisa dipakai sebelum artikel disimpan. Hasil AI tidak tersimpan sampai klik Save.
  - **Simpan:**
    - baris kosong dibuang;
    - baris setengah terisi ditandai merah, dan tandanya hilang begitu dilengkapi;
    - artikel yang punya Page URLs wajib punya minimal 1 pasang;
    - `faq_items` dikirim dengan `id` lama, lalu id dari balasan BE diambil supaya simpan berikutnya mempertahankannya.
  - Logika form di `lib/utils/kbFaq.ts`.
  - **Butuh BE:** form ini hanya tampil jika `GET /knowledge/page-detection` ada. API lama: form tidak tampil dan `faq_items` tidak dikirim.
- **🧪 Testing:**

  - `lib/utils/kbFaq.test.ts`: 10 tes. Cek mutasi: membuang pengecekan duplikat membuat 2 tes gagal.
  - Tes browser editor dengan API tiruan, **19 cek lulus**:
    - AI menambah 2 pertanyaan dan melewati duplikat;
    - AI menjawab baris 2; baris 3 "Not in this article";
    - konfirmasi sebelum mengganti jawaban;
    - baris setengah terisi menahan Save;
    - PATCH berisi 3 item dengan `id` lama;
    - setelah urutan diubah, id dari BE tetap ikut.
  - API lama (404): form tidak tampil dan PATCH tanpa `faq_items`.

---

## [1.155.0] - 2026-12-02

### Detail Versi 1.155.0

#### ✨ Artikel KB: Field Page URLs (Deteksi Halaman, Mode URL)

- **Deskripsi:**

  - Field **Page URLs** di editor artikel (`components/knowledge/ArticlePageUrlsField.tsx`). Tampil hanya jika minimal satu web widget memakai mode URL (`GET /knowledge/page-detection` → `active_modes`).
  - **Pengisian:** tempel URL lengkap lalu Enter. Harus diawali `https://`, maks. 20 per artikel, tanpa duplikat di artikel yang sama. **URL tidak dirapikan** (query, huruf besar, garis miring disimpan apa adanya), karena BE mencocokkannya persis.
  - **Disimpan per mode:** `page_markers: { url: [...] }`, dan hanya dikirim saat field tampil. Jika semua widget Mati, field tersembunyi tapi **data di BE tidak dihapus**. Saat mode URL dinyalakan lagi, URL terakhir muncul kembali. Struktur ini siap untuk mode lain nanti tanpa mengganggu data mode URL.
  - **URL dipakai artikel lain** (409 `page_marker_taken`): chip yang bentrok ditandai merah dan muncul nama artikel pemiliknya. Tandanya hilang saat daftar URL diubah.
  - Tipe & helper bersama: `lib/utils/pageDetection.ts` (mode, validasi URL, baca 409), `lib/types/knowledge.ts`, `lib/api/knowledge.ts`, `lib/hooks/useKnowledge.ts`.
- **🧪 Testing:**

  - `lib/utils/pageDetection.test.ts`: 8 tes (mode lama/tidak dikenal = off, URL dengan/tanpa query dianggap berbeda, batas 20, baca 409).
  - Tes browser: URL tersimpan tampil; URL tanpa `https://` ditolak dengan pesan; PATCH berisi kedua URL; 409 menampilkan "already used on the article 'Artikel Lain'".
  - API lama (404): field tidak tampil dan PATCH tanpa `page_markers`.

---

## [1.154.0] - 2026-12-02

### Detail Versi 1.154.0

#### ✨ Settings › Web Widget: Pilihan Deteksi Halaman (Off / URL)

- **Deskripsi:**

  - Section baru **Page detection** di Settings › Web Widget (`components/omnichannel/PageDetectionSettings.tsx`), dengan dua pilihan: **Off** (default) dan **URL**.
  - Saat **URL** dipilih, muncul peringatan bahwa URL harus sama persis termasuk bagian setelah `?`, beserta link ke Knowledge Base.
  - Field `page_detection_mode` dikirim bersama config. Section **hanya tampil jika BE sudah mengirim field itu**, karena API lama membuangnya saat simpan dan pilihan akan kembali ke Off tanpa kabar.
  - Setelah simpan, cache mode di editor KB ikut di-refresh.
- **🧪 Testing:**

  - Tes browser dengan API tiruan: section tampil; peringatan muncul setelah memilih URL; PUT berisi `page_detection_mode: "url"` dan field lain tetap. API tanpa field → section tidak tampil.

---

## [1.153.6] - 2026-11-30

### Detail Versi 1.153.6

#### ✨ Ping Kehadiran Agen agar Status Otomatis Offline

- **Deskripsi:**

  - **Masalah:** status agen (Online/Away/Offline) hanya berubah kalau agen menekan tombolnya sendiri di Workspace. Agen yang sudah logout atau menutup browser tetap terbaca Online, jadi fotonya tetap tampil di web widget dan ia tetap bisa mendapat chat dari routing.
  - **Perbaikan (bersama BE):** dashboard sekarang mengirim ping `POST /agents/me/presence/heartbeat` (tanpa body) saat dibuka, lalu setiap 60 detik:
    - `lib/hooks/usePresenceHeartbeat.ts` (baru), dipasang di `components/layout/AuthenticatedLayout.tsx`, jadi berlaku di **semua halaman dashboard**, bukan hanya Workspace;
    - hanya untuk user dengan permission `omnichannel:use`, sama dengan tombol presence. Kalau BE tetap membalas 403, ping berhenti sampai halaman dimuat ulang;
    - tetap jalan di tab yang tersembunyi: browser memperlambat timer sampai ±1× per menit, masih di dalam batas BE 3 menit;
    - berhenti saat logout; ping yang gagal diabaikan tanpa toast; beberapa tab sekaligus tidak masalah;
    - `lib/api/agents.ts` → `sendPresenceHeartbeat()`; `AgentProfile` mendapat field `last_seen_at`.
  - Tombol Online/Away/Offline tidak berubah. Ping hanya mencatat waktu; status pilihan agen tetap.
  - **Rollout:** aturan BE "online = status Online + ping < 180 detik" masih dikunci saklar `AGENT_PRESENCE_HEARTBEAT_REQUIRED` (default mati). **Setelah versi ini live, kabari BE untuk menyalakan saklarnya.** Sebelum endpoint BE ter-deploy, ping dibalas 404 tanpa efek apa pun ke pengguna.
- **🧪 Testing:**

  - `tsc --noEmit` bersih, ESLint 4 file: tidak ada masalah.
  - Tes browser `/contact` dengan API tiruan: user dengan `omnichannel:use` mengirim ping saat halaman dibuka lalu di detik ke-63 (satu interval). User tanpa permission itu: 0 ping dalam 31 detik. Di mode dev, ping pertama terkirim dua kali karena React Strict Mode; di build produksi hanya sekali.
  - **Cek manual (setelah BE live):**
    - buka dashboard → tab Network menunjukkan `POST …/agents/me/presence/heartbeat` setiap ±60 detik, termasuk di halaman selain Workspace;
    - logout → ping berhenti;
    - setelah saklar BE menyala: set Online, tutup browser, tunggu ±3 menit → foto agen hilang dari widget.

---

## [1.153.5] - 2026-11-30

### Detail Versi 1.153.5

#### 💄 Semua Scrollbar Seperti Scrollbar Sidebar

- **Deskripsi:**

  - **Masalah (feedback PO):** scrollbar halaman dan tabel (misalnya Products) masih bawaan browser: lebar, kotak, dan selalu tampil. Ini tidak konsisten dengan sidebar, yang sejak 1.151.3 memakai scrollbar tipis yang hanya muncul saat kursor di atasnya.
  - **Perbaikan:** `app/globals.css` → satu aturan global di `@layer base` untuk **semua** area scroll (halaman, tabel vertikal/horizontal, dropdown, modal, panel):
    - tipis 6 px, bulat, warna slate seperti sidebar, dan ikut mode gelap;
    - **hanya muncul saat kursor di atas area tersebut**. Scrollbar halaman muncul selama kursor ada di dalam jendela;
    - warnanya sedikit lebih gelap saat scrollbar itu sendiri di-hover;
    - lebarnya tetap dicadangkan, jadi isi tidak bergeser saat scrollbar muncul, dan scroll dengan mouse/touchpad/keyboard tetap jalan saat scrollbar tersembunyi;
    - Firefox: `scrollbar-width: thin` dengan aturan hover yang sama.
  - **Catatan teknis:** Chrome tidak menggambar ulang scrollbar saat elemen yang di-scroll itu sendiri di-hover, hanya saat induknya di-hover. Karena itu aturannya `:hover > ::-webkit-scrollbar-thumb` (meng-hover area scroll berarti juga meng-hover induknya). Utility yang sudah ada (`scrollbar-on-hover` di sidebar, `scrollbar-hide`) tetap berlaku karena berada di layer utilities.
- **🧪 Testing:**

  - Tes Chrome headless di `/sales/product` (40 produk tiruan): kursor di sidebar → scrollbar tabel tidak terlihat, scrollbar halaman tipis terlihat; kursor di tabel → scrollbar vertikal dan horizontal tabel muncul tipis dan bulat. Tidak ada elemen yang memakai `scrollbar-width`/`scrollbar-color` standar, yang bisa mematikan gaya ini di Chrome.
  - **Cek manual:** Products, Contacts, dropdown panjang, modal panjang, dan mode gelap: scrollbar tersembunyi sampai kursor masuk area, lalu muncul tipis dan bulat.

---

## [1.153.4] - 2026-11-30

### Detail Versi 1.153.4

#### 🐛 Pencarian Tabel Mengirim Request di Setiap Huruf

- **Deskripsi:**

  - **Masalah:** di tabel yang mencari ke server (misalnya `/contact?q=tanaka`), mengetik dengan kecepatan normal mengirim satu request per huruf: `t`, `ta`, `tan`, `tana`, `tanak`, `tanaka`. Debounce sebenarnya ada, tapi hanya 300 ms, lebih pendek dari jeda antarhuruf orang mengetik biasa (±300–400 ms).
  - **Perbaikan:** `components/ui/super-table/hooks/useTableState.ts` → debounce pencarian default SuperTable naik dari **300 ms** ke **500 ms**. Berlaku untuk semua tabel SuperTable (Contact, Leads, Recipients, dll.); belum ada tabel yang mengatur `globalFilterDebounce` sendiri. Baris lama tetap tampil selama pencarian berjalan, jadi tabel tidak berkedip.
- **🧪 Testing:**

  - Tes browser `/contact` dengan API tiruan, mengetik "tanaka":
    | Jeda antarhuruf | Sebelum   | Sesudah             |
    | --------------- | --------- | ------------------- |
    | 120 ms          | 1 request | 1 request           |
    | 400 ms          | 6 request | **1 request** |
  - **Cek manual:** buka `/contact`, ketik nama dengan kecepatan biasa, dan lihat tab Network: hanya satu request `/contacts?...&search=` setelah berhenti mengetik.

---

## [1.153.3] - 2026-11-30

### Detail Versi 1.153.3

#### 🐛 Assigned To Lead: Daftar Orang Langsung Muncul Tanpa Mengetik

- **Deskripsi:**

  - **Masalah (feedback PO):**
    - di **Detail Lead**, dropdown Assigned To baru muncul setelah pengguna mengetik. Klik pada field yang kosong atau yang sudah berisi nama assignee tidak menampilkan apa pun;
    - di **Create Lead** dan **Detail Lead**, hanya 10 user pertama yang diambil lalu disaring di browser. User ke-11 dan seterusnya tidak pernah muncul walaupun namanya diketik lengkap.
  - **Perbaikan:** komponen bersama baru `components/lead-management/LeadAssigneePicker.tsx`, dipakai oleh `add-lead-form.tsx` dan `lead-detail-modal.tsx`:
    - saat field diklik/fokus, langsung tampil **5 orang teratas** tanpa perlu mengetik, termasuk saat field sudah berisi nama assignee saat ini;
    - saat mengetik, pencarian dikirim ke API (`GET /users?search=…&limit=5&scope=lead_assignee`, jeda 300 ms), jadi semua anggota perusahaan bisa dicari;
    - aturan scope tetap: Admin/Manager melihat semua anggota, role lain hanya dirinya sendiri;
    - tampilan baris tetap sama (nama, email, posisi), juga pesan Loading, error, dan "No users found";
    - logika daftar user lama di kedua form dihapus.
- **🧪 Testing:**

  - `tsc --noEmit` bersih; ESLint pada 3 file: 0 error (1 warning lama di `add-lead-form.tsx`, bukan dari perubahan ini).
  - **Cek manual:**
    - Create Lead → klik Assigned To tanpa mengetik → 5 orang muncul → pilih satu → tersimpan.
    - Detail Lead → klik Assigned To (berisi nama assignee) → 5 orang muncul → ketik nama user yang tidak ada di 5 teratas → user itu muncul → pilih → Save.
    - Login sebagai Staff → daftar hanya berisi dirinya sendiri.

---

## [1.153.2] - 2026-11-30

### Detail Versi 1.153.2

#### 🐛 Teks Tooltip "Volume by Priority" Tidak Terlihat di Mode Gelap

- **Deskripsi:**

  - **Masalah (feedback PO):** di Support › Analytics tab Tickets (`/support/analytics`, juga `/support/tickets/dashboard`), grafik **Volume by Priority** menampilkan tooltip yang angkanya (`count : 61`) berwarna hitam di atas latar gelap, jadi tidak terbaca.
  - **Penyebab:** setiap batang diberi warna sendiri lewat `Cell` (Low biru, Medium oranye, dst.), sehingga `Bar` tidak punya warna dasar. Recharts lalu memakai hitam untuk teks nilai di tooltip. Grafik lain tidak kena karena `Bar`-nya punya `fill`.
  - **Perbaikan:** `components/support/tickets/dashboard/TicketDashboardClient.tsx` → tooltip grafik ini memakai `itemStyle={{ color: "inherit" }}`, jadi teksnya mengikuti warna teks kartu: terang di mode gelap, gelap di mode terang.
- **🧪 Testing:**

  - **Cek manual:** `/support/analytics` tab Tickets, mode gelap → arahkan kursor ke batang Low/Medium/High/Urgent → label dan `count : N` terbaca. Ulangi di mode terang → teks tetap gelap dan terbaca.

---

## [1.153.1] - 2026-11-30

### Detail Versi 1.153.1

#### 🔧 Sembunyikan Kembali Tombol Light/Dark Sebelum Rilis ke PROD

- **Deskripsi:**

  - **Tujuan:** mode gelap belum selesai dicek di semua halaman. Selama ini tombolnya sengaja ditampilkan di DEV (`themeSwitch: false`) supaya progresnya bisa dilihat. Sebelum naik ke PROD, tombol itu disembunyikan lagi.
  - **Perubahan:** `lib/config/featureFlags.ts` → `HIDDEN_FEATURES.themeSwitch: true`.
  - **Dampak bagi pengguna:**
    - tombol Light/Dark di Topbar tidak tampil;
    - aplikasi selalu tampil terang, termasuk bagi pengguna yang sebelumnya sudah memilih Dark (pilihan yang tersimpan di browser diabaikan selama tombol disembunyikan, dan akan berlaku lagi saat tombol ditampilkan);
    - skrip awal yang memasang mode gelap sebelum halaman tampil tidak dimuat, jadi tidak ada kedipan gelap saat halaman dibuka;
    - pekerjaan mode gelap yang sudah ada (1.148.0–1.151.3) tetap di kode dan tidak berpengaruh selama tombol disembunyikan.
  - **Untuk menampilkan lagi:** ubah kembali ke `themeSwitch: false` (atau hapus barisnya) setelah semua halaman selesai dicek dalam mode gelap.
- **🧪 Testing:**

  - Vitest `lib/utils/theme.test.ts`: 10/10 lulus, termasuk "the switch is hidden for now" yang sebelumnya gagal selama tombol ditampilkan di DEV, dan "a hidden switch keeps everything light, whatever was saved".
  - **Cek manual:** buka halaman aplikasi mana pun → tombol bulan/matahari di Topbar tidak ada dan halaman terang. Di browser yang sebelumnya memakai Dark, halaman juga harus terang.

---

## [1.153.0] - 2026-11-27

### Detail Versi 1.153.0

#### ✨ Add Deal Multi-Produk + Rekomendasi Produk AI

- **Deskripsi:**

  - **Tujuan:** satu Client/Lead bisa langsung mendapat banyak produk dalam satu kali simpan. Setiap produk menjadi kartu pipeline sendiri di kolom stage masing-masing. Produk bisa diambil dari rekomendasi AI untuk lead tersebut.
  - **Alur baru Add Deal** (tombol **Add Deal** di Pipeline):
    1. **Step 1 – Client:** pilih Client/Account (lead Contacted/Qualified, sama seperti sebelumnya) dan Assign To (terisi otomatis dari PIC lead; hanya Admin/Manager yang bisa mengganti), lalu **Next step**.
    2. **Step 2 – Products:**
       - tombol **AI Recommendation Product** membuka dropdown berisi input **jumlah rekomendasi** (1–20, default 3) dengan tombol panah → untuk mengambil rekomendasi. Setiap rekomendasi menampilkan nama produk, SKU, dan alasannya, dengan tombol **Add**. Di bawahnya ada keterangan sumber (diurutkan AI, atau berdasarkan riwayat penjualan bila AI sedang tidak tersedia) dan tombol **Refresh** untuk menghitung ulang tanpa cache;
       - tombol **+ Add Product** membuka form produk (SKU, Product Name, Deal Stage, Expected Close Date, Quantity, Probability of Close Won, Notes) dengan aturan yang sama seperti form lama. **Cancel** kembali ke daftar, **Add to deal** memasukkan produk ke daftar (belum disimpan);
       - produk yang ditambahkan dari rekomendasi AI langsung masuk ke daftar, tetapi baru berisi produknya. Barisnya diberi tanda kuning **"Complete the data: Deal Stage, Expected Close Date, Probability"** sampai datanya dilengkapi. Klik baris (atau ikon pensil) untuk mengedit, ikon tempat sampah untuk menghapus;
       - satu produk hanya bisa masuk sekali: di dropdown AI tombolnya berubah menjadi "Added", dan di pilihan SKU produk itu bertanda "Already added" dan tidak bisa dipilih;
       - **Save deals** baru mengirim data jika semua produk sudah lengkap. Jika ada yang belum lengkap, baris tersebut diberi garis kuning dan muncul pesan "Complete the marked products first".
    3. Setelah berhasil: muncul "N deals created", board dimuat ulang sehingga semua kartu baru langsung tampil, dan dialog tertutup.
  - **Tampilan AI** (warna logo SmartSales, biru `#5479EE` ke hijau `#5BC557`; ujung hijaunya tetap dicampur biru supaya teks putih terbaca):
    - tombol **AI Recommendation Product** dan tombol panah → bergradasi biru-hijau; garis tipis biru-hijau di atas dropdown;
    - **saat memproses:** cincin biru-hijau berputar dengan ikon ✨, judul "AI is finding the best products…", dan baris status yang berganti sesuai yang memang dibaca BE (profil lead, chat terakhir, deal Won di perusahaan serupa, katalog, lalu pemeringkatan). Kartu placeholder disapu cahaya biru-hijau, garis atas dropdown berjalan seperti progress bar, dan tombol utama ikut berkilau;
    - **hasil:** kartu muncul satu per satu (naik dan memudar masuk). Hasil AI diberi judul "AI picks for this lead" dan tepi kiri kartu bergradasi;
    - **bila AI tidak dipakai** (`source: "rule_fallback"`): muncul kotak kuning "AI is unavailable right now, so these are ranked from your sales history and catalogue. Use Refresh to try the AI again.", dan tepi kartu abu-abu. Menurut kode BE, ini terjadi bila LLM perusahaan belum dikonfigurasi, panggilan AI gagal/timeout, atau jawabannya tidak valid; penyebab persisnya tidak dikirim ke FE. Hasil fallback ikut ter-cache 1 jam, jadi Refresh berguna untuk mencoba AI lagi;
    - **di HP:** padding dialog dan judul lebih kecil; tombol AI Recommendation Product dan + Add Product selebar layar dan bertumpuk, teksnya tetap satu baris; nama client dan "Assigned to …" di dua baris dengan "Change" tetap di kanan; tombol Cancel/Next step dan Back/Save deals sama lebar. Mulai ukuran tablet (`sm`) tata letaknya seperti di desktop;
    - semua animasi mati untuk pengguna yang mengaktifkan "kurangi gerakan" (`prefers-reduced-motion`). Utilitasnya (`ai-gradient`, `ai-gradient-text`, `ai-shimmer`, `ai-orbit`, `ai-rise`) ada di `app/globals.css`.
  - **Aturan yang tetap dijaga:** tanggal close tidak boleh di masa lalu; jika ada produk dengan stage Won/Lost, muncul satu konfirmasi sebelum disimpan; menutup dialog yang sudah berisi client/produk meminta konfirmasi; maksimal 50 produk per simpan (batas BE).
  - **Jika simpan gagal:** BE menyimpan semua atau tidak sama sekali. Error yang menyebut produk tertentu (misalnya produk tidak ditemukan, atau error validasi per item) ditampilkan di baris produk itu; error lain ditampilkan di atas daftar. Rekomendasi yang gagal dimuat tidak memblokir form: produk tetap bisa ditambah lewat + Add Product.
  - **Update Pipeline** (klik kartu) tetap form satu deal seperti sebelumnya. Bagian khusus Add di form itu (pemilih lead dan pencarian SKU) dipindahkan ke komponen bersama, sehingga Add dan Update memakai field yang sama.
  - **API:** `GET /pipelines/recommended-products?lead_id=&limit=&refresh=` dan `POST /pipelines/bulk` (`client_account`, `lead_id`, `assigned_to`, `items[]`).
  - File: `components/pipeline/add-deal/` (baru: `AddDealsDialog.tsx`, `AiRecommendationButton.tsx`, `DealItemForm.tsx`, `DealItemList.tsx`, `DealFormParts.tsx`, `dealItems.ts` + test), `components/pipeline/AddDealModal.tsx` (kini khusus Update), `components/pipeline/pipeline-board/PipelineBoard.tsx`, `lib/api/pipelines.ts`, `lib/store/pipeline/index.ts`, `app/globals.css` (utilitas `ai-*`).
  - **Rilis:** membutuhkan API **≥ 1.172.0** di environment tujuan (DEV sudah 1.172.0 sejak 27 Nov 2026 sore).
- **🧪 Testing:**

  - Vitest `dealItems.test.ts`: 12 tes lulus (produk dari AI wajib dilengkapi, tanggal hari ini boleh dan kemarin tidak, qty bilangan bulat > 0, probability wajib, produk ganda, bentuk body bulk termasuk `assigned_to` kosong dan notes kosong → null, format tanggal lokal, batas jumlah rekomendasi 1–20, pemetaan error 422 per `loc`, 404 per `details.index`, dan error umum).
  - Chrome headless dengan API mock, 20/20 cek lulus: step 1 dan error "Client is required", Assign To terisi dari lead, step 2 kosong, dropdown memanggil `limit=3` lalu `limit=5` dan Refresh mengirim `refresh=true`, input 25 menonaktifkan panah, alasan dan keterangan sumber tampil, tombol Added, Escape hanya menutup dropdown, baris AI meminta data yang kurang, Save deals tertahan (tidak ada POST) dan baris bergaris kuning, Delete, Edit Product menampilkan field yang kurang, Cancel, form + Add Product menampilkan error wajib, dan SKU yang sudah ada tertanda "Already added".
  - tsc bersih, lint file yang diubah bersih, vitest 1241/1242 (yang gagal `theme.test.ts` karena `themeSwitch: false` sengaja di dev, tidak terkait).
  - Tampilan AI dicek dengan screenshot Chrome (API mock, jawaban AI diperlambat 3,5 detik): kondisi memproses, hasil AI, dan hasil fallback.
  - Belum dites: simpan sampai `201` di browser dengan data nyata (bentuk body dicek di vitest) dan tes manual dengan data DEV.

---

## [1.152.3] - 2026-11-27

### Detail Versi 1.152.3

#### 💄 Tombol Kembali Seragam di Semua Halaman Detail

- **Deskripsi:**

  - **Masalah:** halaman detail/turunan punya tombol kembali dengan bentuk dan posisi berbeda-beda: tombol "← Back" di kanan header (Email Campaign detail, New/Edit), baris tombol sendiri di bawah header ("← Back to Magnets" di Smart Capture detail, "← Back to Templates" di WA Template detail, "← Back to Group Broadcasting" di WA Group Broadcasting detail), link biru "← Key People" di profil Key People, sementara halaman detail lain tidak punya tombol kembali sama sekali (hanya breadcrumb).
  - **Perbaikan:**
    - komponen baru `components/ui/back-button.tsx` (`BackButton` + `useResolvedHref`): panah ← kotak 36px dengan tooltip. Bila berupa link, daftar yang dituju kembali ke halaman/pencarian/urutan terakhir (sama seperti breadcrumb). Bila halaman harus bertanya dulu (perubahan belum disimpan), memakai `onBack`;
    - `PageHeader` memakai `BackButton` dan mendapat prop `onBack`; `SettingsPageHeader` mendapat `backHref`/`backLabel` dengan panah yang sama;
    - tombol kembali lama diganti panah di header: Email Campaign detail, Email Campaign New/Edit (konfirmasi perubahan belum disimpan tetap muncul), Smart Capture detail, WA Template detail, WA Group Broadcasting detail (padding halamannya juga disamakan dengan halaman standar), Settings › Key People profil;
    - panah baru di halaman detail yang sebelumnya hanya punya breadcrumb: Contact detail, Ticket detail, Mailing List detail, Quotation builder/detail, WA Create Template, Settings › Organization detail, Segmen Pelanggan detail, Daftar Harga detail, serta Data Intelligence ICP detail, Company profile, dan Prospect profile.
  - **Tidak diubah:** tombol "Back to …" di tampilan error/tidak ditemukan (itu tombol utama di sana), layar kerja penuh (Omnichannel conversation, Flow Studio, Workspace di HP), dan link keluar wizard ICP.
  - File: `components/ui/back-button.tsx` (baru), `components/ui/page-header.tsx`, `lib/types/Pipeline.ts`, `components/settings/SettingsPageHeader.tsx`, `components/email-marketing/campaigns/{CampaignDetailClient,CampaignComposer}.tsx`, `components/email-marketing/mailing-lists/MailingListDetailClient.tsx`, `components/smart-capture/detail/SmartCaptureDetailClient.tsx`, `components/whatsapp-marketing/templates/{detail/TemplateDetailClient,create/CreateTemplateClient}.tsx`, `app/(app)/whatsapp-marketing/group-broadcasting/[id]/page.tsx`, `components/omnichannel/key-people/KeyPersonProfileClient.tsx`, `app/(app)/settings/{organization/[id],sales/customer-segments/[id],sales/price-lists/[id]}/page.tsx`, `components/contact/detail/ContactDetailClient.tsx`, `components/support/tickets/detail/TicketDetailClient.tsx`, `components/quotation/QuotationFormClient.tsx`, `app/(app)/data-intelligence/icp/[id]/page.tsx`, `components/data-intelligence/{company-profile/CompanyProfile360Client,prospecting/ProspectProfileClient}.tsx`.
- **🧪 Testing:**

  - tsc bersih; lint pada file yang diubah tidak ada temuan baru.
  - Cek otomatis di browser untuk tombol kembali dihentikan di tengah jalan (terlalu lama), jadi belum ada hasil browser untuk versi ini.
  - Belum dites manual.

---

## [1.152.2] - 2026-11-27

### Detail Versi 1.152.2

#### 💄 Header Halaman Seragam: Smart Capture, Knowledge Base, Product Detail, dan Jarak Halaman Lain

- **Deskripsi:**

  - **Masalah:** header halaman Smart Capture berbeda dari halaman lain. Kartunya hanya selebar teks judul, tidak selebar halaman, dan jarak ke kartu statistik di bawahnya dua kali lebih besar. Saat diperiksa ke semua halaman, beberapa halaman lain juga tidak memakai header standar (`PageHeader`) dan membuat header sendiri tanpa kartu, serta beberapa halaman memakai padding yang berbeda.
  - **Akar masalah:**
    - Smart Capture: `PageHeader` dibungkus `div` flex-row. Di layar `sm` ke atas kartu menyusut ke lebar isinya, dan margin bawah kartu (24px) tidak bisa bergabung dengan jarak `space-y-6` karena ada di dalam flex, jadi jaraknya 48px. Dari 53 file yang memakai `PageHeader`, hanya ini yang dibungkus seperti itu;
    - Smart Capture Add/Edit, KB Categories & sections, KB Fill placeholders, KB Template Gallery, KB New/Edit article, dan Product detail membuat header sendiri: judul lebih kecil, tanpa kartu, tanpa breadcrumb (kecuali Product), dan KB Categories/Placeholders/Template Gallery memakai lebar maksimal sendiri (`max-w-4xl`/`max-w-6xl`);
    - Quotation (detail, form, approvals) memakai `p-6`, Omnichannel `py-8`, Notifications `p-4 md:p-8`, dan 4 halaman Data Intelligence (Compliance DSR, Suppression, Import Center, Data Sources) memakai `flex gap-4 p-4 md:p-8` sehingga jarak di bawah header 40px.
  - **Perbaikan:**
    - `PageHeader` mendapat dua prop opsional: `backHref`/`backLabel` (tombol panah kembali di kiri judul, di dalam kartu; daftar yang dituju kembali ke halaman/pencarian/urutan terakhir seperti link breadcrumb) dan `children` (isi tambahan di dalam kartu, di bawah judul). Halaman lama yang tidak memakainya tidak berubah;
    - Smart Capture: pembungkus flex dihapus, kartu selebar halaman dan jarak ke kartu statistik 24px seperti halaman lain;
    - semua halaman di atas sekarang memakai `PageHeader` dengan breadcrumb. **Tidak ada yang dihilangkan:** tombol kembali tetap ada (menjadi panah di kartu), subjudul, tombol aksi (Save As Draft, Publish And Finish, New category, History, Publish/Unpublish/Archive, Save, Delete, Ubah produk), badge status artikel, label "Read only", angka views/helpful artikel, SKU, chip produk (status, tipe, harga, satuan, kategori, jumlah varian), dan link "Varian dari" tetap tampil;
    - KB Categories, Fill placeholders, dan Template Gallery sekarang selebar halaman seperti daftar KB;
    - padding halaman Quotation, Omnichannel, Notifications, dan 4 halaman Data Intelligence disamakan dengan halaman standar (`px-4 sm:px-6 md:px-8 pt-6`), jadi posisi kartu header dan jarak di bawahnya sama di semua halaman.
  - **Tidak diubah (memang berbeda):** halaman Settings (header sendiri di samping menu Settings), Support Workspace, Flow Studio, dan tampilan percakapan Omnichannel (layar kerja penuh tanpa header halaman). Tombol "Back to Magnets" di detail Smart Capture juga dibiarkan.
  - File: `components/ui/page-header.tsx`, `lib/types/Pipeline.ts` (`PageHeaderProps`), `components/smart-capture/SmartCaptureClient.tsx`, `components/smart-capture/create/CreateSmartCaptureClient.tsx`, `components/knowledge/{KnowledgeCategoriesClient,KnowledgePlaceholdersClient,KbTemplateGallery,KnowledgeArticleEditorClient}.tsx`, `components/product/ProductDetailClient.tsx`, `app/(app)/sales/quotation/[id]/page.tsx`, `components/quotation/{QuotationApprovalsClient,QuotationFormClient}.tsx`, `components/omnichannel/OmnichannelClient.tsx`, `app/(app)/notifications/page.tsx`, `app/(app)/data-intelligence/compliance/{dsr,suppression}/page.tsx`, `components/data-intelligence/{imports/ImportCenterClient,sources/DataSourcesClient}.tsx`.
- **🧪 Testing:**

  - Chrome headless dengan API mock, 14 halaman, diukur terhadap halaman pembanding WhatsApp › Recipients (kartu selebar kolom, 24px di bawah topbar, jarak 24px ke blok berikutnya): Smart Capture, Smart Capture Add, KB Categories, Fill placeholders, Template Gallery, New article, Edit article, Product detail, Quotation approvals, Omnichannel, Notifications, Data Sources semuanya sama. Notifications 15px lebih sempit karena scrollbar yang memang selalu tampil di halaman itu (`overflow-y-scroll`, tidak diubah).
  - Dicek di halaman yang sama: tombol panah, breadcrumb, deskripsi, semua tombol aksi, badge "Draft", angka views/helpful, dan 6 chip produk tampil. Mode gelap dicek untuk Smart Capture, Smart Capture Add, dan KB Categories.
  - tsc bersih, `npm run build` berhasil, vitest 1229/1230 lulus (yang gagal `theme.test.ts` "switch is hidden", karena `themeSwitch: false` sengaja di dev, tidak terkait).
  - Lint pada file yang diubah: tidak ada temuan baru (4 temuan `'` dan 3 warning hooks yang muncul sudah ada sebelumnya di baris yang tidak diubah).
  - Belum dites manual dengan data DEV.

---

## [1.152.1] - 2026-11-26

### Detail Versi 1.152.1

#### 🐛 Ikon Quick Action di Widget Sama Semua, Tidak Sesuai yang Dipilih di Settings

- **Deskripsi:**

  - **Masalah:** di Home widget, semua kartu quick action memakai ikon yang sama (bintang abu-abu), padahal ikonnya sudah diisi di Settings › Web Widget. Ini terjadi pada widget yang quick action-nya dibuat oleh **Setup Cepat**.
  - **Akar masalah:**
    - template industri di BE (`app/db/seeds/data/industry_blueprints/*.json`, `widget_quick_actions`) mengisi `icon` dengan **emoji**, misalnya banking: 🏦 📋 💳 🔒. Ada 64 emoji berbeda di semua template;
    - widget hanya mengenali kata (`chat`, `quote`, `order`, …), jadi emoji jatuh ke ikon default yang sama;
    - Settings hanya punya 8 pilihan ikon: emoji tampil mentah di dropdown, dan pratinjau di sebelah "ACTION 1" jatuh ke ikon chat;
    - selain itu, 4 dari 8 ikon pilihan Settings digambar berbeda di widget (contoh: "Sales" di Settings berupa grafik naik, di widget berupa orang; "Calendar" di widget jatuh ke bintang).
  - **Perbaikan** (di FE, karena emoji sudah tersimpan di data widget tenant yang memakai Setup Cepat):
    - helper baru `lib/utils/widgetQuickActionIcon.ts`, dipakai bersama oleh Settings dan widget: daftar 8 kunci ikon, `quickActionIconKey()`, dan `quickActionEmoji()` (mengenali emoji, termasuk yang terdiri dari beberapa karakter seperti ⚠️ dan 👩‍⚕️);
    - **widget:** emoji tampil apa adanya di kotak ikon (latar warna brand tipis). Ke-8 kunci digambar dengan ikon yang sama dengan pratinjau Settings (Chat, Quote, Order, Sales, Help, Info, Calendar, Star), masing-masing dengan warnanya sendiri. Kata lama seperti `question`/`dollar` tetap dikenali seperti sebelumnya;
    - **Settings › Web Widget:** pratinjau menampilkan emoji dari template, dan dropdown Icon menampilkan "🏦 From template" sebagai pilihan pertama. Admin bisa mempertahankannya atau mengganti ke salah satu dari 8 ikon.
  - File: `lib/utils/widgetQuickActionIcon.ts` (baru), `widget/src/widget.ts`, `components/omnichannel/QuickActionsBuilder.tsx`, `lib/types/omnichannel.ts` (komentar).
  - **Rilis:** tidak perlu perubahan BE. Tampilan widget berubah di semua situs klien saat versi ini naik.
- **🧪 Testing:**

  - Vitest `widgetQuickActionIcon.test.ts`: 6 tes lulus (kunci dengan huruf besar/spasi; 10 emoji dari template; bendera; kata, teks campur emoji, dan string kosong menghasilkan null). Dicek juga bahwa tes gagal kalau pengecekan huruf di `quickActionEmoji` dihapus.
  - Widget di Chrome headless dengan API mock:
    - quick action banking (🏦 📋 💳 🔒): keempat emoji tampil;
    - 8 kunci ikon: setiap kartu memakai ikon dan warnanya sendiri, sama dengan pratinjau Settings.
  - Settings › Web Widget di Chrome dengan API mock:
    - pratinjau "Buka Rekening" = 🏦, "Info Kredit" = 📋, "Jadwal" (`calendar`) = ikon kalender;
    - dropdown berisi "🏦 From template" lalu 8 ikon.
  - tsc dan lint bersih.
  - Belum dites manual dengan data DEV.
  - **Saran untuk BE (belum dikerjakan):** komentar di FE dulu menyebut ikon harus salah satu dari 8 kunci, sedangkan template mengisi emoji. Sekarang keduanya didukung FE, jadi template tidak wajib diubah.

---

## [1.152.0] - 2026-11-26

### Detail Versi 1.152.0

#### 💄 Tampilan Baru Widget Chat: Lebih Modern, Jelas Kapan Bot yang Menjawab

- **Deskripsi:**

  - **Tujuan:** widget chat di situs klien terlihat lebih modern dan pengunjung tahu bahwa jawaban pertama bisa datang dari bot. **Hanya tampilan yang berubah.** Alur, fitur, teks, API, dan ukuran serta sudut kotak panel (16px) tetap sama.
  - **Warna** mengikuti tema dan logo SmartSales:
    - warna default (biru logo `#5479EE`) memakai gradasi biru ke arah hijau logo (`#5BC557`, dicampur 45% supaya teks putih tetap terbaca);
    - klien yang memilih warna sendiri di pengaturan Web Widget mendapat gradasi dari warna itu saja (gelap ke terang), tanpa dicampur warna lain.
  - **Penanda bot:**
    - di header, label **"Bot"** di sebelah nama bot. Label hilang begitu agen mengambil chat (header sudah berganti ke nama perusahaan);
    - ikon robot di avatar header (seperti sebelumnya) dan di samping jawaban bot;
    - avatar robot hanya muncul di pesan yang ditandai BE sebagai jawaban bot (`answer_feedback`, `offer_agent`, `suggestions`) dan di sapaan awal. Balasan agen tidak pernah mendapat robot, melainkan inisial perusahaan (atau ikon orang bila tidak ada nama).
  - **Tampilan lain:**
    - tombol launcher bergradasi dengan ikon chat, ada lingkaran halus yang berdenyut, dan berubah jadi panah bawah saat panel terbuka;
    - header bergradasi dengan kilau halus dan titik online yang berdenyut;
    - Home: latar gradasi lembut, judul bergradasi gelap ke warna brand, kartu quick action ditata vertikal supaya teks tidak berdesakan;
    - gelembung chat lebih bulat dan berbayang tipis, pesan pengunjung bergradasi;
    - kolom ketik menjadi satu kotak bulat dengan cahaya fokus;
    - kartu saran, kartu agen, tombol 👍/👎, dan scrollbar tipis ikut dirapikan.
  - **Form nama + email** (sebelum chat pertama):
    - bagian pembuka memakai teks yang sudah ada di Home: "Halo!", judul form, dan "Tim kami siap membantu Anda";
    - emoji 👋 dihapus dari sapaan "Halo!" / "Hi there!" (satu teks `greetingHi`, jadi berlaku di form dan Home);
    - kolom Nama dan Email ada di dalam kartu, dengan ikon orang dan amplop di dalam kolom. Label dan ikon berubah ke warna brand saat kolom aktif, dan kolom aktif diberi cahaya fokus;
    - latar biru/kuning dari autofill browser dihilangkan supaya kolom tetap seragam;
    - kolom yang salah berwarna merah dan bergetar sekali, lalu pesan error muncul halus;
    - tombol "Mulai chat" diberi panah yang bergeser saat di-hover;
    - teks privasi dari pengaturan widget (yang sudah tampil di Home) juga tampil di bawah form. Pembuatnya digabung ke satu fungsi `buildPrivacyFooter()` untuk Home dan form.
    - Isi kolom, validasi, dan alurnya tidak berubah.
  - **Animasi saat interaksi:**
    - panel muncul dan menutup dengan animasi singkat;
    - halaman (form, Home, chat) muncul dengan fade, dan kartu Home muncul satu per satu;
    - pesan baru meluncur masuk (dari kanan untuk pengunjung, dari kiri untuk tim);
    - kartu saran, kartu agen, garis status, dan indikator mengetik muncul halus;
    - menu ⋮ muncul dengan animasi, badge pesan belum dibaca "memantul";
    - tombol dan kartu sedikit mengecil saat ditekan, kartu terangkat saat di-hover.
    - Riwayat chat yang dimuat saat panel tertutup tidak dianimasikan. Pengguna dengan pengaturan "kurangi gerakan" di perangkatnya tidak mendapat animasi.
  - **Catatan teknis:**
    - `renderMessages` menggambar ulang seluruh thread setiap kali ada perubahan (mengirim pesan memicu gambar ulang begitu server membalas). Karena itu setiap pesan dan kartu dicatat waktu pertama tampilnya. Selama 0,7 detik setelahnya, animasinya dilanjutkan dari posisi terakhir lewat `--ss-skip`, tidak terpotong dan tidak mengulang.
    - Pesan pengunjung tidak menyimpan `id` dari server, jadi kuncinya memakai urutan + isi supaya salinan dari server tidak dianimasikan dua kali.
    - Logika toggle panel tidak berubah; hanya penyembunyiannya ditunda 160ms (`showPanel`) untuk animasi tutup.
  - File: `widget/src/widget.ts`.
  - **Rilis:** `public/widget.js` dibangun ulang saat `npm run build`, jadi tampilan baru langsung berlaku di semua situs klien begitu versi ini naik. Tidak perlu perubahan BE.
- **🧪 Testing:**

  - Bundel widget dibangun dengan esbuild (seperti `build:widget`), lalu dibuka di halaman tiruan situs klien di Chrome headless dengan API mock. Skenario yang dicek:
    - form nama + email: kosong, dikirim kosong (kedua kolom merah dengan pesan error), dan kolom Email sedang aktif;
    - Home (atas, bawah, kartu di-hover) dan chat berisi jawaban bot dengan 👍/👎, saran, dan kartu agen;
    - chat yang sudah diambil agen: label "Bot" hilang, pesan agen memakai inisial "S", jawaban bot tetap robot;
    - warna brand klien hijau `#16A34A`: gradasi hijau saja;
    - layar mobile 390px: panel layar penuh seperti sebelumnya.
  - Animasi:
    - riwayat yang dimuat saat panel tertutup: 0 elemen beranimasi;
    - setelah mengirim pesan: gelembung baru beranimasi dan berlanjut melewati gambar ulang (`--ss-skip: -10ms`, opacity 0,76 di tengah animasi);
    - menutup panel: kelas `closing` lalu tersembunyi;
    - membuka lagi: tidak ada animasi pesan yang terulang.
  - tsc dan lint bersih.
  - Belum dites manual di situs sungguhan dengan BE DEV, dan belum dicek di Safari/Firefox.

---

## [1.151.3] - 2026-11-26

### Detail Versi 1.151.3

#### 💄 Scrollbar Sidebar Utama dan Sidebar Settings Lebih Rapi, Hanya Muncul Saat Di-hover

- **Deskripsi:**

  - **Masalah:** saat menu sidebar lebih tinggi dari layar (layar pendek atau grup menu dibuka), muncul scrollbar bawaan browser yang tebal dan selalu terlihat. Ini terjadi di sidebar utama dan di sidebar Settings (misalnya saat grup Sales dibuka).
  - **Perbaikan:**
    - utilitas baru `scrollbar-on-hover` di `app/globals.css`: scrollbar tipis 6px, ujung bulat, tanpa track;
    - scrollbar hanya terlihat saat kursor ada di area sidebar (termasuk area logo di sidebar utama), lewat penanda `scrollbar-hover-zone` di `<aside>`, dan sedikit lebih gelap saat scrollbar-nya sendiri di-hover;
    - lebar scrollbar tetap dipesan walau tidak terlihat, jadi menu tidak bergeser saat scrollbar muncul. Scroll dengan roda mouse, touch dan keyboard tetap jalan.
  - **Catatan teknis:** penanda `scrollbar-hover-zone` harus ada di elemen induk, bukan di elemen yang di-scroll. Chrome tidak menggambar ulang scrollbar saat `:hover` ada di elemen yang di-scroll itu sendiri (sudah dicoba, termasuk bentuk CSS hasil build), tetapi menggambar ulang saat `:hover` ada di induknya.
    - Karena itu `<aside>` Settings tidak lagi di-scroll sendiri. Menunya sekarang di-scroll di `<div>` di dalamnya, sama seperti sidebar utama. Tampilan menu tidak berubah.
  - Warnanya memakai `--color-slate-300`/`--color-slate-400`, jadi otomatis gelap di mode gelap.
  - Firefox (tanpa `::-webkit-scrollbar`) memakai `scrollbar-width: thin` dan `scrollbar-color` dengan aturan hover yang sama.
  - File: `app/globals.css`, `components/layout/Sidebar.tsx`, `components/settings/SettingsSidebar.tsx`.
- **🧪 Testing:** Chrome headless, tinggi window dibuat pendek supaya menu ter-scroll:

  - **Sidebar utama** (window 380px): lebar scrollbar 6px.
    - **Terang:** kursor di luar sidebar, scrollbar tidak terlihat. Kursor di logo sidebar, scrollbar abu-abu muda. Kursor di scrollbar, warnanya lebih gelap.
    - **Gelap:** sama, dengan abu-abu gelap yang tetap terlihat di sidebar gelap.
  - **Sidebar Settings** (`/settings/sales/pipeline-stages`, window 520px, semua izin Settings, grup Sales terbuka): lebar scrollbar 6px. Kursor di luar tidak terlihat, kursor di item menu terlihat, kursor di scrollbar lebih gelap, di terang dan gelap.
  - Hasil build CSS (lightningcss) sudah dicek: nesting dan `@supports` jadi selector biasa.
  - Lint dan tsc bersih.
  - Belum dites manual dan belum dicek di Firefox.

---

## [1.151.2] - 2026-11-26

### Detail Versi 1.151.2

#### ✨ Mode Gelap: Menu Profil di Topbar dan Analytics Dashboard (Masih Disembunyikan)

- **Deskripsi:**

  - **Masalah:** di mode gelap, menu profil (klik avatar di Topbar) masih memakai warna terang yang ditulis di `sx`:

    - baris My Profile / My Inbox menjadi putih saat di-hover (`#f5f7fc`), sehingga teksnya tidak terbaca;
    - kotak ikon pucat (`#e7e9fc`);
    - badge paket ("EXCLUSIVE", "TRIAL") memakai `success.light`/`warning.light` bawaan MUI, yang di mode gelap berupa pastel menyala.
  - **Perbaikan** (`components/layout/ProfileDropdown.tsx`):

    - hover baris memakai `themed("raised")`, kotak ikon `themed("tint")`;
    - ikon memakai biru brand terang (`--dk-accent`) di mode gelap;
    - badge paket memakai `darkChip` (hijau untuk paket berbayar, oranye untuk Trial).
  - **Analytics Dashboard** (`components/analytics/AnalyticsDashboardClient.tsx`, hex di `sx` diganti `themed()` seperti di Dashboard):

    - tombol Export dan tombol periode Last 30 days / This Month;
    - kotak legend total per orang di Sales Trend dan teks totalnya;
    - lintasan progress bar Team Performance Overview;
    - header tabel Performance Ranking (`bg-[#EEF2FD]!`, tidak tercakup aturan global karena ada `!`) ditambah `dark:bg-[var(--dk-tint)]!`, dan hover barisnya;
    - kotak item Recent Activity.

    Grafik, kartu statistik dan kolom input sudah gelap lewat aturan dan komponen bersama.
  - **Rilis:** aman naik selama `HIDDEN_FEATURES.themeSwitch` masih `true`. Mode terang tidak berubah.
- **🧪 Testing:** lint dan tsc bersih. Chrome dengan API mock, menu dibuka dan baris di-hover dengan mouse, paket Exclusive dan Trial:

  - **Gelap:** kotak ikon `rgb(26, 35, 64)`, ikon `rgb(143, 164, 243)`, hover baris `rgb(31, 41, 55)`, badge Exclusive hijau 18% dengan teks hijau terang, badge Trial oranye 18% dengan teks oranye terang.
  - **Terang:** semua nilainya sama dengan aslinya (kotak `#E7E9FC`, ikon `#4C5CFF`, hover `#F5F7FC`, badge `#4CAF50`/`#1B5E20` dan `#FF9800`/`#E65100`).
  - Analytics Dashboard (data tiruan untuk kelima endpoint, baris Ranking di-hover dengan mouse):
    - **Gelap:** tombol periode `rgb(11, 17, 32)` dengan yang terpilih `rgb(31, 41, 55)`; kotak legend `rgb(11, 17, 32)` bergaris `rgb(55, 65, 81)` dengan total `rgb(243, 244, 246)`; lintasan progress `rgb(31, 41, 55)`; header Ranking `rgb(26, 35, 64)`; hover baris `rgb(31, 41, 55)`; kotak Recent Activity `rgb(11, 17, 32)`.
    - **Terang:** semua nilainya sama dengan aslinya (`#F0F2F5`, `#FFF`, `#F9FAFB`/`#F0F0F0`, `#374151`, `#F5F5F5`, `#EEF2FD`, `#F8F9FA`, `#FAFAFA`).
    - Lint 0 error (2 warning `react-hooks/exhaustive-deps` lama di baris yang tidak diubah).
  - Belum dites manual.

---

## [1.151.1] - 2026-11-24

### Detail Versi 1.151.1

#### ✨ Mode Gelap: Support (Workspace, Tickets), Leads, Email Marketing, Smart Capture, dan Warna Hex Global (Masih Disembunyikan)

- **Deskripsi:**

  - **Masalah:** di mode gelap, badge jumlah "Assigned to me" di Support Workspace masih putih (`bg-[#E1E8FC]`), dan teks biru brand yang gelap (`#3E63D8`) kurang terbaca di atas tint gelap.
  - **Perbaikan** (aturan global di `app/globals.css`, hanya di mode gelap):
    - `bg-[#E1E8FC]` dan `bg-[#DDE4FC]`, yang di mode terang sedikit lebih pekat daripada `#EEF2FD`, menjadi biru brand 28% (sebelumnya `#DDE4FC` ikut menjadi tint biasa). Badge tetap terlihat di atas baris aktif yang berwarna tint.
    - `bg-[#E8F0FF]`, `bg-[#EFF6FF]` dan `bg-[#E8F4FD]` menjadi tint biasa (`--dk-tint`).
    - `border-[#C7D5F8]` menjadi garis gelap.
    - **Teks biru brand yang gelap** (`text-[#3E63D8]`, `text-[#3f5fd0]`, `text-[#3F66E0]`, ±45 kali, termasuk `hover:` dan varian opacity) memakai `--dk-accent`.
    - **Abu-abu sangat muda yang ditulis sebagai hex** menjadi warna kolom input gelap (`--dk-field`): `bg-[#F6F6F8]`, `bg-[#fafafa]`, `bg-[#F8F9FC]`, `bg-[#F3F4F6]`, `bg-[#FAFAF6]`, `bg-[#F1F5F9]`, `bg-[#F0F2F5]`, `bg-[#F7F8FB]`. Kelas `dark:` di sebelahnya tetap menang. Contoh di Tickets yang sebelumnya putih:

      - kotak balasan "Write a reply…" di detail tiket;
      - input email Followers & CC dan pencarian kontak;
      - input Side conversations.
    - `bg-[#F4F7FE]` (kebiruan) masuk ke kelompok tint.
    - **Description di Add/Edit Ticket** memakai `!bg-white` (putih dengan `!important`, jadi tidak tercakup aturan `bg-white`). Sekarang ditambah `dark:!bg-[var(--dk-field)]`.
    - **Pastel berwarna yang ditulis sebagai hex**, dipakai untuk badge status lead, tag lead, dan prioritas, menjadi warna tipis dari warnanya sendiri:

      - oranye: `#FFF0E8`, `#FFF7ED`, `#FFF4E5`, `#FEF5E7`; kuning: `#FFFBEB`;
      - merah: `#FFE8E8`, `#FCE8E8`, `#FFEBEB`;
      - pink: `#FFE8F0`, `#FFF5F7`;
      - ungu: `#F7EEFF`, `#F3EEFF`, `#F0E8FF`;
      - hijau: `#F0FDF4`, `#EDFDEC`, `#ECFDF5`, `#EAF9E6`;
      - abu-abu `#EBEBEB` menjadi abu-abu gelap.

      Warna solid (`#FFB02E`, `#F34E4E`, dll.) tidak disentuh.
    - **Teks hex gelap:**

      - `#262B43` (12 kali), `#0D121B`, `#374151` menjadi teks terang;
      - `#617589`, `#6B7280` menjadi abu-abu terang (`--dk-muted`);
      - `#2980B9`, `#6B21A8`, `#C0392B` menjadi biru, ungu, merah muda.
    - **`hover:bg-white` dan `group-hover:bg-white`** (efek "terangkat" di atas panel abu-abu, 8 tempat: ikon kotak chat Inbox dan WhatsApp, tombol ⋮ kolom Pipeline, kartu bagikan Smart Capture) membuat elemen putih saat di-hover. Sekarang menjadi `--dk-raised`.
  - **Leads:**
    - Tombol Table View / Kanban View (`sx` `#f0f2f5`/`#FFFFFF`) memakai `themed()`, seperti tombol periode di Dashboard.
    - Badge status di tabel (New, Contacted, Qualified, Unqualified) ikut gelap lewat aturan pastel di atas.
    - **Ikon WhatsApp** (`public/wa.svg`, digambar `#111418` hampir hitam) hilang di latar gelap. Sekarang ditambah `dark:invert`.
    - **Form Add Lead** dibungkus tema MUI buatan sendiri yang selalu terang: di mode gelap kolom inputnya putih dengan teks hitam. Sekarang di mode gelap form memakai tema aplikasi dengan bentuk input yang sama (latar `--dk-field`). Di mode terang tetap tema lamanya persis.
    - **ContactPickerDialog:** header tabel `bg-[#EEF2FD]!` (penanda `!` di belakang) ditambah `dark:bg-[var(--dk-tint)]!`; garis dan teks abu-abu memakai `themed()`.
  - **Komponen bersama:**
    - **`AppButtonIcon`** diatur sama seperti `AppButton`: di mode gelap, latar varian `soft` menjadi warna tombolnya sendiri yang transparan (bukan pastel `#DDE4FC`), dan warna `gray` sedikit lebih terang.
    - **Dialog error API** (`ApiErrorDisplay`, "Validation Errors Detail"): judul berlatar `#FEE2E2` dengan teks `#991B1B` menjadi merah tipis dengan teks merah terang.
    - **Helper baru `darkChip(warna)`** di `lib/constants/theme.ts` untuk chip status yang warnanya ditulis di `sx`: di mode gelap menjadi tile tipis dari warnanya sendiri dengan teks lebih terang. Badge status deal di Dashboard memakai helper ini (hasilnya sama persis dengan sebelumnya).
  - **Email Marketing** (`sx` dengan hex abu-abu Tailwind, memakai `themed()`):
    - **Editor campaign:** header tab (`#f9fafb`; tab "Visual Builder" sebelumnya hampir tak terbaca), toolbar (dropdown "Paragraph" sebelumnya tak terlihat), latar di sekitar area tulis (label "Isi Email" sebelumnya putih di atas putih), dan garis tepi.
    - **Area tulis email tetap putih** di mode gelap, karena itu tampilan email yang diterima pelanggan. Begitu juga preview email di panel statistik campaign dan contoh HTML email di dialog panduan.
    - Kotak "No mailing lists yet" di pemilih penerima, label "Recipient Source", panel statistik campaign (Message Preview, Subscribers Status, garis), kotak peringatan dan header tabel di dialog panduan template, dan garis input di modal Add Subscriber.
    - Visual Builder (Unlayer) adalah editor pihak ketiga di dalam iframe dan tetap terang.
  - **Smart Capture** (warna chip ditulis di `sx`, jadi tidak tercakup aturan global):
    - **Chip status lead magnet** (Active/Draft/Inactive) di tabel dan di header detail: kodenya kembar, sekarang satu helper `magnetStatusChipSx` yang memakai `darkChip`. Garis menu ubah status memakai `themed()`.
    - **Badge jumlah di tab Active/Inactive** (`#EEF2FF`/`#F8FAFC`, putih di mode gelap) memakai tint, raised dan accent.
    - **Chip Email Status dan Phone Status** di tabel Recent Captured Leads (Sent, Delivered, Opened, Clicked, Pending, Bounced, Failed, Valid, Invalid, Unknown) memakai `darkChip`. "Failed" (teks `#991B1B`, terlalu gelap di mode gelap) memakai merah `#EF4444` di mode gelap.
    - **Tombol "Back to Magnets"** (`hover:bg-white!`) tidak lagi putih saat di-hover.
    - **Kartu Live Preview** tetap navy dengan tombol "Open Preview" putih, sama seperti di mode terang. Teks "See how your magnet appears…" (`text-slate-400`) sebelumnya tak terlihat, karena skala abu-abu dibalik di mode gelap sehingga slate-400 menjadi gelap. Sekarang ditambah `dark:text-[#90A1B9]`, yaitu slate-400 versi terang.
  - **Latar gelap tetap yang ditulis dengan kelas abu-abu gelap** (skala abu-abu dibalik, jadi kelas ini menjadi terang di mode gelap):
    - avatar platform di Omnichannel › Company activity (`bg-slate-800 text-white`) dan angka di filter jumlah karyawan Data Intelligence (`bg-gray-800 text-white`): sebelumnya teks putih di atas abu-abu terang. Sekarang ditambah `dark:bg-[var(--dk-raised)]`;
    - overlay hover thumbnail template quotation (Settings › Quotation Templates dan pemilih template di form) dan backdrop sidebar detail percakapan Omnichannel: sebelumnya selubung putih. Sekarang `dark:…bg-black/40`.
  - **Rilis:** aman naik selama `HIDDEN_FEATURES.themeSwitch` masih `true`.
- **🧪 Testing:** Chrome dengan API mock, elemen uji dengan kelas-kelas di atas:

  - **Gelap:** `#E1E8FC` dan `#DDE4FC` menjadi biru brand 28%; `#E8F0FF`, `#EFF6FF`, `#E8F4FD` menjadi `rgb(26, 35, 64)`; tiga teks biru menjadi `rgb(143, 164, 243)`, dengan varian `/70` dan `/60` tetap transparan; `border-[#C7D5F8]` menjadi `#374151`.
  - **Terang:** semua nilainya sama dengan aslinya.
  - Abu-abu muda:

    - **Gelap:** `#F6F6F8`, `#fafafa`, `#F3F4F6`, `#F0F2F5` menjadi `rgb(11, 17, 32)`; `#F4F7FE` menjadi `rgb(26, 35, 64)`.
    - **Terang:** semua tetap seperti aslinya.
  - Description `!bg-white dark:!bg-[var(--dk-field)]`: gelap `rgb(11, 17, 32)`, terang putih.
  - Kelas `dark:` lama tetap menang: catatan kontak `rgb(11, 17, 32)`, area chat `rgb(3, 7, 18)`.
  - Halaman Leads dan form Add Lead:

    - **Gelap:**
      - tombol view: latar `#0B1120`, terpilih `#1F2937`;
      - New `#1F2937` dengan teks `#9CA3AF`;
      - Qualified ungu 20% dengan teks `#D8B4FE`;
      - Contacted `#1A2340` dengan teks `#93C5FD`;
      - Unqualified merah 18% dengan teks `#FCA5A5`;
      - ikon WhatsApp `invert(1)`, teks Kanal/Assigned `#9CA3AF`;
      - input form `#0B1120` dengan teks putih, tinggi 48px.
    - **Terang:** semua nilainya sama dengan aslinya (`#F0F2F5`, `#EBEBEB`, `#F7EEFF`, `#E8F4FD`, `#FCE8E8`, ikon tanpa filter, input putih dengan teks hitam).
  - Halaman New Campaign:

    - **Gelap:** header tab `#1F2937`; toolbar dan latar area tulis `#111827`; label "Isi Email" terang; kotak mailing list kosong `#0B1120`; label "Recipient Source" `#F3F4F6`; area tulis email tetap putih.
    - **Terang:** semuanya sama dengan aslinya (`#F9FAFB`, putih, `#374151`).
  - Smart Capture, list dan detail (4 magnet, 10 status email/telepon):

    - **Gelap:** chip Active hijau 18% dengan teks `rgb(92, 191, 128)`; badge tab `rgb(26, 35, 64)` dengan teks `rgb(143, 164, 243)` dan `rgb(31, 41, 55)`; garis menu status `#374151`; semua 10 chip status menjadi warnanya sendiri 18% dengan teks terang (Failed merah terang); hover tombol Back `rgb(31, 41, 55)`.
    - **Terang:** semua nilainya sama dengan aslinya (`#DCFCE7`/`#16A34A`, `#EEF2FF`/`#5479EE`, `#F8FAFC`, garis menu `#F1F5F9`, 10 chip sesuai tabel warna lama, hover Back putih).
  - `hover:bg-white` dan `group-hover:bg-white` (elemen uji, di-hover dengan mouse): gelap `rgb(31, 41, 55)`, terang tetap putih.
  - Teks Live Preview: gelap `rgb(144, 161, 185)` (terbaca di kartu navy), terang tetap `oklch(0.704 0.04 256.788)` (slate-400).
  - Latar gelap tetap (elemen uji dengan kelas yang sama, overlay di-hover dengan mouse):

    - **Gelap:** avatar dan angka `rgb(31, 41, 55)` dengan teks putih, overlay dan backdrop hitam 40%.
    - **Terang:** tetap slate-800/gray-800, overlay slate-900 30%, backdrop gray-900 20%.
  - Lint 0 error di file yang diubah, kecuali 8 error `react/no-unescaped-entities` di `EmailTemplateGuideDialog.tsx` yang sudah ada sebelumnya (jumlah sama di HEAD). tsc bersih.

  Support Workspace dan Tickets sudah dicek user di mode gelap. Leads belum dicek ulang setelah perbaikan; kanban dan detail lead belum dicek.

#### 🐛 Klik Status Lead Magnet Langsung Membuka Halaman Detail

- **Deskripsi:**

  - **Masalah:** di daftar Smart Capture, klik chip status (Active/Inactive) di sebuah baris seharusnya membuka menu ubah status. Menunya sempat muncul, tetapi klik yang sama juga dihitung sebagai klik baris, sehingga halaman langsung pindah ke detail magnet dan status tidak bisa diubah dari daftar.
  - **Penyebab:** sejak refactor SuperTable 2026-08-26 (`5f1a49d`), tabel tidak lagi memeriksa klik di chip sendiri. SuperTable hanya mengabaikan klik di elemen bertanda `data-st-no-row-click`, dan chip status tidak diberi tanda itu.
  - **Perbaikan:** chip status di `LeadMagnetsTable` diberi `data-st-no-row-click`.
  - **Tabel lain:** semua tabel lain yang memakai row click sudah dicek. Tidak ada kontrol interaktif lain di dalam sel yang belum bertanda (toggle Active di pengaturan tiket sudah bertanda).
  - **Tidak disembunyikan flag:** perbaikan ini juga berlaku di mode terang.
- **🧪 Testing:** lint dan tsc bersih. Chrome dengan API mock, klik mouse sungguhan:

  - **Dengan perbaikan:** klik chip membuka menu ("Set as Inactive") dan tetap di `/smart-capture`. Klik item menu mengirim `PATCH /smart-captures/status` `{"smart_capture_ids":["s1"],"status":"Inactive"}` dan tetap di halaman. Klik sel lain di baris tetap membuka `/smart-capture/detail/s1`.
  - **Tanpa tanda** (dihapus dari DOM, sama dengan kode lama): klik chip langsung pindah ke detail tanpa menu, persis seperti laporan.
  - Belum dites manual.

#### 💄 Tombol "Coba lagi" di Alert Harga Quotation

- **Deskripsi:**

  - **Masalah:** di Create dan detail Quotation, alert merah "Harga belum bisa dihitung" berisi tombol "Coba lagi" yang berantakan:
    - tombol `AppButton` outline biru diselipkan ke dalam teks deskripsi, jadi biru di atas merah;
    - tombol ikut menyusut sehingga teksnya terpotong dua baris;
    - deskripsi alert adalah `<p>`, sehingga `<div>` dan tombol di dalamnya tidak valid sebagai HTML.
  - **Perbaikan:**
    - `AppAlert` punya properti baru `action` (`label`, `onClick`, `loading`, `disabled`): tombol putih dengan teks sewarna alert, satu baris, di samping teks, tetap putih di mode gelap.
    - Form quotation memakai properti itu; deskripsinya tinggal teks pesan dan kode error.
    - Halaman uji `/test/alerts` diberi satu contoh alert bertombol.
  - **Tidak disembunyikan flag:** perubahan ini juga terlihat di mode terang.
- **🧪 Testing:** tsc dan lint bersih. Di `/test/alerts`, gelap dan terang: tombol `rgb(255, 255, 255)` dengan teks `rgb(243, 78, 78)`, tinggi 32px (satu baris), tepat di tengah secara vertikal. Belum dicek di halaman quotation dengan error harga sungguhan.

---

## [1.151.0] - 2026-11-24

### Detail Versi 1.151.0

#### ✨ Mode Gelap per Halaman, Lanjutan (Masih Disembunyikan)

- **Deskripsi:**

  - Perbaikan mode gelap dari pengecekan halaman demi halaman. Semuanya hanya berlaku di mode gelap. Selama `HIDDEN_FEATURES.themeSwitch` masih `true`, tidak ada yang terlihat berubah.
  - **Toast dan alert (`AppAlert`):** kotak ikon putih di atas warna hijau, merah, kuning atau biru berubah jadi hitam di mode gelap. Penyebabnya, `bg-white` di mode gelap dijadikan permukaan gelap. Sekarang kotak itu tetap putih. Ini berlaku di semua toast (`notify.*`) dan alert di halaman.
  - **Pola untuk putih yang harus tetap putih** (di atas warna solid): tambahkan `dark:bg-white` di samping `bg-white`.
  - **Tint biru brand yang ditulis sebagai hex**, diatur global di `app/globals.css`:

    - kelasnya `bg-[#EEF2FD]`, `bg-[#DDE4FC]`, `bg-[#EEF2FF]`, `bg-[#F5F8FF]`, dipakai ±60 kali untuk header tabel, chip terpilih, dan baris hover;
    - di mode gelap, keempatnya menjadi tint biru gelap (`--dk-tint`), termasuk `hover:` (biru brand 28%) dan ring fokus;
    - contohnya header tabel Field/Existing/New di dialog duplikat Import, yang sebelumnya putih kebiruan.
  - **Import History:** dropdown Auto-refresh (sebelumnya `backgroundColor: 'white'` sehingga teks putih tidak terbaca) memakai warna kolom input.
  - **Tombol (`AppButton`), di mode gelap:**

    - hover varian `text` (misalnya tombol **Urutkan** di tabel) sebelumnya `#DDE4FC` yang menyala, sekarang biru brand transparan 16%;
    - latar varian `soft` menjadi warna tombolnya sendiri yang transparan 16% (hover 24%), bukan pastel;
    - warna `gray` sedikit lebih terang (`#9CA3AF`) supaya terbaca.

    Diatur lewat `theme.palette.mode`, jadi mode terang tidak berubah.
  - **Tema MUI mode gelap: `primary.light`** sebelumnya tetap `#DDE4FC`, sekarang `#1E2A4F` (`DARK_BRAND_LIGHT` di `lib/theme.ts`). Semua yang memakainya ikut gelap:

    - bar aksi massal di tabel ("2 selected", Save As, Duplicate, Delete);
    - kartu terpilih di pemilih penerima Email;
    - kotak ikon di Email Overview;
    - contoh variabel template WA.
  - **Modal Save As dan Bulk Update Status:** kotak info biru muda, pilihan tujuan atau status, dan garis tombol Cancel (`#F0F4FF`, `#D1DBFF`, `#F9FAFB`) sekarang gelap. Teks biru (`#4F70DD`) menjadi biru terang. Status terpilih di Bulk Update Status (Active/Inactive/Archived) memakai warna tipis, bukan pastel. Save As dipakai di Contacts, Subscribers, Recipients WA dan Smart Capture; Bulk Update Status di Smart Capture.
  - **Token baru `accent`** (`#8FA4F3`): biru brand untuk teks dan garis di mode gelap, karena biru brand aslinya terlalu gelap di atas latar gelap. Dipakai lewat `themed("accent", "#4F70DD")`.
  - **Header tabel (SuperTable):** material-react-table memberi header yang menempel di atas (sticky) `opacity: 0.97`. Di mode gelap, teks baris yang lewat di bawahnya ikut terlihat menembus header. Sekarang di mode gelap header buram penuh (`muiTableHeadProps`). Mode terang tetap 0.97.
  - **Rilis:** aman naik selama flag masih `true`.
- **🧪 Testing:** tsc bersih, lint 0 error. Chrome dengan API mock:

  - Di `/test/alerts`, kotak ikon keempat varian (failed, warning, info, success) bernilai `rgb(255, 255, 255)` di mode gelap maupun terang.
  - Elemen uji dengan kelas tint biru:
    - **Gelap:** keempatnya `rgb(26, 35, 64)`; dengan `:hover` dipaksa, biru brand 28%.
    - **Terang:** tetap `#EEF2FD`, `#DDE4FC`, `#F5F8FF`, `#EEF2FF`, dan hover `#DDE4FC`.
  - Di `/test/buttons`, hover tombol varian `text`: gelap `rgba(84, 121, 238, 0.16)`, terang tetap `#DDE4FC`.
  - Daftar kontak dengan 2 baris dipilih:
    - **Gelap:** bar aksi massal `rgb(30, 42, 79)`, tombol Delete All Data (varian `soft`) merah 16%, opacity header 1.
    - **Terang:** bar `#DDE4FC`, Delete All Data `#FEF2F2`, opacity header 0.97, sama seperti sebelumnya.
  - Modal Save As dengan Subscriber dicentang:
    - **Gelap:** kotak info `rgb(26, 35, 64)` dengan teks `rgb(143, 164, 243)`; pilihan tercentang bergaris biru terang; pilihan lain dan tombol Cancel bergaris `#374151`.
    - **Terang:** `#F0F4FF`, `#D1DBFF`, `#4F70DD`, `#E5E7EB`, sama seperti sebelumnya.
  - Bulk Update Status belum dicek di browser.
  - Tes sinkronisasi token (CSS dan kode) tetap lulus setelah token `accent` ditambahkan.

  Belum dites manual.

---

## [1.150.0] - 2026-11-24

### Detail Versi 1.150.0

#### 💄 Detail Kontak: Activity dan Task Mengisi Layar

- **Deskripsi:**

  - **Masalah (masukan BO):** di tab Activity, daftar Activity dan Task punya tinggi tetap (200px dan 150px). Di layar besar banyak ruang kosong di bawahnya.
  - **Perbaikan:**
    - Di layar `md` ke atas (lebar ≥768px), halaman tab Activity dibuat setinggi layar dikurangi Topbar. Daftar Activity dan Task mengisi sisa ruang sampai bawah, masing-masing dengan scroll sendiri, dan halaman tidak perlu di-scroll.
    - Pengaturannya memakai flex, bukan angka tetap, jadi tetap pas walaupun tinggi header berbeda di tiap ukuran layar.
    - **Layar pendek:** tinggi minimum 880px menjaga daftar Activity tetap sekitar 200px, sama seperti sebelumnya. Di layar laptop seperti 1366×768 halaman masih di-scroll sekitar sama dengan sebelumnya. Daftar Task jadi lebih tinggi (±370px, sebelumnya 150px).
    - **HP** (di bawah 768px): tetap seperti sebelumnya, kolom bertumpuk dan halaman di-scroll biasa.
    - **Garis timeline Task:**
      - Sebelumnya tingginya tetap 75px. Pada task dengan deskripsi panjang garisnya terputus sebelum task berikutnya, dan pada task pendek garisnya kelebihan. Sekarang garis mengikuti tinggi tiap task, dari 8px di bawah ikon sampai 8px di atas ikon task berikutnya.
      - Latar putih di kolom ikon dihapus. Gunanya dulu menutupi garis, padahal tidak ada yang perlu ditutupi. Di mode gelap latar itu tampil sebagai strip abu-abu yang panjangnya berbeda-beda.
      - Ikon status `todo` dan status lain digabung, karena sebelumnya ditulis dua kali dengan isi yang sama.
  - **Technical Notes:**
    - `ContactTasks.tsx`: kolom ikon `relative`, garis `absolute top-9 -bottom-8` (bukan `h-[75px]`)
    - `ContactDetailClient.tsx`: `FILL_SCREEN` (`md:h-[max(calc(100dvh-52px),880px)]`, flex kolom) hanya di tab Activity; grid `md:grid-rows-[minmax(0,1fr)]`
    - `ContactNotes.tsx` dan `ContactTasks.tsx`: kolom `md:h-full`, daftar `md:flex-1 md:min-h-0` (batas `max-h` lama hanya di HP)
  - **Tidak disembunyikan flag:** langsung terlihat setelah naik.
- **🧪 Testing:** lint dan tsc bersih. Chrome dengan API mock (12 catatan, 10 task), diukur di tujuh ukuran layar:

  | Ukuran           | Halaman di-scroll         | Daftar Activity | Daftar Task |
  | ---------------- | ------------------------- | --------------- | ----------- |
  | 1920×969        | tidak (0px)               | 234px           | 405px       |
  | Tablet 820×1180 | tidak (0px)               | 445px           | 616px       |
  | 1536×730        | 202px                     | 197px           | 368px       |
  | 1366×657        | 275px                     | 197px           | 368px       |
  | 1280×720        | 212px                     | 197px           | 368px       |
  | 1024×768        | 164px                     | 197px           | 368px       |
  | HP 390×844      | 446px, seperti sebelumnya | 200px           | 150px       |

  Di semua ukuran, kedua daftar bisa di-scroll.

  Garis timeline Task diuji dengan 4 task setinggi 46 sampai 118px (deskripsi panjang, tanpa deskripsi, tanpa prioritas, terakhir). Di setiap task, garisnya berjarak 8px dari ikon di atas dan di bawahnya. Kolom ikon tidak punya latar, baik di mode terang maupun gelap. Belum dites manual.

#### 💄 Kotak Kirim Pesan Dirapikan

- **Deskripsi:**

  - **Masalah:** di kotak kirim pesan (percakapan di detail kontak dan Omnichannel), tombol Lampiran, AI Copilot dan Kirim bertumpuk tiga. Tumpukan itu lebih tinggi daripada kotak teks dan menonjol ke atas, dan ketiga tombolnya berbeda ukuran.
  - **Perbaikan:**
    - Kotak teks dan tombol sama tinggi. Lampiran dan AI berdampingan sejajar dengan tepi atas kotak, Kirim selebar keduanya sejajar dengan tepi bawah.
    - Semua tombol setinggi 36px.
    - Di mode gelap, kotak teks memakai warna kolom input.
  - **Technical Notes:** `components/omnichannel/MessageInput.tsx`. Tombol Kirim diatur lewat `sx`, karena kelas Tailwind tidak bisa menimpa gaya MUI (`p-2` lama tidak berpengaruh). Tombol AI hanya tampil untuk user yang punya akses; tanpa tombol AI, tombol Lampiran mengisi lebar penuh.
  - **Tidak disembunyikan flag:** tata letak baru juga terlihat di mode terang.
- **🧪 Testing:** lint dan tsc bersih. Chrome dengan API mock (percakapan WhatsApp terbuka), gelap dan terang:

  - kotak teks tinggi 90px;
  - tombol Lampiran 36px, tepi atasnya sejajar dengan kotak;
  - tombol Kirim 36px, tepi bawahnya sejajar dengan kotak.

  Tampilan dengan tombol AI belum dicek, karena akun tiruan tidak punya aksesnya. Belum dites manual.

---

## [1.149.1] - 2026-11-24

### Detail Versi 1.149.1

#### 🐛 Pipeline Kosong Tanpa Tanda Loading

- **Deskripsi:**

  - **Masalah:** board Pipeline kadang tampil kosong tanpa skeleton atau pesan apa pun, sehingga terlihat seperti tidak ada deal. Setelah halaman di-reload, deal muncul lagi. Ada tiga penyebab:
    1. Sebelum role user diketahui, board belum dimuat. Tetapi karena status loading awalnya "tidak loading", yang tampil kolom kosong.
    2. Daftar user untuk filter Assigned To ikut mematikan status loading board. Kalau daftar user datang lebih dulu, skeleton hilang sementara deal belum datang.
    3. Kalau request board gagal, kegagalan itu hanya dicatat di store dan tidak pernah ditampilkan. Board tetap kosong sampai halaman di-reload.
  - **Perbaikan:**
    - Skeleton tampil sejak halaman dibuka sampai board pertama datang.
    - Daftar user tidak lagi menyentuh status loading board.
    - Board yang gagal dimuat menampilkan pesan "Couldn't load the pipeline" dan tombol **Try again**.
    - Kalau board sudah tampil tetapi pembaruannya gagal (misalnya setelah filter diganti), muncul pesan kecil bahwa isi board mungkin sudah tidak terbaru, juga dengan **Try again**.
  - **Technical Notes:**
    - `lib/store/pipeline/index.ts`: `loading` awalnya `true`; `fetchActiveUser()` tanpa parameter `isSilent` dan tidak lagi mengubah `loading`; flag baru `boardLoadFailed`, diisi hanya oleh load board terakhir
    - `components/pipeline/pipeline-board/BoardLoadError.tsx` (baru), dipasang di `PipelineBoard.tsx`
  - **Tidak disembunyikan flag:** perubahan ini langsung terlihat oleh semua user setelah naik.
- **🧪 Testing:** Vitest 4 tes baru di store:

  - status awal `loading`;
  - skeleton tetap tampil saat daftar user datang lebih dulu;
  - load yang gagal ditandai, dan load berikutnya menghapus tandanya;
  - reload diam-diam yang gagal tetap mempertahankan board.

  Satu tes lama disesuaikan (`fetchActiveUser` tanpa `isSilent`); total 27 tes store lulus. Chrome dengan API mock di server dev:

  - board dibuat lambat 6 detik: yang tampil skeleton, tanpa kolom kosong, lalu board muncul;
  - board selalu gagal: pesan dan tombol Try again tampil, dan setelah API pulih Try again memuat board.

  Belum dites manual.

---

## [1.149.0] - 2026-11-24

### Detail Versi 1.149.0

#### ✨ Mode Gelap: Kartu, Kolom Input, Grafik, Warna Badge, Notifikasi, dan Dashboard (Masih Disembunyikan)

- **Deskripsi:**

  - **Masalah:** setelah fondasi 1.148.0, mode gelap di Dashboard masih kurang rapi:
    - Kartu tidak terlihat karena warnanya sama dengan latar halaman.
    - Kolom input dan dropdown tetap putih terang.
    - Tombol pilihan periode, kotak ikon di kartu KPI, header tabel dan badge status masih memakai warna pastel yang "bersinar".
  - **Perbaikan:**
    - Latar halaman dibuat lebih gelap daripada kartu. Kartu MUI diberi garis tepi tipis, karena bayangan tidak terlihat di latar gelap.
    - Semua kolom input bersama (`AppInput`, `AppSelect`, `AppDatePicker`, `AppAutocomplete`, `AppTextarea`) ikut gelap di semua halaman: latar, garis tepi, label, dan teks tanggal.
    - Semua grafik Recharts di aplikasi ikut gelap sekaligus: garis grid, teks sumbu, sorotan saat hover, dan tooltip.
    - Kotak ikon di kartu statistik (`CardStatistik`) memakai warna ikonnya yang ditipiskan, bukan pastel terang.
    - Dashboard: tombol Last 30 days/This Month dan Weekly/Monthly, tombol Export, tabel Top Deal (header, hover, badge status), tooltip Product Performance, dan kartu error.
    - **Warna pastel dan teks berwarna di semua halaman** (red sampai rose, ±870 pemakaian):
      - Latar `bg-*-50/100/200`, garis `border-*-100/200`, dan sejenisnya menjadi warna tipis transparan. Contohnya notifikasi yang belum dibaca: sebelumnya kotak abu-abu terang dengan teks yang tidak terbaca.
      - Teks `text-*-600` menjadi setingkat `400`, dan `text-*-700/800/900` menjadi setingkat `300`, supaya tetap terbaca di latar gelap. Begitu juga saat hover.
      - Teks terang `text-*-100/200` di atas warna solid (misalnya gelembung chat biru) tetap terang.
      - Tombol solid (`bg-*-500` sampai `900` dengan teks putih) tidak berubah.
    - Panel notifikasi: badge "New", tag (reminder, update, mention), dan baris yang belum dibaca terbaca di mode gelap.
    - Permukaan putih tembus pandang `bg-white/50` sampai `/95` (badge jumlah di kolom Pipeline, overlay kartu, header chat) ikut gelap. `bg-white/10` sampai `/30` tetap putih, karena dipakai sebagai sorotan tipis di atas warna solid.
    - Detail kontak, tab Activity:
      - kolom catatan (sebelumnya `#F6F6F8` terang);
      - badge prioritas Task (Low/Medium/High) berwarna tipis;
      - garis timeline, judul task yang selesai, dan tanggal;
      - kalender dan jam di modal Add Task (sebelumnya `#fafafa`).
    - Area chat berlatar `#F7F8FB` ikut gelap di semua tempat yang memakainya:
      - drawer percakapan di detail kontak (tab Conversations);
      - Support Workspace (halaman dan area thread);
      - Flow Studio.
    - Jam di gelembung pesan masuk (`MessageList`) dibuat lebih terang. Di mode gelap warnanya terlalu mirip dengan latar gelembung.
  - **Pola untuk kelas Tailwind dengan hex:** kelas lama dibiarkan, lalu ditambah kelas `dark:`, misalnya `bg-[#F6F6F8] dark:bg-[var(--dk-field)]` atau `bg-[#EAF9E6] dark:bg-[#71D860]/15`. Di dalam `dark:` jangan memakai abu-abu Tailwind (`dark:bg-gray-800`), karena skala abu-abu sudah dibalik di mode gelap. Pakai token `--dk-*`.
    - Setup Cepat: 5 kelas `dark:` lama yang selama ini tidak pernah aktif dihapus. Kelas itu bentrok dengan aturan di atas (teks `dark:text-*-200`, `dark:bg-slate-800`). Tampilan terang tetap sama.
  - **Mode terang tidak berubah:** warna gelap disimpan sebagai variabel CSS `--dk-*` yang hanya diisi di mode gelap. Kode memakai `themed("field", "#FAFAF6")`, yang menghasilkan `var(--dk-field, #FAFAF6)`. Di mode terang variabel itu kosong, jadi warna lama yang dipakai.
  - **Technical Notes:**
    - `lib/constants/theme.ts`: `DARK_TOKENS`, `themed()`, `darkTint()`
    - `app/globals.css`: token `--dk-*` di `.dark`, latar `body` gelap, aturan Recharts gelap di akhir file
    - `lib/theme.ts`: `MuiCard` diberi garis tepi di mode gelap
    - Untuk warna hex di `sx`: pakai `themed(token, warnaTerang)`, atau `".dark &": { ... }` untuk warna yang dihitung (chip, ikon)
    - `app/dark-palette.css` (dibuat oleh `scripts/dark-palette.mjs` dari nilai warna Tailwind, diimpor `globals.css`): versi gelap 17 skala warna. Jangan diedit manual; jalankan `node scripts/dark-palette.mjs > app/dark-palette.css`. Ada tes yang gagal kalau file ini tidak sesuai dengan generatornya.
  - **Rilis:** aman naik selama `themeSwitch` masih `true`.
- **🧪 Testing:** tsc bersih, lint 0 error di file yang diubah. Vitest 7 tes baru:

  - token di CSS dan di kode sama, dan hanya diisi di `.dark`;
  - `dark-palette.css` sesuai generator, diimpor, dan hanya berlaku di `.dark`.

  Total 1219 lulus; 1 gagal, yaitu tes flag, karena flag sedang dimatikan di lokal untuk mencoba. Panel notifikasi di Chrome dengan API mock, gelap dan terang: di mode gelap semua teks terbaca; di mode terang warnanya sama dengan sebelumnya (`indigo-50/40`, tag `amber-100`/`amber-700`, badge `indigo-100`/`indigo-600`). Dashboard di Chrome dengan API mock di server dev:

  - Mode gelap: latar `#030712`, kartu `#111827` bergaris tepi, input `#0B1120`, header tabel `#1A2340`, badge transparan, grid dan teks grafik redup.
  - Mode terang: nilainya sama dengan sebelumnya (input `#FFFFFF`, track tombol `#F0F2F5`, header tabel `#EEF2FD`, badge `#DCFCE7`, grid `#F0F0F0`, teks grafik `#666`).
  - Belum dites manual.

---

## [1.148.0] - 2026-11-24

### Detail Versi 1.148.0

#### ✨ Fondasi Tema Terang/Gelap untuk Aplikasi (Disembunyikan)

- **Deskripsi:**

  - **Masalah:** aplikasi hanya punya tampilan terang. BO meminta pilihan terang/gelap, yang akan dikerjakan bertahap untuk semua halaman.
  - **Perbaikan (tahap pertama, fondasi):**
    - Tombol tema (ikon bulan/matahari) di Topbar aplikasi, di kiri lonceng notifikasi (dan di kiri tombol bahasa kalau tombol itu juga ditampilkan). Pilihan **Light/Dark** disimpan di browser dan berlaku di tab lain juga.
    - Mode gelap hanya berlaku di halaman aplikasi setelah login. Website publik dan halaman login tetap terang walaupun Dark dipilih.
    - Tidak ada kedipan putih saat membuka atau me-refresh halaman dalam mode gelap: tema dipasang sebelum halaman tampil.
    - Komponen MUI (menu, dialog, popover, dll.) ikut gelap lewat tema MUI versi gelap.
    - Sekitar 4.300 kelas warna abu-abu/putih Tailwind di seluruh aplikasi ikut gelap sekaligus. Teks putih di tombol biru tetap putih.
    - Token warna yang sudah ada (brand light, surface) diberi versi gelap.
  - **Disembunyikan dulu:** selama `HIDDEN_FEATURES.themeSwitch` di `lib/config/featureFlags.ts` bernilai `true`, tombol tidak muncul di mana pun (termasuk dev), semua halaman tetap terang walaupun browser pernah menyimpan Dark, dan skrip tema tidak disisipkan. Tampilan terang tidak berubah sama sekali. Warna yang ditulis langsung (hex) di komponen dan halaman belum ikut gelap; itu dikerjakan di tahap berikutnya (komponen bersama, lalu per modul).
  - **Technical Notes:**
    - `lib/config/appRoutes.ts`: daftar halaman aplikasi (`APP_ROUTE_PREFIXES`, `isAppPath`), kini dipakai `middleware.ts` dan tema, jadi satu sumber. `/knowledge-base` ditambahkan karena sebelumnya terlewat: tanpanya Knowledge Base tidak ikut gelap, dan pengunjung yang belum login tidak dialihkan ke `/login` oleh middleware seperti halaman aplikasi lain. Tes baru gagal kalau ada folder baru di `app/(app)` yang belum masuk daftar.
    - `lib/constants/theme.ts`, `lib/utils/theme.ts` (`readStoredTheme`, `writeStoredTheme`, `effectiveTheme`, `themeBootScript`), `lib/context/ThemeModeContext.tsx` (kelas `dark` di `<html>`), `components/layout/ThemeSwitch.tsx`
    - `lib/theme.ts`: `buildTheme(mode)`; `AppThemeProvider` memakai mode halaman
    - `app/globals.css`: di `.dark`, skala `--color-gray-*` dan `--color-slate-*` dibalik, token brand/surface gelap, `color-scheme: dark`; `bg-white`, `text-black`, `border-white` diganti lewat `:where(.dark)` supaya varian hover/focus tetap menang
    - `app/layout.tsx`: `ThemeModeProvider`, skrip tema di `<head>` (hanya kalau switch tidak disembunyikan), `<body>` `bg-[#ffffff]` → `bg-white` (warna sama)
  - **Rilis:** aman naik selama flag masih `true`.
- **🧪 Testing:** Vitest 12 tes baru (semua 1213 lulus dengan flag `true`; satu tes sengaja gagal kalau flag dimatikan, supaya tidak ter-commit dalam keadaan mati), tsc bersih, lint 0 error. Chrome dengan API mock: 6 cek dengan flag menyala (tanpa tombol, tetap terang walau tersimpan Dark, tanpa skrip tema, latar/Topbar/menu MUI putih) dan 11 cek dengan flag dihapus sementara (tombol, berubah gelap dan tersimpan, Topbar/latar/teks abu-abu gelap, teks putih di tombol biru tetap putih, menu MUI gelap, reload langsung gelap tanpa kedipan, website publik tetap terang, kembali ke aplikasi gelap lagi, kembali ke terang). Belum dites manual.

---

## [1.147.0] - 2026-11-23

### Detail Versi 1.147.0

#### ✨ Setup Cepat: Tahapan Awal dan Quotation dari Template Dipasangkan Otomatis

- **Deskripsi:**

  - **Masalah:** tahapan pertama template selalu dianggap pengganti Prospect hanya karena urutannya, dan tahapan template yang berfungsi untuk quotation tidak dikenali, sehingga Proposal tidak pernah ikut diganti dan user harus menebak.
  - **Perbaikan:**
    - Template kini menandai tahapan **awal** dan tahapan **quotation** (API 1.171.2), seperti tahapan menang/kalah. Contoh: Pendaftaran Vendor = tahapan awal, Penawaran Harga = tahapan quotation.
    - Pasangannya tetap dan otomatis berdasarkan fungsi, bukan urutan: tahapan awal → Prospect, tahapan quotation → Proposal, menang → Closed - Won, kalah → Closed - Lost. Di layar tampil "Menggantikan tahapan Anda “Proposal”" tanpa dropdown, beserta hasilnya (misalnya “Proposal” → “Penawaran Harga” · 20 deal tetap di dalamnya).
    - Keempat tahapan itu tidak bisa "Tambah baru". Alasannya muncul saat kursor diarahkan: "Pipeline hanya punya satu tahapan awal." / "…satu tahapan quotation." / "…menang." / "…kalah."
    - Tahapan template biasa hanya bisa mengganti nama tahapan biasa milik Anda: Prospect, Proposal, Closed - Won, dan Closed - Lost tidak lagi ditawarkan di dropdown-nya.
    - Perusahaan yang belum punya tahapan tetap memakai tombol "Buat 6 tahapan bawaan" (1.146.0); setelah itu tahapan awal dan quotation template langsung terpasang ke Prospect dan Proposal yang baru.
  - **Technical Notes:**
    - `stageMappingRules.ts`: `readBlueprintStages` menyimpan `entry`/`quotation`; `isPairedStage`; `allowedTargets` dan `createBlockReason` memperlakukan entry/quotation/won/lost sebagai pasangan tetap; `initialPlan` memasangkan berdasarkan `outcome` (aturan "tahapan pertama → Prospect" dihapus)
    - `BlueprintStage.outcome` kini `entry | quotation | open | won | lost`; `StageMappingSection` menampilkan pasangan tetap untuk keempatnya
  - **Rilis:** butuh **API 1.171.2**, yang ada di branch BE `fix/blueprint-stages` (commit `125f6d6`) dan akan dinaikkan bersamaan dengan FE ini. Kontraknya sudah dicocokkan dengan kode branch itu: validasi `apply_blueprint_plan` sama dengan aturan FE, dan 27 template industri masing-masing punya tepat 1 tahapan awal (tahapan pertama), 1 quotation, 1 menang, 1 kalah. Dengan API lama, template belum menandai tahapan awal, sehingga tahapan pertama tidak lagi otomatis mengganti Prospect dan akan ditawarkan sebagai tahapan baru. Jangan naik sebelum API 1.171.2.
- **🧪 Testing:** Vitest semua 1201 lulus (tes aturan ditulis ulang untuk data template 1.171.2), 7 dari 7 mutasi aturan baru tertangkap, tsc bersih, lint 0 error di folder yang diubah. Chrome dengan API mock: 31 cek alur utama Setup Cepat (pilihan awal berdasarkan fungsi, pasangan tetap tahapan awal/quotation/menang, alasan di tooltip, dropdown hanya tahapan biasa, hasil pipeline, batas 8, pratinjau, Pasang sama dengan pratinjau, tahapan berubah setelah pratinjau), perusahaan tanpa tahapan 6 cek, tanpa akses 2, Manager 2, server tanpa daftar 2, dan data asli template Multi Financing dari branch BE `fix/blueprint-stages` 4 cek (Prospek → Prospect, Simulasi & Pengajuan → Proposal). Belum dites manual.

---

## [1.146.0] - 2026-11-23

### Detail Versi 1.146.0

#### ✨ Pipeline Kosong Bisa Langsung ke Setup Cepat, dan Teks Batas 8 Tahapan

- **Deskripsi:**

  - **Masalah:**
    - Pipeline yang belum punya tahapan hanya menawarkan setup manual, tanpa jalan ke template industri di Setup Cepat.
    - Kalau perusahaan tanpa tahapan membuka Setup Cepat, yang muncul hanya "Atur tahapan pipeline dulu" dengan link kembali ke Pipeline, jadi user bisa bolak-balik tanpa ujung.
    - Dialog setup menulis "Add as many stages as you need", padahal maksimal 8 tahapan.
  - **Perbaikan:**
    - Layar "Set up your pipeline" (halaman Pipeline dan Settings › Tahapan Penjualan) punya link **"Or start from an industry template in Setup Cepat"** ke `/settings/onboarding`, khusus Admin. Teksnya juga menyebut "up to 8 stages".
    - Di Setup Cepat, perusahaan yang belum punya tahapan melihat tombol **"Buat 6 tahapan bawaan"** (setup Default yang sama dengan halaman Pipeline). Setelah dibuat, modul "Tahapan penjualan" otomatis tercentang dan tabel pilihan langsung muncul, sehingga tahapan template bisa mengganti nama tahapan bawaan. Link "atau atur sendiri di halaman Pipeline" tetap ada.
    - Dialog setup: "Add your own stages, up to 8 in total", dan keterangan langkah Customize menyebut "(8 at most)".
  - **Technical Notes:**
    - `PipelineSetupEmpty`: prop `showTemplateLink` (bawaan aktif) dan konstanta `SETUP_CEPAT_HREF`
    - `StageMappingSection`: prop `onCreateDefaultStages`, `creatingDefaults`; `BlueprintWizard` memakai `useSetupPipelineStages({ mode: "default" })`, memuat ulang tahapan, lalu mencentang modul
    - Setup tahapan tetap lewat `POST /pipeline-stages/setup` oleh Admin, sesuai keputusan BE bahwa Setup Cepat tidak membuat tahapan sebelum pipeline di-setup.
- **🧪 Testing:** Vitest semua 1199 lulus, tsc bersih, lint 0 error di folder yang diubah. Chrome dengan API mock: Setup Cepat tanpa tahapan 6 cek (tombol, body setup Default, modul tercentang, tabel muncul dengan Prospect baru), alur utama Setup Cepat 30 cek, halaman Pipeline 67 cek (termasuk link Setup Cepat dan teks batas 8), Settings tanpa tahapan 3 cek. Belum dites manual.

---

## [1.145.0] - 2026-11-23

### Detail Versi 1.145.0

#### ✨ Settings › Tahapan Penjualan Memakai Editor yang Sama dengan Halaman Pipeline

- **Deskripsi:**

  - **Masalah:** halaman Settings › Sales › Tahapan Penjualan masih memakai tabel lama (urutan dengan panah, kolom "Arti" open/won/lost, probabilitas, teks berbahasa Indonesia) yang sudah tidak cocok dengan API 1.170.0 dan berbeda dari pengaturan tahapan di halaman Pipeline. Halaman itu hanya diberi keterangan "still under development".
  - **Perbaikan:**
    - Halaman ini sekarang menampilkan **editor yang sama** dengan tombol gear di halaman Pipeline, langsung di halaman (tanpa modal): catatan aturan, "Show inactive stages", geser untuk mengurutkan, ganti nama dengan saran atau "Custom name…", warna (Palette/Wheel), tambah tahapan sebelum Closed - Won, hapus, Activate/Deactivate, tanda Required dan Quotation, batas 8 tahapan, dan pratinjau.
    - **Bilah bawah** berisi status ("You have unsaved changes." / "All changes are saved."), **Discard** (dengan konfirmasi) dan **Save**. Bilah tetap terlihat saat halaman di-scroll, di desktop maupun HP. Setelah Save, halaman tetap terbuka dan menampilkan tahapan terbaru dari API. Activate/Deactivate tersimpan langsung, sama seperti di Pipeline.
    - Meninggalkan halaman lewat reload, menutup tab, atau mengetik alamat lain saat masih ada perubahan memunculkan peringatan bawaan browser.
    - Perusahaan yang belum punya tahapan: tampil "Set up your pipeline" dengan tombol yang membuka setup Default/Customize yang sama dengan halaman Pipeline.
    - Selain Admin: keterangan "Only an Admin can change the pipeline stages." dan pratinjau tahapan yang dipakai sekarang, tanpa tombol ubah (sebelumnya Manager bisa mengubah lalu ditolak API).
    - Keterangan "still under development" dan tabel lama dihapus. Isian probabilitas tidak ada lagi di halaman ini, sama seperti editor di Pipeline.
  - **Technical Notes:**
    - Hook baru `components/pipeline/stage-editor/useStageManager.ts`: memuat semua tahapan, draft, Save (hapus → tambah → ubah → urutkan), Activate/Deactivate, dan muat ulang. Dipakai `StageManageDialog` (gear) dan `components/admin/pipeline-settings/PipelineStagesSettings.tsx` (halaman Settings), jadi keduanya selalu sama.
    - `StageEditorLoadState.tsx` (memuat / gagal memuat), `PipelineSetupEmpty` menerima `className`
    - `PipelineStagesTab.tsx` dihapus
    - Di layar di bawah `lg` bilah Save memakai `fixed`, karena layout aplikasi memakai `overflow-x-hidden` yang membuat `sticky` tidak bekerja saat seluruh halaman di-scroll
  - **Rilis:** butuh API 1.170.0 ke atas (sama dengan halaman Pipeline).
- **🧪 Testing:** Vitest semua 1199 lulus, tsc bersih, lint 0 error (config `next/core-web-vitals` saja). Chrome dengan API mock: 14 cek halaman Settings untuk Admin (editor sama tanpa modal, tabel lama hilang, status bilah, Discard, Save mengirim rename dan tahapan baru lalu tetap di halaman, Activate langsung tersimpan, bilah terlihat dan tidak menutupi konten di desktop dan HP 390 px), 2 cek non-Admin, 3 cek perusahaan tanpa tahapan. Regresi dialog gear di halaman Pipeline: 65 cek Admin + 4 cek Staff lulus. Belum dites manual.

---

## [1.144.0] - 2026-11-20

### Detail Versi 1.144.0

#### ✨ Setup Cepat: Pilih Tahapan Template Mana yang Mengganti Tahapan Lama

- **Deskripsi:**

  - **Masalah:** memasang modul "Tahapan penjualan" dari blueprint selalu menambah tahapan baru setelah tahapan yang sudah ada. Perusahaan yang sudah berjalan jadi punya dua set tahapan (misalnya Prospect dan Prospek), dan sejak batas 8 tahapan, tahapan template sering tidak terpasang sama sekali.
  - **Perbaikan:**
    - Di langkah **Isi data & modul**, kalau "Tahapan penjualan" dicentang, muncul daftar tahapan dari template dengan penjelasan singkat tiga pilihan. Tiap tahapan punya tiga tombol: **Ganti nama** (salah satu tahapan Anda diberi nama dari template; deal di dalamnya tetap), **Tambah baru**, atau **Lewati**. Kalau Ganti nama dipilih, muncul pilihan "Tahapan Anda yang diganti" dan hasilnya ditulis di bawahnya, misalnya “Prospect” → “Prospek” · 12 deal tetap di dalamnya. Tahapan menang/kalah langsung menggantikan Closed - Won/Closed - Lost tanpa perlu memilih.
    - Di bawahnya ada **Hasil pipeline Anda**: urutan tahapan setelah dipasang, masing-masing bertanda **Nama baru** (dengan nama lamanya), **Baru**, atau **Tetap**, beserta jumlah "X dari maks. 8 tahapan". Kartunya memakai warna tahapan seperti di board: tahapan yang diganti namanya tetap memakai warnanya, tahapan baru berwarna abu-abu (warna bawaan API) dan bisa diganti di halaman Pipeline. Pilihan "Tahapan Anda yang diganti" juga memakai titik warna.
    - Pilihan awal otomatis: tahapan menang/kalah template mengganti Closed - Won/Closed - Lost, tahapan pertama mengganti tahapan awal (Prospect), tahapan yang namanya sudah ada dipasangkan ke tahapan itu, dan sisanya ditambahkan selama totalnya tidak lebih dari 8. User tinggal mengubah.
    - Aturan: tahapan menang/kalah hanya bisa mengganti tahapan menang/kalah; satu tahapan lama hanya bisa dipilih satu baris (yang sudah dipakai tampil "dipakai “nama tahapan template”"); nama hasil akhir tidak boleh dobel; nama mengikuti data yang diisi di atas (misalnya `{{PRODUK}}`).
    - Tahapan non-aktif ikut dihitung dalam batas 8. Lebih dari 8: jumlahnya merah, ada penjelasan, dan **Lihat pratinjau** dikunci. Perusahaan yang sudah punya 8 tahapan atau lebih hanya bisa memakai Ganti nama dan Lewati.
    - **Pratinjau** menampilkan rincian per tahapan (ganti nama "Prospect → Prospek", tahapan baru, tidak dipasang) dengan error dari API di baris tahapan yang bersangkutan. **Ubah pilihan** kembali ke langkah 2 dengan semua pilihan tetap ada.
    - **Pasang** mengirim pilihan yang sama persis dengan pratinjau. Sebelum memasang, tahapan perusahaan dimuat ulang; kalau ada yang berubah sejak pratinjau (misalnya dihapus admin lain), pemasangan dibatalkan dan user diarahkan kembali ke langkah 2 dengan penjelasan per baris.
    - Rencana yang isinya hanya ganti nama tetap bisa dipasang (tombol "Pasang perubahan tahapan").
    - Perusahaan yang belum punya tahapan: pesan "Atur tahapan pipeline dulu" dengan link ke Pipeline, dan modul tidak bisa dicentang. User tanpa akses pipeline, atau yang bukan Admin (API hanya memetakan tahapan untuk Admin): pesan dan modul tidak bisa dicentang.
    - Kalau API menemukan kesalahan di rencana saat pratinjau (API tidak menulis apa pun bila ada satu saja yang salah), error tampil di rincian, termasuk error untuk seluruh rencana seperti batas 8 tahapan, dan tombol **Pasang** dikunci sampai pilihan diperbaiki.
    - Kalau server tidak mengirim daftar tahapan template, bagian ini menjelaskannya dan modul tetap bisa dipasang dengan cara lama.
  - **Technical Notes:**
    - `components/admin/blueprints/stageMappingRules.ts`: `readBlueprintStages`, `renderStageName` (aturan sama dengan `render_template` BE), `initialPlan`, `allowedTargets`, `freeTargets`, `createBlockReason`, `checkPlan`, `resultPipeline`, `describePlan`, `renameCount`
    - `StageMappingSection.tsx` (controlled), `StageMappingPreview.tsx`. Rencana disimpan di state `BlueprintWizard` (bukan di section) supaya tidak hilang saat pindah ke pratinjau; di-reset saat blueprint diganti atau modul dilepas. Tidak disimpan di browser.
    - Body install: `pipeline_stage_plan: [{ index, action: "assign" | "create" | "skip", stage_id }]`, dikirim hanya kalau modul dicentang dan API mengirim `pipeline_stages` di detail blueprint
    - `usePipelineStages(includeInactive, enabled)`; `previewCanInstall`/`installButtonLabel` menghitung ganti nama
  - **Rilis:** butuh API 1.171.1 (sudah di DEV): detail blueprint mengirim `pipeline_stages`, dan rencana yang hanya ganti nama tetap diterima walau perusahaan sudah lebih dari 8 tahapan. Dengan API lebih lama, bagian ini menampilkan penjelasan dan pemasangan berjalan dengan cara lama.
- **🧪 Testing:** Vitest semua 1199 lulus (tes baru untuk aturan pemetaan, error per tahapan, dan tombol Pasang), 25 dari 26 mutasi aturan tertangkap (satu sisanya tidak mengubah perilaku, karena baris "Tambah baru"/"Lewati" selalu tanpa `stage_id`), tsc bersih, lint 0 error (config `next/core-web-vitals` saja). Chrome dengan API mock: 30 cek alur utama (warna hasil pipeline, tiga tombol pilihan, hasil pipeline, error seluruh rencana mengunci Pasang, pilihan awal, batas 8, menang/kalah, tahapan yang sudah dipilih, body pratinjau, error per tahapan, Ubah pilihan menyimpan pilihan, body Pasang sama dengan pratinjau, tahapan berubah setelah pratinjau, modul dilepas, lebar HP 390 px) + 3 cek perusahaan tanpa tahapan + 2 cek tanpa akses pipeline + 2 cek bukan Admin + 2 cek server tanpa daftar tahapan. Kontrak dicocokkan dengan kode BE 1.171.1 (`get_blueprint_summary`, `apply_blueprint_plan`), plus 4 cek dengan data tahapan asli template Multi Financing dari BE. Bentuk tahapan di 28 template BE sudah dicek: semua `{name, outcome, default_probability}`, tanpa warna. Belum dites manual.

---

## [1.143.0] - 2026-11-20

### Detail Versi 1.143.0

#### ✨ Setup dan Pengaturan Stage Pipeline dari Halaman Pipeline

- **Deskripsi:**

  - **Masalah:** daftar stage, warna, dan kunci Won/Lost di halaman Pipeline ditulis tetap di kode (6 nama). Stage lain milik perusahaan tampil abu-abu, tidak bisa dipilih di Add Deal maupun filter, dan kalau "Closed - Won" diganti nama, deal di sana tidak lagi terkunci. Perusahaan baru juga tidak bisa memilih stage sendiri.
  - **Perbaikan:**
    - **Perusahaan tanpa stage:** board diganti layar "Set up your pipeline" dan Add Deal dinonaktifkan. Admin klik **+ Set Up Stages** lalu memilih **Default** (6 stage) atau **Customize**. Selain Admin hanya melihat "Your pipeline isn't set up yet. Ask an Admin to set it up."
    - **Customize:** 6 stage default bisa diganti nama lewat 5 saran per stage atau "Custom name…", diberi warna, digeser (Prospect tetap pertama, Closed - Won dan Closed - Lost tetap terakhir), ditambah (masuk sebelum Closed - Won), dan dihapus kecuali 4 stage wajib.
    - **Nama:** memilih "Custom name…" mengganti dropdown dengan kolom teks dan tombol **Cancel**, yang mengembalikan dropdown beserta nama sebelumnya.
    - **Warna:** tab **Palette** (10 warna) dan tab **Wheel** (roda warna dengan slider kecerahan), ditambah kolom hex.
    - **Pratinjau** kolom ada di bawah daftar dan selalu satu baris. Kalau lebih lebar dari modal, pratinjau bisa digeser ke samping dengan drag mouse (kursor berubah jadi tangan) atau usap di HP. Di Edit, stage yang sedang diubah diberi garis tepi.
    - **Maksimal 8 stage**, termasuk yang non-aktif. Di bawah daftar ada penghitung (misalnya "6 of 8 stages (1 inactive)"). Begitu mencapai 8, tombol **Add Stage** hilang dan diganti info "You've reached the maximum of 8 stages. Delete a stage to add another." Perusahaan yang sudah terlanjur lebih dari 8 tetap memakai semua stage-nya, tapi mendapat info bahwa stage baru hanya bisa ditambah setelah jumlahnya di bawah 8. BE juga menambahkan batas yang sama.
    - **Tombol gear** di samping Add Deal (Admin): editor yang sama untuk semua stage, dengan jumlah deal, checkbox "Show inactive stages", Activate/Deactivate yang langsung tersimpan, dan Save yang mengirim hapus, tambah, ubah, lalu urutkan. Di atasnya ada catatan aturan: deal harus dipindah dulu sebelum stage bisa dihapus; stage yang dinonaktifkan hilang dari Add Deal dan filter, dan deal-nya hanya tetap terlihat di kolom paling ujung selama stage itu masih berisi deal; stage wajib hanya bisa diganti nama dan warna. Menutup dengan perubahan yang belum disimpan meminta konfirmasi "Discard unsaved changes?".
    - **Tanda Quotation:** stage yang dipakai untuk quotation (Proposal) diberi tanda **Quotation** di editor dan ikon di judul kolom board, dengan penjelasan saat diarahkan: customer yang punya deal di stage ini bisa dipilih saat membuat quotation, dan produk dari deal itu otomatis jadi item. Tanda mengikuti fungsi stage, jadi tetap ada setelah nama atau warnanya diubah.
    - **Titik tiga di tiap kolom** (Admin, kursor tangan saat diarahkan): menu dengan nama dan warna stage di atas, **Edit** (nama dan warna satu stage), dan **Delete**. Delete nonaktif untuk stage wajib atau yang masih punya deal, dengan alasannya tertulis di bawahnya. Jumlah deal memakai `total_deals`, bukan angka kolom yang ikut filter.
    - **Judul kolom:** nama stage punya baris sendiri di atas (panjang pun tampil utuh, turun ke baris berikutnya, tidak terpotong) dengan titik tiga di sampingnya; jumlah deal, tanda Quotation, dan total ada di baris bawahnya.
    - Warna kolom, badge kartu deal, dan chip filter memakai warna stage dari API. Kolom Prospect kini biru muda, bukan abu-abu.
    - Pilihan stage di Add Deal dan filter board diambil dari daftar stage perusahaan.
    - Kunci Won/Lost (kartu tidak bisa digeser, konfirmasi sebelum memindah atau menyimpan ke Won/Lost) memakai fungsi stage (`outcome`), jadi tetap berlaku setelah stage diganti nama.
    - Form Quotation: pilihan deal hanya menyembunyikan deal di stage Won/Lost. Sebelumnya deal di Prospect dan Proposal akan ikut hilang dengan API 1.170.0.
    - Settings › Sales › Tahapan Penjualan diberi keterangan bahwa halaman masih dalam pengembangan dan stage diatur dari halaman Pipeline.
    - Menu dropdown bersama kini bisa ditutup dengan tombol Escape.
  - **Technical Notes:**
    - Folder baru `components/pipeline/stage-editor/`: `colorMath.ts` (HSV, titik roda warna), `stageRules.ts` (stage default, saran nama, palet, aturan urutan/hapus/nonaktif, validasi nama, `canManageStages`), `useStageDraft.ts` (`diffStages`, `applyStageRequests`), `StageEditor` (mode `setup`/`manage`/`single`), `StageRow`, `StageRowActions`, `StageNameField`, `StageColorPicker`, `StagePreview`, `StageSetupDialog`, `StageManageDialog`, `StageColumnMenu`, `PipelineSetupEmpty`
    - `StageOutcome` jadi `entry`/`quotation`/`open`/`won`/`lost`; stage punya `color`, `is_locked`. Create/Update tanpa `outcome`. `setupPipelineStages()` + `useSetupPipelineStages()`
    - Board: `needs_setup`, kolom `id`, `color`, `is_locked`, `total_deals`. `isClosedStage()`/`CLOSED_STAGES` diganti `isClosedOutcome()`; `wonDate`/`lostDate` dari `outcome`
    - Dihapus: `stageColors` (board), `dealStages` (AddDealModal dan DealCard)
    - Kalau satu request Save gagal, request sebelumnya tetap tersimpan (tidak ada endpoint batch); pesan API ditampilkan dan daftar dimuat ulang.
    - Tidak diubah: label funnel Dashboard, filter ICP `"Closed - Won"`, industry blueprint.
  - **Rilis:** butuh API 1.170.0 (sudah di DEV). Jangan naik ke staging/PROD sebelum API di sana 1.170.0, karena board lama tidak mengirim `color`/`outcome` baru dan setup tidak ada.
- **🧪 Testing:** Vitest 45 tes baru/diubah (semua 1167 lulus), 15 dari 16 mutasi tertangkap (sisanya mutasi yang hasilnya identik), tsc bersih, lint 0 error (config `next/core-web-vitals` saja). Chrome dengan API mock yang menyimpan state: 65 cek Admin (batas 8 stage dan perusahaan di atas batas, nama stage panjang tidak terpotong, tanda Quotation, scrollbar pratinjau tersembunyi, setup Customize sampai body request, Custom name + Cancel, tab Wheel, pratinjau satu baris dan geser dengan drag, board, menu titik tiga, Edit, catatan aturan gear, Show inactive, Activate, Discard, Save yang gagal di tengah, pilihan Add Deal, lebar HP 390 px) dan 4 cek Staff. Kontrak dicocokkan dengan openapi DEV 1.170.0. Belum dites manual.

---

## [1.142.0] - 2026-11-20

### Detail Versi 1.142.0

#### ✨ Pilihan Bahasa Indonesia/Inggris untuk Aplikasi (Disembunyikan)

- **Deskripsi:**

  - **Masalah:** aplikasi setelah login hanya berbahasa Inggris. Website publik sudah punya tombol ID/EN, tapi pilihannya tidak tersimpan (setelah refresh kembali ke ID) dan tidak terhubung ke aplikasi.
  - **Perbaikan (tahap 1 dari penerjemahan bertahap):**
    - Tombol bahasa di Topbar aplikasi (ikon bahasa + EN/ID), dengan menu English dan Bahasa Indonesia.
    - Satu pilihan untuk website publik dan aplikasi, disimpan di browser: memilih di salah satu tempat langsung berlaku di tempat lain, juga di tab lain, dan tetap setelah refresh.
    - Sebelum user memilih, website publik tetap Indonesia dan aplikasi tetap Inggris.
    - Yang sudah diterjemahkan: menu Sidebar, menu Settings, menu profil (My Profile, My Inbox, Logout), dan label tombol di Topbar. Halaman lain menyusul per modul.
  - **Disembunyikan dulu:** fitur ini tidak tampil di environment mana pun, termasuk dev, selama `HIDDEN_FEATURES.languageSwitch` di `lib/config/featureFlags.ts` bernilai `true`. Selama disembunyikan, aplikasi tetap bahasa Inggris dan website publik bekerja persis seperti sebelumnya. Untuk menampilkannya, hapus baris itu. Flag ini sengaja bukan variabel env.
  - **Technical Notes:**
    - Kamus teks: `lib/constants/i18n/en.ts` dan `id.ts` (key sama, dicek TypeScript dan tes), `index.ts` (bahasa, nilai bawaan, key penyimpanan `smartsales.language`)
    - `lib/utils/language.ts`: membaca/menyimpan pilihan dengan aman, `siteLanguage`, `appLanguage`, `formatText` untuk `{placeholder}`, `navLabel`
    - Hook `lib/hooks/useT.ts` untuk komponen aplikasi; `LanguageContext` kini juga memberi `appLanguage`
    - Menu Sidebar dipindah ke `lib/config/sidebarNav.ts`; nama menu tetap bahasa Inggris dan terjemahannya ada di `navLabels` pada kamus `id`
    - Komponen baru `components/layout/LanguageSwitch.tsx`
  - **Rilis:** aman naik ke mana pun selama flag masih `true`, karena tidak ada yang berubah di layar.
- **🧪 Testing:** Vitest 13 tes baru (semua 1123 lulus), 5 dari 5 mutasi tertangkap, tsc bersih, lint bersih (memakai `next/core-web-vitals` saja karena config `next/typescript` tidak tersedia di eslint-config-next 14.2.5 yang terpasang). Chrome dengan API mock: 8 cek dengan flag menyala (tidak ada tombol, aplikasi tetap Inggris walau tersimpan "id", website publik seperti sebelumnya) dan 11 cek dengan flag dihapus (ganti ke Indonesia, tersimpan setelah refresh, terhubung dua arah dengan website publik, muat di lebar HP 390 px). Belum dites manual.

---

## [1.141.0] - 2026-11-10

### Detail Versi 1.141.0

#### ✨ Halaman Profil Key People Seperti My Profile

- **Deskripsi:**

  - **Masalah:** panel Full Profile hanya mengulang isi kartu Key People.
  - **Perbaikan:**
    - **Full Profile** membuka halaman profil sendiri (`/settings/general/company/key-people/{id}`) dengan tampilan seperti My Profile: banner, foto besar, nama dengan status online, jabatan dan departemen, cabang dan negara, serta tanggal bergabung.
    - Bagian Personal Information berisi level, departemen dan cabang, kode karyawan, negara, dan bahasa (ABOUT), serta telepon ke WhatsApp, email, dan **jam lokal** orang itu (CONTACTS), ditambah bio. Email dan telepon tetap bisa disalin dengan ikon.
    - Hanya untuk dilihat: tidak ada tombol Settings atau edit. Baris yang datanya kosong tidak ditampilkan. Orang yang tidak ditemukan mendapat pesan dan link kembali ke Key People.
    - Di halaman yang sempit karena menu Settings, ABOUT dan CONTACTS bertumpuk supaya email dan telepon tidak terpotong.
    - Di HP, label ada di atas nilainya dan jarak tepi kartu lebih kecil, jadi email, telepon, dan departemen tampil utuh tanpa geser ke samping. My Profile ikut membaik karena memakai komponen yang sama, dan tampilan di layar lebar tidak berubah.
    - Panel samping Full Profile yang lama dihapus.
  - **Technical Notes:**
    - My Profile dipecah menjadi komponen bersama `components/profile/ProfileHeroCard.tsx` dan `ProfileInfoCard.tsx`. Tampilan My Profile tidak berubah
    - `lib/utils/profileFormat.ts`: `formatJoinedDate` (kini juga aman untuk tanggal yang tidak terbaca), `localTime`
    - `components/omnichannel/key-people/KeyPersonProfileClient.tsx`, `CopyIconButton.tsx`
    - Field baru dari API 1.169.0: `country`, `language`, `timezone`, `joined_at`
  - **Rilis:** butuh API 1.169.0. Dengan API lama halaman tetap berjalan tanpa negara, bahasa, jam lokal, dan tanggal bergabung.
- **🧪 Testing:** Vitest 4 tes helper (semua 1110 lulus), 9 dari 10 mutasi tertangkap (satu sisanya pengaman kosong yang hasilnya sama karena zona waktu kosong juga ditolak `Intl`), tsc dan lint bersih. Chrome dengan API mock: 14 cek lulus, termasuk My Profile yang menampilkan semua isi sebelumnya, ditambah 9 cek di lebar HP 390 px. Belum dites manual.

---

## [1.140.0] - 2026-11-10

### Detail Versi 1.140.0

#### ✨ Header Widget Menampilkan Perusahaan Saat Ditangani Agen

- **Deskripsi:**

  - **Masalah:** setelah agen menerima chat, header widget masih menampilkan foto dan nama bot, sehingga pelanggan mengira masih bicara dengan bot.
  - **Perbaikan:** setelah agen Accept, foto dan nama di header berganti menjadi logo dan nama perusahaan, juga setelah reload. Perusahaan tanpa logo menampilkan huruf awal namanya. Saat chat baru dimulai, header kembali ke bot. Tombol bulat widget tetap memakai foto bot. API lama yang belum mengirim data perusahaan tidak mengubah header.
  - **Technical Notes:** `lib/utils/widgetHeader.ts` (`headerIdentity`), `renderHeaderIdentity` di `widget/src/widget.ts`, field `company_name` dan `company_logo_url` di `GET /public/widget/config`.
  - **Rilis:** butuh API 1.168.0.
- **🧪 Testing:** Vitest 5 tes helper, mutasi tertangkap semua. Chrome dengan API mock: 8 cek lulus. Belum dites manual.

---

## [1.139.0] - 2026-11-10

### Detail Versi 1.139.0

#### ✨ Key People: Foto, Telepon, Status, dan Link Departemen

- **Deskripsi:**

  - **Perbaikan:**
    - Foto tampil kalau ada, dan inisial kalau tidak ada.
    - Telepon bisa diklik untuk membuka WhatsApp (`0812…` diubah ke `62812…`), dengan ikon salin.
    - Titik status dari Workspace: hijau Online, kuning Away, abu-abu Offline. Orang yang bukan agen tidak punya titik.
    - Jabatan membuka halaman departemennya di Settings › Organization.
    - Panel Full Profile menampilkan status, WhatsApp, link departemen, dan About yang sekarang terisi.
  - **Technical Notes:** `whatsappLink` dan `presenceBadge` di `lib/utils/keyPeople.ts`, field `department_id`, `phone`, `avatar_url`, `presence`, dan `bio` dari API.
  - **Rilis:** butuh API 1.168.0. Dengan API lama halaman tetap berjalan tanpa data baru itu.
- **🧪 Testing:** Vitest untuk helper dan mapper, mutasi tertangkap semua. Chrome dengan API mock: 8 cek lulus. Belum dites manual.

---

## [1.138.0] - 2026-11-10

### Detail Versi 1.138.0

#### ✨ Kirim Ulang Undangan User

- **Deskripsi:**

  - **Masalah:** kalau email undangan tidak sampai, user baru tidak punya cara masuk, karena password-nya ada di email itu.
  - **Perbaikan:** di Settings › Users, menu aksi baris user berstatus **Pending** memuat **Resend invitation**. Email baru dikirim dengan link dan password baru, dan link lama tidak berlaku lagi. User yang sudah aktif tidak mendapat pilihan ini.
  - **Technical Notes:** `resendInvitation` di `lib/api/manage-users.ts`, `useResendInvitation`, prop `onResendInvitation` di `TableListUsers`, `POST /manage-users/{id}/resend-invitation`.
  - **Rilis:** butuh API 1.168.0.
- **🧪 Testing:** Chrome dengan API mock: 4 cek lulus (Pending mendapat pilihan, Active tidak, request terkirim, pesan sukses menyebut email). Belum dites manual.

---

## [1.137.1] - 2026-11-10

### Detail Versi 1.137.1

#### 🐛 Badge Notifikasi di Tombol Widget Tidak Terpotong Lagi

- **Deskripsi:**

  - **Root Cause:** tombol bulat widget memakai `overflow: hidden` supaya foto bot ikut bulat. Badge merah diletakkan sedikit di luar lingkaran, jadi ikut terpotong.
  - **Perbaikan:** sudut bulat dipindah ke foto di dalam tombol, `overflow: hidden` di tombol dihapus, dan padding bawaan tombol dibuang supaya foto tetap memenuhi lingkaran. Badge tampil utuh, termasuk angka dua digit dan widget di kiri bawah. Bentuk tombol tidak berubah.
  - **Technical Notes:** CSS `.bubble` dan `.bubble img` di `widget/src/widget.ts`.
- **🧪 Testing:** Chrome dengan API mock: 5 cek. Sebelum diperbaiki kelimanya gagal, sesudahnya kelimanya lulus (tombol dengan foto, tanpa foto, angka 12, dan posisi kiri bawah), dan foto bot tetap bulat penuh. Belum dites manual.

---

## [1.137.0] - 2026-11-10

### Detail Versi 1.137.0

#### ✨ Halaman Key People Bisa Dipakai Sepenuhnya

- **Deskripsi:**

  - **Masalah:** di Settings › Company Profile › Key People, tombol Full Profile, ⋮, dan jabatan tidak melakukan apa pun, titik "online" selalu hijau, setiap kartu bertuliskan "No description provided.", dan hanya 12 orang pertama yang tampil dan bisa dicari.
  - **Perbaikan:**
    - Tombol ⋮ dihapus (keputusan BO). Jabatan tampil sebagai teks biasa, dan titik status palsu dihapus. Keduanya menunggu data BE.
    - Email bisa diklik untuk menulis email, dengan ikon salin di sebelahnya. Ikon berubah menjadi centang sebentar setelah disalin. Telepon juga begitu, setelah BE mengirimnya.
    - Kartu menampilkan inisial nama kalau tidak ada foto, departemen dan cabang ("Sales · HO"), dan level (Admin atau Manager). Bio hanya tampil kalau ada isinya.
    - **Full Profile** membuka panel profil, hanya lihat: level, departemen, cabang, kode karyawan, email, dan About. Foto, telepon, dan bio otomatis ikut tampil setelah BE mengirimnya.
    - Pencarian (nama, email, atau cabang) dan halaman dilakukan API, 12 orang per halaman. Saat mengetik, request dikirim paling cepat 1 detik sekali.
    - Keterangan "Showing active Admins and Managers." di atas daftar.
  - **Technical Notes:**
    - `lib/api/company-profile.ts`: `fetchKeyPeoplePage` (dengan `total` dan `q`), `fetchKeyPersonDetail`, satu mapper `mapKeyPerson`
    - `lib/hooks/useKeyPeople.ts`: `useKeyPeople`, `useKeyPersonDetail` (TanStack Query)
    - `lib/utils/keyPeople.ts`: `personInitials`, `keyPeoplePageCount`, `departmentLine`
    - `components/omnichannel/key-people/ContactLine.tsx`, `KeyPersonProfileDrawer.tsx`
  - **Rilis:** tidak perlu API baru. Foto, telepon, link jabatan, dan status online menyusul setelah BE menambah field.
- **🧪 Testing:** Vitest 10 tes (semua 1096 lulus), 12 mutasi tertangkap, tsc dan lint bersih. Chrome dengan API mock: 18 cek lulus. Belum dites manual.

---

## [1.136.0] - 2026-11-10

### Detail Versi 1.136.0

#### ✨ Kolom Branch di Add User dan Edit User

- **Deskripsi:**

  - **Masalah:** daftar branch baru muncul setelah mengetik, jadi saat diklik kolomnya terlihat rusak. Departemen yang belum punya branch tidak bisa dipakai dari form ini.
  - **Perbaikan:**
    - Saat kolom Branch diklik, branch departemen terpilih langsung tampil (maksimal 10). Mengetik menyaring daftar, dan sisa yang tersembunyi ditulis "Type to find N more".
    - Departemen tanpa branch menampilkan "No branches in {department} yet".
    - Tombol **+ Add branch** di bawah daftar membuka kolom nama. **Add** (atau Enter) membuat branch untuk departemen itu dan langsung memilihnya. Nama yang sudah ada ditolak tanpa mengirim request.
    - Tanpa izin `departments:manage` tombol itu diganti "Ask an admin to add a branch in Settings › Organization."
    - Kolom Branch nonaktif sampai Department dipilih. Nama branch yang diketik persis sama dengan branch yang ada langsung dianggap terpilih.
  - **Technical Notes:**
    - Komponen bersama `components/users/users-modal/BranchPicker.tsx`, dipakai Add User dan Edit User
    - `lib/utils/branchOptions.ts`: `branchOptions`, `findBranch`, `hasBranches`
    - `components/users/users-modal/userFormOptions.ts`: daftar Department, Level, dan Position yang tadinya disalin di dua form
    - Branch baru = data departemen baru (`POST /departments` dengan `department` dan `branch`), karena nama departemen di API hanya empat pilihan tetap
  - **Rilis:** tidak perlu API baru.
- **🧪 Testing:** Vitest 9 tes helper (semua 1086 lulus), 12 mutasi tertangkap, tsc dan lint bersih. Chrome dengan API mock: 18 cek lulus di Add User. Edit User memakai komponen yang sama, tapi belum dicek di browser. Belum dites manual.

---

## [1.135.1] - 2026-11-10

### Detail Versi 1.135.1

#### 💄 Pesan Sukses Add User Menyebut Email Undangan

- **Deskripsi:** setelah user ditambahkan, pesan sukses berbunyi "Invitation sent to {email}. Ask them to check the spam folder too.", supaya admin tahu user baru harus membuka email undangan. Pesan saat branch belum dipilih dari daftar juga diperjelas.
- **🧪 Testing:** dicek di Chrome dengan API mock (bagian dari cek Add User di 1.136.0). Belum dites manual.

---

## [1.135.0] - 2026-11-09

### Detail Versi 1.135.0

#### ✨ Angka "Selesai tanpa agen" di Laporan Bot

- **Deskripsi:**
  - **Masalah:** angka deflection dihitung per jawaban bot dan hanya naik kalau pelanggan menekan "Tidak" pada kartu, jadi terlihat lebih rendah dari kenyataan.
  - **Perbaikan:** kartu "Answer Bot Deflections" menampilkan persentase **Selesai tanpa agen** dan jumlah chatnya, misalnya "80 dari 100 chat". Dihitung API per chat yang sudah berakhir. Selama API belum mengirim angkanya, kartu tetap menampilkan deflection rate lama.
  - **Technical Notes:**
    - `lib/utils/deflectionReport.ts`: `resolvedWithoutAgentView`
    - `components/support/analytics/ConversationsTab.tsx`, `lib/api/support-analytics.ts`
    - Field baru dari API: `resolved_without_agent`, `ended_bot_chats`, `resolved_without_agent_pct`. Nama field masih usulan
  - **Rilis:** aman naik sebelum API, karena field-nya tambahan.

#### 🐛 Penyesuaian dengan API 1.167.0

- **Deskripsi:**
  - Chat web widget yang sudah selesai dan tidak punya pemilik menampilkan "This chat has ended.", bukan tombol Accept yang pasti gagal.
  - Kalau chat ternyata sudah selesai saat Accept diklik, pesannya "This chat has already ended.", bukan "Another agent accepted this chat first."
  - Bot Playground mengenal sumber balasan baru: "Asked back" dan "AI reply, no article".
  - Pesan otomatis "Masih di sana?" tidak lagi menghilangkan baris "Menghubungkan…" atau "Tim kami masih sibuk". Baris itu baru hilang setelah API menyatakan agen memegang chat.

#### 💄 Keterangan Business Hours di Pengaturan Widget

- **Deskripsi:** pengaturan Web Widget menjelaskan bahwa jadwal Business Hours menentukan kapan tim dianggap tersedia.
- **🧪 Testing:** Vitest 4 tes pada helper ini (semua 1079 lulus, berkurang karena helper lama dihapus), 7 mutasi tertangkap, tsc dan lint bersih. Chrome dengan API mock: 6 cek lulus untuk kartu laporan, 28 cek Accept dan widget, 4 cek chat selesai, dan 6 cek pesan "Masih di sana?". Belum dites dengan API asli dan belum dites manual.

---

## [1.134.0] - 2026-11-09

### Detail Versi 1.134.0

#### ✨ Pilihan Bantuan Saat Bot Tidak Punya Jawaban

- **Deskripsi:**

  - **Masalah:** saat bot tidak menemukan jawaban, pelanggan hanya mendapat teks "belum menemukan jawabannya" tanpa pilihan lanjutan.
  - **Perbaikan:**
    - **Widget:** di bawah balasan itu muncul "Mungkin maksud Anda:" berisi artikel terdekat dan tombol quick action. Klik artikel mengirim judulnya sebagai pertanyaan, klik tombol berlaku seperti quick action di layar Home. Pilihan hilang setelah ada pesan baru, tetap ada setelah reload, dan tidak tampil saat agen sudah diminta atau chat selesai. Kartu tawaran agen tetap di bawahnya.
    - **Bot Playground:** "Why this answer" menampilkan apakah pertanyaan dianggap satu topik dengan sebelumnya, kata yang dicari, dan alasan bot bertanya balik.
  - **Technical Notes:**
    - `lib/utils/noAnswerSuggestions.ts`: `readSuggestions`, `latestSuggestions`. Paling banyak 3 artikel dan 4 tombol
    - `widget/src/widget.ts`: `buildSuggestions`
    - `components/omnichannel/answerBotHints.ts`: `followUpRows`
    - Field baru dari API: `suggestions` pada pesan, `topik_sama`, `cari`, `alasan_tanya_balik` pada respons Playground. Selama API belum mengirim, tampilan tidak berubah
  - **Rilis:** aman naik sebelum API, karena field-nya tambahan.
- **🧪 Testing:** Vitest untuk helper ini dan semua 1083 tes lulus, 17 mutasi tertangkap, tsc dan lint bersih. Chrome dengan API mock: 16 cek lulus untuk pilihan di widget. Tampilan di Bot Playground belum dicek di browser. Belum dites dengan API asli dan belum dites manual.

---

## [1.133.0] - 2026-11-09

### Detail Versi 1.133.0

#### ✨ Chat Widget yang Selesai dan Tombol Mulai Chat Baru

- **Deskripsi:**

  - **Masalah:** pelanggan tidak tahu chat sudah selesai. Pesan yang dikirim setelah Solved bisa tidak dibalas siapa pun, dan chat Closed hanya menampilkan "Gagal — ketuk untuk mencoba lagi".
  - **Perbaikan:**
    - Saat chat menjadi Solved, Closed, atau Archived, widget menampilkan "Chat ini sudah selesai. Terima kasih!" dan kolom ketik diganti tombol **Mulai chat baru**. Kartu tawaran agen disembunyikan. Survei CSAT tetap muncul di chat lama.
    - Tampilan yang sama muncul setelah reload, dan saat pesan ditolak karena chat sudah selesai (misalnya dari tab lain). Pesan itu tidak ditandai gagal.
    - **Mulai chat baru:** riwayat lama hilang dari layar, dan pesan pertama membuat chat baru tanpa form nama dan email. Kalau data pelanggan tidak tersedia, form tampil seperti biasa.
    - Kalau agen membuka kembali chat, kolom ketik kembali.
    - Tombol di layar Home dan menu "Bicara dengan agen" pada chat yang selesai membuka chat baru.
  - **Technical Notes:**
    - `lib/utils/widgetChatEnded.ts`: `isEndedStatus`, `isConversationEndedError`, `readVisitorIdentity`
    - `widget/src/widget.ts`: `setChatEnded`, `placeComposer`, `startNewChat`, `clearChat` (dipisah dari `resetAll`); `apiFetch` membawa `error.code`
    - Frame WS baru `conversation_ended` dan `conversation_reopened`, error 409 `CONVERSATION_ENDED`, dan field `visitor` di `GET /public/widget/conversation`
  - **Rilis:** naik bersamaan dengan API chat selesai.
- **🧪 Testing:** Vitest 6 tes pada helper ini (semua 1070 lulus), 11 dari 12 mutasi tertangkap (satu sisanya hanya pengaman tipe TypeScript dan tidak mengubah hasil), tsc dan lint bersih. Chrome dengan API mock: 34 cek lulus. Belum dites dengan API asli dan belum dites manual.

---

## [1.132.0] - 2026-11-09

### Detail Versi 1.132.0

#### ✨ Survei CSAT Bahasa Indonesia dan "Powered by SmartSales" di Widget

- **Deskripsi:**

  - **Masalah:** halaman survei CSAT yang dibaca pelanggan masih berbahasa Inggris, dan widget gratis belum menyebut SmartSales.
  - **Perbaikan:**
    - **Survei CSAT:** semua teks berbahasa Indonesia tanpa pilihan bahasa, termasuk label wajah, daftar alasan, layar terima kasih, link kedaluwarsa, dan judul tab. Kode alasan yang dikirim ke API tidak berubah.
    - **Widget:** teks kecil "Powered by SmartSales" di bawah kolom ketik, membuka smartsales.id di tab baru.
  - **Technical Notes:**
    - `components/csat/CsatSurveyClient.tsx`, `app/(survey)/csat/[token]/page.tsx`
    - `widget/src/widget.ts`: `buildPoweredBy`
  - **Rilis:** tidak perlu API baru.
- **🧪 Testing:** Perubahan teks dan tampilan, jadi tidak ada tes helper baru (semua 1064 Vitest lulus), tsc dan lint bersih. Chrome dengan API mock: 21 cek lulus untuk semua layar survei dan posisi teks di widget. Belum dites dengan data survei asli.

---

## [1.131.0] - 2026-11-09

### Detail Versi 1.131.0

#### ✨ Agen Mengambil Chat Widget dengan Accept

- **Deskripsi:**

  - **Masalah:** agen tiba-tiba mendapat chat tanpa tahu, pelanggan tiba-tiba melihat "Anda terhubung dengan agen" walaupun belum ada yang membalas, dan quick action langsung masuk ke agen setiap kali bot tidak yakin.
  - **Perbaikan:**
    - **Accept:** chat web widget tetap di Live & unassigned dan All open. Kolom balas diganti tombol **Accept** sampai agen menjadi pemilik chat. Chat yang dipegang agen lain menampilkan "This chat is being handled by …". Berlaku di Workspace, halaman Omnichannel, dan detail kontak. Selama data chat dimuat, kolom balas dan tombol Accept sama-sama belum tampil. Catatan internal tetap bisa dibuat sebelum Accept. Saluran lain tidak berubah.
    - **Widget:** "Anda terhubung dengan Rina" baru tampil setelah Accept. Setelah 5 menit tanpa Accept: "Tim kami masih sibuk. Kami akan membalas di sini secepatnya." Di luar jam kerja: "Tim kami sedang offline. Kami akan segera menghubungi Anda."
    - **Quick action:** tombol yang ditekan di tengah chat mengirim `action_id`, jadi kategori KB dan antreannya tetap berlaku. Settings memberi peringatan kalau tombol belum punya kategori KB.
  - **Technical Notes:**
    - `lib/utils/widgetReplyGate.ts` (`widgetReplyState`), `WidgetReplyGate.tsx`, `useWidgetReply`, `useAcceptConversation`, `acceptConversation`
    - `lib/utils/agentRequest.ts`: `msUntilAgentBusy`, `readAgentRequestedAt`, `readAgentName`, `connectedAgentLine`, status `offline`. `readAgentAssigned` dihapus
    - Frame WS baru `agent_connected`
  - **Rilis:** harus naik bersamaan dengan API Accept. Tanpa API ini, tombol Accept gagal.
- **🧪 Testing:** Vitest 33 tes pada helper ini (semua 1064 lulus), 21 mutasi tertangkap, tsc dan lint bersih. Chrome dengan API mock: 24 cek lulus di Workspace dan widget, ditambah 4 skenario chat yang lambat dimuat (kolom balas tidak muncul sesaat). Belum dites dengan API asli, dan tombol Accept di halaman Omnichannel serta detail kontak belum dicek di browser.

---

## [1.130.1] - 2026-11-06

### Detail Versi 1.130.1

#### 🎨 Judul Import History dan Keterangan Widget Language

- **Deskripsi:**

  - **Import History:** judul kini menyebut modulnya: *Import History: Contacts*, *Subscribers*, *Mailing Lists*, *Recipients*, atau *Groups*, supaya tidak tertukar. Judul yang sama dipakai saat dibuka dari widget progres.
  - **Settings › Web Widget › Widget Language:** keterangan kini menjelaskan bahwa pilihan ini mengubah tombol dan pesan bawaan widget, bukan artikel. Artikel tetap dalam bahasa saat ditulis.
  - **Dialog duplikat:** tombol mengikuti checkbox. Tidak dicentang: **Skip** dan **Replace**, hanya untuk baris ini. Dicentang: **Skip all** dan **Replace all**.
  - **Technical Notes:** `ImportHistoryModal` kini menerima prop `view`, menggantikan `module`, `targetFilter`, dan `storageKey`. `IMPORT_VIEWS[view].history.label`. `importDuplicateActionLabel`. `job_id` di respons `POST /{module}/bulk` kini wajib, karena API v1.165.0 selalu mengirimnya.
- **🧪 Testing:** 3 tes baru, 1 tes toleransi `job_id` dihapus; 4/4 mutasi tertangkap; 96 file / 1050 tes lolos; tsc bersih. Judul dan tombol dicek di Chrome headless dengan API tiruan.

---

## [1.130.0] - 2026-11-06

### Detail Versi 1.130.0

#### ✨ "Terapkan ke Semua" dan Dialog Duplikat di Semua Modul (T1, T2.8)

- **Deskripsi:**

  - **Masalah:** import berhenti di setiap baris yang bentrok, jadi file dengan banyak bentrok harus dijawab satu per satu. Di Subscribers dan Recipients, baris yang cocok dengan kontak lama dilewati diam-diam.
  - **Perbaikan:**
    - Checkbox **Apply to all remaining duplicates in this file** di dialog duplikat: **Skip all** dan **Replace all** berlaku untuk semua sisa baris bentrok di file itu, termasuk semua bagian `(Part i/n)`. **Update selected** nonaktif saat checkbox dicentang.
    - Checkbox kembali kosong untuk setiap baris baru.
    - Status `Waiting for Review`, tombol Review, dan dialog duplikat kini berlaku di Subscribers dan Recipients. Judul dialog mengikuti modul.
    - Hitungan **Updated** tampil di Import History semua modul.
    - Widget progres Subscribers dan Mailing List aktif, karena API kini mengembalikan `job_id`.
  - **Technical Notes:**
    - `importDuplicateAnswer` mengirim `apply_to_all: true` hanya untuk `skip` dan `replace`
    - `uploadImportParts` membuat satu `import_group_id` per file dan mengirimnya di setiap bagian
    - Setelah "apply to all", kartu bagian lain langsung dimuat ulang, supaya tidak menawarkan baris yang sudah terjawab
    - `BulkJob`: `import_group_id`, `duplicate_policy`
  - **Rilis:** butuh API v1.165.0. Di API yang lebih lama, checkbox diabaikan sehingga dialog tetap muncul lagi.
- **🧪 Testing:** 5 tes baru; 7/7 mutasi tertangkap; 96 file / 1048 tes lolos; tsc bersih. Lolos tes manual terhadap DEV v1.165.0.

---

## [1.129.0] - 2026-11-06

### Detail Versi 1.129.0

#### ✨ Satu Alur Import untuk Contacts, Subscribers, dan Recipients (T2)

- **Deskripsi:**

  - **Masalah:** ketiga modul punya modal import sendiri (sekitar 2.100 baris) dengan perilaku berbeda. Hanya Contact yang punya langkah Check, template dari aturan yang sama, dan widget progres. Di Subscribers, duplikat dalam file dilewati diam-diam. Di Subscribers dan Recipients, satu email tidak valid bisa menggagalkan satu bagian file.
  - **Perbaikan:**
    - Satu komponen `ImportFileModal` untuk kelima halaman: Contacts, Subscribers, Detail Mailing List, Recipients, dan Detail Group. Yang berbeda hanya pengaturan di `IMPORT_VIEWS`.
    - Langkah **Check** berjalan di semua modul: duplikat dalam file harus diselesaikan, dan baris tidak valid ditandai lalu tidak dikirim.
    - **Kolom wajib:** Contact butuh nama dan email atau nomor HP, Subscribers butuh nama dan email, Recipients butuh nama dan nomor HP.
    - **Template** dari aturan yang sama untuk ketiga modul. Recipients sebelumnya belum punya template.
    - **Subscribers** kini menawarkan kolom Position, Company, dan Address seperti modul lain.
    - **Widget progres** ikut memantau Recipients dan Detail Group. Kartu membuka Import History di tampilan halaman asal import.
    - Modal memakai `AppDialog`: tombol Esc, fokus keyboard, dan footer yang selalu terlihat. Modal tidak bisa ditutup selama upload berjalan.
    - Kalau bagian file berikutnya gagal, wizard kembali ke langkah awal. Sebelumnya wizard terbuka lagi di Preview, sehingga file yang sama bisa terkirim ulang.
  - **Perubahan perilaku:**
    - **Recipients:** file besar kini beberapa job `(Part i/n)`, bukan satu job, dan rollback dilakukan per bagian.
    - **Subscribers:** duplikat dalam file dilihat dari email atau nomor HP, bukan email saja, dan muncul di langkah Check.
    - **Contact:** tampilan modal sedikit lebih lebar, dan di pilihan Maps To, Company tampil sebelum Position.
  - **Menunggu API:**
    - Widget progres untuk Subscribers dan Detail Mailing List, setelah API `POST /subscribers/bulk` mengembalikan `job_id` (selesai di 1.130.0).
    - Dialog duplikat terhadap kontak lama untuk Subscribers dan Recipients (T2.8).
  - **Technical Notes:**
    - `lib/utils/importModules.ts`: `IMPORT_VIEWS`, `importJobBody`, `missingMappings`, `importFieldOptions`
    - `lib/utils/importRules.ts` (dari `contactImportRules.ts`): aturan field bersama, kolom wajib per modul, tiga template
    - `components/import-history/`: `ImportFileModal`, `ImportUploadStep`, `ImportMappingStep`, `ImportPreviewStep`. `ImportCheckStep` dan `FileDuplicateDialog` dipindah ke sini
    - `mapFileRows` di `importFileRead.ts`, `useImportDataChanged`, `watchedView` (data lama di localStorage dianggap Contacts)
    - Dihapus: `ImportContactModal`, `ImportSubscriberModal`, `ImportWaRecipientModal`, `uploadImportJob`, `sendImportPart`, `ImportUploadError`, `components/import-history/importModules.ts`, prop `zIndex` di `AppDialog`
    - API `/recipients/bulk/{job_id}/rows` tidak lagi dipakai web
- **🧪 Testing:** 20 tes baru bersih (tes untuk fungsi yang dihapus ikut dihapus); 21/21 mutasi tertangkap; 96 file / 1043 tes lolos; tsc bersih; lint file baru bersih. Alur modal kelima halaman dijalankan di Chrome headless dengan API tiruan. Semua modul lolos tes manual di DEV v1.165.0.

---

## [1.128.1] - 2026-11-06

### Detail Versi 1.128.1

#### 🐛 Header Kolom Actions Tidak Terpotong

- **Deskripsi:**

  - **Masalah:** teks **Actions** di header tabel terpotong di tepi kanan, di tabel yang memakai `rowActions` (Contacts, Subscribers, dan lainnya).
  - **Root Cause:** kolom `mrt-row-actions` dibuat selebar 56px, cukup untuk satu tombol ⋮, tapi teks header butuh 52px ditambah padding 24px. Teksnya keluar 8px dari sel.
  - **Perbaikan:** kolom aksi di `SuperTable` kini 80px untuk semua tabel, sama seperti tabel yang memakai `renderRowActions`.
  - **Impact:** kolom aksi tabel `rowActions` melebar 24px.
- **🧪 Testing:** tanpa tes unit karena hanya ukuran kolom. Diukur di Chrome headless dengan data tiruan: di Contacts dan Subscribers, teks kini berakhir 16px sebelum tepi sel, sebelumnya 8px melewati tepi sel. tsc bersih; 96 file / 1043 tes lolos.

---

## [1.128.0] - 2026-11-06

### Detail Versi 1.128.0

#### ✨ Pilihan Kolom Tersimpan di Semua Tabel (T4)

- **Deskripsi:**

  - **Masalah:** kolom yang disembunyikan lewat **View options › Columns** kembali tampil semua setelah halaman di-refresh. Fitur simpannya sudah ada, tapi baru dipakai tabel Knowledge Articles.
  - **Perbaikan:** pilihan kolom kini tersimpan di browser untuk semua tabel yang punya menu kolom (61 tabel), terpisah per tabel. Tabel bisa memilih tidak ikut dengan `features.rememberColumnVisibility: false`.
  - **Perilaku yang perlu diketahui:**
    - Pilihan tersimpan **per browser, bukan per user**, dan tetap ada setelah logout, sama seperti Knowledge Articles sebelumnya.
    - Kolom yang disembunyikan bisa terlihat sekejap saat halaman dimuat, karena pilihannya baru dibaca setelah halaman tampil di browser.
  - **Technical Notes:**
    - `columnVisibilityStorage.ts`: `remembersColumns` (butuh `tableId`, menu kolom aktif, dan tidak `false`) dan `saveColumnVisibility`
    - Tabel yang pilihannya masih kosong tidak menulis key `st_cv_*`, jadi tabel yang tidak pernah diubah tidak menambah isi localStorage
    - Tabel dengan `columnVisibility: false` tidak membaca atau menulis pilihan
    - Baris `rememberColumnVisibility: true` di Knowledge Articles dihapus karena sudah menjadi bawaan
- **🧪 Testing:** 8 tes baru (`columnVisibilityStorage.test.ts`); 7/7 mutasi tertangkap; 95 file / 1023 tes lolos; tsc bersih; build OK.

---

## [1.127.1] - 2026-11-06

### Detail Versi 1.127.1

#### 🐛 Tombol Save di Web Widget Menempel ke Dasar Layar (T3)

- **Deskripsi:**

  - **Masalah:** di `/settings/web-widget`, bar **Save Settings** berhenti 32px di atas dasar layar, dan isi form masih terlihat di bawahnya.
  - **Root Cause:** posisi `sticky` dihitung setelah dikurangi padding kolom yang di-scroll (`md:p-8` di `SettingsContent`).
  - **Perbaikan:** `lg:-bottom-8` pada bar, hanya di layar `lg` ke atas karena di bawah ukuran itu yang di-scroll adalah halamannya. Padding `SettingsContent` tidak diubah karena dipakai semua halaman Settings.
  - **Impact:** berlaku selama form terlihat di layar. Di akhir form, bar berhenti di tepi bawah kartu form lalu ikut ter-scroll, karena di bawahnya masih ada kartu lain.
- **🧪 Testing:** CSS saja, tanpa tes unit. Diukur di Chrome headless dengan tiruan struktur yang sama: celah 32px menjadi 0px saat form terlihat. Halaman aslinya menunggu tes manual.

---

## [1.127.0] - 2026-11-05

### Detail Versi 1.127.0

#### ✨ Chat Langsung di Pesan Terbaru, Pesan Lama Dimuat saat Scroll (FE-8)

- **Deskripsi:**

  - **Masalah:**
    - Setiap kali daftar pesan berubah, layar digeser **pelan-pelan** ke bawah (`scrollIntoView({ behavior: "smooth" })`). Gambar yang selesai dimuat setelahnya menambah tinggi chat, jadi layar berhenti di tengah, bukan di pesan terbaru.
    - Pesan baru selalu menarik layar ke bawah, walaupun staff sedang membaca pesan lama.
    - Hanya 50 pesan terbaru (halaman 1) yang bisa dilihat.
  - **Perbaikan (`MessageList`, berlaku di semua tempat yang memakainya):**
    - Chat dibuka **langsung di pesan terbaru, tanpa animasi**, dan tetap di bawah saat gambar selesai dimuat.
    - Pesan baru: kalau staff sedang di bawah (jarak < 120px), layar ikut turun dengan halus. Kalau sedang membaca pesan lama, layar **tidak** ditarik; muncul tombol **New messages ↓**.
    - Staff mengirim balasan dari Workspace: selalu turun ke pesan terbaru (sinyal dari composer, bukan tebakan; balasan bot AI tidak dihitung). Tempat lain tanpa sinyal ini menganggap setiap pesan keluar sebagai balasan staff.
  - **Perbaikan (Workspace):**
    - Scroll sampai atas memuat 50 pesan sebelumnya (spinner kecil di atas). **Posisi layar tidak meloncat**: pesan yang sedang dibaca tetap di tempatnya.
    - Semua pesan termuat: tulisan **Beginning of conversation**, tidak ada request lagi. Gagal memuat: *Couldn't load older messages. Try again*.
    - Pesan lama yang sudah dimuat tidak hilang saat WebSocket memuat ulang halaman 1, termasuk pesan yang bergeser keluar dari halaman 1 karena ada pesan baru. Pesan dobel (halaman yang bergeser) dibuang berdasarkan `id`.
    - Pindah chat: pesan lama chat sebelumnya dibuang, chat baru dibuka di pesan terbaru.
  - **Technical Notes:**
    - `lib/utils/conversationMessages.ts` (murni): `mergeConversationMessages`, `hasOlderMessages`, `isNearBottom`, `messageListSnapshot`, `messageScrollAction` (jump / keep / follow / notify / none), `CONVERSATION_PAGE_SIZE = 50`
    - `fetchConversation(token, id, { page, limit })`: parameter opsional; `useConversation` kini mengirim `limit=50` secara eksplisit supaya ukuran halamannya sama dengan halaman lama. Tipe `ConversationWithMessages.total_messages`
    - `lib/hooks/useOlderMessages.ts`: `useOlderMessages` (halaman 2, 3, …; reset per percakapan; jawaban untuk percakapan sebelumnya diabaikan) dan `useConversationMessages` (gabungan + pesan yang sudah tampil)
    - `MessageList`: props opsional `onLoadOlder`, `hasOlder`, `isLoadingOlder`, `loadOlderFailed`, `replySentKey`; `useLayoutEffect` + `ResizeObserver` + `IntersectionObserver`. `WorkspaceComposer` mendapat `onReplySent`
    - Muat pesan lama baru aktif di Workspace. ConversationPanel, ConversationView, TicketConversationPanel, ContactChannelChat, dan ContactConversationDrawer mendapat perilaku scroll baru, tapi tetap hanya halaman 1
- **🧪 Testing:** 13 tes baru (`conversationMessages.test.ts`); 13/14 mutasi tertangkap (1 setara); 86 file / 936 tes lolos; tsc bersih. API dicek di `origin/dev` v1.164.1: `page` ≥ 1, `limit` ≤ 100, halaman 1 = terbaru, `total_messages`

---

## [1.126.4] - 2026-11-05

### Detail Versi 1.126.4

#### 🔧 Tabel Penerima Broadcast WA: Filter Dikirim sebagai Satu Objek

- **Deskripsi:**

  - **Masalah:** filter tabel *Recipients Status* (modal statistik broadcast) disambungkan satu per satu sebagai parameter berurutan: `useBroadcastRecipients(id, page, limit, search, status, sortBy, sortOrder)` → `fetchBroadcastRecipients(token, id, page, limit, search, status, sortBy, sortOrder)`, 8 parameter yang urutannya mudah tertukar. Satu filter baru berarti mengubah 3 file di 4 tempat. Rencana ini disepakati 25 Okt dan dikerjakan atas permintaan developer.
  - **Perbaikan:**
    - Modal menyimpan `state.filters` tabel apa adanya. Hook dan API menerima satu objek query `{ page, limit, search, sortBy, sortOrder, filters }`.
    - Setiap filter yang terisi dikirim dengan id-nya sebagai query param (`status=read`). Filter baru cukup satu baris di `filters` tabel, ditambah dukungan API; tidak perlu parameter baru di hook atau API.
    - Tampilan dan request tidak berubah: tetap `page`, `limit`, `is_limit=true`, `search`, `status`, `sort_by`, `sort_order`.
  - **Technical Notes:**
    - `lib/utils/filterParams.ts` (murni, bisa dipakai tabel lain): `activeFilters` (filter kosong dibuang, multiselect digabung koma, urutan kunci tetap supaya cache key stabil) dan `appendFilterParams`
    - tipe `BroadcastRecipientsQuery` (`lib/types/whatsapp-marketing.ts`); query key hook berisi objek query dengan filter yang terisi saja
    - id filter harus sama dengan nama query param API. Filter yang nilainya objek (misalnya rentang tanggal) tidak punya bentuk umum dan perlu dipetakan dulu
    - export CSV/Excel di kartu statistik (`fetchAllBroadcastRecipients`) tidak berubah
- **🧪 Testing:** 7 tes baru `filterParams.test.ts` + 1 tes API (filter generik); tes API dan tes reload lama diubah ke objek query dan tetap lolos; mutasi 10/10 (1 setara, `append` vs `set`); 94 file / 1001 tes lolos; tsc bersih

---

## [1.126.3] - 2026-11-05

### Detail Versi 1.126.3

#### 🐛 Import Recipient & Subscribers: CSV Dibaca Apa Adanya (permintaan developer)

- **Deskripsi:**
  - **Masalah:** bug baca CSV yang diperbaiki untuk Contact di 1.126.2 juga ada di import **Recipient** (WhatsApp Marketing) dan **Subscribers** (Email Marketing): nomor HP `0812…` kehilangan 0 dan tersimpan sebagai `+812…` (broadcast WA ke nomor yang salah), dan huruf non-ASCII dari CSV UTF-8 rusak (`José` → `JosÃ©`).
  - **Perbaikan:** kedua modal memakai `importFileReadArgs` yang sama dengan Contact: `.csv` dibaca sebagai teks UTF-8 (kalau sah) dengan semua sel tetap teks; CSV non-UTF-8 dan `.xlsx` seperti sebelumnya. Alur kirim dan tampilan kedua modal tidak berubah.
  - **Catatan ruang lingkup:** pengecualian dari aturan "Contact saja", atas permintaan developer 5 Nov. Import Companies (Data Intelligence, masih disembunyikan) membaca CSV dengan cara lama dan tidak diubah.

#### 🔧 Langkah Check: Label Kelompok Duplikat yang Digabung Otomatis (FE-6)

- **Deskripsi:**

  - **Masalah:** kelompok yang barisnya saling melengkapi (misalnya satu baris punya Position, baris lain punya Address) diberi label *Identical, kept once*, padahal barisnya tidak sama.
  - **Perbaikan:** label menjadi **Same contact, merged automatically**, teks dialog *"No value in these rows contradicts another, so they are merged into one row automatically."*, dan tombolnya selalu **Merge into one row** (sebelumnya *Keep once*). Cara menggabung tidak berubah.
- **🧪 Testing:** tidak ada logika baru (helper sama dengan 1.126.2, sudah dikunci tes); 93 file / 993 tes lolos; tsc bersih. Simulasi merge dengan branch FE-9 (`git merge-tree`): hanya `CHANGELOG.md` yang konflik

---

## [1.126.2] - 2026-11-05

### Detail Versi 1.126.2

#### 🐛 Import Contact: CSV Dibaca Apa Adanya (UTF-8, Nol di Depan Nomor HP)

- **Deskripsi:**

  - **Masalah:**
    - **Nomor HP kehilangan 0 di depan.** SheetJS mengubah sel CSV yang berupa angka menjadi number, jadi `081234567890` terbaca `81234567890`, lalu API menyimpannya sebagai `+81234567890` (nomor Jepang). Akibatnya juga, duplikat di dalam file antara `0812…` dan `+62 812…` tidak terdeteksi. Bug ini sudah ada sebelum branch ini.
    - **Huruf non-ASCII rusak.** CSV tanpa BOM dibaca sebagai Windows-1252, jadi file UTF-8 (Google Sheets, kebanyakan editor) membuat `tökö` menjadi `tÃ¶kÃ¶`. Nama atau alamat seperti `José` ikut tersimpan rusak tanpa error. Pada email, satu alamat rusak membuat **seluruh part** ditolak 422 (`Invalid email format: budi@tÃ¶kÃ¶.com`).
  - **Perbaikan:**
    - File `.csv` dibaca sebagai teks UTF-8 kalau isinya UTF-8 yang sah, dan semua sel tetap teks (`raw: true`). CSV yang bukan UTF-8 (Excel lama, "CSV (Comma delimited)") tetap dibaca seperti sebelumnya, juga dengan semua sel sebagai teks. File `.xlsx`/`.xls` tidak berubah.
    - Aturan email (`isImportEmail`) mengikuti email-validator untuk karakter non-ASCII: di domain hanya huruf dan tanda gabung (bukan di awal), jadi `¶` dan simbol lain ditolak; di bagian lokal karakter kontrol/format (zero-width space dan sejenisnya) dan tanda gabung di awal ditolak. Baris seperti ini sekarang muncul sebagai invalid di langkah Check, bukan menggagalkan import. Angka non-ASCII di domain juga ditolak (API menerima sebagian, menolak sebagian), karena lebih ketat hanya menandai baris invalid.
  - **Technical Notes:**
    - `lib/utils/importFileRead.ts` (murni): `decodeUtf8`, `importFileReadArgs(fileName, bytes)` → argumen `XLSX.read`; dipakai `ImportContactModal.parseFile`
    - Recipient dan Subscribers membaca CSV dengan cara lama dan punya bug yang sama; tidak diubah (aturan ruang lingkup), dicatat sebagai temuan
- **🧪 Testing:** 5 tes baru `importFileRead.test.ts`; 12 contoh email baru. **49 contoh email dicocokkan langsung ke `EmailStr` API** (pydantic 2.12.5 + email-validator 2.3.0 di `.venv` BE): 0 beda. Mutasi: aturan email 7/7, pembacaan file 5/5; 93 file / 993 tes lolos; tsc bersih

---

## [1.126.1] - 2026-11-05

### Detail Versi 1.126.1

#### 🔧 Widget Progres: Import yang Selesai Tidak Lagi Menampilkan Bar (FE-1)

- **Deskripsi:**

  - **Masalah:** kartu import yang sudah selesai tetap menampilkan bar progres dan `12 / 12`, sehingga tidak jelas apakah import masih berjalan, apalagi saat informasi dari API datang terlambat (job menunggu worker).
  - **Perbaikan:** begitu semua bagian file selesai, bar diganti keterangan:
    - semua Completed: ikon centang hijau, **Import completed** · N rows;
    - berakhir lain: ikon silang abu-abu, **Import failed** / **Import stopped** / **Import rolled back**, atau **Import ended: Failed, Stopped** kalau bagiannya berakhir berbeda.
    - Baris di bawahnya tetap hitungan *Created · Updated · Skipped · Failed*. Selama berjalan atau menunggu jawaban duplikat, kartu tetap seperti sebelumnya.
  - **Technical Notes:** `importDockCard` mendapat `headline` (null selama berjalan); status berakhir pindah dari `summary` ke `headline`
- **🧪 Testing:** tes `importJobState.test.ts` diperbarui (+1 tes); 5/5 mutasi tertangkap; tsc bersih

---

## [1.126.0] - 2026-11-05

### Detail Versi 1.126.0

#### ✨ Import Contact: Menjawab Baris yang Bentrok (FE-3, FE-4)

- **Deskripsi:**

  - **Masalah:** sejak API v1.164.0, import Contact berhenti (`Waiting for Review`) di baris yang cocok dengan kontak lama tapi datanya berbeda. Web hanya bisa Stop atau Rollback (1.125.1), belum bisa menjawab barisnya.
  - **Perbaikan:**
    - Dialog **Duplicate contact found — row N**:
      - baris dari file (nama · email · nomor, nama file, "row N of total");
      - kontak lama (`ExistingContactSummary`);
      - tabel pilihan per field yang bentrok (`ConflictChoiceTable`, Existing / New, tanpa pilihan awal);
      - daftar *Also filled in* untuk field kosong yang ikut terisi.
    - Tombol:
      - **Skip**: kontak tidak berubah.
      - **Replace all**: semua nilai dari file.
      - **Update selected**: per field. Aktif setelah semua field dipilih.
      - Setelah dijawab, import lanjut ke baris berikutnya.
    - Dibuka dari:
      - **kartu merah widget progres**: part pertama yang menunggu;
      - tombol **Review** di Import History Contacts, di samping Stop dan Rollback.
    - Jawaban yang sudah didahului tab atau user lain (409): toast *"This row was already answered"* dan job dimuat ulang. Kontak yang berubah selama job menunggu (422 `missing`): pesan merah yang menyebut field-nya, tinggal Replace all atau Skip.
    - Menutup dialog tidak menjawab apa pun; job tetap menunggu.
    - Nomor baris dihitung dari baris yang **dikirim** ke job itu (setelah langkah Check dan pemotongan per 2.000), jadi isi baris ikut ditampilkan supaya mudah dicari di file.
  - **Technical Notes:**
    - `lib/utils/importDuplicate.ts` (murni): `readPendingDuplicate`, `importDuplicateAnswer`, `canSubmitImportDuplicate`, `fillableValues`, `readImportDuplicateError`
    - tipe `ImportPendingDuplicate` (`lib/utils/contactDuplicate.ts`); `BulkJob.pending_duplicate`
    - API `answerImportDuplicate` (`POST /{module}/bulk/{job_id}/duplicate-resolution`) + hook `useAnswerImportDuplicate`: job baru langsung masuk cache widget, daftar Import History ditandai stale
    - `importJobActions` mendapat `review` (`ImportHistoryAction`); kartu widget mendapat `openLabel`. Dialog widget tertutup sendiri kalau baris dijawab di tempat lain, supaya tidak muncul lagi saat job berhenti di baris berikutnya
- **🧪 Testing:** 11 tes baru (`importDuplicate.test.ts`, bentuk data dari API v1.164.0) + tes tombol Review; 15/15 mutasi tertangkap; 92 file / 987 tes lolos; tsc bersih

---

## [1.125.2] - 2026-11-05

### Detail Versi 1.125.2

#### 🐛 Import Contact: Kiriman 2.000 Baris dan Aturan Email Mengikuti API (FE-5, FE-6)

- **Deskripsi:**

  - **Ukuran kiriman (FE-5 + FE-9):**
    - **Masalah:** `kontak_10000.csv` dibalas **413** oleh nginx DEV (batas body 1 MiB, 10.000 kontak ±1,08 MB), dan BE mencatat kiriman 10.000 baris dibalas **502** karena memori API.
    - **Perbaikan:** Contact kini mengikuti `IMPORT_CHUNK_SIZE` = **2.000 baris** per job (keputusan user, menggantikan 1.000 baris yang sempat dipasang khusus Contact). File 10.000 baris = 5 job, 25.000 baris = 13 job `(Part i/13)`. Baris `IMPORT_CHUNK_SIZE` sama persis dengan branch FE-9 (`fix/import-chunk-2000`), jadi tidak konflik saat digabung.
  - **Aturan email (FE-6, hasil BE-7):**
    - **Masalah:** satu email yang ditolak API membuat **seluruh kiriman** ditolak 422. Pola lama meloloskan `a@toko.local`, `a@toko.test`, `a..b@mail.com`, `.a@mail.com`, dan `a.@mail.com`, yang ditolak `EmailStr` API.
    - **Perbaikan:** `isImportEmail` menyalin aturan email-validator 2.3.0 (di balik `EmailStr`, tanpa cek DNS): maksimal 254 karakter; bagian lokal tanpa titik di awal/akhir/berurutan dan hanya karakter yang diizinkan; domain wajib bertitik, label tanpa tanda hubung di awal/akhir dan maksimal 63 karakter, TLD diakhiri huruf; domain khusus `arpa`, `invalid`, `local`, `localhost`, `onion`, `test` ditolak. Domain unicode tetap diterima. Celah 2 dan 3 BE-7 (nomor HP tanpa angka, kunci nomor HP) ternyata sudah benar di 1.124.0.
  - **Technical Notes:**
    - `lib/utils/contactImportRules.ts`: `isImportEmail` menggantikan `EMAIL_PATTERN`
    - `CONTACT_IMPORT_PART_ROWS` dihapus; `uploadImportParts` memakai `chunkSize` default
- **🧪 Testing:** 3 tes email baru (37 contoh, termasuk semua contoh BE-7); tes `uploadImportParts` disesuaikan ke 2.000 baris; 16/16 mutasi email tertangkap; 91 file / 976 tes lolos; tsc bersih

---

## [1.125.1] - 2026-11-05

### Detail Versi 1.125.1

#### 🔧 Import History & Widget Mengikuti API v1.164.0 (sebagian FE-4)

- **Deskripsi:**

  - **Masalah:** API DEV v1.164.1 sudah menghentikan import Contact di baris yang bentrok dengan kontak lama (`Waiting for Review`) dan mengisi field kosong kontak lama secara otomatis (`updated_rows`). Di web, job yang menunggu tampil dengan chip abu-abu **tanpa tombol apa pun**, jadi tidak bisa di-Stop atau di-Rollback (Q-8). Kontak yang diubah import juga tidak terhitung di mana pun.
  - **Perbaikan:**
    - Import History: status `Waiting for Review` tampil sebagai chip **merah** dengan tooltip, dan mendapat tombol **Stop** dan **Rollback**. Continue setelah Stop menanyakan baris yang sama lagi (perilaku API).
    - Import History **Contacts**: hitungan **Updated: N** di samping Created/Skipped/Failed (Q-2, termasuk pengisian otomatis). Recipient dan Subscribers tidak berubah.
    - Widget progres: *Updated N* ikut di ringkasan kartu, hanya kalau ada.
    - Tombol **Review** (menjawab baris) belum ada, karena ikut FE-3.
  - **Technical Notes:**
    - `importJobActions(status)` (murni, `components/import-history/importJobState.ts`) menentukan tombol per status; `ImportHistoryModal` merender dari daftar itu dan `ACTION_BUTTONS`. Tombol untuk status lain sama persis dengan sebelumnya (dikunci tes)
    - tipe `BulkJob` mendapat `updated_rows?`; `importDockCard` mendapat `updated`
- **🧪 Testing:** 3 tes baru (`importJobState.test.ts`), termasuk tombol semua status lama; 8/8 mutasi tertangkap; 91 file / 973 tes lolos; tsc bersih

---

## [1.125.0] - 2026-11-05

### Detail Versi 1.125.0

#### ✨ Widget Progres Import di Pojok Kanan Bawah (FE-1)

- **Deskripsi:**

  - **Masalah:** progres import Contact hanya terlihat di modal Import History. Setelah modal ditutup atau pindah halaman, user tidak tahu import sudah sampai mana.
  - **Perbaikan:**
    - Setelah Import Contact dimulai, file itu tampil sebagai **kartu di pojok kanan bawah, di semua halaman yang butuh login**: nama file, bar progres, `processed / total`, dan *Created · Skipped* (plus *Failed* kalau ada).
    - Satu file = **satu kartu**, juga kalau file dipecah jadi beberapa bagian (FE-5): progres dan hitungannya dijumlahkan, dengan keterangan *"3 parts"*.
    - Warna bar: **hijau** selama berjalan dan saat semua bagian Completed, **abu-abu** kalau berakhir dengan cara lain (Failed, Stopped, Rolled Back, statusnya disebut). Status `Waiting for Review` (BE-1, API v1.164.0) sudah disiapkan: bar **merah** dan **titik merah** berisi jumlah bagian yang menunggu.
    - Klik kartu membuka **Import History** modul itu. **×** hanya berhenti memantau; import tetap berjalan di server.
    - Kartu **disembunyikan selama Import History modul yang sama terbuka**, karena modal sudah menampilkan hal yang sama.
    - Kartu tetap ada setelah **reload** atau pindah halaman (localStorage `smartsales_import_watch`, maksimal 5 file).
    - Kalau job yang dipantau selesai (Completed / Rolled Back) saat halaman Contacts terbuka, **daftar kontak dimuat ulang**.
  - **Polling:** hanya selama ada job yang dipantau dan **masih bergerak** (Uploading, Queued, Processing, Waiting for Review, rollback). Interval mengikuti pilihan Auto-refresh di Import History Contacts (`import_interval_contact`); kalau Off, 5 detik. Tidak polling saat tab browser tidak aktif dan saat Import History modul itu terbuka (modal sudah polling). Setelah semua job selesai atau ditutup, **tidak ada request lagi**. Job yang sudah tidak ada di API (404/403) otomatis berhenti dipantau.
  - **Technical Notes:**
    - `lib/store/importWatch.ts` (zustand + persist): daftar `{ id, module, fileName, jobIds }`, `historyOpen[module]`, `dataVersion[module]`
    - `lib/hooks/useWatchedImportJobs.ts`: `useQueries` per job + `usePolling`; job selesai dideteksi dengan `freshlyFinishedJobs` yang sudah ada
    - `components/import-history/importJobState.ts` (murni): `ACTIVE_IMPORT_STATUSES`, `isActiveImportJob`, `importDockCard`, `dockIntervalMs`
    - `ImportProgressDock` (dipasang sekali di `AuthenticatedLayout`) + `ImportProgressCard`. Dock tidak tahu soal Contact: modul diambil dari `IMPORT_HISTORY_CONFIG` (`components/import-history/importModules.ts`, sekarang hanya `contacts`)
    - API: `fetchImportJob` (`GET /{module}/bulk/{job_id}`); error dari `readResponse` kini membawa `status`
    - `ImportHistoryModal` hanya melapor `historyOpen` saat terbuka. Tampilan dan perilakunya di Recipient/Subscribers tidak berubah
    - tipe `BulkJob.status` mendapat `"Waiting for Review"`
- **🧪 Testing:** 11 tes baru (`importJobState.test.ts` 7, `importWatch.test.ts` 4); 12/12 mutasi tertangkap

---

## [1.124.0] - 2026-11-05

### Detail Versi 1.124.0

#### ✨ Import Contact: Langkah Check Sebelum Import (FE-6, permintaan BO)

- **Deskripsi:**
  - **Masalah:** isi file langsung dikirim. Baris yang sama di dalam file (email atau nomor HP sama) dan baris yang ditolak API baru ketahuan setelah import, dan baris tanpa nama hilang tanpa alasan yang jelas.
  - **Perbaikan:** langkah baru **Check** di antara Map Columns dan Preview, sepenuhnya di browser (tanpa request):
    - **Duplikat di dalam file**: baris dengan email sama (huruf besar/kecil diabaikan) **atau** nomor HP sama (format diabaikan, `0812…` = `+62812…`) dikelompokkan, juga berantai (A–B email sama, B–C nomor sama → satu kelompok). Kelompok yang isinya sama persis selesai otomatis (*Identical, kept once*). Kelompok yang berbeda dibuka lewat **Resolve**: dialog *Duplicate rows in file* dengan satu kolom per baris, pilih nilai per field yang berbeda, lalu **Merge into one row**, atau **Remove all rows**. Pilihan tidak terisi dari awal, dan masih bisa diubah lewat **Change** sampai Import.
    - **Baris tidak valid** (aturan disalin dari API v1.163.3): nama wajib dan 3–255 karakter, format email, karakter dan panjang nomor HP, Company 3–255, Position maks. 255, Address min. 6. Daftarnya tampil dengan alasan per baris (*Show*), dan baris itu tidak dikirim.
    - **Baris tanpa email dan tanpa nomor HP** dilewati **tanpa peringatan**, tapi dicatat: info abu-abu di Check dan toast setelah import (keputusan user 5 Nov). Baris dengan email saja atau nomor saja tetap dikirim.
    - Tombol **Preview** baru aktif setelah semua kelompok yang butuh pilihan selesai. Preview menampilkan **persis** baris yang akan dikirim.
    - Di Map Columns, kolom **Email atau Phone Number** kini wajib dipetakan (tanpa keduanya semua baris akan dilewati).
  - **Technical Notes:**
    - `lib/utils/contactImportRules.ts` (murni): `CONTACT_IMPORT_RULES` (satu daftar untuk validasi dan petunjuk template), `normalizeImportPhone` (salinan `normalize_phone_number_unchecked`), `validateContactImportRow`, `hasContactInfo`, `contactIdentity`, `contactCompareValue`, `suggestContactField` (dipindah dari modal tanpa perubahan), `CONTACT_FILE_RULES`
    - `lib/utils/importFileDuplicates.ts` (murni, tidak tahu soal Contact): `checkImportFile`, `findDuplicateGroups` (union-find), `differingFields`, `mergeGroup`, `isGroupResolved`, `groupStatus`, `fileCheckSummary`, `applyFileResolutions`
    - komponen: `ImportCheckStep`, `FileDuplicateDialog`. `AppDialog` mendapat prop opsional `zIndex` supaya dialog tampil di atas modal import (`z-9999`); dialog lain tidak berubah
    - beberapa kolom yang dipetakan ke Name kini digabung tanpa spasi berlebih kalau salah satunya kosong

#### ✨ Import Contact: Template Dibuat Otomatis (FE-7, permintaan BO)

- **Deskripsi:**
  - **Masalah:** Download Template mengunduh file statis dengan kolom *Phone* dan satu contoh, tanpa penjelasan format.
  - **Perbaikan:** template `contacts_import_template.xlsx` dibuat saat diklik, dengan sheet **Contacts** (kolom Name, Email, Phone Number, Company, Position, Address, langsung terpetakan otomatis, plus 3 contoh yang lolos Check) dan sheet **Guide** (wajib atau tidak, format, dan contoh per kolom, plus aturan per baris: email atau nomor minimal satu, kontak sama kalau email atau nomor sama).
  - **Technical Notes:** `lib/utils/importTemplate.ts` (`importTemplateSheets` murni + `downloadImportTemplate`, memakai `columnWidths` dari `exportRows`), dibangun dari `CONTACT_IMPORT_RULES`, sehingga petunjuk dan validasi tidak bisa berbeda. `public/documents/template_contacts.xlsx` dihapus (tidak dipakai di tempat lain). Template Recipient dan Subscriber tidak berubah

#### 🔧 Import Contact Dikirim Seperti Subscriber (FE-5, arahan BE untuk BUG-7)

- **Deskripsi:**
  - **Perubahan:** setiap potongan 10.000 baris kini **job sendiri** (`POST /contacts/bulk`, `finished: true`), bernama `<file> (Part i/n)` di Import History, seperti Subscribers. Contact tidak lagi memakai `/contacts/bulk/{job_id}/rows`. Ini mengubah keputusan "satu file = satu job" (1.122.0) **untuk Contact saja**: rollback per bagian.
  - Kalau satu bagian gagal, pesan menyebut bagian yang sudah masuk, misalnya *"Part 2 of 3 failed: … Part 1 was imported and is in Import History. Import the remaining rows again."*, dan bagian yang sudah masuk tetap dipantau.
  - **Technical Notes:** ditambah `uploadImportParts`, `partFileName`, `ImportPartsError` (`lib/utils/importJobUpload.ts`) dan `startImportJob` (`lib/api/import-jobs.ts`). `uploadImportJob` / `sendImportPart` (cara `/rows`) **tidak diubah** dan tetap dipakai Import Recipient

#### ♻️ Komponen Duplikat Bisa Dipakai Ulang (FE-2)

- **Deskripsi:** dialog *Contact already exists* (Add Contact, Omnichannel) disusun ulang dari `ConflictChoiceTable` (kolom sebanyak sumber), `ExistingContactSummary`, dan hook `useDuplicateChoices`, yang juga dipakai dialog duplikat di file (FE-6) dan nanti dialog duplikat saat import (FE-3). **Tidak ada perubahan perilaku**: body `keep` ke API tetap sama.

  - **Technical Notes:** `components/contact/duplicates/`, `lib/hooks/useDuplicateChoices.ts`; `missingChoices` dan `DUPLICATE_SOURCES` di `lib/utils/contactDuplicate.ts`
- **🧪 Testing:** 36 tes baru (`importJobParts.test.ts` 7, `contactImportRules.test.ts` 11, `importFileDuplicates.test.ts` 14, `importTemplate.test.ts` 4), termasuk isi file tes manual `kontak_validasi_17.csv`; semua mutasi tertangkap (FE-5 6/6, aturan 16/16, duplikat 16/16), tes union-find mencakup baris yang menyambung dua kelompok dan baris berulang dengan email + nomor sama; tes `uploadImportJob` lama lolos tanpa diubah; seluruh suite 91 file / 970 tes lolos; `tsc` bersih

---

## [1.123.1] - 2026-11-05

### Detail Versi 1.123.1

#### 🐛 Import Dikirim per 2.000 Baris (FE-9)

- **Deskripsi:**

  - **Masalah:** kiriman 10.000 baris dibalas **502** di DEV (file 33.333 baris, 5 Nov), sehingga file besar gagal di kiriman pertama. Kiriman 5.000 baris lolos. Dugaan BE: memori API hampir penuh. Selain itu, nginx DEV menolak body di atas 1 MiB (413), dan 10.000 kontak ±1,08 MB.
  - **Perbaikan:** semua import mengirim **2.000 baris per kiriman** (keputusan user 5 Nov, sementara sampai memori API dinaikkan):
    - **Contact** dan **Recipient**: tetap satu job per file, dikirim per 2.000 baris (`/rows`).
    - **Subscribers**: satu job per 2.000 baris, `"<file> (Part i/n)"` di Import History. Pesan biru di Preview muncul untuk file di atas 2.000 baris dan menyebut *2,000 rows*.
  - **Technical Notes:**
    - `IMPORT_CHUNK_SIZE` (`lib/utils/importJobUpload.ts`) dari `10_000` ke `2_000`, satu angka untuk ketiga modul
    - `ImportSubscriberModal` memakai `chunkRows()` + `IMPORT_CHUNK_SIZE`, bukan `CHUNK_SIZE = 10000` sendiri
    - komentar yang menyebut 10,000 diperbarui (`ImportWaRecipientModal`, `lib/api/import-jobs.ts`). Komentar di `ImportContactModal` ikut diganti di branch FE-5 (`feat/contact-import-check`), supaya kedua branch tidak konflik
- **🧪 Testing:** 1 tes baru (`chunkRows` default: 4.500 → 2.000 + 2.000 + 500); tes `uploadImportJob` lama tetap lolos tanpa diubah; 85 file / 924 tes lolos; tsc bersih

---

## [1.123.0] - 2026-11-04

### Detail Versi 1.123.0

#### ✨ Web Widget: Teks Bawaan Mengikuti Bahasa Widget (FE-7.2)

- **Deskripsi:**
  - **Masalah:** API mengisi Home Headline, Home Subtext, Handoff Label, Response Time Label, dan Greeting Message dengan teks Inggris saat widget dibuat, sehingga widget berbahasa Indonesia tampil campur Inggris. Sejak API v1.163.0 (BE-7.2) kolom-kolom itu disimpan **kosong** dan teks Inggris lama dibersihkan. Widget versi lama menyembunyikan label waktu balas dan gelembung sapaan kalau kolomnya kosong, jadi keduanya **hilang** di DEV. Placeholder di Settings juga menyesatkan (*Hi there 👋*, *How can we help you today?*).
  - **Perbaikan:**
    - Kolom kosong = **teks bawaan sesuai bahasa widget**, kolom berisi = tulisan tenant di semua bahasa:
      | Kolom                               | Bahasa Indonesia                                                                        | English                                         |
      | ----------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------- |
      | Home Headline                       | Ada yang bisa kami bantu?                                                               | How can we help?                                |
      | Home Subtext                        | Greeting Message tenant, kalau tidak: Pilih opsi di bawah atau kirim pesan kepada kami. | … Choose an option below or send us a message. |
      | Handoff Label                       | Bicara dengan agen                                                                      | Talk to a human                                 |
      | Response Time Label                 | Biasanya langsung membalas                                                              | Usually replies instantly                       |
      | Greeting Message (gelembung sapaan) | Halo! Ada yang bisa kami bantu?                                                         | Hi! How can we help?                            |
    - Label waktu balas di header (*Online · …*) dan gelembung sapaan pertama di chat **selalu tampil** lagi.
    - **Settings › Web Widget:** placeholder kelima kolom sama persis dengan yang tampil di widget dan langsung berganti saat Widget Language diganti, sebelum Save. Placeholder Home Subtext mengikuti Greeting Message kalau terisi. Setiap kolom diberi teks bantuan *Leave blank for the default in the widget's language*. Form tidak lagi mengisi teks Inggris otomatis, dan Greeting Message boleh kosong.
    - Pilihan Widget Language **"Automatic (visitor/browser)"** diganti menjadi *"Automatic (embed code, default Indonesian)"*: widget memang tidak membaca bahasa browser, melainkan `data-locale` di kode embed dengan default Bahasa Indonesia.
  - **Technical Notes:**
    - satu sumber teks: `lib/utils/widgetHomeTexts.ts` (`WIDGET_HOME_TEXTS`, `widgetLocale`, `widgetText`, `widgetHomeSubtext`), dibundel ke `widget/src/widget.ts` dan dipakai placeholder Settings. String `homeHeadline` / `homeSubtext` / `handoffDefault` dihapus dari paket bahasa widget
    - teks Inggris sama dengan yang dulu disimpan API, jadi widget berbahasa Inggris tampil seperti sebelumnya
    - kalau tenant mengosongkan Response Time Label atau Greeting Message, teks bawaan yang tampil. Keduanya tidak bisa disembunyikan lagi (keputusan 4 Nov)

#### 🐛 Workspace: Assignee Langsung Ikut Pemilik Chat (ASG-1)

- **Deskripsi:**

  - **Masalah:** sejak API v1.163.0 (ASG-1), chat widget otomatis jadi milik staff yang pertama membalas. Panel kanan Workspace membaca pemilik dari baris daftar (polling 30 detik), bukan dari detail percakapan. Balasan dari Workspace sendiri sudah me-refresh daftar, tapi balasan dari tempat lain (drawer percakapan di detail kontak, atau agen lain lewat WebSocket) hanya me-refresh detail, sehingga kolom **Assignee** bisa tertinggal sampai daftar ter-polling.
  - **Perbaikan:** Assignee dan agen default QA review membaca pemilik dari detail percakapan lebih dulu. Unassign (null) di detail juga langsung tampil.
  - **Technical Notes:** helper `assigneeId` di `workspaceHelpers.ts`, pola yang sama dengan `profileContactId`. Tipe `Conversation` mendapat `assigned_user_id`
- **🧪 Testing:** 9 tes baru (`widgetHomeTexts.test.ts` 6, `workspaceHelpers.test.ts` 3); 7/7 mutasi tertangkap; seluruh suite 85 file / 923 tes lolos; `tsc` bersih; `build:widget` OK

---

## [1.122.0] - 2026-11-04

### Detail Versi 1.122.0

#### ✨ Import Contact & Recipient Memakai Job di Background (FE-3, FE-4)

- **Deskripsi:**
  - **Masalah:** Import Contact dan Import Recipient mengirim seluruh isi file dalam satu request yang diproses langsung. File besar rawan timeout, tidak ada progres, dan import tidak bisa di-stop atau di-rollback. Sejak API v1.162.0 kedua import berjalan sebagai job di background, seperti Subscribers, dan format response-nya berubah, sehingga toast *"Successfully imported N contacts"* tidak benar lagi (data baru muncul setelah job selesai).
  - **Perbaikan:**
    - File dikirim **bertahap, 10.000 baris per kiriman**, tapi **satu file tetap satu job**: kiriman pertama membuat job, sisanya ditambahkan ke job yang sama (`/{job_id}/rows`), dan kiriman terakhir menandai `finished: true`. Satu file = satu baris di riwayat dan rollback sekali klik.
    - Tombol **Import** terkunci selama pengiriman, sehingga file tidak bisa terkirim dua kali.
    - Setelah terkirim, toast *Contact/Recipient import started* muncul dan **Import History terbuka otomatis**.
    - Kalau pengiriman gagal di tengah (misalnya kiriman 2 dari 3), pesannya *"Upload stopped at part 2 of 3. Nothing was imported. Please import the file again."* Selama status Uploading belum ada data yang dibuat, dan API menghapus job yang tidak selesai dikirim setelah 30 menit tanpa progres (cron tiap 15 menit). Kalau API menolak di kiriman pertama, error validasinya tampil per field seperti sebelumnya.
    - Import Recipient dari halaman **detail Group Broadcasting** memakai alur yang sama (`target: broadcast_group`).

#### ✨ Import History di Contacts, Recipients, dan Detail Group (FE-5)

- **Deskripsi:**
  - **Perbaikan:**
    - Tombol **Import History** di halaman **Contacts**, **Recipients**, dan **detail Group Broadcasting**, dengan tabel, status, progres, auto-refresh, dan tombol aksi (Stop / Continue / Rollback / Replay) yang sama persis dengan Subscribers.
    - Riwayat Recipients menampilkan import ke Recipients **dan** ke Group (keputusan user), karena API tidak bisa menyaring per group. Riwayat di detail Group menampilkan import ke semua group.
    - Status baru **Uploading**: tanpa tombol aksi, dengan tooltip bahwa job yang tidak selesai dikirim akan terhapus otomatis dalam sekitar 45 menit.
    - Riwayat **hanya di-polling saat modal terbuka**, dan baru diminta saat modal dibuka (permintaan user 4 Nov). Sebelumnya polling tetap berjalan di belakang setelah modal ditutup, termasuk di Subscribers dan Mailing List.
    - Saat job **selesai atau di-rollback**, list modul itu ikut diperbarui (Contacts, Recipients, anggota Group, Subscribers/Mailing List). Kalau job selesai saat modal tertutup, list diperbarui begitu modal dibuka lagi. Job yang sudah selesai sebelum modal pertama kali dibuka **tidak** memicu reload, sehingga tabel tidak meloncat ke atas.

#### 🔧 Riwayat Subscribers Hanya Job Subscriber (FE-6)

- **Deskripsi:**

  - Riwayat import di halaman Subscribers sekarang memakai `target: subscriber` saja, tidak lagi `subscriber` + `contact`. Import Contact punya riwayat sendiri di halaman Contacts.
- **Technical Notes:**

  - `lib/api/import-jobs.ts`: satu API untuk ketiga modul (`fetchImportJobs`, `actionImportJob`, `sendImportPart`), menggantikan `fetchBulkJobs` / `actionBulkJob` yang khusus Subscribers
  - `lib/hooks/useImportJobs.ts`: `useImportJobs(module, query)`, `useImportJobAction(module)`, `importJobsKey`, menggantikan `useBulkJobs` / `useActionBulkJob` / `bulkJobsKey`
  - `lib/utils/importJobUpload.ts`: `uploadImportJob` (potongan, `/rows`, `finished`), `ImportUploadError` (part ke berapa + detail validasi), `describeUploadError`
  - `ImportHistoryModal` dipindah ke `components/import-history/` (bersama `importProgress`), dengan prop `module` dan `onDataChanged`. `usePolling` dan `useImportJobs` (`enabled`) hanya aktif saat `open`. Invalidasi khusus Subscribers dipindah ke halaman pemanggil. Helper baru `finishedJobs.ts` (`freshlyFinishedJobs`): snapshot pertama hanya mencatat, perubahan berikutnya ke Completed / Rolled Back dilaporkan sekali
  - tipe `BulkJob`: status `Uploading` + `broadcast_group_ids`
  - `useBulkCreateWaRecipients` dan tipe `BulkCreateWaRecipient*` dihapus (tidak terpakai). Tes alur Recipients memodelkan import sebagai job yang selesai lalu me-restart list
- **🧪 Testing:** 12 tes baru (`importJobUpload.test.ts` 8, `finishedJobs.test.ts` 4); tes alur Recipients disesuaikan; 11/11 mutasi tertangkap; seluruh suite 84 file / 914 tes lolos; `tsc` bersih

---

## [1.121.1] - 2026-11-04

### Detail Versi 1.121.1

#### 🔒 Leads: Data Kontak Tidak Bisa Diubah dari Form Lead

- **Deskripsi:**
  - **Masalah:** form **Add Lead** dan **Detail Lead** (update) membiarkan user mengubah email, phone, dan company, serta di form update juga nama/kontak lead. Padahal API (`POST /leads`, `PUT /leads/{id}`) tidak menyimpan field-field itu; lead hanya menyimpan `contact_id`. Perubahannya hilang tanpa pesan, dan yang tampil tetap data kontak. Form Add Lead juga mewajibkan email, phone (minimal 10 digit), dan company, sehingga kontak tanpa phone tidak bisa dijadikan lead walaupun data itu tidak dipakai.
  - **Perbaikan (permintaan BO):**
    - **Add Lead:** Name tetap untuk mencari dan memilih kontak (wajib). **Email, Phone Number, dan Company terkunci** (abu-abu), terisi otomatis dari kontak yang dipilih, dengan teks *From the contact. Edit it in Contacts.* Sebelum kontak dipilih, field tampil *Select a contact first*.
    - **Detail Lead (update):** **Name, Email, Phone Number, dan Company terkunci**, sehingga kontak lead tidak bisa diganti lagi.
    - Email, phone, dan company **tidak lagi wajib** (keputusan user): lead tetap bisa dibuat untuk kontak yang datanya belum lengkap. Field yang kosong tampil "-".
    - Placeholder pencarian di Add Lead menjadi *Search existing contacts*, tanpa "or enter new name", karena lead memang harus memakai kontak yang sudah ada.
  - **Technical Notes:**
    - komponen bersama `components/lead-management/LockedContactField.tsx` (+ `LOCKED_FIELD_LABELS`), dengan gaya yang sama seperti `LockedField` di form Deal
    - `CreateLeadData` sekarang hanya `contact_id` (wajib) + field lead; `UpdateLeadData` tanpa field kontak dan tanpa `contact_id`. Body request tidak lagi mengirim name/email/phone/company yang selama ini diabaikan API
    - `lead-detail-modal.tsx`: pencarian kontak yang tidak terpakai lagi dihapus (`useContacts`, debounce, `ContactPickerDialog`, autocomplete, tema MUI)
  - **🧪 Testing:** manual (form, tanpa tes DOM); `tsc` bersih; seluruh suite 82 file / 902 tes tetap lolos

---

## [1.121.0] - 2026-11-04

### Detail Versi 1.121.0

#### ✨ Add Contact & Omnichannel: Dialog Kontak Duplikat

- **Deskripsi:**
  - **Masalah:** sejak API v1.158.0 (BE-1.3), `POST /contacts` menolak kontak yang emailnya atau nomor HP-nya sudah dipakai kontak lain dengan **409** `DUPLICATE_CONTACT`, dan meminta user memilih. Web menampilkan 409 itu sebagai toast error, sehingga user tidak bisa melanjutkan. Selain itu, saat kontak lama hanya dilengkapi (nama + email sama, tanpa field yang bentrok), web tetap menampilkan *Contact added!*, padahal tidak ada kontak baru.
  - **Perbaikan:**
    - 409 membuka dialog **Contact already exists** yang berisi alasannya (nama + email sama / email sama dengan nama lain / nomor HP sama) dan data kontak lama (nama, email, HP, source, tanggal dibuat).
    - Setiap field yang bentrok tampil sebagai baris **Existing / New** dengan pilihan. Tidak ada yang terpilih dari awal; tombol **Merge into existing** baru aktif setelah semua baris dipilih, supaya tidak ada data yang tertimpa tanpa disadari. Tipe Pelanggan dan Wilayah tampil sebagai nama, bukan ID.
    - **Merge into existing** mengirim ulang data form dengan pilihan tadi. Tidak ada pilihan membuat kontak terpisah, supaya tidak ada kontak dobel. Ini keputusan produk, walaupun API masih menerima `create_new`.
    - Kalau kontak lama berubah sejak dialog dibuka (API membalas 409 lagi), dialog memuat data terbaru, pilihan dikosongkan, dan muncul peringatan *The existing contact has changed*.
    - **Cancel** menutup dialog tanpa menyimpan apa pun. Form tetap terbuka dengan isinya.
    - Kontak lama yang dilengkapi tampil sebagai *Contact already exists — Empty fields of the existing contact were filled in*, bukan *Contact added!*.
    - Berlaku di **Add Contact** (Contacts) dan form kontak baru di **Omnichannel**.
  - **Technical Notes:**
    - `lib/utils/contactDuplicate.ts`: `readCreateContactResponse` memilah jawaban API (`created` / `merged` / `duplicate` / `error`), plus `missingDuplicateChoices` dan label field/nilai
    - `createContact` di `lib/api/contacts.ts` tidak melempar error untuk jawaban API; hook bersama `useCreateContact` (`lib/hooks/useCreateContact.ts`) menyimpan body untuk dikirim ulang dengan `duplicate_resolution: {contact_id, keep}`
    - komponen `components/contact/modal/DuplicateContactDialog.tsx` dipakai kedua form
    - AddContactModal: detail error yang berbentuk objek tidak lagi membuat `.map` crash, dan tombol tidak tertahan loading saat token hilang
  - **🧪 Testing:** 12 tes baru (`contactDuplicate.test.ts`); 7/7 mutasi tertangkap; seluruh suite 82 file / 902 tes lolos; `tsc` bersih

#### 🐛 Contacts: Perubahan pada Kontak yang Sudah Tampil Tidak Muncul di Tabel

- **Deskripsi:**
  - **Masalah:** setelah merge ke kontak lama, misalnya HP Budi dilengkapi, tabel Contacts tetap menampilkan nilai lama ("-") sampai halaman di-reload. Hal yang sama terjadi setelah **Edit** kontak. Ditemukan saat tes FE-1.3, tapi bug ini sudah ada sebelumnya.
  - **Root Cause:** tabel Contacts memuat data bertahap (lazy) dan hanya mengganti satu batch kalau jumlah baris atau ID baris pertama/terakhirnya berubah (`useLazyRows`). Perubahan pada kontak yang sudah tampil tidak mengubah keduanya, sehingga data baru dari API diabaikan. Ini celah SuperTable yang sama dengan yang dulu diperbaiki di tabel WA Marketing (1.106.2).
  - **Perbaikan:** setelah setiap perubahan (Add/merge, Edit, Delete, Delete All, Duplicate, Tag, Import), batch pertama diambil ulang lebih dulu, lalu tabel dimulai ulang dari situ lewat `restartKey`. Akibatnya tabel kembali ke atas setelah menyimpan.
  - **Technical Notes:** `restartList` (menggantikan `reloadCurrentPage`) dan state `listVersion` di `ContactClient.tsx`, diteruskan sebagai `restartKey` lewat `ContactTable`. Urutannya fetch dulu baru restart, sama seperti `useListRefresh`, supaya restart memakai data yang segar
  - **🧪 Testing:** manual (komponen, tanpa tes DOM)

---

## [1.120.0] - 2026-11-04

### Detail Versi 1.120.0

#### ✨ Detail Kontak: Tab Conversations Jadi Tabel Semua Percakapan

- **Deskripsi:**
  - **Masalah:** tab **Conversations** di detail kontak hanya menampilkan **satu percakapan per channel**, tanpa tanggal. Kontak yang chat lewat widget berkali-kali (misalnya 3 chat widget + 1 WhatsApp) hanya terlihat satu percakapan widget, sehingga riwayat lain tidak bisa dibuka dari halaman kontak.
  - **Perbaikan:**
    - Tab Conversations menjadi **tabel semua percakapan** kontak di semua channel, termasuk yang Solved/Closed/Archived. Kolomnya: Channel, Account, Status, First message, Messages, Agent, Created, Last message.
    - Urutan default **terbaru di atas**. Kolom **Created** bisa dibalik jadi terlama; kolom lain tidak bisa diurutkan karena API hanya mendukung urutan ini.
    - Ada filter **Channel** dan paging bernomor (10/25/50 per halaman).
    - Percakapan widget yang masuk ke kontak ini lewat email ketikan pengunjung (`identity_verified: false`) diberi badge **Email not verified**, dengan tooltip penjelasan.
    - **Klik baris** membuka **drawer di kanan**: riwayat chat lengkap dan kotak balas, dengan realtime seperti di Workspace. Setelah membalas, kolom Last message dan Messages di tabel ikut diperbarui.
    - Kalau user tidak punya akses membuka percakapan (`can_open_conversation: false`), baris tetap tampil tapi tidak bisa diklik, dan muncul keterangan *You don't have access to open conversations*.
    - Tombol **Start conversation** tetap ada (di atas tabel dan di tampilan kosong) untuk memulai chat WhatsApp/SMS/Email baru, dengan form yang sama seperti sebelumnya.
    - Tab **WhatsApp tidak berubah**.
  - **Technical Notes:**
    - API v1.158.0 (BE-1.2): `GET /contacts/{id}/conversations?page&limit&channel_type&sort` (`created_at_desc` / `created_at_asc`); `fetchContactConversations` di `lib/api/contacts.ts`, `useContactConversations` + `contactConversationsKey` di `lib/hooks/useContacts.ts`; tipe `ContactConversationItem` / `ContactConversationListResponse` di `lib/types/omnichannel.ts`
    - `nextContactConversationQuery` (`components/contact/detail/sections/contactConversations.ts`) memetakan state tabel ke query API: filter, urutan, atau jumlah baris baru kembali ke halaman 1; state yang sama tidak memicu request ulang
    - drawer `ContactConversationDrawer.tsx` memakai `MessageList`, `MessageInput`, `useConversation`, dan `useOmnichannelRealtime` yang sudah ada
    - `StartConversationPanel` di `ContactChannelChat.tsx` diekspor dan mendapat prop `startOpen` / `onCancel` untuk dialog
    - label channel dan warna status memakai `CHANNEL_META` / `STATUS_META` Workspace, jadi sama dengan Workspace
  - **🧪 Testing:** 9 tes baru (`contactConversations.test.ts`); 7/7 mutasi tertangkap; seluruh suite 81 file / 891 tes lolos; `tsc` bersih; lint bersih

#### 🐛 Start Conversation: Gagal Tanpa Pesan, dan Akun SMS Ikut Ditawarkan

- **Deskripsi:**
  - **Masalah:** saat **Send** di form Start conversation ditolak API, layar tidak menampilkan apa-apa, sehingga terlihat seperti tombol tidak berfungsi. Ditemukan saat tes FE-1.2, tapi bug ini sudah ada di tab lama (juga di tab WhatsApp).
  - **Root Cause:**
    - `handleError` hanya menulis error ke console dan mengembalikan pesannya. Form memanggilnya tanpa toast, jadi penolakan seperti *Selected contact has no WhatsApp phone number* (kontak dari widget biasanya hanya punya email) tidak pernah terlihat.
    - Pilihan **Send from** ikut menawarkan akun SMS, padahal `POST /omnichannels/conversations` hanya bisa memulai percakapan dengan kontak lewat WhatsApp atau Email. Untuk SMS, API selalu membalas 400 *Conversation creation with contact is unsupported for this channel*.
  - **Perbaikan:**
    - Penolakan API tampil sebagai toast merah *Failed to start the conversation* dengan pesan dari API.
    - Pilihan **Send from** hanya berisi akun WhatsApp dan Email. Teks tampilan kosong ikut disesuaikan: *WhatsApp or email account*.
  - **Technical Notes:** `StartConversationPanel` di `ContactChannelChat.tsx`, yang dipakai tab Conversations dan tab WhatsApp
  - **🧪 Testing:** manual (komponen, tanpa tes DOM)

---

## [1.119.0] - 2026-11-04

### Detail Versi 1.119.0

#### ✨ Contacts: Kolom dan Filter Source

- **Deskripsi:**
  - **Masalah:** sejak API v1.158.0 (BE-1.1) setiap kontak menyimpan `source`, yaitu channel yang membawanya masuk (Manual, Web Widget, WhatsApp, Import, dll.). Web belum menampilkannya, jadi tim tidak bisa melihat atau menyaring dari mana kontak datang, misalnya untuk memeriksa kontak yang menumpuk dari chat widget.
  - **Perbaikan:**
    - Tabel **Contacts** mendapat kolom **Source** setelah Tags. Kontak tanpa source (dibuat sebelum v1.158.0) tampil **Unknown** dengan warna abu-abu. Kolom ini tidak bisa diurutkan karena API belum mendukung urutan per source.
    - Toolbar mendapat filter **Source** (pilih banyak), sejajar Tipe Pelanggan, Wilayah, dan Tag. Pilihannya 14 source + Unknown. Beberapa pilihan digabung **OR**: Web Widget + WhatsApp menampilkan kontak dari salah satu channel itu. Filter ikut tersimpan di URL.
    - **Detail kontak** (Contact Details) mendapat baris **Source** di bawah Wilayah. Kalau API mengirim `source_updated_at` (IMP-9, belum rilis), tanggalnya ikut tampil: *Web Widget · updated 04 Nov 2026*.
    - Form kontak baru di **Omnichannel** mengirim `source: "omnichannel"`. Add Contact di halaman Contacts tidak mengirim apa-apa, dan API mencatatnya `manual`.
  - **Technical Notes:**
    - label, pilihan filter, dan helper ada di satu file `lib/constants/contact-source.ts` (`contactSourceLabel`, `CONTACT_SOURCE_OPTIONS`, `contactSourceQuery`). Nilai yang belum dikenal build ini tampil apa adanya
    - `GET /contacts?source=web_widget,whatsapp`: dipisah koma, `unknown` untuk kontak tanpa source. `contactSourceQuery` membaca array dari filter maupun satu string dari URL (urlSync mengembalikan satu pilihan sebagai string)
    - `source` adalah channel **terakhir**, bukan asal pertama: setelah IMP-9, chat widget yang cocok ke kontak lama lewat email mengubahnya jadi `web_widget`
    - tipe `Contact` mendapat `source` dan `source_updated_at`
  - **🧪 Testing:** 7 tes baru (`contact-source.test.ts`); 6/6 mutasi tertangkap; seluruh suite 80 file / 882 tes lolos; `tsc` bersih; build dilewati (dev server sedang jalan di port 3100)

#### 🐛 Contacts: Reload dengan Filter Aktif Menampilkan Data Tanpa Filter

- **Deskripsi:**
  - **Masalah:** saat halaman Contacts di-reload dengan filter di URL (misalnya `?f=source:unknown`), tabel sempat menampilkan data yang benar lalu berganti ke semua kontak, padahal chip filter masih aktif. Ditemukan saat tes Source, tapi bug ini sudah ada sebelumnya dan juga mengenai filter Tipe Pelanggan, Wilayah, Tag, dan pencarian dari URL.
  - **Root Cause:** saat halaman dibuka, `ContactClient` memuat data dengan setelan bawaannya (tanpa filter), sementara SuperTable meminta data dengan filter yang dipulihkan dari URL. Dua request berjalan bersamaan dan yang selesai terakhir menang. Request tanpa filter lebih lambat karena menghitung total semua kontak, sehingga sering selesai belakangan dan menimpa hasil yang difilter.
  - **Perbaikan:** hanya jawaban request terbaru yang mengisi tabel. Jawaban request lama, termasuk error dan status loading-nya, diabaikan.
  - **Impact:** setelah reload, tabel menampilkan data sesuai filter di URL.
  - **Technical Notes:** penghitung request (`requestSeqRef`) di `loadData`, pola yang sama dengan `boardRequestSeq` (pipeline) dan `listRequestSeq` (quotation)
  - **🧪 Testing:** tidak ada tes otomatis (komponen dengan `fetch` langsung, repo belum punya tes DOM); dicek manual dengan reload `?f=source:unknown`

---

## [1.118.2] - 2026-11-04

### Detail Versi 1.118.2

#### 💄 Workspace: Email Pengunjung Web Widget Tampil di Panel Customer

- **Deskripsi:**
  - **Masalah:** untuk chat Web Widget, bagian **Customer** di panel kanan Workspace hanya menampilkan **Visitor: widget-xxxx**, yaitu ID acak yang dibuat setiap chat baru. Email yang diisi pengunjung di form sebelum chat tidak terlihat. Selama chat masih dilayani bot, belum ada kontak yang bisa dibuka, jadi agen tidak punya cara melihat email itu. Selain itu, tombol **View full profile** hanya membaca data daftar percakapan yang diperbarui tiap 30 detik, sehingga tombol baru muncul hingga 30 detik setelah chat terhubung ke kontak.
  - **Perbaikan:**
    - Chat Web Widget menampilkan baris **Email** (ikon amplop) di bawah baris Visitor. Isinya "—" kalau pengunjung tidak punya email. Baris Visitor tetap ada, begitu juga teks di header thread. Channel lain tidak berubah.
    - **View full profile** membaca kontak dari detail percakapan, yang diambil ulang setiap ada pembaruan WebSocket. Begitu BE menautkan chat ke kontak (pengunjung minta agen, agen membalas, atau chat di-assign), tombol langsung muncul tanpa menunggu daftar diperbarui.
    - Chat yang baru diambil dari antrean (claim) langsung membawa email dan kontaknya ke panel.
  - **Technical Notes:**
    - butuh API v1.161.0 (`external_contact_email` di `GET /omnichannels/inbox` dan `GET /omnichannels/conversations/{id}`; `contact_id` di detail). Dengan API lama nilainya tidak ada, baris Email menampilkan "—", dan tidak ada yang rusak
    - tipe `Conversation` mendapat `contact_id` dan `external_contact_email`; `ConversationListItem` mendapat `external_contact_email`
    - helper `visitorEmail` dan `profileContactId` di `components/support/workspace/workspaceHelpers.ts` memilih detail percakapan dulu, baru baris daftar
    - `claimedToListItem` di `WorkspaceClient.tsx` ikut membawa `contact_id` dan `external_contact_email`
  - **🧪 Testing:** 7 tes baru (`workspaceHelpers.test.ts`); 4/4 mutasi tertangkap; seluruh suite 79 file / 875 tes lolos; `tsc` bersih; build OK

---

## [1.118.1] - 2026-11-03

### Detail Versi 1.118.1

#### 🐛 Knowledge Base: Modal "Isi placeholder" Tidak Menampilkan Variabel yang Sama Dua Kali

- **Deskripsi:**
  - **Masalah:** sejak BE 1.160.0 semua nama variabel template memakai HURUF_BESAR. Artikel yang dipasang sebelum itu bisa masih berisi nama huruf kecil, misalnya `{{alamat_pusat}}`, sementara artikel baru berisi `{{ALAMAT_PUSAT}}`. Di modal **Isi placeholder** per artikel (menu ⋮ di tabel artikel), keduanya bisa muncul sebagai dua kolom terpisah, dan hitungan "dipakai juga di N artikel lain" tidak menghitung artikel dengan nama berhuruf lain.
  - **Perbaikan:**
    - Satu data = **satu kolom**, dengan nama HURUF_BESAR, walaupun di artikel tertulis dengan huruf berbeda. Label dan contohnya diambil dari baris yang punya label.
    - Hitungan "dipakai juga di N artikel lain" menghitung kedua bentuk huruf. Mengisi `ALAMAT_PUSAT` juga mengisi `{{alamat_pusat}}`, karena `fill-placeholders` di BE tidak membedakan huruf besar/kecil.
    - Di tenant baru tidak ada perubahan yang terlihat. Ini pengaman untuk tenant yang memasang blueprint sebelum BE 1.160.0, sampai script perapian BE (BE-8.6) dijalankan.
  - **Technical Notes:**
    - `articlePlaceholderFields` dan `otherArticlesSharing` di `lib/utils/kbPlaceholders.ts` membandingkan nama dengan `toUpperCase()`. Content Gaps di BE 1.160.0 sudah mengelompokkan per nama HURUF BESAR; FE ikut menyamakan supaya tetap benar dengan data campuran
    - Komentar yang masih menyebut "variabel blueprint huruf kecil" diperbarui
  - **🧪 Testing:** 4 tes baru + 1 tes disesuaikan (`kbPlaceholders.test.ts`); 7/7 mutasi tertangkap; seluruh suite 78 file / 868 tes lolos; `tsc` bersih

---

## [1.118.0] - 2026-11-03

### Detail Versi 1.118.0

#### ✨ Setup Cepat: Data Diisi Sekali (Data Perusahaan di Depan, Data Artikel Setelah Pemasangan)

- **Deskripsi:**
  - **Masalah:** form **Setup Cepat › Isi data perusahaan** dan artikel Knowledge Base dari blueprint memakai nama variabel yang berbeda untuk data yang sama. Contohnya, form menanyakan `company_name` dan `email_cs`, sedangkan artikel marketing memakai `NAMA_BRAND` dan `EMAIL_CS`. Akibatnya data yang sudah diisi di form diminta lagi di halaman Fill placeholders. Selain itu, data artikel bisa diisi di dua tempat: di depan (bagian opsional) dan di belakang (Checklist Aktivasi).
  - **Perbaikan** (bersama BE 1.160.0, yang menyeragamkan semua nama menjadi HURUF_BESAR dengan satu nama per data):
    - Form memakai nama baku dari BE. E-commerce kini 7 kolom (nomor WA tidak lagi ditanya dua kali), dan isiannya langsung mengisi artikel support **dan** marketing.
    - **Nama toko/perusahaan wajib diisi.** Kolomnya bertanda `*`, tombol **Lihat pratinjau** nonaktif selama kosong dengan keterangan "Isi Nama toko/perusahaan dulu", dan kolom yang ditinggalkan kosong menampilkan "Wajib diisi". Peringatan kuning "N data belum diisi" kini hanya menghitung kolom opsional.
    - **Satuan tampil di samping kolom angka** ("hari", "hari kerja", "bulan"), sehingga yang diisi cukup angkanya, misalnya `7` untuk batas retur. Kolom angka memunculkan keyboard angka di HP.
    - **Data artikel hanya diisi di satu tempat: setelah pemasangan.** Bagian lipat "Data untuk artikel Knowledge Base (opsional)" (1.116.5) dihapus dari wizard. Dengan bagian itu, data yang dikosongkan di depan diminta lagi di Checklist Aktivasi, sehingga user merasa mengisi dua kali. Sekarang:
      - **depan** (Pasang Paket Industri): hanya data perusahaan. Keterangannya menyebut bahwa data khusus artikel diisi setelah pemasangan;
      - **belakang** (Checklist Aktivasi, terbuka otomatis setelah install): panel **"Lengkapi data artikel Knowledge Base (N belum diisi)"**. Teksnya menjelaskan bahwa data perusahaan sudah terisi dan yang tersisa adalah data khusus artikel, cukup diisi sekali untuk semua artikel. Kalimat lama "tidak ditanyakan di langkah data perusahaan" dihapus;
      - halaman Fill placeholders di Knowledge Base tetap tersedia untuk melengkapi nanti.
  - **Technical Notes:**
    - `BlueprintVariable` mendapat `type`, `unit`, dan `required` (opsional, BE lama tetap jalan). Komponen baru `BlueprintVariableField` untuk kolom form data perusahaan
    - Helper `missingRequired` dan `blankOptional` di `components/admin/blueprints/blueprintVariables.ts`
    - Dihapus karena tidak dipakai lagi: `KbVariablesSection.tsx`, `kbVariables.ts` (`extraKbVariables`, `filledCount`) beserta tesnya, dan field `kb_variables` di tipe `BlueprintDetail`. BE tetap mengirim `kb_variables` (1.160.0), tapi FE sengaja tidak memakainya
    - Variabel Flow Studio (`{{contact_name}}`, `{{company_name}}`) dan variabel macro saat dipakai tidak tersentuh
  - **🧪 Testing:** 3 tes baru (`blueprintVariables.test.ts`), 10 tes `kbVariables.test.ts` ikut terhapus bersama helper-nya; 4/4 mutasi tertangkap; seluruh suite 78 file / 864 tes lolos; `tsc` bersih

---

## [1.117.11] - 2026-11-03

### Detail Versi 1.117.11

#### 💄 Settings › Web Widget: Tombol Save Settings Selalu Terlihat

- **Deskripsi:**
  - **Masalah:** form Web Widget sangat panjang, dan tombol **Save Settings** hanya ada di paling bawah. Setelah mengubah setting di bagian atas, admin harus scroll jauh ke bawah untuk menyimpan.
  - **Perbaikan:** tombol **Save Settings** ada di bar yang **menempel di bagian bawah layar** selama form Web Widget masih terlihat. Setelah form habis (bagian Bot Playground dan Embed Guide di bawahnya), bar kembali di posisi aslinya di akhir form.
  - **Technical Notes:**
    - `sticky bottom-0` di footer form `WebWidgetConfigPanel`, dengan latar putih dan garis atas supaya isi form di belakangnya tidak terbaca tembus. `-mx-6 -mb-6` mengikuti padding kartu di halaman `settings/web-widget`
    - Menempel di kolom isi Settings yang ter-scroll sendiri di desktop (1.117.10). Di bawah 1024px tombol tetap di akhir form seperti sebelumnya
  - **🧪 Testing:** `tsc` bersih. Perlu dicek manual di browser

---

## [1.117.10] - 2026-11-03

### Detail Versi 1.117.10

#### 💄 Settings: Hanya Isi Halaman yang Ter-scroll, Kedua Sidebar Tetap di Tempat

- **Deskripsi:**
  - **Masalah:** di halaman Settings (misalnya Settings › General › Company) ada dua sidebar: menu utama dan menu Settings. Saat isi halaman di-scroll, menu Settings dan topbar ikut naik dan hilang dari layar. BO ingin hanya isi halaman yang ter-scroll.
  - **Perbaikan:**
    - Di layar desktop (≥ 1024px), area Settings setinggi layar di bawah topbar, dan **hanya kolom isi yang ter-scroll**. Menu utama, menu Settings, dan topbar tetap di tempat.
    - Menu Settings yang panjang punya scroll sendiri.
    - Saat pindah ke halaman Settings lain, isi halaman mulai dari atas lagi.
    - Tablet dan HP tidak berubah: menu Settings tetap berupa laci (drawer), dan halaman ter-scroll seperti biasa.
  - **Technical Notes:**
    - Penyebab: sidebar Settings sudah `sticky`, tapi pembungkus kolom konten di `AuthenticatedLayout` memakai `overflow-x-hidden`, yang menjadikannya scroll container sehingga `sticky` di dalamnya tidak berfungsi. Layout utama sengaja tidak diubah, karena akan mengubah perilaku topbar dan elemen menempel di semua halaman
    - `SettingsLayout`: `lg:h-[calc(100vh-52px)] lg:overflow-hidden` (52px = tinggi topbar); `SettingsContent`: `lg:overflow-y-auto` + reset scroll ke atas saat `pathname` berubah; `SettingsSidebar`: `lg:static lg:h-full`
    - Sudah dicek: tidak ada halaman di bawah `/settings` yang bergantung pada scroll jendela atau tinggi `100vh`
  - **🧪 Testing:** `tsc` bersih; seluruh suite tetap lolos. Perlu dicek manual di browser (lihat tes di bawah)

---

## [1.117.9] - 2026-11-03

### Detail Versi 1.117.9

#### 🐛 Widget: "Menghubungkan Anda dengan tim kami…" Hilang Setelah Agen Menjawab

- **Deskripsi:**
  - **Masalah:** setelah pengunjung minta agen (1.117.7), catatan *"Menghubungkan Anda dengan tim kami…"* tetap ada di bawah chat walaupun agen sudah membalas, sehingga pengunjung mengira masih menunggu.
  - **Perbaikan:**
    - Catatan **hilang begitu ada balasan tim setelah permintaan agen**. Setelah permintaan berhasil, bot dan flow sudah diam, jadi balasan tim berikutnya adalah agen.
    - Tetap hilang **setelah refresh**: widget mengingat titik permintaan bersama sesi chat di browser.
    - Tidak berubah: catatan tampil selama permintaan dikirim dan sampai agen membalas; tombol coba lagi saat gagal; catatan "terhubung dengan agen" saat agen langsung ditugaskan; kartu tawaran agen tetap tidak muncul lagi.
  - **Technical Notes:**
    - Pesan ke widget tidak membawa info pengirim (agen/bot/sistem). Satu-satunya pesan otomatis yang masih bisa datang setelah permintaan adalah peringatan idle *"Masih di sana?"* (default setelah 30 menit sepi), dan pesan itu juga menghilangkan catatan. Kalau perlu dibedakan, BE perlu menambah `sender_type` di pesan; aturan di FE tinggal diganti
    - Titik permintaan = id pesan tersimpan terbaru saat permintaan berhasil (`agent_request_mark` di sesi `localStorage`, diisi sekali per chat; `null` = belum ada pesan). Dicatat dari `POST /request-agent`, `/start`, `POST /messages`, WS `agent_requested`, dan resync. Sesi lama tanpa titik memakai posisi saat resync
    - Helper tanpa import di `lib/utils/agentRequest.ts`: `agentRequestMark`, `agentAnsweredSince`; `agentRequestLine` menerima `agentAnswered`
  - **🧪 Testing:** 8 tes baru (`agentRequest.test.ts`); 8/8 mutasi tertangkap; seluruh suite 78 file / 867 tes lolos; `tsc` bersih; `npm run build:widget` berhasil

---

## [1.117.8] - 2026-11-03

### Detail Versi 1.117.8

#### 💄 Widget: Kartu True Deflection Jadi "Mau Dihubungkan?" + Tidak Lagi Menumpuk

- **Deskripsi:**
  - **Masalah:**
    - saat setting **Hold the ticket until the visitor asks** menyala, kartu di bawah jawaban bot bertanya *"Apakah ini membantu?"* dengan daftar judul artikel dan tombol **Ya, terima kasih / Bicara dengan agen**, padahal yang ingin ditawarkan adalah bicara dengan agen;
    - kartu selalu digambar di **paling bawah chat** dan bertahan sampai dijawab. Kalau pengunjung tidak memilih lalu bertanya lagi, kartu lama tetap ada dan **menumpuk** dengan kartu berikutnya (misalnya kartu no-answer "Mau dihubungkan?").
  - **Perbaikan:**
    - Kartu baru, dengan desain dan tombol yang sama seperti kartu no-answer: *"Untuk informasi lebih lengkap, Anda bisa berbicara dengan agen kami. Mau dihubungkan?"* [**Ya, hubungkan**] [**Tidak**] (EN: *"For more details, you can talk to one of our agents. Connect now?"* / **Yes, connect me** / **No, thanks**). Tanpa daftar judul artikel.
    - **Ya, hubungkan** → minta agen dengan cara yang sama seperti tombol lain (1.117.7): catatan "Menghubungkan Anda dengan tim kami…".
    - **Tidak** → kartu **langsung hilang tanpa catatan apa pun**; bot tetap menjawab. Setelah refresh kartu tidak muncul lagi.
    - Kartu ditaruh **tepat di bawah jawaban** yang bersangkutan dan **hanya selama jawaban itu pesan terbaru**. Begitu ada pesan baru, kartu itu hilang walaupun belum dijawab. Jadi **paling banyak satu kartu** yang tampil (kartu ini untuk jawaban KB, kartu no-answer untuk jawaban yang tidak ketemu).
    - Kapan kartu muncul lagi (pertanyaan lanjutan, paling cepat 5 menit sekali) ditentukan BE (BE-3.1, 1.157.0).
    - Dashboard: deskripsi setting **Hold the ticket until the visitor asks** diperbarui sesuai perilaku baru: kartu "talk to an agent? Yes / No", maksimal sekali per 5 menit, dan notifikasi agen baru dikirim saat pengunjung minta agen.
  - **Technical Notes:**
    - `message_id` dari frame `bot_suggestion` dan dari `pending_deflection` (replay setelah refresh) dipakai untuk menempatkan kartu; dengan BE lama tanpa `message_id`, kartu tetap di bawah selama pesan terakhir dari bot. Aturan penempatan ada di helper tanpa import `lib/utils/deflectionCard.ts` (`deflectionCardPlacement`, `readCardMessageId`)
    - "Tidak" mengirim `POST /deflection/{id}/feedback { helpful: true }` di belakang layar (outcome `deflected`, tanpa vote artikel sejak BE 1.157.0, Q-3.4). Gagal hanya dicatat di console. 👍/👎 di bawah jawaban tetap aktif
    - `submitDeflection`, state `helpful`/`escalated`/`submitting`/`error`, string `deflectQuestion`/`deflectYes`/`deflectTalkHuman`/`deflectHelpful`, serta CSS `.deflect-articles` dan `.deflect-err` dihapus; string baru `agentCardQuestion`
  - **🧪 Testing:** 6 tes baru (`deflectionCard.test.ts`); 5/5 mutasi tertangkap; seluruh suite 78 file / 859 tes lolos; `tsc` bersih; `npm run build:widget` berhasil

---

## [1.117.7] - 2026-11-03

### Detail Versi 1.117.7

#### 🐛 Widget: Semua Cara "Hubungkan ke Agen" Kini Sama

- **Deskripsi:**
  - **Masalah:** ada beberapa cara meminta agen di widget, dan hasilnya berbeda-beda:
    - kartu no-answer → **Ya, hubungkan**, tombol **Bicara dengan agen** di layar Home, dan menu ⋮ mengirim teks *"Saya ingin berbicara dengan agen"* atas nama pengunjung. Sejak BE 1.157.0 bot tidak lagi membalas "Baik, kami hubungkan…", sehingga pengunjung **tidak melihat konfirmasi apa pun**;
    - hanya kartu true deflection → **Bicara dengan agen** yang menampilkan catatan *"Menghubungkan Anda dengan tim kami…"*;
    - permintaan yang **diketik** pengunjung ("admin dong") juga tanpa konfirmasi.
  - **Perbaikan:** semua jalur kini memakai satu cara, seperti kartu true deflection:
    - kartu no-answer → Ya, tombol Home, menu ⋮, dan kartu deflection → Bicara dengan agen: **tanpa bubble teks** atas nama pengunjung. Langsung muncul catatan **"Menghubungkan Anda dengan tim kami…"** (EN *"Connecting you to our team…"*), dan semua kartu agen hilang;
    - permintaan yang **diketik** pengunjung: bubble pesannya tetap tampil (dia yang mengetik), lalu muncul catatan yang sama. Tidak ada kartu "Mau dihubungkan?";
    - **gagal** → catatan merah *"Gagal mengirim — ketuk untuk coba lagi"*; ketuk untuk meminta lagi. Kartu agen muncul kembali;
    - setelah halaman di-refresh, catatan tetap tampil;
    - kalau saat itu ada agen online yang langsung ditugaskan ke chat, catatannya langsung *"Anda terhubung dengan agen"*. Kalau agen baru mengambil chat **belakangan** di Workspace, catatan tetap "Menghubungkan…", karena BE belum mengirim sinyal penugasan ke widget.
  - **Technical Notes:**
    - satu fungsi widget `requestAgent(source, deflectionId?)` → `POST /public/widget/request-agent { source, deflection_id? }` (BE 1.157.0, BE-4.1) untuk `deflection`, `no_answer`, `menu`, `home`. Tanpa chat (tombol Home sebelum chat dimulai): `/start` dengan `request_agent: true`, sehingga bot tidak menjawab pesan pertama itu
    - response `POST /messages` (`agent_request.outcome` escalated/failed) dan `/start` (`agent_requested`, `agent_request`) dibaca untuk permintaan yang diketik. Coba lagi setelah gagal memakai `request-agent` dengan source yang sama (`typed`/`home`). Frame WS baru `agent_requested` dan `agent_requested` di `GET /conversation` (setelah refresh) ditangani
    - `sent_at` dari response `POST /messages` dipakai untuk jam bubble pesan pengunjung (menggantikan jam lokal dari 1.117.3)
    - status permintaan di helper tanpa import `lib/utils/agentRequest.ts` (`canRequestAgent`, `showsAgentCards`, `agentRequestLine`, `readAgentRequestOutcome`, `afterAgentOutcome`); `onHandoff()` dan cabang `submitDeflection(d, false)` dihapus. "Ya, terima kasih" di kartu deflection tidak berubah (diganti di FE-3.1)
    - `assigned` dari response `request-agent` dan `agent_request.assigned` dari `POST /messages` (helper `readAgentAssigned`) menyalakan catatan "Anda terhubung dengan agen"
    - FE tidak mendeteksi teks sendiri; deteksi permintaan agen hanya di BE
  - **🧪 Testing:** 11 tes baru (`agentRequest.test.ts`); 10/10 mutasi tertangkap; seluruh suite 77 file / 853 tes lolos; `tsc` bersih; `npm run build:widget` berhasil

---

## [1.117.6] - 2026-11-03

### Detail Versi 1.117.6

#### ✨ Knowledge Base › Categories: Pilih & Hapus Banyak Kategori Sekaligus

- **Deskripsi:**
  - **Masalah:** kategori hanya bisa dihapus satu per satu. Konfirmasinya juga tidak menyebut bahwa **semua section dan artikel di dalamnya ikut terhapus permanen**, termasuk artikel Published yang dipakai answer bot
  - **Perbaikan:**
    - Checkbox di setiap kategori, plus **Pilih semua** di kotak biru di atas daftar (bisa setengah tercentang kalau baru sebagian yang dipilih). Klik checkbox tidak membuka/menutup kategori.
    - Begitu ada yang dipilih: **"N kategori dipilih"** + tombol merah **Hapus (N)** + **Batal pilih**.
    - Konfirmasi **"Hapus N kategori?"** menyebut dampaknya: jumlah section, artikel, dan artikel Published yang ikut terhapus, serta nama tiap kategori dengan jumlah artikelnya. Tombolnya **Hapus permanen**.
    - Berhasil: toast *"N kategori dihapus (M artikel)"*, pilihan dikosongkan. Gagal: toast error *"Tidak ada kategori yang dihapus"* (semua atau tidak sama sekali di BE).
    - Konfirmasi hapus **satu** kategori (ikon 🗑) kini juga menyebut jumlah section dan artikel yang ikut terhapus.
    - Setiap kategori kini menampilkan jumlah artikel di samping jumlah section.
  - **Technical Notes:**
    - `POST /knowledge/categories/bulk-delete { category_ids }` (BE 1.157.0, BE-2.1) → `bulkDeleteKbCategories`, `useBulkDeleteKbCategories`; jumlah dari `section_count` / `article_count` / `published_article_count` di `GET /knowledge/categories`. Dengan BE lama (tanpa jumlah), konfirmasi tetap memperingatkan tanpa angka, tidak menampilkan nol yang salah
    - hapus satuan maupun massal kini me-refresh kategori, section, daftar & detail artikel, Content Gaps, dan **config Web Widget**. BE membuang id kategori yang dihapus dari quick action widget (Q-2.2)
    - logika pilihan dan dampak di `lib/utils/kbCategories.ts` (`selectAllState`, `toggleAll`, `toggleOne`, `keepExisting`, `deleteImpact`)
    - hanya untuk user dengan izin kelola KB (`canManage`), sama seperti tombol hapus satuan
  - **🧪 Testing:** 10 tes baru (`kbCategories.test.ts`); 9/9 mutasi tertangkap; seluruh suite 76 file / 842 tes lolos; `tsc` bersih

---

## [1.117.5] - 2026-11-03

### Detail Versi 1.117.5

#### ✨ Knowledge Base: Isi Placeholder per Artikel dari Daftar

- **Deskripsi:**
  - **Masalah:** artikel dengan tag kuning "N placeholders left" hanya bisa dibereskan dengan membuka editornya, atau lewat halaman Fill placeholders yang mengisi tanda itu di **semua** artikel sekaligus
  - **Perbaikan:**
    - Tabel artikel kini punya **menu aksi ⋮** di kolom paling kanan, **sama seperti tabel lain** (prop standar `rowActions` SuperTable). Isinya **Edit** dan, untuk artikel yang masih punya `{{…}}`, **Isi placeholder (N)**. Tag kuning "N placeholders left" di kolom Status juga bisa diklik. Keduanya membuka modal, bukan halaman artikel.
    - Kolom aksi **menempel di kanan**, jadi tetap terlihat walau tabel di-scroll ke samping.
    - Modal **"Isi placeholder — <judul></judul>"**:
      - satu kolom per tanda yang tersisa di artikel itu, dengan label dan contohnya;
      - potongan kalimat **dari artikel ini** tempat tanda dipakai (Judul / Ringkasan / Isi), dengan tanda yang sedang diisi ditandai biru;
      - kolom boleh dikosongkan; tanda yang kosong tetap tertinggal;
      - checkbox **"Terapkan juga ke N artikel lain yang memakai tanda yang sama"** (default mati). Tanpa centang, hanya artikel ini yang diubah.
    - Setelah **Simpan**: toast (dengan sisa tanda kalau masih ada), modal tertutup, dan tabel **kembali ke batch pertama dan ke paling atas**. Tag dan kotak kuning ikut ter-refresh.
    - Gagal menyimpan → pesan error di dalam modal; isian tidak hilang.
  - **Technical Notes:**
    - `POST /knowledge/articles/fill-placeholders` kini dikirim dengan `article_ids` (BE 1.157.0, BE-6.1). BE juga mengisi judul dan excerpt (Q-6.2). `fillKbPlaceholders(token, values, articleIds?)`; `useFillPlaceholders` kini menerima `{ values, articleIds? }` dan ikut me-refresh detail artikel
    - helper di `lib/utils/kbPlaceholders.ts`: `articlePlaceholderFields`, `otherArticlesSharing`, `placeholderSnippet`, `articleFillRequest`; modal `components/knowledge/KbArticlePlaceholderDialog.tsx`; `KbReadinessTag` mendapat prop `onFill`
    - aksi "Isi placeholder" dan tag yang bisa diklik hanya untuk user dengan `omnichannel:setup` (baca Content Gaps) **dan** `knowledge:publish` (mengisi)
    - opsi baru SuperTable `features.stickyRowActions` (default **mati**): kolom aksi baris di-pin ke kanan (`enableColumnPinning` material-react-table v3) hanya untuk kolom itu, sehingga menu kolom lain tidak mendapat opsi "Pin". Header kolom yang di-pin tetap biru seperti header lain
    - SuperTable: perubahan `restartKey` kini juga menggulir tabel ke paling atas. Daftar memang dimuat ulang dari batch pertama, jadi posisi scroll lama tidak berlaku lagi. Ini berlaku juga untuk tabel lain yang memakai `restartKey` (WA Marketing, Import History)
  - **🧪 Testing:** 11 tes baru (`kbPlaceholders.test.ts`); 10/10 mutasi tertangkap; seluruh suite 75 file / 832 tes lolos; `tsc` bersih

---

## [1.117.4] - 2026-11-03

### Detail Versi 1.117.4

#### 💄 Knowledge Base: Pilihan Kolom Tabel Artikel Diingat

- **Deskripsi:**
  - **Masalah:** tabel artikel Knowledge Base sebenarnya sudah punya menu show/hide kolom (ikon **View options** di kanan atas tabel → **Columns**, bawaan SuperTable), tapi:
    - pilihan kolom hilang setiap kali halaman di-refresh;
    - kolom **Title**, satu-satunya jalan masuk ke artikel, ikut bisa disembunyikan.
  - **Perbaikan:**
    - kolom yang disembunyikan/ditampilkan lewat **View options › Columns** kini **diingat di browser** untuk tabel ini;
    - **Title** tidak bisa disembunyikan (tidak muncul di daftar Columns).
  - **Technical Notes:**
    - opsi baru SuperTable `features.rememberColumnVisibility` (default **mati**, butuh `tableId`), menyimpan `columnVisibility` di localStorage `st_cv_<tableId>`. Tabel lain tidak berubah sampai opsinya dinyalakan
    - pilihan dibaca **setelah mount** (render server dan render pertama di browser sama), dan baru disimpan setelah dibaca, sehingga keadaan awal "semua tampil" tidak menimpa pilihan yang tersimpan
    - isi localStorage yang rusak atau bukan peta kolom → diabaikan (`readColumnVisibility` di `components/ui/super-table/hooks/columnVisibilityStorage.ts`)
    - kolom Title memakai `enableHiding: false`
  - **🧪 Testing:** 5 tes baru (`columnVisibilityStorage.test.ts`); 4/5 mutasi tertangkap (sisanya ekuivalen: cek `!raw` yang hasilnya sama dengan cek sesudahnya); seluruh suite 75 file / 821 tes lolos; `tsc` bersih

---

## [1.117.3] - 2026-11-03

### Detail Versi 1.117.3

#### ✨ Widget: Jam di Setiap Bubble Chat + Pemisah Tanggal

- **Deskripsi:**
  - **Masalah:** bubble chat di widget tidak menampilkan waktu sama sekali, sehingga pengunjung tidak tahu kapan sebuah pesan dikirim atau dibalas, terutama saat membuka lagi chat dari hari sebelumnya
  - **Perbaikan:**
    - Jam kecil abu-abu **di bawah setiap bubble**: rata kanan untuk pesan pengunjung, rata kiri untuk balasan tim/bot. Format mengikuti bahasa widget: `10.12` (ID) / `10:12 AM` (EN), dalam zona waktu browser pengunjung.
    - **Pemisah tanggal** di atas pesan pertama setiap hari: *Hari ini* / *Kemarin* / *1 Nov 2026* (EN: *Today* / *Yesterday* / *Nov 1, 2026*).
    - Pesan pengunjung yang sedang dikirim menampilkan *Mengirim…* (EN *Sending…*). Pesan yang gagal tetap hanya menampilkan link coba lagi.
    - Bubble sapaan awal, catatan sistem, dan kartu (👍/👎, tawaran agen, deflection) tidak diberi jam.
  - **Technical Notes:**
    - helper tanpa import `lib/utils/widgetTime.ts` (`parseMessageTime`, `formatMessageTime`, `dayKey`, `dayLabel`), di-bundle ke widget seperti `answerFeedback.ts`
    - sumber waktu: `sent_at` dari server (riwayat `GET /public/widget/conversation`). Frame WebSocket `message` belum membawa `sent_at` (BE-5.1), jadi untuk sementara dipakai jam saat frame diterima. Pesan pengunjung memakai jam saat terkirim. Keduanya diganti waktu dari server saat resync
    - bahasa jam dan tanggal mengikuti urutan yang sama dengan teks widget: `config.locale` → `data-locale` → ID
    - tanpa perubahan BE (BE-5.1 hanya membuat jam pesan live lebih akurat)
  - **🧪 Testing:** 8 tes baru (`widgetTime.test.ts`); 5/6 mutasi tertangkap (sisanya mutasi ekuivalen: `+1` bulan di `dayKey` yang hanya dipakai untuk membandingkan); seluruh suite 74 file / 816 tes lolos; `tsc` bersih; `npm run build:widget` berhasil

---

## [1.117.2] - 2026-11-03

### Detail Versi 1.117.2

#### 💄 Settings › Web Widget: Placeholder Teks Bot = Teks Bawaan BE

- **Deskripsi:**
  - **Masalah:** placeholder kolom teks bot berbeda dari teks yang benar-benar dikirim bot saat kolom dikosongkan. Contohnya No-Answer Text menampilkan *"Kami akan menghubungkan Anda dengan tim kami…"*, padahal bot mengirim *"Maaf, kami belum memahami maksud pertanyaan Anda. 🙏 Boleh dijelaskan dengan kalimat lain?"*. Dua teks bantuan juga sudah salah:

    - No-Answer: *"Leave blank to stay silent"*;
    - Pesan "masih di sana?": *"Wajib diisi. Dikosongkan berarti fitur ini tidak berjalan"*.

    Keduanya keliru karena BE sekarang memakai teks bawaan bila kolom kosong.
  - **Perbaikan:**

    - Placeholder **No-Answer Text**, **Greeting Reply**, **Closing Reply**, **Intro Text**, dan **Pesan "masih di sana?"** kini sama persis dengan teks bawaan BE.
    - Placeholder mengikuti pilihan **Widget Language**: English → teks EN; Bahasa Indonesia / Automatic → teks ID. Berubah langsung saat bahasa diganti, sebelum Save.
    - Teks bantuan No-Answer, Intro, dan Pesan "masih di sana?" diperbarui: kolom boleh dikosongkan, dan bot memakai teks yang tampil samar di kolom.
  - **Technical Notes:**

    - teks bawaan di `lib/utils/widgetDefaultTexts.ts` (`widgetDefaultText`), disalin dari `answer_bot_service.resolve_*` di BE (1.156.6)
    - kalau BE mengirim `default_texts` di `GET web-widget-config` (BE-7.1), teks dari server dipakai dan salinan FE hanya cadangan per teks
    - `default_texts` adalah output baca-saja: dibuang dari body `PUT` (`widgetConfigPayload`) dan dari tipe `UpdateWebWidgetConfigRequest`
    - tanpa perubahan perilaku bot
  - **🧪 Testing:** 7 tes baru (`widgetDefaultTexts.test.ts` 6, `webWidgetConfig.test.ts` 1); 5/5 mutasi tertangkap; seluruh suite 73 file / 808 tes lolos; `tsc` bersih

---

## [1.117.1] - 2026-11-02

### Detail Versi 1.117.1

#### 💄 Widget: Kartu "Mau dihubungkan dengan agen kami?" di Balasan No-Answer

- **Deskripsi:**
  - **Masalah:** tawaran agen saat bot tidak menemukan jawaban (1.117.0) hanya berupa tombol kecil **Bicara dengan agen**, tidak bisa ditolak, dan muncul di bawah **setiap** balasan no-answer, termasuk yang lama
  - **Perbaikan:** tombol diganti kartu dengan desain yang sama seperti kartu "Apakah ini membantu?":
    - teks **"Mau dihubungkan dengan agen kami?"** dengan tombol **Ya, hubungkan** (warna tema) dan **Tidak** (bergaris). Untuk `data-locale="en"`: "Would you like to talk to one of our agents?" / **Yes, connect me** / **No, thanks**
    - **Ya, hubungkan**: sama seperti tombol lama. Widget mengirim "Saya ingin berbicara dengan agen", BE menyerahkan chat ke tim, bot membalas konfirmasi lalu diam, dan kartu hilang
    - **Tidak**: kartu ditutup tanpa request ke server; pengunjung lanjut bertanya dan bot tetap menjawab. Pilihan ini diingat di browser, jadi kartu itu tidak muncul lagi setelah halaman di-refresh
    - kartu hanya tampil di bawah balasan no-answer **yang paling baru** dan hilang begitu ada pesan baru. Kalau bot kembali tidak menemukan jawaban, kartu baru muncul di balasan itu
  - **Technical Notes:**
    - `showsAgentOffer()` diganti `agentOfferMessageId(messages, agentRequested, dismissed)` di `lib/utils/answerFeedback.ts`: kartu hanya untuk pesan terakhir di thread, yang dari sisi bot, ber-`offer_agent: true`, punya id, belum ditolak, dan pengunjung belum minta agen
    - id balasan yang ditolak disimpan di sesi widget (`dismissed_agent_offers` di localStorage, dibaca lewat `readDismissedOffers()`); terhapus bersama sesi saat "Mulai ulang" atau token kedaluwarsa
    - memakai ulang class `.deflect*`; CSS `.agent-offer*` dan string `noAnswerTalkToAgent` dihapus, diganti `agentOfferQuestion` / `agentOfferYes` / `agentOfferNo`
    - tanpa perubahan BE
  - **🧪 Testing:** 7 tes baru menggantikan 3 tes lama (`answerFeedback.test.ts`, 21 tes); 6/6 mutasi tertangkap; seluruh suite 72 file / 801 tes lolos; `tsc` bersih; `npm run build:widget` berhasil

---

## [1.117.0] - 2026-11-02

### Detail Versi 1.117.0

#### ✨ Widget: 👍/👎 di Bawah Jawaban Bot

- **Deskripsi:**
  - **Masalah:** pengunjung hanya bisa menilai jawaban bot lewat kartu "Apakah ini membantu?", yang hanya muncul satu kali untuk jawaban terbaru. Jawaban lain tidak bisa dinilai, jadi kolom Helpful / Not helpful di Knowledge Base jarang bertambah
  - **Perbaikan:** jawaban bot yang ditandai BE (`answer_feedback`) mendapat tombol 👍 👎 kecil, rata kiri, di bawah bubble-nya:
    - klik 👍 atau 👎: kedua tombol terkunci, jempol yang dipilih berwarna tema, dan muncul "Terima kasih atas masukannya" ("Thanks for your feedback" untuk `data-locale="en"`). Vote bersifat final
    - 👎 hanya menghitung: tidak ada pertanyaan atau tawaran agen, dan bot tidak membalas
    - setelah halaman di-refresh, bubble yang sudah dinilai tetap terkunci (vote dibaca dari server)
    - kalau gagal mengirim, tombol aktif lagi dengan teks "Gagal mengirim — ketuk untuk coba lagi"
  - **Impact:** setiap jawaban bot bisa dinilai, dan nilainya menambah Helpful / Not helpful pada artikel yang dikutip. Dashboard tidak perlu diubah
  - **Technical Notes:**
    - `fromServer()` menyalin `answer_feedback` (dari frame WS `message` dan riwayat `GET /public/widget/conversation`); vote dikirim ke `POST /public/widget/answers/{deflection_id}/vote` `{ helpful }`
    - tombol mengikuti vote yang **tersimpan di server** (`vote` di response), bukan yang diklik
    - state klien (sedang mengirim, gagal, vote dari response) disimpan per `deflection_id` di luar daftar pesan, karena resync saat WebSocket tersambung ulang membangun ulang semua pesan
    - kartu lama "Apakah ini membantu?" tidak diubah dan tetap tampil berdampingan
    - butuh BE 1.156.4; dengan BE lama tombol tidak muncul, tidak ada yang rusak

#### ✨ Widget: Tombol "Bicara dengan agen" di Balasan No-Answer

- **Deskripsi:**
  - **Masalah:** kalau bot tidak menemukan jawaban, pengunjung hanya mendapat "Maaf, kami belum memahami…" tanpa jalan ke agen, kecuali tahu menu ⋮
  - **Perbaikan:** bubble no-answer yang ditandai BE (`offer_agent: true`) mendapat tombol kecil **Bicara dengan agen** ("Talk to an agent" untuk EN). Klik → widget mengirim "Saya ingin berbicara dengan agen", BE menyerahkan chat ke tim, bot membalas konfirmasi lalu diam sampai agen mengambil chat. Setelah itu **semua** tombol tersebut hilang, termasuk di bubble no-answer yang lebih lama dan yang datang kemudian
  - **Technical Notes:**
    - tombol memakai `onHandoff()` (sama dengan tombol di layar awal), bukan `onTalkToHuman()`: fungsi itu menjawab kartu lama bila masih aktif, sehingga bot tidak ikut diam
    - flag `agentRequested` diset oleh tombol ini, tombol "Bicara dengan agen" di layar awal, dan menu ⋮; direset oleh "Mulai ulang"
    - setelah reload, BE sudah mengirim `offer_agent: false` untuk semua pesan bila pengunjung sudah minta agen, ada agen yang memegang chat, atau chat tidak open
    - tanpa endpoint baru; butuh BE 1.156.6 untuk field `offer_agent` (BE 1.156.5 sudah mengenali pesan permintaan agen)

#### ✨ Widget: Nama & Email Wajib Sebelum Mulai Chat

- **Deskripsi:**
  - **Masalah:** chat dimulai secara anonim, jadi kontak dan tiket tercatat sebagai "Website Visitor" tanpa email, dan agen tidak bisa membalas lewat email
  - **Perbaikan:** saat widget dibuka tanpa sesi chat, layar pertama adalah form **Nama** + **Email** ("Sebelum mulai, isi data Anda" / tombol **Mulai chat**). Composer, quick action, dan tombol agen baru tersedia setelah form valid:
    - nama wajib (maks. 120 karakter); email harus punya satu `@`, titik di domain, tanpa spasi (maks. 254). Pesan error tampil di bawah kolomnya
    - form belum memanggil server; nama dan email dikirim bersama pesan pertama ke `/public/widget/start`
    - kalau `/start` menolak nama/email (400), pengunjung kembali ke form dengan pesan error; pesan yang tadi diketik disimpan dan langsung dikirim setelah form diperbaiki
    - form hanya muncul sekali per sesi: pesan berikutnya dan refresh halaman (sesi masih ada) langsung ke chat
    - "Mulai ulang" mengosongkan form dan menanyakannya lagi untuk chat baru
  - **Impact:** kontak dan tiket dari widget memakai nama dan email pengunjung
  - **Technical Notes:**
    - view baru `prechat` di samping `home` / `chat`; composer dilepas dari DOM selama form tampil
    - nama/email hanya disimpan di memori widget (tidak di localStorage); setelah `/start` berhasil, sesi yang membawanya
    - sesi kedaluwarsa (401) lalu pengunjung mengirim lagi tanpa data di memori: pesan disimpan dan form muncul dulu
    - aturan form di `lib/utils/preChat.ts` (`preChatErrors`, `startIdentityError`, `landingView`), tanpa import, ikut ter-bundle ke widget
    - **urutan rilis:** BE 1.156.6 menolak `/start` tanpa nama/email, jadi widget ini harus sudah ter-deploy **sebelum atau bersamaan** dengan BE 1.156.6 di setiap environment. Widget ini aman dengan BE lama, karena `visitor_name` / `visitor_email` sudah diterima sejak dulu (opsional)
    - string baru: `answerHelpfulAria`, `answerNotHelpfulAria`, `answerThanks`, `noAnswerTalkToAgent`, `preChatTitle`, `preChatName`, `preChatEmail`, `preChatSubmit`, `preChatNameError`, `preChatEmailError` (ID dan EN, bisa di-override lewat `config.strings`)

#### 🧪 Testing

- **Deskripsi:**
  - **28 Test Baru:**
    - `lib/utils/answerFeedback.test.ts` (17): membaca `answer_feedback`; status tombol 👍/👎 (aktif, terkunci saat mengirim, terkunci dengan vote server atau vote dari response, aktif lagi setelah gagal, error lama hilang saat server punya vote); vote kedua dan klik ganda ditolak; vote dari response dipakai; tombol agen hanya untuk `offer_agent === true` dan hilang setelah minta agen
    - `lib/utils/preChat.test.ts` (11): validasi email (format, spasi, panjang); error nama/email terpisah dan batas 120 karakter; pesan 400 `/start` dipetakan ke kolom, error lain tidak; layar pertama form → home/chat → chat bila ada sesi
  - **Mutation check:** 17/17 mutasi tertangkap
  - **Smoke test bundle** (`public/widget.js` di jsdom, fetch dan WebSocket palsu, 17 cek): form tampil pertama dan composer belum ada; error kosong / email salah; form valid membuka home tanpa request; `/start` membawa nama + email; 400 email kembali ke form dan pesan dikirim ulang dengan email baru; tombol agen hanya di bubble no-answer, mengirim pesan handoff, lalu hilang termasuk untuk bubble berikutnya; "Mulai ulang" mengosongkan form dan chat baru membawa data baru
  - **Total:** 72 file test, 797 test lolos; `tsc` bersih; `npm run build:widget` OK

---

## [1.116.7] - 2026-11-02

### Detail Versi 1.116.7

#### 🐛 Menu Settings Terpotong (CSAT Surveys dkk. Tidak Terlihat)

- **Deskripsi:**
  - **Masalah:** sub-menu kelompok di sidebar Settings dibatasi tinggi tetap 384px (`max-h-96`) dan sisanya dipotong tanpa scroll. Batas itu hanya muat ±10 item, sedangkan kelompok **Support** punya 14 dan **Sales** ±14. Akibatnya admin hanya melihat Support sampai "Automation"; **CSAT Surveys, QA Scorecards, Canned Replies, dan Agents** tidak terlihat walau izinnya ada dan halamannya bisa dibuka lewat URL. Item terbawah Sales juga terpotong
  - **Perbaikan:** tinggi sub-menu sekarang mengikuti isinya, berapa pun jumlah itemnya; animasi buka/tutup tetap ada
  - **Technical Notes:**
    - `components/settings/SettingsGroup.tsx`: `max-h-96`/`max-h-0` diganti grid `grid-rows-[1fr]`/`grid-rows-[0fr]` dengan pembungkus `min-h-0 overflow-hidden`
    - `components/layout/Sidebar.tsx` (sidebar utama) punya pola yang sama; kelompoknya maksimal 7 item jadi belum terpotong, tapi ikut diperbaiki agar tidak terulang saat menu bertambah
    - tidak perlu perubahan BE

---

## [1.116.6] - 2026-11-02

### Detail Versi 1.116.6

#### ✨ Knowledge Base: Halaman Isi Placeholder

- **Deskripsi:**
  - **Masalah:** isian `{{…}}` yang tertinggal di artikel (dari paket Setup Cepat) hanya bisa diisi lewat Bot Playground › Content Gaps atau panel di Checklist Aktivasi. Dari halaman Knowledge Base sendiri tidak ada jalan ke sana
  - **Perbaikan:** kotak peringatan kuning di bawah kotak "Terbitkan semua draft": "N artikel masih berisi isian kosong… dan belum bisa diterbitkan", dengan tombol **Lengkapi isian (N)**. N = jumlah artikel yang masih berisi `{{…}}`; kotak hilang kalau sudah tidak ada. Tombol membuka halaman `/knowledge-base/placeholders` (tombol back ke Knowledge Base, seperti halaman Categories) dengan dua tampilan:
    - **By placeholder:** form yang sama dengan Content Gaps; satu nilai diterapkan ke semua artikel yang memakai tanda itu
    - **By article:** daftar artikel yang masih berisi `{{…}}`, status, tanda yang tersisa, dan link Edit
  - **Technical Notes:**
    - memakai ulang `KbPlaceholderFillForm` dan `GET /bot-playground/content-gaps`; tidak perlu perubahan BE
    - tampil untuk user dengan izin `omnichannel:setup` (membaca Content Gaps) dan `knowledge:publish` (menyimpan isian). Tanpa izin itu tombol tidak tampil, dan halamannya menampilkan keterangan izin

#### ✨ Knowledge Base: Tag "Ready to publish" di Daftar Artikel

- **Deskripsi:**
  - **Masalah:** dari daftar artikel tidak terlihat draft mana yang sudah bisa diterbitkan dan mana yang masih berisi `{{…}}`. Admin baru tahu saat menekan Terbitkan dan muncul modal penolakan
  - **Perbaikan:** di kolom Status, di samping badge status:
    - draft tanpa `{{…}}`: tag hijau **Ready to publish**
    - artikel yang masih berisi `{{…}}`: tag kuning **N placeholders left**
  - **Technical Notes:**
    - dihitung dari Content Gaps (`articlesFromGaps`, `publishReadiness` di `lib/utils/kbPlaceholders.ts`), karena daftar artikel tidak memuat isi artikel. Setelah isian diterapkan, tag ikut diperbarui
    - Content Gaps memeriksa body; BE saat publish juga memeriksa judul dan excerpt. Tanda yang hanya ada di judul atau excerpt tidak terlihat di tag, tapi tetap ditolak saat publish dan memunculkan modal yang sudah ada
    - tag tidak tampil tanpa izin `omnichannel:setup`

#### 💄 Modal "Artikel belum bisa diterbitkan" di Halaman Edit Artikel

- **Deskripsi:**
  - **Masalah:** saat Publish ditolak di halaman edit artikel, modal menampilkan tombol **Edit** yang mengarah ke halaman yang sedang dibuka
  - **Perbaikan:** di halaman edit, tombol Edit tidak ditampilkan dan petunjuknya menjadi "Ganti tandanya di Body dengan isi sebenarnya, Save, lalu Publish lagi". Di daftar artikel, modal tetap dengan tombol Edit
  - **Technical Notes:**
    - prop `inEditor` di `UnfilledPlaceholdersDialog`

#### 🎨 Import History: Progress dalam Persen, Tanpa Menu "Baris"

- **Deskripsi:**
  - **Masalah:** arahan boss di rapat 29 Okt untuk Import History (Email Marketing › Subscribers): *"kalau masih diolah saya cuma perlu tahu ini sudah berapa persen"* dan *"enggak perlu… rows per page, jadi jangan ada"*. Kolom Progress hanya berisi "Processed: 400 / 1000", dan footer masih punya menu **Baris: 25 ▾**
  - **Perbaikan:**
    - kolom Progress berisi bar kecil + persen + jumlah baris (`████░░░░ 40%  400 / 1000`). Bar hijau saat 100%. Persen naik sendiri setiap auto-refresh. Job tanpa baris menampilkan "—"
    - menu **Baris** tidak ada lagi di Import History; ukuran muatan tetap 25
  - **Technical Notes:**
    - `importProgressPercent` di `components/email-marketing/subscribers/modals/importProgress.ts`: dibulatkan ke bawah (100% hanya jika semua baris selesai) dan dibatasi 0-100
    - SuperTable: footer infinite scroll tidak menampilkan menu Baris bila `features.pageSizeOptions` hanya berisi satu ukuran. Saat ini hanya Import History yang begitu, jadi tabel lain tidak berubah

#### 🧪 Testing

- **Deskripsi:**
  - **10 Test Baru:**
    - `lib/utils/kbPlaceholders.test.ts` (+6): daftar per artikel dari Content Gaps; tanda ganda dihitung sekali; data kosong; draft bersih "ready"; jumlah tanda per artikel (1 dan 2); tanpa tag untuk artikel Published yang bersih, Archived, atau saat Content Gaps belum termuat
    - `components/email-marketing/subscribers/modals/importProgress.test.ts` (4): persen dari processed/total; dibulatkan ke bawah; dibatasi 0-100; tanpa baris atau angka kosong menjadi "—"
  - **Mutation check:** 5/5 mutasi tertangkap (helper KB)
  - **Total:** 70 file test, 769 test lolos; `tsc` bersih

---

## [1.116.5] - 2026-10-30

### Detail Versi 1.116.5

FE disiapkan lebih dulu untuk pekerjaan BE yang sedang berjalan (BE-9, BE-10, BE-6, BE-7), supaya bisa langsung dites begitu BE naik ke DEV. Selama BE belum mengirim datanya, tampilan tetap sama seperti sebelumnya.

#### ✨ Setup Cepat: Data untuk Artikel Knowledge Base Ditanyakan Sejak Awal

- **Deskripsi:**
  - **Masalah:** form **Isi data perusahaan** hanya menanyakan data milik blueprint. Data yang dipakai paket artikel Knowledge Base (alamat, link Google Maps, daftar cabang, dan seterusnya, ±80 untuk paket marketing) tidak pernah ditanyakan, sehingga tertinggal sebagai `{{…}}` di artikel
  - **Perbaikan:** bila modul Knowledge Base dicentang dan BE mengirim daftar data paket KB, langkah **Isi data & modul** menampilkan bagian lipat **"Data untuk artikel Knowledge Base (opsional)"** dengan hitungan "X dari N terisi". Nilainya ikut terkirim bersama data perusahaan saat pratinjau dan pemasangan
  - Data yang sudah ditanyakan blueprint (misalnya nama toko) tidak ditanyakan dua kali
  - **Impact:** artikel KB dari Setup Cepat bisa langsung terisi lengkap, tanpa harus melengkapinya setelah install
  - **Technical Notes:**
    - membaca `kb_variables` (`{key, label, example}[]`) dari detail blueprint (`GET /industry-blueprints/{id}`), yang diminta di BE-9 langkah 2(a); tanpa field itu, bagian ini tidak tampil
    - `extraKbVariables` dan `filledCount` di `components/admin/blueprints/kbVariables.ts`; tampilan di `components/admin/blueprints/KbVariablesSection.tsx`

#### 🛡️ Penolakan Terbit dari Server Memakai Modal Isian Kosong

- **Deskripsi:**
  - **Masalah:** tombol **Terbitkan semua draft** di Knowledge Base belum diperiksa FE, karena FE tidak memuat isi semua draft. Artikel ber-`{{…}}` masih bisa terbit lewat tombol ini
  - **Perbaikan:** bila server menolak menerbitkan karena masih ada isian kosong (BE-10), daftar artikel dan halaman edit menampilkan modal **"Artikel belum bisa diterbitkan"** yang sama (daftar artikel, tanda yang tersisa, link Edit), bukan pesan error biasa
  - **Technical Notes:**
    - `placeholderRejection` di `lib/utils/kbPlaceholders.ts` membaca respons **422 `VALIDATION_ERROR`** yang dikirim BE 1.156.0: satu artikel `error.details = { article_id, title, placeholders }`, massal (`bulk-status` / `bulk-publish`) `error.details = { articles: [ … ] }`. Bentuk kontrak awal (`id`, `reason: "unfilled_placeholders"`) tetap diterima. Error lain, termasuk 422 validasi biasa (details berupa list), tetap tampil seperti sebelumnya
    - celah "Terbitkan semua draft" baru tertutup setelah BE-10 aktif

#### ✨ Link di Pesan Web Widget Bisa Diklik

- **Deskripsi:**
  - **Masalah:** widget menampilkan pesan sebagai teks biasa, sehingga link artikel dari answer bot (BE-6) dan link yang dikirim agent tampil sebagai teks panjang yang tidak bisa diklik
  - **Perbaikan:** alamat `http://` dan `https://` di pesan widget menjadi link yang terbuka di tab baru. Tanda baca di akhir kalimat tidak ikut menjadi bagian link
  - **Keamanan:** hanya `http`/`https` yang menjadi link (`javascript:`, `data:` dan sejenisnya tetap teks), dan pesan tidak pernah dibaca sebagai HTML (`<b>tes</b>` tetap tampil apa adanya)
  - **Technical Notes:**
    - `splitLinks` di `lib/utils/linkify.ts` (tanpa import, ikut dibundel ke `public/widget.js`); `appendMessageText` di `widget/src/widget.ts` membangun node teks dan `<a rel="noopener noreferrer nofollow">`
    - memakai loop `RegExp.exec` (bukan `matchAll`) karena bundel widget menargetkan ES2018

#### ✨ Bot Playground: Alasan AI Tidak Menjawab

- **Deskripsi:**
  - **Masalah:** saat AI tidak menulis jawaban, Playground hanya memberi peringatan umum, sehingga admin tidak tahu apakah AI mati, belum terhubung, menolak, gagal, atau ditahan aturan artikel
  - **Perbaikan:** di bawah jawaban pada tab **Tester** muncul satu kalimat alasan dan langkah yang perlu diambil, sesuai `fallback_reason` dari BE (BE-7). Alasan yang belum dikenal FE tetap ditampilkan dengan kodenya
  - **Technical Notes:**
    - `fallbackReasonHint` di `components/omnichannel/answerBotHints.ts`; tidak tampil bila AI menjawab, bila BE belum mengirim field ini, atau bila petunjuk "AI answer is off" dari 1.116.3 sudah menjelaskannya

#### 💄 Panel Isian: Tanda Milik Kolom Disorot di Potongan Artikel

- **Deskripsi:**
  - **Masalah:** potongan artikel di bawah tiap kolom panel isian (Checklist Aktivasi dan Content Gaps) sering memuat tanda lain yang bersebelahan. Contoh: kolom `JAM_MINGGU` menampilkan "Sabtu: {{JAM_SABTU}} - Minggu: {{JAM_MINGGU}}", sehingga terlihat seperti kolom itu mengisi `JAM_SABTU`
  - **Perbaikan:** tanda milik kolom itu sendiri dicetak tebal biru; tanda lain tetap teks abu-abu biasa
  - **Technical Notes:**
    - `splitOwnPlaceholder` di `lib/utils/kbPlaceholders.ts`, dipakai `KbPlaceholderFillForm`; kunci dicocokkan tanpa peduli huruf besar/kecil dan spasi di dalam kurung, sama seperti `fill-placeholders`

#### 🔧 Dev Proxy: Batas Tunggu Request Dinaikkan ke 120 Detik

- **Deskripsi:**
  - **Masalah:** saat dites lokal, **Apply values** di panel isian Setup Cepat membalas "Internal Server Error", padahal nilainya tersimpan. Proxy `/api/proxy` (rewrite Next.js, aktif bila `BACKEND_URL` diisi) memutus request setelah 30 detik (`socket hang up`), sementara API masih bekerja
  - **Perbaikan:** batas tunggu proxy dinaikkan menjadi 120 detik
  - **Technical Notes:**
    - `experimental.proxyTimeout: 120_000` di `next.config.mjs`; hanya berlaku saat rewrite `/api/proxy` aktif (`BACKEND_URL` diisi)
    - penyebab utamanya API yang lambat (> 30 detik untuk beberapa artikel). Dicatat untuk BE sebagai BE-13; error 500 install blueprint (BE-12) kemungkinan penyebabnya sama

#### 🧪 Testing

- **Deskripsi:**
  - **28 Test Baru:**
    - `components/admin/blueprints/kbVariables.test.ts` (6): tanpa `kb_variables` tidak ada bagian tambahan; data yang sudah ditanyakan blueprint dibuang, urutan tetap; kunci ganda ditanyakan sekali; kunci dibandingkan persis (huruf besar/kecil); entri tanpa kunci dilewati; hitungan terisi mengabaikan spasi
    - `lib/utils/kbPlaceholders.test.ts` (+9): tanda milik kolom disorot, tanda tetangga tidak; semua kemunculan, huruf besar/kecil dan spasi; kunci yang merupakan awalan kunci lain tidak ikut; tanda yang terpotong tidak disorot; penolakan server dibaca menjadi daftar artikel; bentuk 422 massal BE (`article_id`) terbaca; bentuk 422 satu artikel terbaca; error lain (termasuk 422 validasi biasa) diabaikan; entri tanpa id atau tanpa tanda dibuang
    - `lib/utils/linkify.test.ts` (8): teks tanpa link; link di antara teks dengan baris baru; tanda baca dan kurung penutup di luar link; kurung milik URL tetap; beberapa link dengan query; skema selain http(s) tetap teks; HTML tetap teks; "https://" saja bukan link
    - `components/omnichannel/answerBotHints.test.ts` (+5): setiap alasan punya kalimat sendiri; tidak tampil bila AI menjawab atau BE belum mengirim alasan; tidak dobel dengan petunjuk AI mati; AI mati di jawaban lain tetap dijelaskan; alasan baru tampil dengan kodenya
  - **Mutation check:** 13/13 mutasi tertangkap
  - **Total:** 69 file test, 759 test lolos; `tsc` bersih

---

## [1.116.4] - 2026-10-29

### Detail Versi 1.116.4

#### 🐛 Setup Cepat: Isian Artikel Knowledge Base yang Tertinggal Kosong

- **Deskripsi:**
  - **Masalah:** blueprint di **Settings › Setup Cepat** hanya menanyakan data milik blueprint itu sendiri (nama toko, jam operasional, WhatsApp dan email CS, dan seterusnya). Padahal 8 blueprint (E-commerce, Hospitality & Travel, Kesehatan & Klinik, Otomotif & Bengkel, Pendidikan & Kursus, Properti, SaaS & Software, Manufaktur) juga memasang paket Knowledge Base marketing yang punya 65–84 isian sendiri, misalnya `{{ALAMAT_PUSAT}}`, `{{URL_MAPS}}` dan `{{DAFTAR_CABANG}}`. Isian itu tidak pernah ditanyakan, sehingga artikelnya tertinggal dengan tanda `{{…}}` mentah, dan answer bot bisa membacakannya ke pengunjung (contoh: "Cabang utama kami di {{ALAMAT_PUSAT}}")
  - **Perbaikan:** tab **Checklist Aktivasi** di Setup Cepat (yang otomatis terbuka setelah install) kini menampilkan panel **"Isian artikel Knowledge Base (N tanda kosong)"** selama masih ada tanda yang belum diisi:
    - daftar semua tanda yang masih kosong, lengkap dengan label, contoh isian, potongan kalimat dan artikel yang memakainya;
    - nilai yang diisi langsung diterapkan ke semua artikel yang memakainya, dan panel hilang begitu semua tanda terisi;
    - pengingat bahwa artikel dari blueprint dipasang sebagai **Draft** dan perlu diterbitkan di Knowledge Base agar dibaca answer bot
  - **Impact:** admin bisa melengkapi data artikel tepat setelah Setup Cepat, tanpa harus menemukan sendiri tab Content Gaps di Bot Playground
  - **Technical Notes:**
    - form isian dipindahkan ke komponen bersama `components/knowledge/KbPlaceholderFillForm.tsx`, dipakai tab **Content Gaps** di Bot Playground (tampilan tidak berubah) dan tab Checklist Aktivasi Setup Cepat
    - memakai endpoint yang sudah ada: `GET /bot-playground/content-gaps` dan `POST /knowledge/articles/fill-placeholders`
    - panel hanya tampil bila masih ada tanda kosong dan user punya izin `omnichannel:setup` serta izin menulis artikel (`offersKbFill` di `components/admin/blueprints/kbFillOffer.ts`); tanpa izin, daftar tanda tidak diminta ke API
    - setelah install, cache Knowledge Base dan Content Gaps ikut diperbarui
    - perbaikan menyeluruh ada di BE: menanyakan isian paket KB di langkah data perusahaan dan melaporkan isian yang kosong di hasil install

#### 🐛 Setup Cepat: Knowledge Base yang Terhapus Tidak Bisa Dipasang Ulang

- **Deskripsi:**
  - **Masalah:** di langkah **Pratinjau**, tombol **"Pasang 0 item"** nonaktif bila semua modul lain sudah terpasang, walaupun Knowledge Base (misalnya setelah kategorinya dihapus) masih perlu dipasang ulang
  - **Root Cause:** pratinjau BE tidak menjalankan installer Knowledge Base, sehingga modul ini selalu dihitung 0 item. FE menonaktifkan tombol bila total item 0
  - **Perbaikan:** tombol tetap aktif bila modul Knowledge Base dipilih, dengan label **"Pasang Knowledge Base"** bila tidak ada item lain yang baru. Aman, karena install Knowledge Base melewati artikel yang sudah ada
  - **Technical Notes:** `previewCanInstall` dan `installButtonLabel` di `components/admin/blueprints/previewInstall.ts`

#### 🛡️ Artikel Berisi Isian Kosong Tidak Bisa Diterbitkan

- **Deskripsi:**
  - **Masalah:** artikel yang masih berisi tanda `{{…}}` bisa diterbitkan, lalu answer bot membacakannya apa adanya ke pengunjung
  - **Perbaikan:**
    - **Knowledge Base › Terbitkan (N):** isi artikel yang dicentang diperiksa dulu. Bila ada yang masih berisi `{{…}}`, **tidak ada satu pun yang diterbitkan**, dan muncul modal **"Artikel belum bisa diterbitkan"** berisi daftar artikel, tanda yang tersisa, dan tautan **Edit** ke masing-masing;
    - **Halaman edit artikel › Publish:** versi yang tersimpan diperiksa dengan cara yang sama, karena versi itulah yang diterbitkan;
    - tanda huruf besar (`{{ALAMAT_PUSAT}}`) dan huruf kecil (`{{company_name}}`) sama-sama dihitung
  - **Technical Notes:**
    - `unfilledPlaceholders` dan `articlesWithPlaceholders` di `lib/utils/kbPlaceholders.ts`; modal `components/knowledge/UnfilledPlaceholdersDialog.tsx`
    - daftar artikel tidak membawa isi, jadi artikel yang dicentang dimuat dulu lewat `useLoadKbArticles` (`lib/hooks/useKnowledge.ts`, selalu data terbaru, 6 artikel sekaligus)
    - ini pengaman di FE; BE diminta menambahkan penolakan yang sama di API

#### ✨ "Lewati Dulu" untuk Isian Artikel Knowledge Base

- **Deskripsi:**
  - Panel isian di **Checklist Aktivasi** kini punya tombol **Lewati dulu**. Panel disembunyikan sampai daftar tanda kosong berubah (misalnya setelah memasang blueprint lain); pilihan ini disimpan di browser
  - Tombol hanya aktif bila **semua** artikel yang masih berisi tanda kosong berstatus **Draft**, karena artikel itu tidak dibaca answer bot dan tidak bisa diterbitkan sebelum diisi. Bila ada yang sudah terbit, tombol nonaktif dengan keterangan *"Tidak bisa dilewati: ada artikel yang sudah terbit dengan isian kosong"*
  - **Catatan:** saat ini BE baru melaporkan tanda dari artikel Published, jadi tombol ini selalu nonaktif sampai BE juga melaporkan artikel Draft beserta statusnya
  - **Technical Notes:** `canSkipKbFill` dan `kbGapSignature` di `components/admin/blueprints/kbFillOffer.ts`; artikel tanpa status dianggap sudah terbit

#### 🧪 Testing

- **Deskripsi:**
  - **23 Test Baru:**
    - `lib/utils/kbPlaceholders.test.ts` (8): nilai isian dikirim setelah di-trim dan isian kosong tidak dikirim; tanda huruf besar dan kecil ditemukan sekali dan berurutan, artikel bersih/kosong tidak punya tanda, kurung yang bukan tanda tidak dihitung, hanya artikel bertanda yang diblokir;
    - `components/admin/blueprints/kbFillOffer.test.ts` (9): panel tampil bila masih ada tanda kosong dan izinnya lengkap; "Lewati dulu" aktif hanya bila semua artikel bertanda masih Draft (nonaktif bila ada yang terbit, statusnya tidak diketahui, atau daftarnya kosong); tanda yang sama dengan urutan berbeda dianggap sama, tanda baru mengubahnya;
    - `components/admin/blueprints/previewInstall.test.ts` (6): tombol aktif bila ada item baru atau modul Knowledge Base dipilih, nonaktif bila keduanya tidak ada; label menghitung item, menyebut Knowledge Base, atau tetap "Pasang 0 item"
  - **Total:** 67 file test, 731 test lolos

---

## [1.116.3] - 2026-10-29

### Detail Versi 1.116.3

#### 🎨 Peringatan Saat Answer Bot Berjalan Tanpa AI

- **Deskripsi:**
  - **Masalah:** answer bot Web Widget yang aktif tanpa AI hanya mengirim daftar judul artikel (dengan pembuka bahasa Inggris "Here are some articles that might help:"), bukan jawaban. Pilihan **"Use AI to compose an answer"** mati secara bawaan, dan halaman pengaturan tidak memberi tahu akibatnya, sehingga bot terlihat seperti rusak. Hal yang sama membingungkan saat tes di Bot Playground dengan pilihan "AI answer: Follow config"
  - **Perbaikan:**
    - **Settings › Web Widget › AI Answer Bot:** kotak peringatan kuning muncul saat answer bot aktif tetapi AI mati: pengunjung hanya mendapat daftar judul artikel;
    - penjelasan pilihan "Use AI to compose an answer" kini menyebut bahwa tanpa AI bot hanya mengirim daftar judul artikel;
    - **Bot Playground › Tester:** bila hasil tes berupa daftar artikel karena AI mati untuk tes itu, muncul petunjuk untuk mengubah "AI answer" ke On;
    - contoh isian **Intro Text** dan **No-Answer Text** kini berbahasa Indonesia, sama seperti Greeting dan Closing Reply. Keterangan Intro Text diperbaiki: teks ini tampil di atas daftar artikel saat AI tidak menulis jawaban, bukan sebelum setiap jawaban otomatis
  - **Impact:** admin langsung tahu kenapa bot hanya mengirim daftar judul dan cara memperbaikinya, tanpa harus menelusuri sendiri
  - **Technical Notes:** `isTitleListOnly` dan `isAiOffArticleList` di `components/omnichannel/answerBotHints.ts`, dipakai `WebWidgetConfigPanel.tsx` dan `BotPlaygroundPanel.tsx`. Pembuka bawaan daftar artikel masih berbahasa Inggris dari BE; perbaikannya di BE

#### 🔍 Redirect www.smartsales.id ke Apex di Aplikasi

- **Deskripsi:**
  - **Masalah:** pengalihan www.smartsales.id → smartsales.id hanya diatur di pengaturan domain Vercel, sementara deploy prod meng-alias ulang www ke setiap deployment. Awal Oktober 2026 www sempat menyajikan halaman dengan status 200, sehingga Google mengindeks salinan www artikel blog (`sla-follow-up-leads` ganda, `mql-vs-sql` hanya versi www)
  - **Perbaikan:** redirect permanen (308) berbasis host di `next.config.mjs`: semua path di www.smartsales.id dialihkan ke path yang sama di smartsales.id, query string ikut
  - **Impact:** www tidak bisa lagi menjadi salinan kedua situs, apa pun pengaturan domain Vercel-nya; Google mengonsolidasikan indeks ke apex
  - **Technical Notes:** aturan `has: [{ type: 'host', value: 'www.smartsales.id' }]` di `redirects()`; apex, staging, dan dev tidak terpengaruh (diuji dengan matcher rute Next 14.2.5)

#### 🧪 Testing

- **Deskripsi:**
  - **5 Test Baru:** `components/omnichannel/answerBotHints.test.ts`: peringatan pengaturan hanya saat answer bot aktif dan AI mati; petunjuk Playground hanya untuk daftar artikel dari tes dengan AI mati, bukan saat AI menolak menjawab atau untuk jenis balasan lain
  - **Total:** 64 file test, 708 test lolos

---

## [1.116.2] - 2026-10-29

### Detail Versi 1.116.2

#### 🐛 Save Pengaturan Web Widget Mematikan Shadow Mode

- **Deskripsi:**
  - **Masalah:** Di **Settings › Web Widget**, setiap klik **Save Settings** diam-diam mematikan **Shadow mode** (Bot Playground › Shadow review) dan izin aplikasi mobile (`allow_native_apps`, belum ada tombolnya di FE). Admin yang menyalakan Shadow mode lalu mengubah, misalnya, judul widget akan kehilangan Shadow mode tanpa pemberitahuan
  - **Root Cause:** formulir pengaturan hanya mengirim field yang ada di formulir. Endpoint `PUT /accounts/{id}/web-widget-config` mengganti seluruh config, sehingga field yang tidak dikirim kembali ke nilai default BE (`false`). Field ini ada di BE DEV dan PROD, jadi bug ini juga terjadi di production
  - **Perbaikan:** setiap penyimpanan config widget kini berangkat dari config yang tersimpan, lalu hanya field yang diubah yang ditimpa. Berlaku untuk Save Settings, tombol Shadow mode dan "apply config" di Bot Playground
  - **Impact:** Shadow mode dan izin aplikasi mobile tetap seperti yang diatur, apa pun yang disimpan dari halaman ini
  - **Technical Notes:**
    - helper `widgetConfigPayload(stored, changes)` di `lib/utils/webWidgetConfig.ts`, dipakai `WebWidgetConfigPanel.tsx` dan `BotPlaygroundPanel.tsx` (menggantikan dua salinan `{ id, account_id, ...rest }`)
    - tipe `WebWidgetConfig` ditambah `allow_native_apps`
    - BE akan menambah pengaman serupa di sisinya (PUT hanya mengubah field yang dikirim)

#### 🐛 Snippet Embed Web Widget Tidak Jalan di Website Klien

- **Deskripsi:**
  - **Masalah:** snippet di **Settings › Web Widget › Connection & Embed** berisi `data-api-url="/api/proxy"`, yaitu alamat relatif. Di website klien (WordPress, Shopify, HTML biasa) alamat itu mengarah ke domain klien sendiri, sehingga config widget gagal dimuat dan bubble chat tidak pernah muncul. Snippet juga tidak memuat `data-ws-url`, sehingga balasan agent tidak bisa masuk secara realtime. Widget di website SmartSales sendiri tidak terkena karena memakai alamat dari domain yang sama
  - **Perbaikan:**
    - snippet kini berisi alamat API lengkap, misalnya `data-api-url="https://prod-supersales.smartcore.id/api/v1"`, ditambah `data-ws-url="wss://prod-supersales.smartcore.id/api/v1"`;
    - alamat diturunkan dari `NEXT_PUBLIC_WS_URL` (`wss://` → `https://`), yang sudah terisi di dev, staging dan prod. Nilai env tidak diubah, fitur lain yang memakainya (chat, notifikasi, inbox realtime, widget website marketing) tidak terpengaruh;
    - bila environment tidak punya alamat absolut, halaman menampilkan peringatan dan snippet tidak dibuat, bukan snippet yang tidak akan jalan
  - **Kenapa tidak lewat proxy FE:** proxy `/api/proxy` tidak meneruskan header `Origin`/`Referer`, sehingga BE menolak widget yang mengisi Allowed Domains
  - **Impact:** klien yang memasang snippet di website mereka mendapatkan bubble chat yang tersambung dan balasan agent yang masuk tanpa refresh. Klien yang sudah terlanjur memasang snippet lama perlu menyalin snippet yang baru
  - **Technical Notes:**
    - helper `widgetEmbedUrls` di `lib/utils/widgetEmbed.ts`, dipakai `components/omnichannel/WebWidgetEmbedGuide.tsx`
    - CORS endpoint publik widget di BE dev dan prod sudah dicek menerima domain luar

#### 🧪 Testing

- **Deskripsi:**
  - **10 Test Baru:**
    - `lib/utils/webWidgetConfig.test.ts` (4): field yang tidak ada di formulir (Shadow mode, aplikasi mobile) tetap terkirim, nilai yang diubah menang atas nilai tersimpan, `id`/`account_id` tidak ikut dikirim, tanpa config tersimpan hanya perubahan yang dikirim;
    - `lib/utils/widgetEmbed.test.ts` (6): deploy kita (`/api/proxy` + `wss://`) menjadi https/wss, `ws://` lokal menjadi `http://`, API absolut dipakai apa adanya, WS mengikuti API bila kosong, garis miring dan spasi di akhir dibuang, tanpa alamat absolut tidak ada snippet
  - **Total:** 63 file test, 703 test lolos

---

## [1.116.1] - 2026-10-29

### Detail Versi 1.116.1

#### 🎨 Import History Kembali ke Infinite Scroll

- **Deskripsi:**
  - **Infinite Scroll:** Modal Import History (halaman Subscribers dan detail Mailing List) kembali memakai infinite scroll seperti sebelum versi 1.107.3, menggantikan nomor halaman. Data dimuat 25 baris per potongan (bisa diganti 50 atau 100 lewat menu Baris). Potongan berikutnya dimuat saat tabel di-scroll ke bawah atau lewat tombol "Muat lebih banyak"
  - **Auto-refresh Kembali ke Atas:** setiap kali auto-refresh berjalan, tabel dimuat ulang dari potongan pertama:
    - bila user masih di potongan pertama, angka progress dan status job langsung berubah tanpa loading;
    - bila user sudah scroll ke bawah, tabel kembali ke atas, menampilkan skeleton sebentar, lalu data terbaru;
    - tombol **Refresh** dan aksi job (Stop, Continue, Rollback, Replay) bekerja dengan cara yang sama
  - **Info Jumlah Data:** footer tabel menampilkan jumlah data yang sedang tampil dan totalnya, misalnya "Menampilkan 25 dari 120 impor". Bila semua sudah dimuat: "120 impor" dan "Semua impor sudah dimuat"
  - **Auto-refresh Off:** pilihan "Off (Manual)" tetap ada bagi user yang tidak ingin tabel kembali ke atas saat sedang membaca
  - **Alasan:** permintaan pimpinan: tetap infinite scroll seperti sebelumnya, tetapi saat auto-refresh berjalan kembali ke halaman 1, dengan info jumlah data yang tampil dan totalnya
  - **Root Cause (kenapa versi 1.107.3 memakai nomor halaman):** infinite scroll SuperTable hanya mengganti satu potongan data jika jumlah barisnya atau id baris pertama/terakhirnya berubah, dan auto-refresh hanya memuat ulang potongan terakhir. Progress job yang sama tidak pernah tampil. Kini setiap refresh memulai ulang daftar dari potongan pertama, sehingga tidak ada potongan lama yang tertinggal
  - **Impact:** User tetap bisa scroll riwayat import tanpa nomor halaman, sementara progress import terbaru selalu terlihat di atas
  - **Technical Notes:**
    - `reload()` baru di `lib/hooks/useListRefresh.ts` (modul yang sama dengan tabel WA Marketing): refetch potongan 1 lalu `restartKey`; skeleton hanya muncul bila tabel harus kembali dari potongan berikutnya
    - `lib/hooks/usePolling.ts` menggantikan `refetchInterval` TanStack: tick dilewati selama tick sebelumnya belum selesai dan selama tab browser tidak aktif
    - `useBulkJobs` tanpa `refetchInterval`, dengan key bersama `bulkJobsKey`. `useActionBulkJob` hanya menandai daftar basi (`markListsStale`) dan modal yang memuat ulang, sehingga 1 request per aksi
    - saat modal ditutup, polling tetap berjalan (seperti sebelumnya) pada potongan pertama, sehingga daftar subscriber tetap diperbarui saat job selesai
    - total di footer tidak lagi berkedip "0" saat potongan berikutnya dimuat (`rowCount` dibiarkan kosong selama loading)
    - modal dan tabel memakai ukuran potongan awal yang sama (`BATCH_SIZE` 25, lewat `initialState`), dan saat modal ditutup ukuran potongan serta search kembali ke awal, sehingga membuka modal hanya mengirim 1 request daftar

#### 🧪 Testing

- **Deskripsi:**
  - **9 Test Baru:**
    - `lib/hooks/useListRefresh.test.ts` (+3): reload di potongan 1 tanpa loading (refetch lalu restart), reload dari potongan berikutnya (restart dulu, loading sampai potongan 1 tiba, 1 request), loading kembali mati saat refetch gagal;
    - `lib/hooks/usePolling.test.ts` (5): tick per interval sampai dihentikan, Off tidak pernah tick, tick tidak menumpuk saat request lambat, berhenti selama tab tersembunyi, tick gagal tidak menghentikan polling;
    - `components/ui/super-table/hooks/useLazyRows.test.ts` (+1): restart per polling menampilkan progress baru tanpa loading, dan restart dari potongan berikutnya tidak menyimpan baris lama selama loading lalu hanya menampilkan potongan 1 terbaru (menggantikan test mode halaman)
  - **Total:** 61 file test, 693 test lolos

---

## [1.116.0] - 2026-10-28

### Detail Versi 1.116.0

#### ✨ Filter dan Sorting di Template Broadcast

- **Deskripsi:**
  - **Filter Baru:** tabel Template Broadcast kini punya filter **Approval Status** (Not submitted, Received, Pending, Approved, Rejected, Paused, Disabled) dan **Language** (English, Indonesian)
  - **Sorting lewat API:** kolom Campaign Name, Language, Approval Status dan Updated diurutkan oleh BE untuk seluruh template, bukan hanya baris yang sudah tampil. Content Type tidak bisa diurutkan karena API tidak mendukungnya
  - **Kolom Updated:** kini menampilkan waktu template terakhir diubah (`updated_at`); sebelumnya menampilkan waktu dibuat
  - **Impact:** User bisa langsung menemukan, misalnya, template yang masih Pending atau yang berbahasa Indonesia, dan urutannya benar di semua halaman
  - **Technical Notes:**
    - `GET /broadcast-templates` dengan `status`, `language`, `sort_by` (friendly_name, language, whatsapp_approval_status, created_at, updated_at) dan `sort_order`; param hanya dikirim bila dipilih
    - filter memakai `filters` SuperTable dan diteruskan sebagai satu objek params (`BroadcastTemplatesParams`); query dibangun `broadcastTemplatesQuery` di `lib/hooks/useBroadcastTemplates.ts`
    - daftar bahasa `TEMPLATE_LANGUAGES` dipakai bersama form buat template dan filter
    - sorting sudah ada di BE DEV dan PROD; filter Approval Status dan Language baru ada di BE DEV (1.154.1), di PROD (1.144.3) filter ini belum berefek

#### ✨ Search dan Sorting di Group Broadcasting

- **Deskripsi:**
  - **Search:** tabel Group Broadcasting kini punya kotak search nama grup
  - **Sorting lewat API:** kolom Name, Recipients dan Created bisa diurutkan untuk seluruh grup
  - **Impact:** Grup mudah dicari dan diurutkan, misalnya dari yang anggotanya paling banyak
  - **Technical Notes:**
    - `GET /broadcast-groups` dengan `search`, `sort_by` (name, recipient_count, created_at) dan `sort_order`; query dibangun `groupBroadcastsQuery` di `lib/hooks/useGroupBroadcasts.ts`
    - sorting sudah ada di BE DEV dan PROD; search baru ada di BE DEV (1.154.1)
    - tabel detail grup tetap tanpa sorting karena API-nya belum mendukung

#### 🎨 Sorting Lengkap di Broadcasting WA dan Recipients

- **Deskripsi:**
  - **Broadcasting WA:** kolom **Target** kini bisa diurutkan (`total_target`)
  - **Recipients:** kolom **Phone Number** dan **Position** kini bisa diurutkan
  - **Filter Status Broadcasting WA:** opsi "Sending" diganti **"In Queue"**, sesuai status dari API. Sebelumnya memilih "Sending" tidak pernah menemukan broadcast apa pun
  - **Technical Notes:** daftar key sort per endpoint (`BROADCAST_SORT_KEYS`, `WA_RECIPIENT_SORT_KEYS`, `BROADCAST_TEMPLATE_SORT_KEYS`, `BROADCAST_GROUP_SORT_KEYS`) dan status broadcast (`BROADCAST_STATUSES`) di `lib/types/whatsapp-marketing.ts`, diterapkan lewat `toApiSort`

#### 🐛 Daftar Quotation Memanggil API Berkali-kali

- **Deskripsi:**
  - **Masalah:** membuka **Sales › Quotation** mengirim request daftar quotation yang sama sampai 4 kali di development (2 kali di production). Halaman punya fetch sendiri saat dibuka, dan tabel juga mengumumkan state awalnya; React Strict Mode di development menjalankan keduanya dua kali. Fetch saat dibuka itu juga mengabaikan filter dari URL, jadi link yang sudah difilter sempat memuat daftar tanpa filter dulu
  - **Respons Basi:** request yang lebih lama bisa selesai belakangan dan menimpa hasil yang lebih baru, misalnya saat mengetik search dengan cepat
  - **Perbaikan:**
    - fetch awal kini hanya dari tabel (halaman 1, batch 25, termasuk search/filter/sort dari URL), jadi cukup 1 request;
    - request yang identik dengan yang sedang berjalan tidak dikirim ulang;
    - hanya jawaban request terakhir yang dipakai; jawaban dan error request lama dibuang;
    - refetch setelah aksi (hapus, terima/tolak, approval, kirim, coba lagi) tetap selalu mengirim request baru
  - **Technical Notes:** `fetchQuotations` di `lib/store/quotation/index.ts` (query dibangun `buildQuotationListQuery`, opsi `{ force }`); fetch saat mount di `QuotationClient.tsx` dihapus

#### 🐛 Alasan Harga Quotation Tidak Terhitung Kini Tampil

- **Deskripsi:**
  - **Masalah:** bila BE menolak menghitung harga (preview), semua harga di Products & Services tampil "—" tanpa penjelasan, kecuali error yang terikat ke baris tertentu
  - **Perbaikan:** pesan dari BE (beserta kodenya) tampil di atas tabel Products & Services dengan judul "Harga belum bisa dihitung" dan tombol **Coba lagi** untuk menghitung ulang

#### 🎨 Chip Sumber Harga di Quotation

- **Deskripsi:**
  - Chip sumber harga (mis. "Harga dari Daftar Harga Harga Umum, tier ≥ 1") dan chip promo di baris produk quotation kini bersudut kecil, bukan bulat penuh, sehingga tetap rapi saat teksnya turun ke beberapa baris

#### 🧪 Testing

- **Deskripsi:**
  - **16 Test Baru:**
    - `lib/hooks/waListQueries.test.ts` (7): query Template Broadcast (tanpa filter, search/status/language, sort dan urutan bawaan desc, tanpa sort_order bila tidak ada sort_by) dan Group Broadcasting (tanpa search, search dan sort, urutan bawaan);
    - `lib/utils/apiSort.test.ts` (+2): key sort Template Broadcast dan Group Broadcasting; key Broadcasting WA dan Recipients diperbarui ke API terbaru;
    - `lib/store/quotation/quotationList.test.ts` (7): request identik digabung, jawaban terbaru menang, error request lama dibuang, `force` tetap mengirim, request berikutnya setelah selesai, isi query daftar quotation
  - **Total:** 60 file test, 684 test lolos

---

## [1.115.0] - 2026-10-28

### Detail Versi 1.115.0

#### ✨ Export Subscriber dari Statistik Campaign Email

- **Deskripsi:**
  - **Kartu Bisa Diklik:** Di statistik campaign email (halaman detail campaign dan modal statistik dari daftar campaign), kartu **Delivered**, **Opened**, **Clicked** dan **Bounced** kini bisa diklik untuk export ke **CSV** atau **Excel**, sama seperti statistik broadcast WhatsApp
    - setiap kartu menampilkan ikon download dan tooltip "Export … subscribers (CSV or Excel)";
    - klik membuka menu **CSV (.csv)** / **Excel (.xlsx)**;
    - selama export berjalan, kartu yang dipilih menampilkan indikator loading dan keempat kartu nonaktif;
    - kartu Bounce Rate, Complaint Rate, Dropped, Marked as Spam dan Simulated tidak berubah
  - **Isi File:** Name, Email, Status, Phone Number, Company dan Updated At. File **Bounced** ditambah kolom **Error Message**, yaitu pesan error terakhir dari BE (kosong bila tidak ada)
  - **Data Sama dengan Angka Kartu:** filter status di API bersifat kumulatif seperti kartu. Delivered juga memuat subscriber yang sudah membuka atau mengklik, dan Bounced juga memuat yang failed; kolom Status di file menunjukkan status terakhir masing-masing
  - **Nama File:** dari subject campaign, misalnya `Campaign_Promo_Oktober_Delivered_2026-10-28.xlsx`
  - **Notifikasi:** jumlah subscriber yang diexport, "No … subscribers to export" bila kosong, atau pesan error
  - **Impact:** Tim bisa mengambil daftar subscriber per hasil kirim, misalnya yang membuka email untuk follow-up atau yang bounce untuk dibersihkan
  - **Technical Notes:**
    - data dari `GET /campaigns/{id}/subscribers?status=<kartu>&is_limit=false`, sudah tersedia di BE DEV dan PROD
    - `fetchAllCampaignSubscribers` (timeout 120 detik) di `lib/api/email-marketing/campaigns.ts`; request dan penanganan error kini satu fungsi (`requestCampaignSubscribers`) yang juga dipakai tabel subscriber. Hook `useExportCampaignSubscribers` di `lib/hooks/useCampaigns.ts`
    - kolom dan nama file di `components/email-marketing/campaigns/subscriberExport.ts`; kartu dan menu di `CampaignStatsPanel.tsx`

#### ✨ Filter Status dan Sorting di Tabel Subscriber Campaign

- **Deskripsi:**
  - **Filter Status:** Tabel subscriber di statistik campaign email kini punya filter **Status** (Pending, Sent, Delivered, Opened, Clicked, Bounced, Dropped, Marked as Spam, Failed, Simulated), sama seperti tabel recipient broadcast WhatsApp. Filternya kumulatif seperti kartu: Delivered juga menampilkan yang sudah membuka atau mengklik, Bounced juga yang failed
  - **Sorting:** kolom **Name**, **Email** dan **Status** bisa diurutkan. Status diurutkan sesuai tahap kirim, bukan abjad. Error Message tidak bisa diurutkan karena API tidak mendukungnya
  - **Lewat API:** filter dan sorting diproses BE untuk seluruh subscriber, bukan hanya baris yang sudah tampil
  - **Impact:** User bisa langsung melihat, misalnya, hanya subscriber yang bounce, atau mengurutkannya per status
  - **Technical Notes:**
    - `GET /campaigns/{id}/subscribers` dengan `status`, `sort_by` dan `sort_order` (sudah ada di BE DEV dan PROD); param hanya dikirim bila dipilih
    - `fetchCampaignSubscribers` dan `useCampaignSubscribers` kini menerima **satu objek query** (`CampaignSubscribersQuery`: page, limit, search, status, sortBy, sortOrder) alih-alih parameter berurutan, sehingga filter baru cukup satu field
    - kunci sort yang diterima API di `CAMPAIGN_SUBSCRIBER_SORT_KEYS` (`lib/types/email-marketing.ts`), dipakai lewat `toApiSort`

#### ✨ Template PDF Quotation

- **Deskripsi:**
  - **PDF Memakai Template:** Semua PDF quotation kini dibuat dari template yang disimpan di BE, menggantikan layout PDF lama. Berlaku di semua tempat PDF dibuat:
    - lampiran saat **Kirim ke Pelanggan** dari form;
    - **Unduh PDF** di daftar quotation;
    - dialog **Kirim** (dari form maupun daftar)
  - **4 Template Sistem:** Monochrome, Fresh, Corporate (default awal) dan Surat Penawaran. Template tidak bisa dibuat atau diubah dari web
  - **Template yang Dipakai:**
    - quotation yang sudah dikirim memakai template yang dibekukan saat dikirim (`template_snapshot`), jadi PDF-nya tetap sama dengan yang diterima pelanggan walau template default diganti;
    - selain itu memakai template quotation tersebut (`template_id`);
    - quotation lama tanpa template memakai template default company
  - **Pilih Template di Form:** bagian baru **Template PDF** di form quotation (create dan edit):
    - dropdown berisi 4 template; nilai awalnya template default company (ditandai "(default)"), atau template quotation itu sendiri;
    - deskripsi template tampil di bawah dropdown, dan thumbnail kecil menunjukkan template terpilih dengan **data di form** (klien, produk, qty, catatan, syarat, total hasil hitungan BE), ikut berubah saat form diubah; klik thumbnail untuk **pratinjau besar** (semua halaman) di dialog. PDF yang dikirim tetap dibuat dari data yang disimpan;
    - hanya bisa diganti selama **draft**; setelah dikirim dropdown nonaktif dan menampilkan template yang dipakai saat dikirim;
    - pilihan tersimpan saat draft disimpan atau dikirim (`template_id`); bila BE menolak template, pesannya tampil di bawah dropdown
  - **Isi PDF:**
    - logo perusahaan; bila belum ada logo, nama atau inisial perusahaan (inisial sama dengan di Company Profile);
    - alamat dan kontak perusahaan;
    - data pelanggan, dengan NPWP dan alamat dari company CRM bila ada;
    - item lengkap dengan SKU, varian, atribut produk, isi paket, promo, catatan dan periode tagihan;
    - total;
    - kurs dan total dalam mata uang perusahaan untuk quotation mata uang asing;
    - ketentuan penawaran dan link persetujuan online
  - **Multi-halaman Rapi:** quotation dengan banyak item dibagi per halaman A4, dan baris yang akan terpotong batas halaman dipindah utuh ke halaman berikutnya (dengan margin atas dan bawah), jadi tidak ada baris item, total atau ketentuan yang terbelah dua. Sebelumnya PDF dipotong pada tinggi tetap sehingga satu baris bisa terbelah
  - **Pratinjau per Halaman:** pratinjau besar menampilkan halaman A4 terpisah ("Halaman 1 dari 2"), sama persis dengan hasil PDF, bukan satu kertas yang memanjang
  - **Impact:** PDF yang diterima pelanggan tampil profesional dengan identitas perusahaan, dan perusahaan bisa memilih gaya PDF-nya
  - **Technical Notes:**
    - endpoint `GET /quotation-templates`, `GET /quotation-templates/{id}`, `PUT /quotation-templates/default`, serta `template_id` di `GET /quotations/defaults` dan response quotation; perlu BE **1.152.0** ke atas (DEV 1.151.0 dan PROD 1.144.3 belum punya)
    - id template berbeda per environment, jadi tidak ada id yang di-hardcode; semua diambil dari API
    - template berupa HTML Handlebars + CSS, dirender di browser:
      - hasilnya disanitasi dengan DOMPurify;
      - lalu dipasang di iframe `sandbox="allow-same-origin"` tanpa `allow-scripts`;
      - isi iframe dipotret html2canvas-pro + jsPDF
    - data template dibangun persis sesuai kontrak BE di `lib/quotation/templateContext.ts`; aturan pemilihan template di `lib/quotation/resolveTemplate.ts`; render di `lib/quotation/renderTemplate.ts`
    - dropdown di `components/quotation/QuotationTemplatePicker.tsx`; dialog pratinjau besar `QuotationTemplatePreviewDialog.tsx` dipakai bersama form dan halaman Settings; data form disusun jadi bentuk quotation oleh `lib/quotation/formQuotation.ts` (uang dari preview BE, baris yang belum dihitung memakai harganya sendiri), dengan debounce 600 ms; pemindahan baris ke halaman berikutnya di `lib/quotation/paginate.ts`, dipakai pratinjau dan PDF; `template_id` dikirim di `buildDraftForm` hanya bila sudah diketahui
    - `useQuotationPdf` (`lib/hooks/useQuotationPdf.ts`) mengambil company (`GET /companies`), defaults dan template lewat cache React Query, lalu menghasilkan PDF. `generateTemplatePdf` di `lib/utils/quotationPdf.ts` menunggu iframe dan gambar (logo) selesai dimuat sebelum memotret
    - logo harus bisa diambil dengan CORS supaya tampil di PDF (Solvera Storage)

#### ✨ Halaman Settings › Sales › Template Quotation

- **Deskripsi:**
  - **Daftar Template:** halaman baru berisi 4 kartu template, masing-masing dengan pratinjau halaman pertama. Pratinjau memakai data quotation contoh dan profil perusahaan asli (nama, logo, kontak)
  - **Pratinjau Besar:** klik kartu untuk melihat template utuh di dialog
  - **Jadikan Default:**
    - tombol **Jadikan default** di kartu dan di dialog;
    - mengubah template untuk quotation baru berikutnya; quotation yang sudah ada tidak berubah;
    - template default ditandai badge **Default** dan garis tepi
  - **Akses:**
    - menu terlihat untuk user dengan permission `quotations` atau `sales:config:manage`;
    - tombol **Jadikan default** hanya untuk `sales:config:manage` (Admin dan Manager)
  - **Impact:** Admin bisa membandingkan template dengan data perusahaan sendiri sebelum memilih default
  - **Technical Notes:** `app/(app)/settings/sales/quotation-templates/page.tsx`, `components/admin/quotation-templates/QuotationTemplatesTab.tsx`, data contoh di `lib/quotation/sampleQuotation.ts`, menu di `lib/config/settingsNav.ts`

#### ✨ Tombol Lihat PDF

- **Deskripsi:**
  - **Lihat Sebelum Kirim:** tombol **Lihat PDF** membuka PDF asli (file yang sama dengan lampiran saat dikirim) di viewer browser, lengkap dengan tombol **Unduh PDF**. Tersedia di:
    - form quotation yang sudah tersimpan;
    - dialog **Kirim**
  - **Draft:** PDF dibuat dari data yang terakhir disimpan, bukan perubahan yang belum disimpan (dijelaskan lewat tooltip)
  - **Impact:** Sales bisa mengecek tampilan PDF sebelum mengirimnya ke pelanggan
  - **Technical Notes:** `components/quotation/QuotationPdfPreviewDialog.tsx`; URL blob dilepas saat dialog ditutup

#### 🎨 Kartu Identitas Company Profile untuk Semua Role

- **Deskripsi:**
  - **Semua Role:** logo, website, email, telepon dan kota perusahaan di **Settings › Company Profile** kini terlihat oleh semua role, karena `GET /companies` cukup login sejak BE 1.152.0
  - **Tetap Admin:** ubah atau hapus logo dan **Quotation Defaults** tetap hanya untuk Admin (permission `companies`)

#### ♻️ Kode Export Dipakai Bersama WhatsApp dan Email

- **Deskripsi:**
  - Menu pilihan CSV/Excel kini satu komponen bersama, `ExportFormatMenu` (`components/ui/export-format-menu.tsx`), dipakai statistik broadcast WhatsApp dan statistik campaign email
  - Pembuat nama file `exportFileName` dan `statusLabel` dipindah ke `lib/utils/exportRows.ts`; export WhatsApp memakainya lewat fungsi lamanya, sehingga tampilan dan nama file WhatsApp tidak berubah

#### ♻️ Layout PDF Quotation Lama Dihapus

- **Deskripsi:**
  - `components/quotation/QuotationPdfDocument.tsx` dihapus karena semua PDF kini memakai template
  - Helper-nya (`buildPdfAddressBlock`, `discountLabel`, `safeDate`) dipindah ke `lib/quotation/templateContext.ts`
  - Node tersembunyi di form dan daftar quotation (beserta `flushSync`) tidak dipakai lagi
  - `generateQuotationPdf` memotret elemen di tempatnya (tanpa clone), karena CSS template hanya ada di dalam iframe

#### 🔧 Dependensi Baru

- **Deskripsi:**
  - `handlebars` ^4.7.8 untuk merender template
  - `dompurify` ^3.3.1 untuk menyanitasi hasil render. Panduan BE menyebut 3.2.4; dipakai 3.3.1 karena versi ini sudah terpasang lewat `jspdf`, sehingga tidak ada dua salinan dan versinya lebih baru
  - Keduanya di-import dinamis, jadi hanya diunduh saat PDF atau pratinjau dibuat

#### 🧪 Testing

- **Deskripsi:**
  - **50 Test Baru:**
    - `components/email-marketing/campaigns/subscriberExport.test.ts` (5): kartu yang bisa diexport, kolom dan isinya, Error Message hanya di file Bounced, nilai kosong, nama file;
    - `lib/api/email-marketing/campaigns.subscribers.test.ts` (6): request export satu status dengan `is_limit=false` tanpa page/limit, respons kosong, pesan error BE, tabel memakai page/limit/search, filter status dan sorting dikirim ke API, tanpa filter/sort sampai dipilih (urutan bawaan desc);
    - `lib/utils/exportRows.test.ts` (3): format nama file bersama, karakter yang tidak aman dan nama kosong, `statusLabel`;
    - `lib/quotation/templateContext.test.ts` (15): semua key kontrak template terkirim, logo teks/inisial/website/alamat perusahaan, company kosong, format tanggal, isi item, kolom dan label diskon, varian/atribut/isi paket/promo, total, kurs mata uang asing, urutan ketentuan, link persetujuan, NPWP dan alamat pelanggan, sales;
    - `lib/quotation/resolveTemplate.test.ts` (5): snapshot lebih dulu, lalu template quotation, lalu default; tanpa template; dokumen iframe dan CSS yang tidak bisa menutup tag style;
    - `lib/quotation/formQuotation.test.ts` (7): pratinjau form memakai produk di form dengan harga dari preview BE, header/pelanggan/sales dari form, nomor dan tanggal quotation tersimpan, baris tanpa produk dilewati, baris yang belum dihitung, total dari server, penjumlahan saat preview belum ada;
    - `lib/quotation/paginate.test.ts` (9): jumlah halaman, baris yang terpotong batas halaman, baris di margin bawah dan margin atas, halaman berikutnya, blok lebih tinggi dari satu halaman
  - **Uji Render Template BE:** keempat template asli dari repo BE dirender dengan Handlebars mode `strict` memakai context ini (dengan dan tanpa data perusahaan) dan lolos, jadi tidak ada key yang hilang
  - **Total:** 58 file test, 668 test lolos

---

## [1.114.1] - 2026-10-28

### Detail Versi 1.114.1

#### ✨ Upload dan Hapus Logo Perusahaan

- **Deskripsi:**
  - **Tombol Edit di Logo:** Di kartu identitas **Settings › Company Profile**, Admin melihat ikon pensil di pojok kanan bawah logo, seperti foto profil di Facebook atau LinkedIn
    - belum ada logo: klik ikon langsung membuka pemilih file;
    - sudah ada logo: klik ikon membuka menu **Upload new logo** dan **Remove logo**
  - **Sesuaikan Dulu (Adjust logo):** setelah file dipilih, muncul dialog dengan bingkai kotak 1:1 bersudut siku, sama dengan tampilan logo di kartu
    - gambar bisa **digeser** (drag, juga sentuh di HP) dan **di-zoom** (slider, tombol −/+, scroll mouse atau pinch);
    - dialog terbuka pada zoom yang memuat **seluruh gambar**, sehingga logo memanjang tidak terpotong; area kotak yang tidak tertutup gambar menjadi transparan (ditandai pola kotak-kotak);
    - **Save** memotong gambar sesuai bingkai menjadi PNG 512×512 (transparansi tetap), **Cancel** membatalkan tanpa upload;
    - GIF animasi menjadi gambar diam setelah disesuaikan
  - **Upload:** hasil penyesuaian langsung tampil sebagai preview dengan indikator loading, lalu disimpan. Preview tetap tampil sampai logo dari server selesai dimuat, sehingga gambar tidak berkedip. Setelah itu muncul notifikasi "Company logo updated"
  - **Validasi File:** sebelum dikirim, file dicek sesuai aturan BE: JPG, PNG, GIF atau WebP, maksimal 10 MB. File tanpa tipe dinilai dari ekstensinya. File yang tidak sesuai langsung ditolak dengan pesan yang jelas
  - **Hapus Logo:** dengan konfirmasi "Remove company logo?", lalu kartu kembali menampilkan inisial perusahaan
  - **Gagal:** logo kembali ke yang lama dan pesan dari BE ditampilkan (misalnya file rusak atau storage sedang bermasalah)
  - **Hak Akses:** hanya Admin (permission `companies`); role lain tidak melihat tombol edit
  - **Impact:** Admin bisa mengatur logo perusahaan sendiri, yang nantinya dipakai di template PDF quotation
  - **Technical Notes:**
    - `POST /internal/company-profile/logo` (multipart, field `file`; BE mengompres ke WebP dan menghapus logo lama setelah upload berhasil) dan `DELETE /internal/company-profile/logo`; keduanya mengembalikan data company terbaru
    - `uploadCompanyLogo` (timeout 120 detik) dan `deleteCompanyLogo` di `lib/api/company-profile.ts`. Ketiga fungsi tulis company kini memakai satu pembaca response, `readCompanyResponse`, sehingga response yang bukan JSON (misalnya halaman error gateway) menghasilkan pesan yang jelas, bukan error parsing
    - hook `useUploadCompanyLogo` dan `useDeleteCompanyLogo` (`lib/hooks/useMyCompany.ts`) memperbarui cache `GET /companies` dari response, tanpa request ulang
    - validasi file di `components/admin/companyLogo.ts`; tombol, menu dan konfirmasi di `components/admin/CompanyIdentityCard.tsx`
    - dialog penyesuaian `components/admin/LogoCropDialog.tsx` memakai dependency baru **`react-easy-crop`** 6.2.4 (MIT, plus `normalize-wheel`); hitungan potong (`cropDrawPlan`, `fitWholeZoom`) dan pembuatan PNG via canvas (`cropLogoImage`) di `components/admin/logoCrop.ts`
    - **Butuh BE 1.151.0.** Deploy BE ke DEV sempat tertahan karena runner CI; merge ke `dev` setelah endpoint ini ada di DEV, dan rilis ke PROD setelah BE PROD diperbarui

#### 🐛 Bug Fix Data Contoh Muncul Sesaat di Company Profile

- **Deskripsi:**
  - **Masalah:** Saat halaman **Settings › Company Profile** dimuat, kartu metrik sempat menampilkan angka contoh ("200 - 500" karyawan, "Est. Revenue 4,215", "24 Tools", "Series C Funding...") sebelum diganti data asli. Bila data profil gagal dimuat, angka contoh itu tetap tampil dan bisa disangka data perusahaan
  - **Root Cause:** Komponen bersama `CompanyDetailStats` menampilkan data contoh setiap kali daftar metriknya kosong, termasuk selama data masih dimuat
  - **Solusi:**
    - selama dimuat, tampil skeleton 3 kartu metrik dengan ukuran yang sama;
    - bila data profil gagal dimuat, baris metrik tidak ditampilkan (pesan error tetap muncul);
    - halaman juga langsung mulai dalam keadaan loading, sehingga kartu About tidak sempat menampilkan teks "Company profile information is not available."
  - **Impact:** Halaman hanya menampilkan data perusahaan yang sebenarnya
  - **Technical Notes:** prop opsional `isLoading` dan `CompanyDetailStatsSkeleton` di `components/omnichannel/company/detail-company/`; data contoh tetap menjadi cadangan bagi pemakai lain komponen ini (Company 360), yang tidak berubah. `CompanyProfileClient` memulai `isLoading` dari `true` dan hanya merender baris metrik saat loading atau saat profil berhasil dimuat

#### 🧪 Testing

- **Deskripsi:**
  - **16 Test Baru:**
    - `components/admin/companyLogo.test.ts` (4): tipe yang diterima, SVG dan PDF ditolak, batas 10 MB, file tanpa tipe dinilai dari ekstensi;
    - `components/admin/logoCrop.test.ts` (6): area di dalam gambar, zoom out pada logo lebar (gambar utuh di tengah, sisa transparan), area yang melewati satu sisi, area di luar gambar, zoom yang memuat seluruh gambar;
    - `lib/api/company-profile.logo.test.ts` (6): upload multipart field `file`, pesan error BE diteruskan, halaman error gateway, hapus logo dengan DELETE, `updateCompanyGeneral` tetap mengembalikan data serta code dan details error, 401 menjadi UNAUTHORIZED
  - **Total:** 52 file test, 618 test lolos (termasuk test dari 1.113.0 setelah merge dengan `dev`)

---

## [1.114.0] - 2026-10-28

### Detail Versi 1.114.0

#### ✨ Product Performance Menampilkan Jumlah Produk Terjual + Filter Periode

- **Deskripsi:**
  - **Sebelumnya:** Grafik **Product Performance** di Dashboard menampilkan nilai penjualan (Rp) 10 produk teratas, dengan filter berupa rentang tanggal saja
  - **Jumlah Terjual:** Bar kini menampilkan **jumlah unit terjual** per produk dari deal Won (`quantity_sold`), untuk **4 produk** yang paling banyak terjual. Produk tanpa unit terjual tidak ditampilkan
  - **Tooltip:** nama produk, jumlah unit terjual dan jumlah deal Won
  - **Filter Periode:** pilihan **All time**, **This month** (default), **Last 3 months**, **Last 6 months**, **Last 1 year** dan **Custom range**
    - All time tidak membatasi tanggal;
    - Last 3 months, Last 6 months dan Last 1 year berakhir hari ini dan mencakup tepat periode itu;
    - Custom range memakai pemilih rentang tanggal seperti sebelumnya, dan data baru dimuat setelah kedua tanggal dipilih
  - **Impact:** Sales dan manajemen bisa melihat produk yang paling laku dari sisi jumlah, untuk periode yang dibutuhkan
  - **Technical Notes:**
    - data dari `GET /sales/dashboard/products`, field baru `quantity_sold` (BE DEV 1.149.0). `date_from` / `date_to` dihitung FE sesuai arahan BE; filter tanggal BE memakai tanggal deal ditutup
    - FE mengurutkan dari `quantity_sold`. Menurut info BE, API kini juga mengurutkan dari jumlah terjual, tetapi spec DEV 1.149.0 masih menulis `total_value`, jadi urutan di FE menjamin hasilnya tetap benar
    - `productRangeParams`, `productChartRows`, pilihan preset dan `PRODUCT_CHART_TOP` di `components/dashboard/productPerformance.ts`; `ProductTooltip` dan dropdown preset di `components/dashboard/DashboardClient.tsx`
    - field `quantity_sold` ditambahkan ke tipe `ProductItem` (`lib/api/sales-dashboard.ts`)

#### ✨ Detail Product Performance dengan Tabel Berhalaman

- **Deskripsi:**
  - **Tombol Detail:** Di kartu Product Performance ada tombol **Detail** yang membuka modal berisi seluruh produk yang terjual
  - **Tabel:** per produk hanya **Product**, **Units Sold** (jumlah terjual) dan **Won Deals** (jumlah deal Won), dengan pagination 10 / 25 / 50 baris per halaman. Tanpa search maupun sort
  - **Periode Sendiri:** modal punya pilihan periode sendiri (pilihan yang sama dengan kartu). Saat dibuka, modal mengikuti periode kartu saat itu; mengubah periode di modal tidak mengubah kartu. Ganti periode kembali ke halaman 1
  - **Impact:** User bisa melihat performa semua produk, bukan hanya 4 teratas
  - **Technical Notes:**
    - pagination diminta ke BE dengan pola yang sama seperti list lain: param `page` dan `limit`, response `total`, `page`, `limit`, `total_pages`. **BE sedang menambahkan pagination ini**; sampai `total` dikirim, tabel menampilkan satu halaman berisi data yang dikembalikan BE
    - `components/dashboard/ProductPerformanceDetailModal.tsx` (SuperTable, `manualPagination`, mode `pages`); data lewat `useProductPerformancePage` di `lib/hooks/useSalesDashboard.ts` (TanStack Query, key di bawah `sales-dashboard`, halaman sebelumnya tetap tampil selama halaman berikut dimuat)
    - `productTableTotal` di `components/dashboard/productPerformance.ts`; field pagination opsional di `ProductPerformanceData`
  - **Butuh BE:** `quantity_sold` (DEV 1.149.0) dan pagination endpoint ini. PROD BE (1.144.3) belum mengirim `quantity_sold`, sehingga grafik akan kosong bila versi ini naik ke PROD sebelum BE PROD diperbarui

#### ✨ Logo dan Identitas Perusahaan di Company Profile

- **Deskripsi:**
  - **Kartu Identitas:** Halaman **Settings › Company Profile** kini punya kartu di bagian atas, tepat di bawah nama perusahaan, berisi **logo perusahaan**, nama, dan kontak: website (bisa diklik), email, telepon dan kota. Kontak yang kosong tidak ditampilkan
  - **Tanpa Logo:** bila perusahaan belum punya logo, atau gambarnya gagal dimuat, tampil monogram inisial nama dengan warna brand. Bentuk hukum seperti PT, CV dan Tbk dilewati, misalnya "PT Solvera Global Teknologi" menjadi "SG"
  - **Hak Akses:** logo dan kontak berasal dari `GET /companies`, yang hanya bisa dibaca Admin (permission `companies`). Role lain melihat monogram dan nama perusahaan
  - **Belum Bisa Diubah:** logo hanya ditampilkan. Endpoint upload logo untuk tenant sedang disiapkan BE
  - **Judul Halaman:** header halaman kini bertuliskan **Company Profile**, seperti halaman Settings lain, sehingga nama perusahaan tidak tampil dua kali
  - **Impact:** Identitas perusahaan terlihat jelas di halaman profilnya, dan siap dipakai untuk template PDF quotation berikutnya
  - **Technical Notes:**
    - `components/admin/CompanyIdentityCard.tsx` (logo dengan `<img>` biasa karena host storage BE tidak ada di `images.remotePatterns`; fallback monogram saat logo kosong atau error; skeleton saat loading) dan helper `companyInitials`, `websiteHref`, `websiteLabel` di `components/admin/companyIdentity.ts`
    - hook baru `useMyCompany` (`lib/hooks/useMyCompany.ts`, TanStack Query) dipakai bersama kartu identitas dan kartu **Pengaturan Quotation**, sehingga halaman tetap memanggil `GET /companies` satu kali. Setelah Pengaturan Quotation disimpan, cache diperbarui dengan response PATCH. Form Pengaturan Quotation tetap diisi sekali saat data datang, sehingga refetch di background tidak menimpa isian user
    - field `logo_url` dan `logo_file_id` ditambahkan ke tipe `CompanyGeneral`
    - jarak antar-kartu di atas halaman kini mengikuti jarak standar halaman

#### 🧪 Testing

- **Deskripsi:**
  - **19 Test Baru:**
    - `components/dashboard/productPerformance.test.ts` (10): daftar preset, All time tanpa tanggal, This month, Last 3/6 months dan Last 1 year, Custom range (lengkap dan belum lengkap), urutan berdasarkan jumlah terjual, produk tanpa unit terjual atau tanpa `quantity_sold`, 4 produk di kartu dan isi tooltip (tanpa nilai Rp), total baris tabel (dengan dan tanpa `total` dari BE);
    - `lib/api/sales-dashboard.products.test.ts` (4): request `page` + `limit` dengan periode, All time tanpa tanggal, cache key di bawah `sales-dashboard`, key berbeda per periode/halaman/ukuran halaman;
    - `components/admin/companyIdentity.test.ts` (5): inisial monogram (dua kata pertama, melewati PT/CV/Tbk, nama kosong), link website tanpa skema dan label website
  - **Total:** 48 file test, 596 test lolos

---

## [1.113.0] - 2026-10-28

### Detail Versi 1.113.0

#### ✨ Export Recipient Failed di Statistik Broadcast WhatsApp

- **Deskripsi:**
  - **Sebelumnya:** Di modal **Broadcast Details & Statistics**, hanya kartu Sent, Delivered dan Read yang bisa di-export. Kartu Failed sengaja tidak bisa (keputusan 1.107.0)
  - **Sekarang:** Kartu **Failed** juga bisa diklik untuk export ke **CSV** atau **Excel**, sama seperti kartu lain
  - **Kolom Error Message:** File Failed berisi kolom yang sama dengan kartu lain ditambah **Error Message** di akhir, yaitu pesan error terakhir dari BE untuk recipient itu (kosong bila BE tidak mengirimnya). File Sent, Delivered dan Read tidak berubah
  - **Nama File:** mengikuti pola yang sama, misalnya `Broadcast_Promo_Oktober_Failed_2026-10-28.xlsx`
  - **Impact:** Tim bisa mengambil daftar recipient yang gagal beserta alasannya, untuk diperbaiki lalu dikirim ulang
  - **Technical Notes:**
    - data dari `GET /broadcasts/{id}/recipients?status=failed&is_limit=false`, endpoint yang sama dengan kartu lain. Param ini sudah ada di BE DEV (1.148.0) dan PROD (1.144.3)
    - `EXPORTABLE_STATUSES` kini berisi `failed`, dan `recipientExportColumns(status)` di `components/whatsapp-marketing/broadcasting-wa/recipientExport.ts` menambah kolom Error Message khusus Failed
    - kartu Failed di `ViewBroadcastStatsModal.tsx` memakai menu format dan indikator export yang sama dengan kartu lain

#### 🎨 Warna Status Broadcast Konsisten

- **Deskripsi:**
  - **Masalah:** Di header modal **Broadcast Details & Statistics**, status broadcast selalu tampil abu-abu, sehingga broadcast yang sudah Sent terlihat seperti Draft. Di daftar Broadcasting WA, status **In Queue** juga tampil abu-abu
  - **Root Cause:** Modal memakai chip polos tanpa warna, sedangkan pewarnaan status hanya ada di tabel daftar dan belum mengenal In Queue
  - **Solusi:** Satu aturan warna dipakai di daftar dan di modal: Draft abu-abu, In Queue kuning, Sent hijau, Failed merah (Sending biru untuk data lama)
  - **Impact:** Status broadcast terlihat sama di daftar dan di modal
  - **Technical Notes:** `broadcastStatusChip` di `components/whatsapp-marketing/broadcasting-wa/broadcastStatus.ts`, dipakai `BroadcastingWATable.tsx` (menggantikan `getStatusChip`) dan `ViewBroadcastStatsModal.tsx`

#### 🧪 Testing

- **Deskripsi:**
  - **6 Test Baru:**
    - `components/whatsapp-marketing/broadcasting-wa/recipientExport.test.ts` (2): kolom Error Message hanya di file Failed, dan kosong bila BE tidak mengirim pesan error;
    - `components/whatsapp-marketing/broadcasting-wa/broadcastStatus.test.ts` (4): warna tiap status, huruf besar/kecil dan spasi, nilai lama, status tidak dikenal
  - **Diubah:** test daftar kartu yang bisa di-export kini mengharapkan Failed ikut
  - **Total:** 46 file test, 583 test lolos

---

## [1.112.2] - 2026-10-27

### Detail Versi 1.112.2

#### 🐛 Tag Expired & Hitung Mundur Hapus di Kartu Kanban dari API

- **Deskripsi:**
  - **Masalah:** tag Expired dan "Deleted in N days" di kartu dihitung FE dari expected close date + 30 hari. Hasilnya bisa berbeda dengan BE: tag Expired bisa muncul atau hilang sampai sehari lebih awal dibanding status di BE, dan deal yang expired sebelum migration BE `e2b6c8d4a917` tampil "Scheduled for deletion" padahal belum akan dihapus
  - **Solusi:** kartu kini memakai data dari API:
    - **Tag Expired** muncul bila `status === "expired"`;
    - **Hitung mundur** memakai `days_until_deletion`, yaitu sisa hari sampai dihapus permanen, dihitung BE dari hari deal expired + 30 hari (WIB). `0` = "Deleted today", `1` = "Deleted tomorrow";
    - label "Scheduled for deletion" dihapus, karena BE tidak pernah mengirim angka negatif
  - **Tooltip** tag diperbarui: deal expired dihapus permanen 30 hari setelah menjadi expired, bukan setelah expected close date
  - **Impact:** tag dan hitung mundur di kartu selalu sama dengan status dan jadwal hapus di BE
  - **Catatan BE (menjawab catatan di 1.112.1):** BE 1.148.0 juga menolak close date lampau untuk deal open (400, `details.field = "expected_close_date"`) dengan pengecualian yang sama (tanggal tersimpan yang dikirim ulang tetap boleh), dan memajukan close date deal expired ke hari ini atau setelahnya membuat deal kembali active: flag expired dan jadwal hapus 30 hari di-reset, sehingga deal tidak lagi muncul di filter Expired
  - **Technical Notes:**
    - `isDealExpired`, `daysUntilDeletion` dan `EXPIRED_DEAL_RETENTION_DAYS` dihapus dari `lib/helper/transformPipeline.ts`;
    - `mapPipelineDeal` / `mapBoardStages` tidak lagi menerima parameter `now`;
    - field `status` dan `days_until_deletion` ditambahkan ke `PipelineAPIItem`

#### 🧪 Testing

- **Deskripsi:**
  - **Diubah:** `lib/helper/transformPipeline.test.ts`: `is_expired` mengikuti `status` dari API, dan `days_until_deletion` diteruskan apa adanya (kosong bila API tidak mengirimnya)

---

## [1.112.1] - 2026-10-27

### Detail Versi 1.112.1

#### 🎨 Close Date Deal Tidak Bisa Diisi Tanggal yang Sudah Lewat

- **Deskripsi:**
  - **Masalah:** Expected Close Date di Add Deal dan Update Pipeline bisa diisi tanggal yang sudah lewat, termasuk saat memperbarui deal yang sudah expired. Deal dengan tanggal lampau langsung (atau tetap) expired
  - **Solusi:**
    - kalender **Expected Close Date** hanya bisa memilih **hari ini dan seterusnya**; hari-hari sebelumnya nonaktif, di Add Deal maupun Update Pipeline untuk semua deal yang masih open;
    - tanggal yang sudah tersimpan tetap boleh dipertahankan, sehingga deal expired masih bisa diedit (misalnya notes atau probability) tanpa harus mengubah close date-nya;
    - validasi saat simpan sebagai pengaman, misalnya bila modal dibiarkan terbuka melewati tengah malam: "Pick a close date from today onward"
  - **Tidak Berubah:** deal Won/Lost tetap terkunci seluruhnya
  - **Impact:** Close date deal open tidak bisa dimundurkan ke tanggal yang sudah lewat
  - **Catatan BE:**
    - validasi close date lampau di BE akan ditambahkan oleh tim BE; sampai saat itu aturan ini baru dijaga FE;
    - memajukan close date deal expired seharusnya membuat deal kembali active (flag expired dan jadwal hapus 30 hari di-reset). Perilaku ini belum tertulis di spec BE, jadi perlu dicek: deal yang tanggalnya sudah dimajukan tidak boleh lagi muncul di filter Expired
  - **Technical Notes:**
    - `isCloseDateAllowed` dan `PAST_CLOSE_DATE_MESSAGE` di `components/pipeline/dealCloseDate.ts`, dipakai `validateForm` di `AddDealModal.tsx`
    - prop opsional baru `minDate` di komponen bersama `AppDatePicker` (`components/ui/app-datepicker.tsx`); pemakaian lain tidak berubah

#### 🔧 Kanban Memuat 5 Deal per Kolom

- **Deskripsi:**
  - Board dan Load More memuat 5 deal per kolom per request (`BOARD_PAGE_SIZE` di `lib/api/pipelines.ts`), sesuai keputusan setelah testing. Entri 1.112.0 sudah disesuaikan

#### 🧪 Testing

- **Deskripsi:**
  - **5 Test Baru** (`components/pipeline/dealCloseDate.test.ts`): hari ini dan setelahnya boleh, tanggal lampau ditolak, tanggal tersimpan deal expired tetap boleh, memindah deal expired ke tanggal lampau lain ditolak, tanggal kosong diserahkan ke validasi wajib isi
  - **Diubah:** 3 test di `lib/api/pipelines.board.test.ts` kini mengharapkan 5 deal per kolom
  - **Total:** 45 file test, 582 test lolos

---

## [1.112.0] - 2026-10-27

### Detail Versi 1.112.0

#### ⚡ Kanban Pipeline Dimuat per Kolom dari API Board

- **Deskripsi:**
  - **Masalah:** Kanban memuat **semua** deal perusahaan sekaligus lewat `GET /pipelines`, lalu search, filter tanggal, total per kolom, urutan probability dan "Load More" dikerjakan di browser. Semakin banyak deal, semakin berat board dibuka
  - **Solusi:** Board kini memakai `GET /pipelines/board`. Satu request memuat semua kolom stage, masing-masing 5 deal pertama, jumlah deal (`count`) dan total nilai (`total_amount`) kolom itu, plus statistik. Setiap perubahan filter juga hanya satu request
  - **Load More per Kolom:** "Load More (N remaining)" memuat 5 deal berikutnya dari `GET /pipelines/board/column` memakai cursor kolom itu dan filter yang sama dengan board di layar. Bila BE menolak cursor (filter sudah berubah), board dimuat ulang otomatis
  - **Filter oleh API:**
    - **Search** mencari nama contact, perusahaan, produk dan notes, dan berjalan 1 detik setelah berhenti mengetik;
    - **Assigned To** dan **Date Range** (expected close date) juga disaring BE;
    - **Status** baru (All / Active / Expired) disaring BE. Dengan Active atau Expired, kolom Won/Lost kosong karena deal yang sudah ditutup tidak pernah active atau expired. Status expired ditandai job BE tiap jam, jadi bisa berbeda sampai sekitar 1 jam dengan tag Expired di kartu, yang masih dihitung FE dari expected close date sampai BE menambah field baru;
    - **filter stage** (multi-select) tetap di browser: semua kolom dimuat, kolom yang tidak dipilih tampil kosong dengan jumlah dan total 0
  - **Header Kolom:** jumlah deal tampil di samping nama stage. Jumlah dan total Rp mencakup semua deal yang cocok dengan filter, bukan hanya yang sudah tampil
  - **Urutan Kartu:** urutan di dalam kolom ditentukan BE, yaitu probability tertinggi lalu yang terakhir di-update.
    - Drag di dalam kolom yang sama tidak mengubah apa pun dan tidak memanggil API (tidak ada urutan manual);
    - drag ke kolom lain hanya mengganti stage, lalu board dimuat ulang diam-diam sehingga kartu masuk di posisi sesuai urutan
  - **Stage Lain:** stage di luar enam stage bawaan (milik perusahaan, atau stage nonaktif yang masih punya deal) ikut tampil dengan warna kolom netral
  - **Tidak Berubah:**
    - kunci deal Won/Lost beserta konfirmasinya, badge probability dan stats cards;
    - tag Expired dan hitung mundur penghapusan, yang masih dihitung dari expected close date + 30 hari;
    - scope per role, refresh filter Assigned To, deep link `?deal=` dan skeleton modal
  - **Impact:** Board terbuka dengan satu request kecil berapa pun jumlah deal, dan total per kolom tetap akurat
  - **Technical Notes:**
    - `fetchPipelineBoard`, `fetchPipelineBoardColumn`, `toBoardQuery` (key list diulang seperti yang dibaca FastAPI, nilai kosong dibuang) dan `isStaleCursorError` di `lib/api/pipelines.ts`
    - store `lib/store/pipeline/index.ts`:
      - semua filter dirakit dalam satu objek (`boardFiltersFrom`), termasuk `searchFilter` dan `dealStatusFilter` baru (param `status`);
      - `boardFilters` menyimpan filter board yang sedang tampil, untuk dikirim ulang oleh Load More;
      - `loadMoreDeals`, `refreshing` dan `loadingMoreStages`;
      - response board lama yang datang terlambat dibuang (`boardRequestSeq`), begitu juga halaman Load More dari board sebelumnya
    - `mapBoardStages` dan `mapPipelineDeal` di `lib/helper/transformPipeline.ts` menggantikan `transformPipelineResponse`; `StageUI` mendapat `count` dan `nextCursor`
    - `moveDealToColumn` dan `stageNameAt` di `components/pipeline/pipeline-board/boardMoves.ts`
    - dihapus dari `PipelineBoard.tsx`: `searchPipeline`, filter tanggal di browser, `computeStageTotals`, `visibleCounts` dan cabang `arrayMove`
    - `PipelineClient` memuat ulang board sekali per perubahan search, Assigned To atau Date Range, tanpa request ganda saat halaman dibuka
    - `GET /pipelines` tidak diubah dan masih dipakai form quotation
    - **Butuh BE 1.147.0** (`/pipelines/board`). PROD BE (1.144.3) belum punya endpoint ini, jadi versi ini tidak boleh rilis ke PROD sebelum BE PROD naik
    - BE 1.147.0 kini juga menolak memindahkan atau mengubah deal Won/Lost (`PATCH /pipelines/{id}/stage` dan `PUT /pipelines/{id}` → 400), sejalan dengan kunci di FE (1.110.0)

#### ✨ Kartu yang Dipindah Menunjukkan Arah Pindahnya

- **Deskripsi:**
  - **Masalah:** Kolom diurutkan berdasarkan probability, sehingga kartu yang dipindah ke stage lain bisa langsung loncat ke atas atau ke bawah setelah board dimuat ulang. Bila posisinya berada di luar kartu yang sudah dimuat, kartu itu tiba-tiba hilang
  - **Solusi:**
    - **Saat dilepas:** kartu ditaruh di posisi tempat ia dilepas di kolom tujuan, tampil redup dengan spinner, dan tidak bisa di-drag sampai board baru masuk;
    - **setelah board dimuat ulang:** kartu fade-out ke arah posisi barunya (ke atas atau ke bawah), lalu muncul di tempat barunya dengan fade-in singkat dan highlight selama 1,5 detik;
    - **posisi di luar kartu yang dimuat:** kartu fade-out ke bawah, dan toast "Moved to …" menambahkan keterangan "Sorted further down by probability. Use Load More to see it.";
    - **posisi tidak berubah:** hanya highlight
  - **Bar Memuat:** bar tipis tampil di atas kolom setiap kali board dimuat ulang diam-diam (filter berubah, atau setelah kartu dipindah). Bar ini menggantikan spinner di kotak search
  - **Catatan:**
    - tidak ada request tambahan dan tidak ada scroll otomatis;
    - user yang mengaktifkan *reduce motion* di OS tidak mendapat animasi geser, hanya highlight;
    - bila simpan gagal, perilakunya sama seperti sebelumnya (pesan error lalu board dimuat ulang). Bila simpan berhasil tetapi board gagal dimuat ulang, kartu tetap di tempat dilepas
  - **Impact:** User bisa melihat ke mana kartu yang baru dipindah, termasuk saat kartu turun ke bagian yang belum dimuat
  - **Technical Notes:**
    - `components/pipeline/pipeline-board/moveFeedback.ts`: `moveDirection` (up / down / same / gone), `moveFeedbackClass` (class tw-animate-css) dan `createMoveFeedback`, yang mengikuti satu kartu melalui tahap saving → exiting → entering. Pindah kartu yang lebih baru menghentikan yang lama, dan setiap jalan keluar membersihkan timer
    - `PipelineBoard.tsx` menahan board di layar selama tahap saving dan exiting (`holdsBoard`), lalu menampilkan board terbaru dari store setelah fade-out
    - `fetchPipeline` dan `updateStagePipeline` kini mengembalikan apakah board berhasil dimuat ulang, untuk membedakan "pindah berhasil" dari "board gagal dimuat ulang"
    - `DealCard` mendapat prop `isSaving` dan `isHighlighted`; keyframe `board-progress` di `app/globals.css`

#### 🐛 Bug Fix Halaman Error Saat Menggeser Kartu Antar Kolom

- **Deskripsi:**
  - **Masalah:** Menggeser kartu bolak-balik di dekat batas dua kolom bisa membuat halaman pipeline error dengan pesan "Maximum update depth exceeded". Error ini paling mudah terjadi pada kolom yang pendek
  - **Root Cause:**
    - Selama drag, kartu langsung dipindah ke setiap kolom yang dilewati sebagai preview. Setiap perpindahan mengubah isi kolom, dan karena semua kolom setinggi kolom tertinggi, tinggi kolom ikut berubah;
    - dnd-kit lalu mengukur ulang dan memilih target berdasarkan kartu terdekat (`closestCenter`), yang kini berada di kolom sebelumnya, sehingga kartu dipindah balik. Begitu terus sampai React menghentikannya
  - **Solusi:** Board tidak berubah selama drag. Kartu hanya mengikuti kursor, kolom di bawah kursor diberi sorotan, dan kartu baru dipindah saat dilepas, ke posisi tempat ia dilepas (dihitung sekali dari posisi kartu-kartu kolom tujuan, `dropIndex`). Kartu lain di kolom asal juga tidak lagi bergeser memberi ruang, karena urutan kartu ditentukan API
  - **Impact:** Halaman tidak lagi error saat menggeser kartu. Membatalkan drag (Escape atau dilepas di luar kolom) juga tidak meninggalkan kartu di kolom yang salah
  - **Technical Notes:** `onDragOver` di `PipelineBoard.tsx` hanya mencatat kolom di bawah kursor (`overStage`), dan `SortableContext` memakai strategi `keepInPlace`

#### 🎨 Kolom yang Sedikit Isinya Bisa Menerima Kartu di Seluruh Tingginya

- **Deskripsi:**
  - **Masalah:** Untuk memindahkan kartu ke kolom yang hanya berisi sedikit deal, user harus scroll jauh ke atas dan mendekatkan kartu ke deal-deal di kolom itu
  - **Root Cause:** Kolom tujuan dipilih dari kartu yang titik tengahnya paling dekat dengan kartu yang digeser. Kolom pendek hanya punya kartu di bagian atas, sehingga saat kartu digeser di bawah, kolom lain yang terpilih
  - **Solusi:**
    - kolom tujuan adalah kolom yang berada di bawah kursor, di sepanjang tingginya, termasuk area kosong di bawah kartu terakhir;
    - semua kolom kini setinggi kolom tertinggi (tetap dibatasi tinggi layar), sehingga area kosong itu terlihat sebagai bagian kolom;
    - kolom tujuan disorot selama kartu digeser di atasnya;
    - scrollbar di dalam kolom disembunyikan. Kolom tetap bisa di-scroll dengan mouse wheel, touchpad atau keyboard
  - **Impact:** Kartu bisa dilepas di bagian mana pun dari kolom tujuan tanpa scroll ke atas
  - **Technical Notes:** `columnCollision` di `components/pipeline/pipeline-board/boardMoves.ts` (`pointerWithin` hanya pada kolom, cadangan `rectIntersection`); `ColumnDropZone` di `DroppableColumn.tsx` kini berupa flex row agar kolom di dalamnya ikut setinggi board; utility baru `scrollbar-hide` di `app/globals.css`. Class `custom-scrollbar` dan `scrollbar-hide` yang sebelumnya dipakai board tidak pernah didefinisikan (tidak berefek); scroll horizontal board tetap menampilkan scrollbar seperti sebelumnya

#### 🧪 Testing

- **Deskripsi:**
  - **59 Test Baru:**
    - `components/pipeline/pipeline-board/moveFeedback.test.ts` (14): arah pindah kartu, class animasi (termasuk reduce motion), urutan tahap dengan fake timer, pindah kartu yang lebih baru, batal, dan unmount;
    - `lib/api/pipelines.board.test.ts` (7): query board dan Load More, key list diulang, nilai kosong dibuang, deteksi cursor yang ditolak;
    - `lib/store/pipeline/pipelineStore.test.ts` (16): satu request dengan semua filter, filter Status (termasuk All dan Load More), hasil berhasil/tidaknya muat ulang board dan pindah stage, jumlah/total/cursor dari API, response lama dibuang, reload diam-diam tanpa skeleton, Load More (menambah deal, cursor baru, filter board yang sama, tanpa duplikat, kolom yang sudah habis, cursor ditolak → board dimuat ulang, halaman dari board lama dibuang, error lain);
    - `components/pipeline/pipeline-board/boardMoves.test.ts` (15): posisi drop di kolom tujuan (atas, di antara kartu, bawah, kolom kosong), kolom tujuan dari posisi kursor (bukan kartu, di seluruh tinggi kolom pendek, cadangan saat kursor di antara kolom, di luar board), kolom dari id kartu, jumlah dan total ikut kartu, drag di kolom sendiri tidak mengubah apa pun;
    - `lib/helper/transformPipeline.test.ts` (6): `mapBoardStages`, menggantikan 6 test pengelompokan dan urutan lama;
    - `components/pipeline/pipeline-board/stageFilter.test.ts` (1): kolom yang dikosongkan berjumlah dan bertotal 0
  - **Diubah:** 7 test store yang ada kini memakai endpoint board
  - **Total:** 44 file test, 577 test lolos

---

## [1.111.0] - 2026-10-27

### Detail Versi 1.111.0

#### ✨ Produk Quotation Otomatis Terisi dari Pesanan Client

- **Deskripsi:**
  - **Isi Otomatis:** Saat memilih client di **Create Quotation**, daftar Products & Services langsung diisi dengan produk yang dipesan client, yaitu produk dari deal client tersebut yang berada di stage **Proposal**. Setiap baris berisi:
    - produk dan qty sesuai deal;
    - harga khusus client bila ada, selain itu harga katalog (tetap dihitung ulang oleh preview seperti biasa);
    - catatan deal di kolom **Catatan**
  - **Tetap Bisa Diedit:** Baris hasil isi otomatis adalah baris biasa. Produk, qty, catatan, diskon dan harga tetap bisa diubah, dan baris bisa dihapus atau ditambah
  - **Konfirmasi Sebelum Mengganti:** Bila sudah ada baris yang dipilih produknya, misalnya sales menambah produk manual lalu memilih atau mengganti client, muncul konfirmasi "Ganti daftar produk?". **Ganti dengan pesanan** mengganti semua baris, sedangkan **Biarkan** mempertahankan baris yang ada. Bila belum ada produk yang dipilih, daftar langsung diisi tanpa konfirmasi
  - **Catatan:**
    - hanya untuk quotation baru; quotation draft yang dibuka ulang tidak berubah, dan mengosongkan client tidak menghapus baris;
    - produk yang sudah diarsipkan tidak ikut diisi;
    - kolom Catatan baris ikut tercetak di PDF quotation, jadi catatan deal juga terlihat oleh client. Sales bisa mengubah atau menghapusnya sebelum mengirim
  - **Impact:** Sales tidak perlu lagi memasukkan produk satu per satu dari deal ke quotation
  - **Technical Notes:**
    - data dari `items` di `GET /quotations/lead`, yang berisi produk dari pipeline Proposal milik contact lead tersebut
    - `rowsFromLeadOrder`, `orderFillAction` dan `seedUnitPrice` di `lib/utils/quotationRows.ts`; `newRow` dipindah ke file yang sama dari `QuotationFormClient`
    - `handleClientDataChange` dan konfirmasi di `components/quotation/QuotationFormClient.tsx`; filter produk arsip (`isLeadItemOnSale`) dipakai bersama oleh pemilih produk
    - pemilihan produk manual di `ProductsServicesTable.tsx` memakai `seedUnitPrice` yang sama untuk harga awal
    - field `variant_values` dan `parent` ditambahkan ke tipe `QuotationLeadItem`, sesuai yang sudah dikirim BE

#### 🐛 Bug Fix Keterangan Dropdown Tampil Seperti Error

- **Deskripsi:**
  - **Masalah:** Di Create Quotation, keterangan di bawah **Kanal Penjualan**, **Deal terkait** dan **Mata Uang** berwarna merah seperti pesan error, dan keterangan Deal terkait menimpa label "Kurs yang dipakai" di bawahnya
  - **Root Cause:** Komponen bersama `AppSelect` selalu mewarnai keterangan dengan warna error, walaupun field tidak error. Selain itu tinggi pembungkusnya dikunci sesuai tinggi dropdown (misalnya 48px), sehingga label dan keterangan meluap ke baris berikutnya
  - **Solusi:** Keterangan kini berwarna abu-abu dan baru merah saat field error, sama dengan `AppInput`. Tinggi hanya diterapkan ke dropdown, sehingga keterangan mendorong baris di bawahnya
  - **Dampak ke Halaman Lain:**
    - keterangan dropdown di Settings katalog (Bulk Price Update, Discount Policies, Promotions) dan dialog kirim quotation ikut berwarna abu-abu;
    - pesan error dropdown di Add Deal, detail Lead dan pemilih produk quotation tetap merah, tetapi tidak lagi menimpa field di bawahnya
  - **Impact:** User bisa membedakan keterangan biasa dari pesan error
  - **Technical Notes:** `components/ui/app-select.tsx`

#### 🧪 Testing

- **Deskripsi:**
  - **13 Test Baru** (`lib/utils/quotationRows.test.ts`):
    - baris dari pesanan client: produk, qty, catatan, harga khusus atau katalog, varian, dan pesanan kosong (8);
    - kapan daftar langsung diisi, meminta konfirmasi, atau dibiarkan (3);
    - harga awal produk (2)
  - **Total:** 41 file test, 524 test lolos

---

## [1.110.0] - 2026-10-27

### Detail Versi 1.110.0

#### 🔒 Deal Won & Lost Bersifat Final

- **Deskripsi:**
  - **Update Pipeline Hanya Bisa Dilihat:** Deal di stage **Closed - Won** atau **Closed - Lost** tetap bisa dibuka dari kanban, tetapi semua field dan tombol **Update** dinonaktifkan. Di bawah judul modal tampil keterangan "This deal is closed (…). You can view it, but it can no longer be edited or moved."
  - **Tidak Bisa Dipindah Lagi:** Kartu Won/Lost tidak bisa digeser ke stage lain, termasuk dari Won ke Lost atau sebaliknya. Kartu tetap bisa diklik untuk melihat detailnya
  - **Konfirmasi Sebelum Menjadi Won/Lost:**
    - menggeser kartu ke kolom Won/Lost memunculkan konfirmasi "Move this deal to Closed - Won?" (atau Closed - Lost). **Cancel** mengembalikan kartu ke posisi semula tanpa memanggil API, dan **Yes, move it** menyimpan perpindahan;
    - menyimpan form Add Deal atau Update Pipeline dengan Deal Stage Won/Lost memunculkan konfirmasi "Save this deal as Closed - Won?" sebelum data dikirim
  - **Catatan:** Penguncian ini baru ada di frontend. Dokumentasi API DEV (1.145.0) tidak menyebut penolakan perubahan deal Won/Lost di `PATCH /pipelines/{id}/stage` maupun `PUT /pipelines/{id}`, jadi perlu diminta ke tim BE agar perubahan lewat API langsung juga ditolak
  - **Impact:** Deal yang sudah ditutup tidak berubah tanpa sengaja, dan user diingatkan sebelum menutup sebuah deal
  - **Technical Notes:**
    - `CLOSED_STAGES` dan `isClosedStage` di `lib/helper/transformPipeline.ts`; penulisan seperti "Closed-Won" atau huruf kecil ikut dikenali, dan `isDealExpired` memakai fungsi yang sama
    - prop `disabled` di `SortableDeal.tsx`; `requestStageMove` dan konfirmasi di `PipelineBoard.tsx`, dengan pengaman tambahan di `handleDragEnd` yang mengembalikan kartu bila asalnya stage tertutup
    - `isClosedDeal` di `AddDealModal.tsx` dinilai dari stage deal yang tersimpan, bukan dari isi form; submit dipisah menjadi `handleSubmit` (validasi dan konfirmasi) dan `submitDeal`

#### 🎨 UI/UX Enhancement: Tampilan Field Terkunci Seragam

- **Deskripsi:**
  - **Satu Gaya untuk Field Terkunci:** Semua field yang tidak bisa diubah di modal Add Deal dan Update Pipeline kini tampil sama dengan Product Name (input abu-abu)
    - Update Pipeline: SKU, yang sebelumnya memakai tampilan autocomplete nonaktif yang berbeda, kini sama dengan Product Name, Client/Account dan Assign To yang terkunci;
    - deal Won/Lost: Deal Stage, Expected Close Date (format "dd MMM yyyy"), Quantity dan Probability of Close Won memakai tampilan yang sama
  - **Notes Tanpa Placeholder di Update Pipeline:** Notes di Update Pipeline tidak bisa diubah, jadi saat kosong tidak lagi menampilkan "Add any relevant notes here..." yang terkesan bisa diisi. Placeholder tetap ada di Add Deal
  - **Impact:** User langsung bisa membedakan field yang bisa diisi dan yang hanya untuk dilihat
  - **Technical Notes:** komponen `LockedField` di `components/pipeline/AddDealModal.tsx`; kontrol yang bisa diedit (autocomplete, select, date picker) hanya dirender saat field bisa diubah

#### ✨ Kanban Sesuai Role User (melengkapi 1.108.0)

- **Deskripsi:**
  - **Belum Tercatat Sebelumnya:** Perubahan ini sudah masuk `dev` bersama 1.108.0, tetapi belum ada di CHANGELOG
  - **Daftar Deal per Role:** **Admin dan Manager** melihat semua deal perusahaan. Role lain (Staff, Super Admin dan role custom) hanya melihat deal yang di-assign ke dirinya, dan filter Assigned To disembunyikan untuk mereka
  - **Tanpa Kilasan Data:** Kanban baru dimuat setelah role user diketahui, sehingga Staff tidak sempat melihat deal milik orang lain
  - **Add Deal untuk Staff:** Pilihan Client/Account hanya berisi lead yang di-assign ke dirinya
  - **Assign To Terkunci:** Tampil sebagai input abu-abu berisi nama assignee, dengan keterangan "Only an Admin or Manager can change the assignee"
  - **Super Admin Dikeluarkan:** Berbeda dengan yang tertulis di 1.108.0, Super Admin tidak lagi bisa mengganti Assign To atau melihat semua deal. Role ini ada, tetapi bukan untuk fitur ini, dan BE juga hanya mengizinkan Admin dan Manager (Super Admin yang mengganti assignee akan ditolak 403)
  - **Catatan:** Sejak BE DEV 1.145.0, `GET /pipelines` juga dibatasi sesuai role di backend, termasuk statistiknya. Penyaringan di FE tetap dipertahankan sebagai pengaman tambahan
  - **Technical Notes:**
    - `scopeUserId` di `lib/store/pipeline/index.ts` dan `canSeeAllDeals` di `components/pipeline/dealAssignment.ts`; `PipelineClient` menunggu data auth sebelum fetch pertama
    - 5 test (prioritas scope di store, lead untuk Staff, `canSeeAllDeals`) sudah termasuk dalam total test 1.109.0

#### 🔄 Update Status Backend (dari 1.108.0 dan 1.109.0)

- **Deskripsi:**
  - **Assign To: Selesai di BE DEV (1.145.0).** `POST /pipelines` kini menerima `lead_id` (wajib) dan `assigned_to` (opsional, default PIC lead), dan `PUT /pipelines/{id}` menerima `assigned_to`. Aturan BE sama dengan FE:
    - hanya Admin/Manager yang boleh mengganti PIC (selain itu 403);
    - lead harus berstatus Contacted/Qualified, dan untuk role lain harus lead miliknya sendiri;
    - **sinkron PIC:** mengganti PIC memindahkan lead dan semua deal open lain dari lead itu, dan PIC baru mendapat notifikasi;
    - `assigned_to` yang dikirim ulang tanpa berubah tidak ditolak (dikonfirmasi BE), jadi FE aman selalu mengirimnya
  - **Notifikasi 5 Hari Sebelum Expired dan 5 Hari Sebelum Dihapus: Selesai (dikonfirmasi BE).** Keduanya berjalan sebagai job di backend, sehingga tidak tercantum di dokumentasi API. Mengklik notifikasinya membuka deal terkait (fitur 1.109.0), selama BE mengirim `entity_type = "pipeline"` dan `entity_id` = id deal
  - **Penghapusan Otomatis Deal Expired: Selesai (dikonfirmasi BE).** Deal expired dihapus 30 hari setelah `expected_close_date`, sesuai tag hitung mundur di kartu kanban (1.108.0). Proses ini juga berjalan sebagai job dan tidak tercantum di dokumentasi API
  - **⚠️ Production:** API PROD masih 1.144.3 dan belum menerima `assigned_to` maupun `lead_id`. **Assign To (1.108.0) jangan dirilis ke production sebelum BE PROD diperbarui.** Job notifikasi dan penghapusan di PROD juga perlu dipastikan bersama deploy BE tersebut
  - **Masih Perlu ke BE:** Penguncian deal Won/Lost di API (lihat fitur di atas)

#### 🧪 Testing

- **Deskripsi:**
  - **3 Test Baru:**
    - stage Won/Lost dikenali sebagai final dengan berbagai penulisan, sedangkan stage terbuka atau kosong tidak (`lib/helper/transformPipeline.test.ts`, 2);
    - Super Admin terkunci dari Assign To dan tidak melihat semua deal (`components/pipeline/dealAssignment.test.ts`, 1; test role lain disesuaikan)
  - **Total:** 40 file test, 511 test lolos

---

## [1.109.1] - 2026-10-27

### Detail Versi 1.109.1

#### ✨ Assigned To di Form Lead Mengikuti Role

- **Deskripsi:**
  - **Dropdown Assigned To** di form Add Lead dan Update Lead kini meminta daftar user dengan
    `GET /users?scope=lead_assignee`. Admin dan Manager melihat semua user, role lain (Staff dan
    role custom) hanya dirinya sendiri, sama dengan aturan BE yang menolak assign ke user lain
    (403)
  - Picker user lain (Support Workspace, Omnichannel, task, agent group, Add Deal) tidak berubah
  - **Butuh BE 1.146.0** (param `scope`). Di BE yang lebih lama param ini diabaikan dan semua
    user tetap tampil
  - **Impact:** Staff tidak lagi bisa memilih user lain lalu baru ditolak saat menyimpan
  - **Technical Notes:** param opsional `scope` (tipe `UserListScope`) di `fetchUsers`
    (`lib/api/users.ts`) dan `useUsers` (`lib/hooks/useUsers.ts`), ikut masuk `queryKey`

#### 🐛 Bug Fix Pilihan Assigned To Harus Diklik Dua Kali

- **Deskripsi:**
  - **Masalah:** Di form Add Lead dan Update Lead, memilih user di dropdown Assigned To baru
    berhasil pada klik kedua
  - **Root Cause:** Saat tombol mouse ditekan, input kehilangan fokus dan form menampilkan error
    validasi di bawahnya. Layout bergeser, sehingga saat tombol dilepas kursor sudah tidak di atas
    pilihan dan klik pertama hilang
  - **Solusi:** Pilihan dipilih saat `mousedown` dengan `preventDefault`, pola yang sama dengan
    picker contact di Update Lead
  - **Impact:** User langsung terpilih dengan sekali klik
  - **Technical Notes:** `components/lead-management/add-lead-form.tsx` dan
    `components/lead-management/lead-detail-modal.tsx`

---

## [1.109.0] - 2026-10-27

### Detail Versi 1.109.0

#### ✨ Notifikasi Deal Langsung Membuka Deal

- **Deskripsi:**
  - **Deep Link ke Deal:** Mengklik notifikasi deal, baik dari dropdown lonceng maupun halaman Notifications, kini membuka halaman Pipeline dan langsung menampilkan modal **Update Pipeline** untuk deal tersebut. Sebelumnya notifikasi hanya membuka halaman Pipeline tanpa membuka deal-nya
  - **URL Bersih:** Setelah modal terbuka, parameter `?deal=` dihapus dari URL, sehingga refresh halaman atau menutup modal tidak membuka deal itu lagi
  - **Catatan:** Bergantung pada BE mengirim `entity_type = "pipeline"` dan `entity_id` = id deal pada notifikasi deal. Notifikasi pengingat 5 hari sebelum expired dan sebelum dihapus (masih dikerjakan BE) akan ikut berfungsi bila memakai `entity_type` yang sama
  - **Impact:** User bisa langsung menindaklanjuti deal dari notifikasi tanpa mencarinya di kanban
  - **Technical Notes:**
    - `getNotificationRoute` di `lib/api/notifications.ts` memetakan `pipeline` ke `/sales/pipeline?deal=<id>`, atau ke `/sales/pipeline` bila tidak ada id
    - `PipelineClient` membaca `?deal` (`useSearchParams`) dan membuka modal setelah role user diketahui; halaman pipeline dibungkus `<Suspense>`

#### ✨ Filter Stage Kanban Bisa Memilih Lebih dari Satu

- **Deskripsi:**
  - **Pilihan Ganda:** Filter stage di kanban kini bisa memilih beberapa stage sekaligus, misalnya Prospect, Qualified dan Proposal. Dropdown tetap terbuka saat memilih, dan **All** menghapus semua pilihan
  - **Tampilan:** Kotak filter menampilkan chip berwarna untuk stage yang dipilih (maksimal 2, sisanya ditampilkan sebagai "+N")
  - **Catatan:** Kolom stage yang tidak dipilih dikosongkan, bukan dihilangkan, sehingga tata letak board tidak berubah. Filter lain yang memakai dropdown sejenis (Assigned To, tanggal, status lead) tetap satu pilihan
  - **Impact:** Sales bisa memantau beberapa tahap deal sekaligus tanpa berganti filter
  - **Technical Notes:**
    - komponen baru `components/pipeline/MultiSelectDealStage.tsx` (tampilan sama dengan `CustomDealStageSelect`, yang tidak diubah)
    - logika penyaringan di `filterStagesBySelection` (`components/pipeline/pipeline-board/stageFilter.ts`)

#### 🎨 UI/UX Enhancement: Loading Saat Membuka Modal Deal

- **Deskripsi:**
  - **Skeleton Loading:** Modal **Add Deal** dan **Update Pipeline** menampilkan skeleton berbentuk sama dengan form selama data pertama dimuat, sehingga tidak ada lompatan tata letak
    - Update Pipeline: menunggu detail deal, sehingga form kosong tidak sempat terlihat sebelum datanya masuk;
    - Add Deal: menunggu daftar SKU dan daftar leads pertama. Pencarian berikutnya tetap memakai indikator loading di field masing-masing
  - **Selama Loading:** Judul modal tetap tampil, tombol Cancel tetap aktif, dan tombol simpan dinonaktifkan
  - **Impact:** User tahu data sedang dimuat dan tidak menyimpan form yang belum lengkap
  - **Technical Notes:** `DealFormSkeleton` dan `isInitialLoading` di `components/pipeline/AddDealModal.tsx`

#### 🐛 Bug Fix Modal Update Pipeline Kosong Saat Deal Tidak Bisa Dibuka

- **Deskripsi:**
  - **Masalah:** Bila detail deal gagal dimuat, modal Update Pipeline tetap terbuka dengan form kosong
  - **Root Cause:** Error saat memuat detail deal hanya menampilkan pesan, tanpa menutup modal
  - **Solusi:** Modal kini ditutup dan menampilkan pesan "Deal not found or you no longer have access" (404) atau "Failed to load latest deal details." untuk error lain. Kasus ini terjadi misalnya saat membuka notifikasi untuk deal yang sudah dihapus, atau deal milik user lain bagi role Staff
  - **Impact:** User tidak lagi melihat form kosong yang membingungkan

#### 🧪 Testing

- **Deskripsi:**
  - **7 Test Baru:**
    - URL tujuan notifikasi deal, dengan dan tanpa id, serta jenis notifikasi lain yang tidak berubah (`lib/api/notifications.route.test.ts`, 3);
    - filter stage pilihan ganda: All, beberapa stage, kolom tidak hilang, dan penulisan nama stage (`components/pipeline/pipeline-board/stageFilter.test.ts`, 4)
  - **Total:** 40 file test, 508 test lolos

---

## [1.108.0] - 2026-10-26

### Detail Versi 1.108.0

#### ✨ Fitur Assign To di Add Deal & Update Pipeline (FE siap, menunggu BE)

- **Deskripsi:**
  - **Client/Account dari Leads:** Pilihan Client/Account di form Add Deal kini diambil dari daftar **Leads** berstatus **Contacted** dan **Qualified** (keputusan BO), bukan dari daftar contact. Setiap pilihan adalah satu lead, dengan keterangan status dan assignee di bawah nama client (misalnya "Qualified · Assigned to Sari"), sehingga client yang punya beberapa lead tetap bisa dibedakan
  - **Pencarian Client:** Menampilkan hingga 100 lead. Pencarian ke API hanya berjalan saat user mengetik, dengan debounce 1 detik setelah ketikan terakhir
  - **Field Assign To (wajib):** Nonaktif sampai lead dipilih, lalu otomatis terisi assignee lead tersebut
    - **Admin, Manager dan Super Admin** dapat mengganti assignee, baik saat Add Deal maupun Update Pipeline;
    - role lain (Staff dan role custom) terkunci ke assignee lead saat Add Deal, dan ke assignee deal saat Update Pipeline
  - **Update Pipeline:** Client/Account ditampilkan sebagai teks yang tidak bisa diubah, dan Assign To terisi assignee deal saat ini
  - **Status: menunggu BE.** FE sudah mengirim `assigned_to` (Add dan Update) serta `lead_id` (Add), tetapi `POST /pipelines` dan `PUT /pipelines/{id}` di API DEV (1.144.3) belum menerima kedua field tersebut. Saat ini BE masih meng-assign deal ke user yang membuatnya. Sinkronisasi assignee ke lead juga akan dikerjakan BE. **Jangan dirilis ke production sebelum BE siap**
  - **Impact:** Manager bisa langsung menentukan penanggung jawab deal sejak awal, dan deal selalu berasal dari lead yang sudah dihubungi atau terkualifikasi
  - **Technical Notes:**
    - `fetchDealLeads` di `lib/api/pipelines.ts` menyusun `lead_status=Contacted&lead_status=Qualified` secara manual (`URLSearchParams`), karena axios mengirim array sebagai `lead_status[]=` yang tidak dibaca FastAPI
    - aturan role di `components/pipeline/dealAssignment.ts` (`DEAL_ASSIGNER_ROLES`); pencocokan nama role mengabaikan huruf besar/kecil, spasi dan garis bawah, sehingga `super_admin` dari BE ikut dikenali
    - mapping lead ke pilihan dropdown di `components/pipeline/dealLeadOptions.ts`
    - field `assigned_to` dan `lead_id` di `CreatePipelineRequest` dan `reqBody`

#### ✨ Kanban Diurutkan Berdasarkan Probability of Close Won

- **Deskripsi:**
  - **Urutan per Kolom:** Kartu di setiap kolom kanban diurutkan dari Probability of Close Won terbesar ke terkecil, setiap kali data dimuat. Deal dengan nilai yang sama tetap mengikuti urutan dari API
  - **Badge Persentase:** Setiap kartu menampilkan persentase probability di samping nominal, dengan warna hijau (80–100%), kuning (40–60%) dan abu-abu (0–20%)
  - **Label Form:** "Probability of Close (%)" diganti menjadi "Probability of Close Won (%)"
  - **Catatan:** Diurutkan di FE karena `GET /pipelines` tidak memiliki parameter sort. Menggeser kartu di dalam satu kolom tetap hanya berubah di layar dan kembali ke urutan probability saat data dimuat ulang
  - **Impact:** Deal yang paling berpeluang menang selalu terlihat paling atas
  - **Technical Notes:** sorting di `transformPipelineResponse` (`lib/helper/transformPipeline.ts`); badge di `components/pipeline/pipeline-board/DealCard.tsx`

#### 🎨 UI/UX Enhancement: Penanda Deal Expired

- **Deskripsi:**
  - **Kartu Expired Transparan:** Deal yang masih di stage terbuka (Prospect sampai Proposal) dan sudah melewati `expected_close_date` ditampilkan transparan, lalu kembali jelas saat di-hover. Untuk saat ini status expired dihitung dari `expected_close_date`, bukan dari field `status` BE. Deal yang close hari ini belum dianggap expired, dan deal Closed - Won/Lost tidak pernah expired
  - **Tag Hitung Mundur Penghapusan:** Kartu expired memiliki strip penuh di tepi atas kartu berisi sisa hari sebelum deal dihapus, yaitu **30 hari setelah `expected_close_date`**
    - teks: "Expired · Deleted in N days", "Deleted tomorrow", "Deleted today", atau "Scheduled for deletion" bila tanggal hapus sudah lewat;
    - warna kuning saat sisa lebih dari 7 hari, merah saat 7 hari atau kurang
  - **Catatan:** Tag ini hanya tampilan. Proses penghapusan otomatis tidak tercantum di dokumentasi API, sehingga perlu dikonfirmasi ke BE
  - **Impact:** Sales langsung tahu deal mana yang perlu ditindaklanjuti sebelum terhapus
  - **Technical Notes:**
    - `isDealExpired`, `daysUntilDeletion` dan `EXPIRED_DEAL_RETENTION_DAYS` di `lib/helper/transformPipeline.ts`
    - field `is_expired` dan `days_until_deletion` di tipe `Deal`
    - strip di `DealCard.tsx` (Card `overflow-hidden` dan `pt-0` agar strip menempel di tepi atas)

#### 🐛 Bug Fix Filter Assigned To Tidak Ter-update

- **Deskripsi:**
  - **Masalah:** Setelah membuat deal untuk user yang belum punya deal, nama user tersebut baru muncul di filter Assigned To setelah halaman di-reload manual
  - **Root Cause:** Daftar filter (`GET /pipelines/active-users`) hanya dimuat sekali saat halaman Pipeline dibuka
  - **Solusi:** Daftar filter kini dimuat ulang setelah Add Deal, Update Deal, dan perpindahan stage berhasil. Pemuatan dilakukan tanpa loading global, sehingga board tidak menampilkan skeleton
  - **Impact:** Filter selalu sesuai dengan data deal terbaru tanpa reload
  - **Technical Notes:** opsi `isSilent` pada `fetchActiveUser` di `lib/store/pipeline/index.ts`

#### ⏳ Menunggu Backend

- **Deskripsi:**
  - **Notifikasi 5 Hari Sebelum Expired:** Notifikasi ke user 5 hari sebelum deal melewati `expected_close_date`. Menunggu BE
  - **Notifikasi 5 Hari Sebelum Dihapus:** Notifikasi ke user 5 hari sebelum deal expired dihapus (30 hari setelah `expected_close_date`). Menunggu BE
  - **Assign To:** Menunggu BE menambahkan `assigned_to` di `POST` dan `PUT /pipelines`, `lead_id` di `POST /pipelines`, serta sinkronisasi assignee ke lead. FE sudah siap

#### 🧪 Testing

- **Deskripsi:**
  - **27 Test Baru:**
    - urutan kanban per kolom, status expired dan hitung mundur penghapusan (`lib/helper/transformPipeline.test.ts`, 13);
    - filter Assigned To dimuat ulang setelah Add, Update dan pindah stage tanpa loading global (`lib/store/pipeline/pipelineStore.test.ts`, 4);
    - mapping lead ke pilihan Client/Account (`components/pipeline/dealLeadOptions.test.ts`, 4);
    - aturan role Assign To (`components/pipeline/dealAssignment.test.ts`, 3);
    - parameter request daftar leads (`lib/api/pipelines.leads.test.ts`, 3)
  - **Total:** 38 file test, 496 test lolos

---

## [1.107.3] - 2026-10-26

### Detail Versi 1.107.3

#### 🐛 Bug Fix Import History: Loading Berulang dan Progress Tidak Ter-update

- **Deskripsi:**
  - **Tanpa Loading Saat Auto-refresh:** Modal Import History (halaman Subscribers dan detail Mailing List) tidak lagi menampilkan loading setiap kali auto-refresh berjalan. Loading hanya muncul saat modal pertama dibuka, saat ganti halaman, atau saat mencari. Ikon tombol Refresh tetap berputar sebagai tanda data sedang diperbarui
  - **Progress dan Status Live:** Angka Processed, Created, Skipped dan Failed serta status job (misalnya Processing → Completed) kini langsung berubah di tabel setiap auto-refresh, tanpa perlu menutup dan membuka ulang modal, dan tanpa posisi scroll berpindah
  - **Pagination Bernomor:** Tabel kembali memakai nomor halaman (10/25/50/100 per halaman) seperti desain awal modal ini, menggantikan "muat lagi" saat di-scroll
  - **Root Cause:**
    - tabel menerima `isLoading || isFetching`, padahal `isFetching` menyala setiap kali polling berjalan (sudah ada sejak modal dibuat);
    - sejak lazy pagination SuperTable (3 Sep 2026), `pagination: true` berarti infinite scroll. Mode ini hanya mengganti baris jika jumlah baris atau id baris pertama/terakhir berubah, sehingga progress job yang sama tidak pernah tampil. Auto-refresh juga hanya memuat ulang potongan data terakhir yang dimuat
  - **Impact:** User bisa memantau proses import secara real time tanpa tabel berkedip, dan status di tabel selalu sesuai dengan daftar subscriber yang ikut diperbarui saat job selesai
  - **Technical Notes:**
    - `isLoading={isLoading}` dan `features.pagination: "pages"` di `components/email-marketing/subscribers/modals/ImportHistoryModal.tsx`
    - mode `pages` membuat SuperTable menonaktifkan `useLazyRows`, sehingga baris langsung mengikuti data terbaru dari polling

#### 🧪 Testing

- **Deskripsi:**
  - **2 Test Baru:**
    - mode infinite scroll tetap menampilkan progress lama saat job yang sama di-polling (dokumentasi penyebab);
    - mode halaman langsung menampilkan progress terbaru tanpa loading
  - **Technical Notes:** `components/ui/super-table/hooks/useLazyRows.test.ts`

---

## [1.107.2] - 2026-10-24

### Detail Versi 1.107.2

#### 🎨 UI/UX Enhancement: Template Approved Tidak Bisa Dihapus

- **Deskripsi:**
  - **Delete per Baris:** Di halaman Template Broadcasting, item **Delete** di menu aksi (⋮) kini nonaktif untuk template berstatus **Approved**, dengan keterangan "Approved templates cannot be deleted" di bawah label. Template dengan status lain (Not submitted, Received, Pending, Rejected, Paused, Disabled) tetap bisa dihapus
  - **Delete Massal:** Tombol **Delete (N)** di aksi massal nonaktif jika ada satu atau lebih template Approved yang ikut dicentang, walaupun template lain yang dicentang berstatus lain. Tooltip menyebut berapa template Approved yang terpilih dan meminta user menghapus centangnya. Tombol Duplicate massal tetap aktif
  - **Alasan:** Template Approved sudah aktif di WhatsApp dan bisa sedang dipakai oleh broadcast, jadi tidak boleh terhapus tanpa sengaja dari daftar
  - **Catatan:** Ini penjagaan di frontend. Dokumentasi `DELETE /broadcast-templates/{id}` tidak menyebut larangan menghapus template Approved, jadi penolakan di backend perlu dikonfirmasi ke tim BE
  - **Technical Notes:**
    - aturan di `components/whatsapp-marketing/templates/templateDeletion.ts` (`isDeletableTemplate`, `bulkDeleteBlockReason`)
    - dipakai di `BroadcastTemplatesTable.tsx` (`disabled` di row action dan tombol bulk delete)

#### 🧪 Testing

- **Deskripsi:**
  - **4 Test Baru:**
    - template Approved tidak bisa dihapus, sedangkan semua status lain bisa;
    - delete massal diblokir jika ada 1 atau lebih template Approved yang terpilih, dengan pesan yang menyebut jumlahnya;
    - delete massal diizinkan jika tidak ada template Approved
  - **Technical Notes:** `components/whatsapp-marketing/templates/templateDeletion.test.ts`

---

## [1.107.1] - 2026-10-24

### Detail Versi 1.107.1

#### 🐛 Bug Fix Sorting Tabel WhatsApp Marketing (Sekarang Lewat API)

- **Deskripsi:**
  - **Modal Statistik Broadcast (tabel Recipients Status):** Sebelumnya klik header kolom hanya mengurutkan 5 baris di halaman yang sedang tampil. Sekarang diurutkan oleh backend dengan `sort_by` / `sort_order` untuk kolom Name, Phone Number dan Status. Status diurutkan berdasarkan tahap pengiriman (Pending → Sent → Delivered → Read → Failed), bukan abjad. Kolom Error Message tidak bisa diurutkan
  - **Broadcasting WA:** Kolom **Target** tidak lagi bisa diurutkan. `GET /broadcasts` hanya mendukung `name`, `status` dan `created_at`, sehingga sorting Target selama ini diam-diam diabaikan backend. Broadcast Name, Status dan Created tetap diurutkan lewat API
  - **Recipients:** Kolom **Phone Number** dan **Position** tidak lagi bisa diurutkan. `GET /recipients` hanya mendukung `name`, `email`, `company`, `created_at` dan `updated_at`. Name dan Company tetap diurutkan lewat API
  - **Hanya Kunci yang Didukung:** Kunci sorting tiap endpoint dicatat di satu tempat, dan hanya kunci itu yang dikirim ke API. Sorting lama yang tersimpan di URL untuk kolom yang tidak didukung diabaikan, tidak lagi dikirim lalu diabaikan backend
  - **Root Cause:** Tabel di modal belum memakai sorting di server (`manualSorting`). Di Broadcasting WA dan Recipients, beberapa kolom bisa diklik padahal tidak termasuk kunci sorting API, dan backend memakai urutan default untuk kunci yang tidak dikenal tanpa memberi error
  - **Impact:** Urutan yang tampil selalu berlaku untuk seluruh data, dan tidak ada lagi kolom yang terlihat bisa diurutkan padahal tidak berfungsi
  - **Technical Notes:**
    - helper `toApiSort` di `lib/utils/apiSort.ts`
    - daftar kunci `BROADCAST_SORT_KEYS`, `WA_RECIPIENT_SORT_KEYS` dan `BROADCAST_RECIPIENT_SORT_KEYS` di `lib/types/whatsapp-marketing.ts`; tipe `WaRecipientSortBy` kini mengikuti daftar ini
    - parameter `sortBy`/`sortOrder` di `fetchBroadcastRecipients` dan `useBroadcastRecipients`
    - `manualSorting` di `ViewBroadcastStatsModal.tsx`
    - `enableSorting: false` di kolom yang tidak didukung (`BroadcastingWATable.tsx`, `RecipientsTable.tsx`)

#### 🎨 UI/UX Enhancement

- **Deskripsi:**
  - **Export Mengikuti Filter Status Kumulatif:** Backend kini membuat filter `status` di `GET /broadcasts/{id}/recipients` bersifat kumulatif, sama dengan angka di kartu: penerima yang sudah Read juga termasuk di Sent dan Delivered. Akibatnya jumlah baris export dari kartu Sent, Delivered dan Read sekarang sama dengan angka kartunya. Kolom Status di file menunjukkan tahap terakhir masing-masing penerima, jadi export Sent bisa berisi baris berstatus Delivered atau Read
  - **Pesan yang Diperbarui:** Peringatan saat tidak ada data dan catatan di kode tidak lagi menyebut bahwa jumlah baris bisa berbeda dari angka kartu (`ViewBroadcastStatsModal.tsx`, `recipientExport.ts`)

#### 🧪 Testing

- **Deskripsi:**
  - **9 Test Baru:**
    - sorting tabel penerima terkirim sebagai `sort_by`/`sort_order`, dan tidak dikirim jika tidak dipilih;
    - `toApiSort` hanya meneruskan kunci yang didukung endpoint, dan hanya kolom sorting pertama;
    - daftar kunci sorting tiap endpoint dicatat sebagai test
  - **Technical Notes:** `lib/api/whatsapp-marketing.recipients.test.ts`, `lib/utils/apiSort.test.ts`

---

## [1.107.0] - 2026-10-24

### Detail Versi 1.107.0

#### ✨ Export Penerima (CSV atau Excel) dari Kartu Statistik Broadcast WhatsApp

- **Deskripsi:**
  - **Kartu yang Bisa Diklik:** Di modal statistik broadcast (klik baris di halaman Broadcasting WA), kartu **Sent**, **Delivered** dan **Read** kini bisa diklik. Muncul menu untuk memilih format **CSV (.csv)** atau **Excel (.xlsx)**. Kartu **Failed** tidak termasuk
  - **Data yang Diexport:** Semua penerima broadcast yang status terakhirnya sama dengan kartu yang diklik, diambil dari endpoint yang sama dengan tabel penerima, `GET /broadcasts/{id}/recipients`, dengan `status=<status kartu>` dan `is_limit=false` (seluruh data tanpa pagination)
  - **Isi File:** Kolom tabel penerima lebih dulu dengan urutan yang sama (Name, Phone Number, Status), lalu Email, Company dan Updated At. Tanggal berformat `yyyy-MM-dd HH:mm` dan spasi berlebih dibuang. Nama file mengikuti pola `Broadcast_<nama>_<Status>_<tanggal>.csv` atau `.xlsx`
  - **Excel:** File selalu terbuka per kolom di Excel, WPS maupun Google Sheets, tanpa bergantung pada pengaturan pemisah regional seperti CSV. Nomor telepon tersimpan sebagai teks, sehingga tidak berubah menjadi `6.29E+12`. Lebar kolom menyesuaikan isi, header diberi filter, dan nama sheet mengikuti status
  - **Feedback:** Ikon unduh dan tooltip di setiap kartu, spinner selama export, serta toast yang menyebut jumlah baris yang diexport. Jika tidak ada data, muncul peringatan; jika gagal, muncul pesan error
  - **Catatan:** Angka di kartu berasal dari statistik log broadcast, sedangkan export memfilter berdasarkan status terakhir tiap penerima, jadi jumlah baris di file bisa berbeda dari angka kartu. Export juga tidak mengikuti pencarian atau filter tabel di bawahnya
  - **Impact:** Tim bisa langsung mengunduh daftar penerima yang sudah terkirim, diterima atau dibaca untuk ditindaklanjuti, tanpa menyalin dari tabel halaman per halaman
  - **Technical Notes:**
    - `fetchAllBroadcastRecipients` di `lib/api/whatsapp-marketing.ts`, berbagi logika request dengan `fetchBroadcastRecipients`, dengan timeout 120 detik untuk daftar besar
    - hook `useExportBroadcastRecipients` di `lib/hooks/useBroadcasts.ts`
    - utilitas `lib/utils/exportRows.ts` untuk CSV dan Excel, memakai `xlsx` yang sudah ada dan dimuat hanya saat diklik
    - definisi kolom dan nama file di `components/whatsapp-marketing/broadcasting-wa/recipientExport.ts`

#### 🧪 Testing

- **Deskripsi:**
  - **17 Test Baru:**
    - parameter request export (`status`, `is_limit=false`, tanpa `page`/`limit`);
    - tabel tetap `is_limit=true`;
    - penanganan error API;
    - isi kolom dan nama file (.csv dan .xlsx);
    - nilai kosong, serta nama yang mengandung koma atau tanda kutip;
    - file Excel dibaca ulang: nomor telepon tetap teks, lebar kolom dan filter header terpasang, nama sheet valid
  - **Technical Notes:** `lib/api/whatsapp-marketing.recipients.test.ts`, `lib/utils/exportRows.test.ts`, `components/whatsapp-marketing/broadcasting-wa/recipientExport.test.ts`

---

## [1.106.2] - 2026-10-23

### Detail Versi 1.106.2

#### 🐛 Bug Fix Data Tabel Tidak Terbarui Setelah Aksi (WhatsApp Marketing)

- **Deskripsi:**
  - **Halaman Terdampak:** Template Broadcasting, Broadcasting WA, Recipients, dan Group Broadcasting
  - **Gejala:** Setelah Duplicate, Create atau Import, data baru tidak muncul. Setelah Delete, data yang dihapus masih tampil. Setelah Edit, perubahan baru terlihat setelah refresh (F5)
  - **Root Cause:** Tabel lazy (SuperTable) menyimpan semua batch yang sudah dimuat, tetapi setelah aksi hanya batch terakhir yang di-refetch. Data baru masuk ke batch 1, sehingga tidak pernah tampil. Selain itu, perubahan isi baris yang tidak mengubah id dianggap "tidak berubah"
  - **Solusi:** Setelah aksi berhasil, batch 1 di-refetch dan daftar dimulai ulang dari batch 1. Modal Create/Edit/Import memberi sinyal ke halaman hanya saat simpan berhasil, sehingga Cancel tidak memicu reload
  - **Group Broadcasting:** Query daftar dan aksi Duplicate dipindah dari tabel ke halaman. `refreshTrigger`, yang tidak pernah dibaca oleh tabel, dihapus
  - **Impact:** Hasil setiap aksi langsung terlihat tanpa refresh halaman, termasuk setelah user scroll lebih dari 25 baris
  - **Technical Notes:** `lib/hooks/useListRefresh.ts` (baru), `*Client.tsx` di `templates/`, `broadcasting-wa/`, `recipients/`, `group-broadcasting/`, serta prop `onSaved` di `AddBroadcastModal.tsx` dan `EditBroadcastModal.tsx`

#### 🐛 Bug Fix Klik Menu Aksi Ikut Membuka Detail

- **Deskripsi:**
  - **Gejala:** Memilih item di menu aksi (⋮), atau klik di luar menu untuk menutupnya, ikut membuka detail baris (popup statistik atau halaman detail)
  - **Root Cause:** Menu dirender lewat portal di luar `<tr>`. Event klik React tetap merambat ke baris, sedangkan pengecekan yang lama hanya melihat struktur DOM
  - **Impact:** Berlaku untuk semua tabel SuperTable yang punya klik baris dan menu aksi
  - **Technical Notes:** `components/ui/super-table/hooks/useTableConfig.tsx`

#### 🐛 Bug Fix Hapus Massal Template Selalu Gagal

- **Deskripsi:**
  - **Root Cause:** Frontend memanggil `DELETE /broadcast-templates` dengan body berisi daftar id, padahal endpoint itu tidak ada di backend (405), sehingga tidak ada template yang terhapus
  - **Solusi:** Template dihapus satu per satu lewat `DELETE /broadcast-templates/{id}` secara berurutan. Jika sebagian gagal, pesan error menyebut jumlahnya, dan proses berhenti saat sesi habis (401)
  - **Technical Notes:** `lib/hooks/useBroadcastTemplates.ts`

#### 🐛 Bug Fix Halaman Template Broadcasting

- **Deskripsi:**
  - **"No templates found" Saat Halaman Dibuka:** Selama daftar akun WhatsApp dimuat, tabel kini menampilkan skeleton. Jika API akun gagal, tampil pesan error dengan tombol Retry
  - **Ganti Akun WhatsApp:** Template dari dua akun tidak lagi tercampur setelah scroll, karena tabel direset setiap kali akun berganti
  - **Technical Notes:** `components/whatsapp-marketing/templates/BroadcastTemplatesClient.tsx`

#### 🐛 Bug Fix Posisi Scroll Tabel

- **Deskripsi:**
  - **Setelah Aksi:** Posisi scroll yang diingat tabel kembali bisa dipulihkan setelah user melakukan aksi lalu kembali ke halaman. Prop baru SuperTable, `restartKey`, memulai ulang daftar tanpa mengubah identitas daftar, berbeda dengan `resetPageKey`
  - **Logout/Login:** Memori posisi dan URL daftar di sessionStorage dibersihkan saat login dan logout. Sesi baru, termasuk user lain di tab yang sama, mulai dari atas dan tidak membawa kata kunci pencarian sesi sebelumnya
  - **Technical Notes:** `components/ui/super-table/SuperTable.tsx`, `types.ts`, `hooks/useTableState.ts`, `lib/utils/listMemory.ts` (baru), `lib/context/AuthContext.tsx`

#### 🎨 UI/UX Enhancement

- **Deskripsi:**
  - **Indikator Loading Setelah Aksi:** Progress bar tampil sejak Duplicate, Delete, Create atau Edit diklik sampai daftar terbaru selesai dimuat. Sebelumnya tidak ada tanda apa pun. Data lama tetap tampil selama proses

#### 🚀 Peningkatan Performa

- **Deskripsi:**
  - **Satu Request per Aksi:** Hook mutation hanya menandai data list sebagai basi (`markListsStale`), dan halaman yang mengambil ulang batch 1. Sebelumnya satu aksi bisa memicu 2 request (page 1 dan page 2), dan hapus massal broadcast memicu satu request list untuk setiap baris
  - **Technical Notes:** `lib/hooks/useBroadcastTemplates.ts`, `useBroadcasts.ts`, `useWaRecipients.ts`, `useGroupBroadcasts.ts`

#### ♻️ Refactor

- **Deskripsi:**
  - **Modul Bersama `useListRefresh`:** Logika loading dan refresh setelah aksi, yang sebelumnya disalin di empat halaman, kini menjadi satu modul (`lib/hooks/useListRefresh.ts`) yang bisa dipakai tabel lazy lain
  - **Group Broadcasting:** `GroupBroadcastingTable` kini hanya komponen tampilan, sedangkan query dan aksi dikelola `GroupBroadcastingClient`, sama seperti halaman lain

#### 🔧 Configuration

- **Deskripsi:**
  - **Fitur Data Intelligence yang Belum Dirilis Disembunyikan:** Tiga fitur yang sudah ada di kode tetapi belum boleh tampil di production kini tersembunyi secara default:
    - **Prospecting:** menu di sidebar Data Intelligence disembunyikan, dan halaman `/data-intelligence/prospecting` serta `/data-intelligence/prospect/[id]` menampilkan 404 walaupun dibuka langsung lewat URL
    - **Kredit "Unlimited (dev)":** ikut tersembunyi karena hanya tampil di dalam halaman Prospecting
    - **Website Intelligence:** kartu "Crawl website" di Company 360 → Overview tidak dirender, sehingga crawl tidak bisa dipicu
  - **Cara Mengaktifkan:** Fitur hanya tampil jika `NEXT_PUBLIC_ENABLE_DATA_INTEL_PREVIEW=true`. Variabel yang tidak diisi, kosong, atau bernilai lain membuat fitur tetap tersembunyi. Nilai dibaca saat build, jadi perubahan baru berlaku setelah deploy ulang
  - **Impact:** Isi `dev` bisa dirilis ke staging/production tanpa fitur yang belum disetujui ikut terlihat oleh user
  - **Technical Notes:** `lib/config/featureFlags.ts` (baru), `components/layout/Sidebar.tsx`, `app/(app)/data-intelligence/prospecting/page.tsx`, `app/(app)/data-intelligence/prospect/[id]/page.tsx` (kini server component), `components/data-intelligence/company-profile/CompanyProfile360Client.tsx`, `.env.example`

#### 🧪 Testing

- **Deskripsi:**
  - **101 Test Baru:**
    - unit test `useListRefresh` dan `listMemory`;
    - skenario loading dan error API di halaman template;
    - perilaku batch `useLazyRows`;
    - simulasi alur lengkap untuk keempat halaman: setiap aksi tepat 1 request, dan tidak ada frame "No ... found" yang sempat tampil
  - **Technical Notes:** `lib/hooks/useListRefresh.test.ts`, `lib/utils/listMemory.test.ts`, `lib/hooks/useBroadcastTemplates.loading.test.ts`, `components/ui/super-table/hooks/useLazyRows.test.ts`, dan `*.flow.test.ts` di keempat folder halaman

---

## [1.106.1] - 2026-10-23

### Detail Versi 1.106.1

#### 🐛 Bug Fix Redirect Setelah Login

- **Deskripsi:**
  - **Redirect Login:** User sekarang diarahkan ke `/dashboard` setelah login (sebelumnya `/analytics/dashboard`), sesuai permintaan BO
  - **Root Cause:** Regresi dari redesain login (`87e97cd`, 2026-08-31) yang tidak mengikuti perpindahan halaman utama ke `/dashboard` di middleware (`f246361`, 2026-08-19)
  - **Redirect Cadangan:** Redirect di landing page untuk user yang sudah login juga diarahkan ke `/dashboard`, supaya konsisten dengan middleware dan halaman login
  - **Impact:** User tanpa permission `analytics` tidak lagi mendarat di halaman yang menunya disembunyikan untuk mereka
  - **Technical Notes:** `app/(marketing)/(auth)/login/page.tsx`, `components/home/HomeClient.tsx`

#### 🐛 Bug Fix Filter Status Statistik Broadcast WhatsApp

- **Deskripsi:**
  - **Filter Status Penerima:** Daftar penerima di modal statistik broadcast bisa difilter berdasarkan status (Pending, Sent, Delivered, Read, Failed). Status Pending juga mencakup penerima yang belum punya log pengiriman
  - **Server-side Filtering:** Filter dikirim ke backend lewat parameter `status` di `GET /api/v1/broadcasts/{broadcast_id}/recipients`, sehingga hasilnya akurat di semua halaman (pagination), bukan hanya di halaman yang sedang tampil
  - **Tanpa Filter:** Pilihan "Semua status" tidak mengirim parameter `status`, sehingga semua penerima ditampilkan
  - **Pagination Eksplisit:** Request selalu mengirim `is_limit=true`, sehingga tabel tetap memakai pagination server-side dan tidak bergantung pada default backend (`is_limit=false` mengambil semua data sekaligus)
  - **Impact:** User bisa langsung melihat penerima yang gagal atau belum terkirim tanpa menelusuri seluruh daftar
  - **Technical Notes:** `components/whatsapp-marketing/broadcasting-wa/modals/ViewBroadcastStatsModal.tsx`, `lib/api/whatsapp-marketing.ts`, `lib/hooks/useBroadcasts.ts`

#### 🎨 UI/UX Enhancement

- **Deskripsi:**
  - **Halaman 404:** Label tombol kedua diubah dari "Dashboard" menjadi "Analytics Dashboard" agar sesuai dengan tujuannya (`/analytics/dashboard`). Link-nya tidak berubah (`app/not-found.tsx`)

#### 🧪 Testing

- **Deskripsi:**
  - **Middleware Route Test:** Ekspektasi redirect user yang sudah login diperbarui menjadi `/dashboard`, sesuai dengan `middleware.ts` (`lib/tests/middleware-routes.test.ts`)

---

## [1.22.1] - 2026-08-02

### 🐛 Fix

- **Google Maps Attribution**: Search results and the company profile page now show a "via Google" tag whenever a result's data came from Google Maps, as required by Google Maps Platform's terms of use. Added `GoogleAttributionTag`, wired in next to the existing confidence badge.

## [1.22.0] - 2026-08-01

### ✨ Features

- **Integrations Settings**: New "Integrations" page under Admin → Settings where a company can plug in their own Google Maps or Groq (LLM) API key instead of relying on the shared platform key - includes test-connection with a live status/log view, mirroring the existing Mail Server settings UX.
- **Confidence Badges**: Search results, the company profile page, and the company table now show a confidence badge (Verified / High / Medium / Low / Manually Added) indicating how much to trust a given result - e.g. Google Maps results are marked "Verified", an AI-inferred result with no confirmed domain is marked "Low Confidence".

## [1.21.0] - 2026-07-31

### ✨ Features

- **"My Top Companies"**: Renamed the "Industry Leaders" tab inside My Target Companies to "My Top Companies", now calling the renamed `/company-intelligence/my-top-companies` API — avoids confusion with the separate, market-wide "Industry Leaders" search flow which keeps its existing name and route.

### 🐛 Bug Fixes

- **Individual Page Pagination**: Replaced the client-side "fetch every page from the API, then paginate in the browser" approach with real server-side pagination. Previously, opening the Individual page issued a full sweep of every matching page (100 rows at a time) before showing a single card — now it fetches exactly one page per interaction.
- **`revenue` Field Type**: Fixed the `revenue` field on `CompanyIntelligenceItem`/`CompanyIntelligenceProfileResponse` from `string` to `number | null` to match what the API actually returns; updated the one dependent mapper to convert explicitly instead of relying on incidental type coercion.
- **Dead Navigation Links**: Fixed/removed hardcoded `.../1` navigation links left over from a duplicate mockup page tree, including a "View All Employees" link that no longer had a real destination.

### 🧹 Cleanup

- **Removed Duplicate & Mockup Pages**: Deleted the duplicate `/omnichannel/company-intelligence` route tree and three unreachable mockup detail pages (company, activity, key-people) that only ever rendered hardcoded "Acme Inc." placeholder data, along with the card components and mock data files that existed solely to feed them.
- **Removed Dead UI**: Removed a non-functional "Add Company" button (no handler; redundant with the existing per-row and bulk save-to-CRM actions) and a fake client-side "estimated result count" computed against a small hardcoded mock array that could never match real results.
- **Naming Consistency**: Renamed the sidebar nav label "Company" to "My Target Companies" to match the page's own title; fixed a "Data Inteligence" typo; removed an unused, zero-importer sidebar nav config file.
- **Language Consistency**: Normalized mixed Indonesian/English copy across the Target Customer search/filter/results flow to English, matching the dominant convention used elsewhere in the app.

## [1.20.6] - 2026-07-31

### 🐛 Bug Fixes

- **Notification Click Navigation**: Clicking a notification (both the dropdown panel and the full `/notifications` page) now actually navigates to the relevant page instead of only marking it as read - covers omnichannel conversations, internal chat, tickets, pipeline, and leads.
- **Omnichannel Conversation Routing**: Notification clicks for omnichannel conversations now land in the actual three-panel workspace (`/omnichannel`, contacts + conversation + details) instead of a bare standalone conversation page.
- **Omnichannel Conversation Resolution**: Fixed the center panel not loading a conversation when it wasn't among the 20 most recent in the default inbox listing (affects both deep-linked and search-selected contacts).
- **Omnichannel Channel Tab Switching**: Fixed the Email tab showing WhatsApp messages for contacts with both channels - conversation matching is now scoped to the active WhatsApp/Email tab, with a safety-net guard against ever displaying the wrong channel's messages.
- **Notification Navigation Reliability**: Switched notification clicks to a full page navigation instead of client-side routing, guaranteeing a fresh page state on every click regardless of the currently open page.

## [1.20.5] - 2026-07-31

### 📝 Documentation

- **Email Template Guide in Editor**: Added a "Panduan Template Email Aman" guide dialog accessible from the campaign HTML editor (Simple Editor and Visual Builder tabs), covering table-based layout patterns, safe vs. risky CSS, image/gradient guidance, and a pre-send testing checklist for anyone authoring campaign email content.

## [1.20.4] - 2026-07-30

### ✨ Features

- **Campaign Failure Reason & Resend**:
  - Campaign type now carries `failure_reason` from the API; shown as a tooltip on the "Failed" status chip in the campaigns table (which previously had no dedicated styling for that status) and as an error banner in the campaign stats modal.
  - Added a Resend action (table row + stats modal) for campaigns in `Failed` status, calling the update-campaign endpoint with `{action: 'send'}` to requeue delivery without recreating the campaign.

## [1.20.3] - 2026-05-18

### 🛠️ Refactor & Enhancements

- **Client Logos Layout Alignment & Full-Width Viewport**:
  - Restructured `ClientLogos` component to match the visual design and typography of `TrustedBy` using MUI `Box`, `Container`, and `Typography` elements.
  - Linked the title and subtitle texts to the shared localizations (`strings.trusted_by_title` and `strings.trusted_by_subtitle`).
  - Constrained the header layout inside `<Container maxWidth="lg">` while allowing the infinite marquee track to sit outside the boundary, rendering at full-width viewport.

## [1.20.2] - 2026-05-18

### 🛠️ Refactor & Enhancements

- **Infinite Scroll Client Logos**:
  - Replaced legacy `framer-motion` implementation with high-performance CSS animations configured directly in Tailwind CSS v4 `@theme`.
  - Added seamless `--animate-scroll-left` and `--animate-scroll-right` infinite marquee animations.
  - Added `@utility pause-on-hover` to temporarily freeze the scrolling track when hovered.
  - Added `@utility mask-gradient` with cross-browser `mask-image` gradient to smoothly fade out logo tracks on the left and right edges.

## [1.20.1] - 2026-05-12

### ✨ Added

- **Automated Table Refresh**:
  - Implemented automatic data synchronization that triggers a refetch of the Subscribers and Mailing List tables as soon as a bulk import job status transitions to `Completed`.
- **Targeted History Filtering**:
  - Enhanced the Import History modal on the Mailing List detail page to automatically filter jobs by the specific `mailing_list_ids`, ensuring users only see relevant import logs.

### 🛠️ Refactor & Enhancements

- **API & Hook Optimization**:
  - Updated `fetchBulkJobs` and `useBulkJobs` to support multi-dimensional filtering via `mailing_list_ids` query parameters.
- **UI Localization**:
  - Updated auto-refresh interval labels to English for consistency with the global UI (e.g., "Off", "Very Fast", "Medium").

## [1.20.0] - 2026-05-11

### ✨ Added

- **Dynamic Import Monitoring**:
  - **Custom Refresh Intervals**: Added a dropdown to the Import History modal to control the auto-refresh speed (Manual, 2s, 5s, 10s, 30s).
  - **Persistence**: Refetch settings are now saved in `localStorage` and uniquely identified by page/target context.
- **Enhanced Message Reporting**:
  - **Bulleted List Display**: Bulk job messages are now rendered as a clean bulleted list for better readability of multi-line logs.
  - **Immersive Tooltips**: Implemented a scrollable tooltip on hover for long message lists, featuring truncation and a gradient fade-out in the table cell.
- **Mailing List UX Parity**:
  - **History Access**: Added "Import History" access to the Mailing List detail page, allowing users to track mailing-list-specific jobs.

### 🐞 Fixed

- **Hydration Synchronization**: Resolved a bug where the UI refresh interval would drift or default incorrectly due to SSR/CSR state mismatch.
- **Polling Stability**: Added a mounting guard to prevent background polling from starting before the client environment is fully initialized.

### 🛠️ Refactor & Enhancements

- **Universal Modal**: Refactored `ImportHistoryModal` to be fully reusable across different modules with target-based filtering.
- **Type Accuracy**: Updated `BulkJob` interface to support plural `messages` array for complex job reporting.

## [1.19.1] - 2026-05-11

### ✨ Added

- **Mailing List Search Enhancements**:
  - Added `search` query parameter support for Mailing List Campaigns API.
  - Integrated debounced search for campaigns within the Mailing List detail page.

### 🛠️ Refactor & Enhancements

- **UI Performance & Transitions**:
  - Implemented `keepPreviousData` in mailing list hooks to prevent full-page refreshes during search and pagination.
  - Refined loading state logic to maintain table visibility during refetches while showing subtle background indicators.
  - Removed redundant client-side filtering for campaigns, optimizing data flow.

## [1.19.0] - 2026-05-09

### ✨ Added

- **Asynchronous Bulk Import System**:
  - Migrated subscriber import to an asynchronous background processing model for better scalability.
  - Implemented a modern success summary popup with detailed statistics (Created, Skipped, Failed).
- **Import History & Monitoring**:
  - **New Modal**: "Import History" modal to track the progress and status of all bulk import jobs.
  - **Real-time Updates**: Integrated 5-second polling to ensure job progress and status transitions are reflected instantly without page refresh.
- **Job Control Actions**:
  - **Interactive Actions**: Added ability to `Stop`, `Continue`, `Rollback`, and `Replay` bulk jobs directly from the history table.
  - **Dynamic UI**: Action buttons are dynamically rendered based on the job's state machine (e.g., Stop only for processing jobs, Replay for failed jobs).
- **Frontend Data Chunking**:
  - **Auto-Splitting**: Implemented automatic data chunking (10,000 rows per batch) to circumvent server-side payload limits and prevent 500 errors.
  - **Part Tracking**: Large imports are now split into parts (e.g., "Part 1/3") with aggregated success notifications.
  - **UI Guidance**: Added an info alert in the import preview when data exceeds the batch limit.

### 🛠️ Refactor & Enhancements

- **Subscriber Toolbar**: Improved responsiveness for action buttons (Add Subscriber, Import, History) to prevent wrapping on smaller screens.
- **Type Safety**: Updated `BulkJob` type definitions to support the complex status flow (Queued, Processing, Rollback, etc.).
- **Data Synchronization**: Added intelligent refetch delays after import submission to ensure UI consistency with asynchronous backend state.

## [1.18.4] - 2026-05-08

### 🐞 Fixed

- **Autocomplete Input**: Resolved multiple issues in `AddDealModal`, including the inability to clear selections, disappearing values during search, and potential crashes in the comparison logic.
- **Modal UX**: Integrated Focus Mode into the Edit Campaign modal and enabled vertical scrolling (overflow-y) for improved content visibility.

## [1.18.3] - 2026-05-07

### ✨ Added

- **Standardized API Error Handling**:
  - **New Component**: `ApiErrorDisplay` for rendering structured field-level validation errors.
  - **Fullscreen Error View**: Added a modal view for large error lists (e.g., bulk import failures) with professional formatting and field name cleanup.
- **Campaign Visual Builder Enhancements**:
  - **Focus Mode (Zen Mode)**: Added an immersive editing mode that hides the modal header and footer to maximize space for the Visual Builder.
  - **Quick Action Bar**: Integrated a floating header in Focus Mode with Subject/SMTP reference and "Save as Draft" / "Create & Send" shortcuts.

### 🛠️ Refactor & Enhancements

- **Pipeline Module UX**:
  - **Pre-fetching Options**: Updated `AddDealModal` to pre-fetch contacts and products immediately on open, removing the need to type before seeing the list.
  - **Persistent Search**: Improved autocomplete behavior to retain the full list when search input is cleared.
- **Visual Polish**:
  - Removed redundant dividers and borders in the Campaign Editor's Focus Mode for a seamless, distraction-free UI.
  - Standardized error message formatting across Email Marketing modules.

### 🐞 Fixed

- **TypeScript Type Safety**: Resolved union type mismatch errors (`string | any[]`) in campaign and subscriber modals.
- **JSX Architecture**: Fixed structural nesting and syntax errors in the Campaign Modal related to the new conditional rendering logic.
- **Editor Responsiveness**: Fixed height constraints in `EmailTabbedEditor` to ensure it correctly fills the screen in all display modes.

## [1.18.2] - 2026-04-21

### Fix

- **Smart Capture (Lead Magnets) Module Expansion**:
  - **Row Click Navigation**: Fixed the issue where clicking on a row in the Lead Magnets table was not navigating to the detail or edit page.
  - **Edit Button**: Removed the edit button from the Lead Magnets table as it was not needed.
  - **Wiring Conversions Column**: Wiring conversions column to the Lead Magnets table to display the number of conversions.

## [1.18.1] - 2026-04-20

### ✨ Added

- **Smart Capture (Lead Magnets) Module Expansion**:
  - **Mail Sender Selection**: Added mail sender selection to the Smart Capture creation form.
  - **Mail Sender Management**: Added mail sender management to the Smart Capture detail page.

### 🛠️ Refactor & Enhancements

- **Modular Component Architecture**: Refactored all Smart Capture creation tabs to be data-aware and reusable, enabling a shared codebase between Lead Magnet creation and editing workflows.
- **Cross-Component Navigation**: Integrated specialized row actions and preview triggers that bridge the gap between admin management and public-facing assets.
- **Visual Polish**: Applied premium SaaS aesthetics to the public magnet page, including micro-animations, glassmorphism effects, and secure data handling indicators.

### 📁 Created Files

- `components/smart-capture/detail/SmartCaptureDetailClient.tsx`
- `components/smart-capture/edit/EditSmartCaptureClient.tsx`
- `components/smart-capture/public/PublicMagnetClient.tsx`
- `components/smart-capture/detail/sections/DetailHeader.tsx`
- `components/smart-capture/detail/sections/PerformanceStats.tsx`
- `components/smart-capture/detail/sections/ConfigurationInfo.tsx`
- `components/smart-capture/detail/sections/CapturedLeadsTable.tsx`

### 📁 Modified Files

- `components/layout/AuthenticatedLayout.tsx`
- `components/smart-capture/LeadMagnetsTable.tsx`
- `components/smart-capture/create/RewardSetupTab.tsx`
- `components/smart-capture/create/DynamicFormTab.tsx`
- `components/smart-capture/create/OutreachHookTab.tsx`
- `components/smart-capture/create/EmbedShareTab.tsx`

## [1.18.0] - 2026-04-20

### ✨ Added

- **Smart Capture (Lead Magnets) Module Expansion**:
  - **Performance Dashboard**: Integrated a comprehensive detail page with real-time performance analytics including total views, validated leads count, and conversion rate tracking.
  - **Public Landing Page**: Deployed a high-conversion, mobile-optimized public landing page at `/m/[id]` featuring dynamic forms and instant reward delivery success states.
  - **Edit Wizard**: Implemented a full multi-tab editing experience (`Reward`, `Form`, `Hook`, `Share`) allowing users to modify existing lead magnets seamlessly.
  - **Capture Leads Analytics**: Added a dedicated "Captured Leads" table within the detail view utilizing the standardized `SuperTable` for easy data management.
  - **Public Access Logic**: Configured the application shell to allow bypass of authentication for magnet landing pages, ensuring prospects can access forms immediately.

### 🛠️ Refactor & Enhancements

- **Modular Component Architecture**: Refactored all Smart Capture creation tabs to be data-aware and reusable, enabling a shared codebase between Lead Magnet creation and editing workflows.
- **Cross-Component Navigation**: Integrated specialized row actions and preview triggers that bridge the gap between admin management and public-facing assets.
- **Visual Polish**: Applied premium SaaS aesthetics to the public magnet page, including micro-animations, glassmorphism effects, and secure data handling indicators.

### 📁 Created Files

- `app/smart-capture/detail/[id]/page.tsx`
- `app/smart-capture/edit/[id]/page.tsx`
- `app/m/[id]/page.tsx`
- `components/smart-capture/detail/SmartCaptureDetailClient.tsx`
- `components/smart-capture/edit/EditSmartCaptureClient.tsx`
- `components/smart-capture/public/PublicMagnetClient.tsx`
- `components/smart-capture/detail/sections/DetailHeader.tsx`
- `components/smart-capture/detail/sections/PerformanceStats.tsx`
- `components/smart-capture/detail/sections/ConfigurationInfo.tsx`
- `components/smart-capture/detail/sections/CapturedLeadsTable.tsx`

### 📁 Modified Files

- `components/layout/AuthenticatedLayout.tsx`
- `components/smart-capture/LeadMagnetsTable.tsx`
- `components/smart-capture/create/RewardSetupTab.tsx`
- `components/smart-capture/create/DynamicFormTab.tsx`
- `components/smart-capture/create/OutreachHookTab.tsx`
- `components/smart-capture/create/EmbedShareTab.tsx`

## [1.17.0] - 2026-04-15

### ✨ Added

- **Smart Capture (Lead Magnets) Module Expansion**:
  - **Performance Dashboard**: Integrated a comprehensive detail page with real-time performance analytics including total views, validated leads count, and conversion rate tracking.
  - **Public Landing Page**: Deployed a high-conversion, mobile-optimized public landing page at `/m/[id]` featuring dynamic forms and instant reward delivery success states.
  - **Edit Wizard**: Implemented a full multi-tab editing experience (`Reward`, `Form`, `Hook`, `Share`) allowing users to modify existing lead magnets seamlessly.
  - **Capture Leads Analytics**: Added a dedicated "Captured Leads" table within the detail view utilizing the standardized `SuperTable` for easy data management.
  - **Public Access Logic**: Configured the application shell to allow bypass of authentication for magnet landing pages, ensuring prospects can access forms immediately.

### 🛠️ Refactor & Enhancements

- **Modular Component Architecture**: Refactored all Smart Capture creation tabs to be data-aware and reusable, enabling a shared codebase between Lead Magnet creation and editing workflows.
- **Cross-Component Navigation**: Integrated specialized row actions and preview triggers that bridge the gap between admin management and public-facing assets.
- **Visual Polish**: Applied premium SaaS aesthetics to the public magnet page, including micro-animations, glassmorphism effects, and secure data handling indicators.

### 📁 Created Files

- `app/smart-capture/detail/[id]/page.tsx`
- `app/smart-capture/edit/[id]/page.tsx`
- `app/m/[id]/page.tsx`
- `components/smart-capture/detail/SmartCaptureDetailClient.tsx`
- `components/smart-capture/edit/EditSmartCaptureClient.tsx`
- `components/smart-capture/public/PublicMagnetClient.tsx`
- `components/smart-capture/detail/sections/DetailHeader.tsx`
- `components/smart-capture/detail/sections/PerformanceStats.tsx`
- `components/smart-capture/detail/sections/ConfigurationInfo.tsx`
- `components/smart-capture/detail/sections/CapturedLeadsTable.tsx`

### 📁 Modified Files

- `components/layout/AuthenticatedLayout.tsx`
- `components/smart-capture/LeadMagnetsTable.tsx`
- `components/smart-capture/create/RewardSetupTab.tsx`
- `components/smart-capture/create/DynamicFormTab.tsx`
- `components/smart-capture/create/OutreachHookTab.tsx`
- `components/smart-capture/create/EmbedShareTab.tsx`

## [1.16.0] - 2026-04-10

### ✨ Added

- **"Save As" Bulk Operation**: Implemented a powerful cross-entity migration feature that allows users to bulk-save Contacts, Subscribers, or Recipients as alternative target types.
- **Cross-Entity Targets**: Simplified data management by allowing entities to coexist as multiple types (Contact, Subscriber, and Recipient) without record duplication.
- **Reusable SaveAsModal**: Developed a modular modal component that dynamically adapts its options based on the source page (e.g., hiding the "Contact" option when saving from the Contacts page).
- **Green UI Action**: Introduced a new "success" (green) color variant for `AppButton` and applied it to the "Save As" action across all relevant tables for better visual distinction.

### 🛠️ Refactor & Enhancements

- **Global Table Integration**: Unified the bulk actions toolbar in `ContactTable`, `SubscribersTable`, and `RecipientsTable` to include the functional "Save As" trigger.
- **Localization Polish**: Standardized technical descriptions within the Save As workflow from Bahasa Indonesia to English for professional consistency.
- **API Versioning Integration**: New endpoints (`/api/v1/.../save-as`) implemented across all marketing modules with support for both `contact_ids` and `recipient_ids` payloads.
- **Auth Context Integration**: Secured CRM migration operations by integrating `useAuth` into the modal workflow, ensuring only authenticated tokens are used for cross-entity operations.

### 📁 Created Files

- `components/modal/SaveAsModal.tsx`

### 📁 Modified Files

- `lib/api/contacts.ts`
- `lib/api/email-marketing/subscribers.ts`
- `lib/api/whatsapp-marketing.ts`
- `components/contact/ContactTable.tsx`
- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `components/whatsapp-marketing/recipients/RecipientsTable.tsx`
- `components/ui/app-button.tsx`

## [1.15.8] - 2026-04-10

### 🛠️ Refactor & Enhancements

- **Price Page**: Updated the price page to remove some features which are not available yet.
- **Login Page**: Change language from Bahasa Indonesia to English.
- **Error Page**: Change language from Bahasa Indonesia to English.
- **Not Found Page**: Change language from Bahasa Indonesia to English.

### 📁 Modified Files

- `components/price/PricingCards.tsx`
- `app/auth/login/page.tsx`
- `app/error/page.tsx`
- `app/not-found/page.tsx`

## [1.15.7] - 2026-04-09

### ✨ Added

- **Premium Subscription UI**: Completely redesigned the "My Subscription" interface with a modern 2-card layout (Free Trial & Exclusive) featuring premium SaaS aesthetics.
- **Active Plan Indicators**: Added dynamic "ACTIVE" badges with pulse animations and card scaling effects to highlight the current active subscription.
- **WhatsApp Sales Integration**: Integrated WhatsApp-based call-to-actions for all plan upgrades with brand-consistent styling (#25D366).

### 🛠️ Refactor & Enhancements

- **Admin Settings Migration**: Moved Omnichannel account management from the general settings page to a centralized Admin area (`Admin > WhatsApp Accounts` and `Admin > Email Accounts`).
- **Sidebar Restructuring**: Updated the main navigation sidebar to reflect the new centralized account management structure under the Admin section.
- **Codebase Hardening**: Optimized the `SubscriptionClient` component by cleaning up dynamic API falls-back and standardizing layout structures.

### 🐛 Fixed

- **JSX Syntax Stability**: Resolved critical build errors related to "Unexpected token" and "JSX element has no corresponding closing tag" in the subscription module.
- **TypeScript Type Safety**: Fixed prop-type mismatches in MUI Buttons and resolved literal type comparison errors for `currentPlan` detection.

### 📁 Modified Files

- `components/subscription/SubscriptionClient.tsx`
- `components/layout/Sidebar.tsx`
- `app/admin/whatsapp-accounts/page.tsx`
- `app/admin/email-accounts/page.tsx`
- `app/omnichannel/settings/page.tsx` (Deleted)

## [1.15.6] - 2026-04-09

### ✨ Added

- **Duplicate Broadcast Functionality**: Added a "Duplicate" button to the Broadcast Table and Edit Broadcast modal, allowing users to clone existing campaigns.

### 🛠️ Refactor & Enhancements

- **UI Polish**: Updated the "Broadcast Details & Statistics" modal to hide the Template ID field for better UX.

### 📁 Modified Files

- `components/whatsapp-marketing/broadcasting-wa/BroadcastingWAClient.tsx`
- `components/whatsapp-marketing/broadcasting-wa/modals/ViewBroadcastStatsModal.tsx`

## [1.15.5] - 2026-04-08

### ✨ Added

- **WhatsApp Recipient Management Tab**: Enhanced the "Add New Recipient" modal to support "Buat Manual" and "Import dari Kontak" tabs natively, ensuring UI consistency with Email Marketing.
- **Broadcast Group Assignment**: Added a robust Multiple Select Autocomplete input to assign imported/manual contacts seamlessly directly into active Broadcast Groups.
- **Dynamic Stats Independent Reload**: The WhatsApp Broadcasting "View Details & Statistics" modal now fetches real-time isolated data via `useBroadcastDetail` (`/api/v1/broadcasts/{broadcast_id}`) with an inline "Reload Data" button for immediate campaign status sync without page reloads.
- **Error Status Transparency**: Injected a direct `Error Message` column into the Broadcast Recipients status table that prominently highlights message delivery failures or unmapped variables.

### 🛠️ Refactor & Enhancements

- **Global Contacts Bypass**: Integrated the `include_all` parameter across WhatsApp Marketing and Email Marketing contact importation hooks to securely fetch unfiltered global contacts (bypassing the `is_contact` default query limit).
- **Template Builder Polish**: Enforced a `read-only` (disabled) state on the "Template Language" dropdown selection specifically during Edit mode, safeguarding core template properties post-creation.

### 🐛 Fixed

- **TypeScript Strict Data Parsing**: Remedied the `Type 'Element' is not assignable to type 'string'` error generated in customized `AppAutocomplete` implementations and secured the `activeBroadcast` prop pipeline against uninitialized null-state errors in the detailed statistics view.

### 📁 Modified Files

- `lib/hooks/useContacts.ts`
- `lib/hooks/useBroadcasts.ts`
- `lib/api/contacts.ts`
- `lib/api/whatsapp-marketing.ts`
- `components/whatsapp-marketing/recipients/AddRecipientModal.tsx`
- `components/whatsapp-marketing/broadcasting-wa/modals/ViewBroadcastStatsModal.tsx`
- `components/whatsapp-marketing/templates/create/GeneralInfoCard.tsx`
- `components/whatsapp-marketing/templates/detail/TemplateDetailClient.tsx`
- `components/email-marketing/subscribers/modals/AddSubscriberModal.tsx`

## [1.15.4] - 2026-04-08

### ✨ Added

- **WhatsApp Message Preview**: Integrated a real-time WhatsApp-style mockup in both "Broadcast Details" and "Edit Broadcast" modals, allowing users to visualize how templates and dynamic variables will appear to recipients.
- **Pending Status Support**: Added visual support for the `pending` recipient status in the broadcast statistics table with a dedicated warning indicator.

### 🛠️ Refactor & Enhancements

- **Broadcast Detail Layout**: Redesigned the "Broadcast Details & Statistics" modal into a modern 2-column layout (Statistics/Info on the left, Message Preview on the right) with the recipient status table positioned at the bottom.
- **Edit Broadcast UI Sync**: Refactored the "Edit Broadcast" modal to achieve 100% parity with t1he "Create Broadcast" experience, including full support for Individual Contacts vs. Broadcast Groups and automated variable mapping.
- **API Versioning & Standardization**:
  - Migrated Broadcast Recipient fetching to the versioned `/api/v1` endpoint.
  - Updated the Broadcast update method to use **`PUT`** for backend consistency.
- **UI Refinements**:
  - Replaced underscores with spaces in labels (e.g., "Recipient Source") within the detail view for better readability.
  - Simplified the main Broadcast Table by hiding row selection checkboxes.
- **Cache Synchronization**: Implemented React Query invalidation to automatically refresh the recipient list in the statistics modal after editing a contact.

### 📁 Modified Files

- `lib/api/whatsapp-marketing.ts`
- `components/whatsapp-marketing/broadcasting-wa/modals/EditBroadcastModal.tsx`
- `components/whatsapp-marketing/broadcasting-wa/modals/ViewBroadcastStatsModal.tsx`
- `components/whatsapp-marketing/broadcasting-wa/BroadcastingWATable.tsx`

## [1.15.3] - 2026-04-08

### 🛠️ Refactor & Enhancements

- **TrustedBy Testimonials**: Updated the "Trusted By" carousel with real-world Indonesian corporate data, featuring executives from various industries.
- **Content Optimization**: Refined and trimmed testimonial text across all cards to ensure all UI elements (logos, 5-star ratings, names, and roles) remain perfectly visible within fixed-height containers.
- **Logo Visibility & Fixes**: Implemented dark-mode variants for light background visibility and resolved broken asset issues by sourcing verified image URLs directly from official company websites.

### 📁 Modified Files

- `components/layout/TrustedBy.tsx`

## [1.15.2] - 2026-04-07

### ✨ Added

- **Official Company Logos**: Replaced AI-generated placeholders with official logos for PT Sigap, PT Kansai Paint, PT Sunson Textile, PT Woori Consulting, and PT Megacon to ensure brand authenticity.
- **Logo Asset Management**: Created a dedicated `public/assets/logos/` directory to store high-quality official corporate assets for improved stability and performance.

### 🛠️ Refactor & Enhancements

- **TrustedBy Testimonials**: Updated the "Trusted By" carousel with real-world Indonesian corporate data, featuring executives from various industries.
- **Content Optimization**: Refined and trimmed testimonial text across all cards to ensure all UI elements (logos, 5-star ratings, names, and roles) remain perfectly visible within fixed-height containers.
- **Logo Visibility & Fixes**: Implemented dark-mode variants for light background visibility and resolved broken asset issues by sourcing verified image URLs directly from official company websites.

### 📁 Modified Files

- `package.json`
- `components/layout/TrustedBy.tsx`

## [1.15.1] - 2026-04-06

### ✨ Added

- **WhatsApp Marketing Recipients**: Simplified the recipient creation and update payloads by removing the redundant `recipient_type` field and standardizing the data structure for single and bulk operations.
- **Row-level Navigation**: Enhanced the Broadcast Templates table by enabling direct navigation to the detail page upon clicking a table row, improving the interaction flow.

### 🛠️ Refactor & Enhancements

- **Template Table Interaction**: Added a visual hover effect (underline) to campaign names and removed the redundant "Edit" button from the action column.
- **Navigation UX**: Updated the "Back" button in the template detail view to use a text variant with an arrow icon for a cleaner, more consistent interface.
- **Form Focus Stability**: Fixed a focus loss issue in the template creation form where inputs would unmount on every keystroke by refactoring sub-components to the top level.

### 🐛 Fixed

- **Product Price Formatting**: Fixed a bug in the product edit modal where backend prices with decimal points (e.g., `10000.00`) were incorrectly formatted as `1.000.000` instead of `10.000`.

### 📁 Modified Files

- `lib/types/whatsapp-marketing.ts`
- `components/whatsapp-marketing/recipients/AddRecipientModal.tsx`
- `components/whatsapp-marketing/recipients/ImportWaRecipientModal.tsx`
- `components/product/AddProductModal.tsx`
- `components/whatsapp-marketing/templates/create/TemplateFormContent.tsx`
- `components/whatsapp-marketing/templates/BroadcastTemplatesTable.tsx`
- `components/whatsapp-marketing/templates/detail/TemplateDetailClient.tsx`

## [1.15.0] - 2026-04-02

### ✨ Added

- **Broadcast Template Features**: Implemented core enhancements and visual refinements for the WhatsApp Broadcast Template module.
- **Inline Variable Samples**: Implemented direct editing of variable sample values (e.g., {{1}}) within the template creation and detail forms.
- **Character Counters**: Added real-time character count display (e.g., 50/1600) for WhatsApp template body fields in read-only mode.

### 🛠️ Refactor & Enhancements

- **Read-only Visual Overhaul**: Refined the "Content Configuration" section in template details with externalized labels, light-gray backgrounds, and muted borders for a professional disabled look.
- **Automatic Name Sanitization**: Updated the template name field to automatically convert spaces to underscores and enforce lowercase alphanumeric characters during input.
- **Dialog System Update**: Enhanced custom `DialogContent`, `DialogTitle`, and `DialogFooter` wrappers to properly forward the `sx` prop and other standard MUI attributes, resolving persistent TypeScript errors.

### 🐛 Fixed

- **Responsive Layout Overlap**: Fixed a layout bug in `GeneralInfoDetail` where long SID strings and template names would overlap in multi-column views on smaller screens using `word-break: break-word`.

### 📁 Modified Files

- `components/ui/dialog.tsx`
- `components/ui/app-input.tsx`
- `components/ui/app-textarea.tsx`
- `components/whatsapp-marketing/templates/create/TemplateFormContent.tsx`
- `components/whatsapp-marketing/templates/create/CreateTemplateClient.tsx`
- `components/whatsapp-marketing/templates/create/GeneralInfoCard.tsx`
- `components/whatsapp-marketing/templates/create/AddVariableSamplesModal.tsx`
- `components/whatsapp-marketing/templates/detail/TemplateDetailClient.tsx`
- `components/whatsapp-marketing/templates/detail/GeneralInfoDetail.tsx`

## [1.14.0] - 2026-04-01

### ✨ Added

- **WhatsApp Group Broadcast Detail**: Implemented a comprehensive detail page for WhatsApp groups with dual-tab navigation.
- **Recipient Management**: Added a dedicated "Recipients" tab with server-side pagination, search, and "Import/Add" functionality directly within the group context.
- **Campaign Statistics**: Added a "Broadcast (campaign) sent" tab listing all sent broadcasts with aggregated delivery stats (Sent, Delivered, Read, Failed).
- **Campaign Detail Modal**: Created `ViewBroadcastCampaignStatsModal` to visualize detailed WhatsApp campaign metrics, account info, and template variables.
- **Bulk Operations**: Implemented bulk deletion and bulk duplication for WhatsApp Broadcast Groups with integrated selection toolbar.
- **Contextual Imports**: Enhanced `AddRecipientModal` and `ImportWaRecipientModal` to support `target: 'broadcast_group'`, ensuring imported contacts are automatically linked to the active group.

### 🛠️ Refactor & Enhancements

- **Hook Optimization**: Updated `useGroupBroadcasts` for improved cache invalidation and state synchronization across the broadcasting module.
- **API Harmonization**: Updated delete API integration to follow the bulk deletion pattern (IDs in request body) across the broadcasting module.

### 🐛 Fixed

- **State Update Warning**: Fixed a React error "Cannot update a component while rendering a different component" in `GroupBroadcastingTable` by wrapping notification logic in `useEffect`.

### 📁 Created Files

- `components/whatsapp-marketing/group-broadcasting/modals/ViewBroadcastCampaignStatsModal.tsx`

### 📁 Modified Files

- `lib/types/whatsapp-marketing.ts`
- `lib/hooks/useGroupBroadcasts.ts`
- `components/whatsapp-marketing/group-broadcasting/GroupBroadcastingTable.tsx`
- `components/whatsapp-marketing/group-broadcasting/GroupBroadcastingClient.tsx`
- `components/whatsapp-marketing/recipients/AddRecipientModal.tsx`
- `components/whatsapp-marketing/recipients/ImportWaRecipientModal.tsx`
- `app/whatsapp-marketing/group-broadcasting/[id]/page.tsx`

## [1.13.2] - 2026-03-31

### 🛠️ Refactor & Enhancements

- **Campaign Payload Harmonization**: Menyesuaikan pengiriman payload `mail_server_id` (menggunakan `null` untuk opsi Brevo) dan mengkondisikan `mail_sender_id` hanya jika Brevo dipilih.

### 📁 Modified Files

- `components/email-marketing/campaigns/modals/AddCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/EditCampaignModal.tsx`

## [1.13.1] - 2026-03-30

### ✨ Added

- **SMTP Selection in Campaigns**: Menambahkan dropdown pemilihan SMTP (Brevo vs Custom Mail Server) pada modal Add/Edit Campaign.
- **SMTP Tracking Warning**: Menambahkan alert informatif saat menggunakan SMTP eksternal bahwa fitur tracking (delivery, opens, clicks, bounces) tidak tersedia.
- **Improved SMTP Labels**: Format label SMTP server kini menampilkan `Name (From Email)` untuk kejelasan dan kemudahan identifikasi.
- **Recipient Status in Contacts**: Menambahkan field `is_recipient` pada model `Contact` dan menampilkan status "Recipient" berdampingan dengan "Subscribed" menggunakan Chip pada preview tabel Contact.

### 🛠️ Refactor & Enhancements

- **AppSelect Disabled Styling**: Memperbarui styling `AppSelect` saat dalam keadaan `disabled` (background abu-abu, menonaktifkan hover border) agar representasi visual lebih akurat.
- **Campaign Payload Harmonization**: Menyesuaikan pengiriman payload `mail_server_id` (menggunakan `null` untuk opsi Brevo) dan mengkondisikan `mail_sender_id` hanya jika Brevo dipilih.
- **Contact Property Renaming**: Mengubah property `is_subscribed` menjadi `is_subscriber` pada model `Contact` untuk konsistensi penamaan dengan entitas subscriber.

### 📁 Modified Files

- `lib/types/email-marketing.ts`
- `lib/models/types.ts`
- `components/email-marketing/campaigns/modals/AddCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/EditCampaignModal.tsx`
- `components/contact/ContactTable.tsx`
- `components/ui/app-select.tsx`

## [1.13.0] - 2026-03-30

### ✨ Added

- **Mail Server Sender Email**: Menambahkan field `from_email` pada konfigurasi Mail Server (Add/Edit Modal). Ini memisahkan username SMTP dengan alamat email pengirim yang muncul di pesan.
- **Email Validation**: Menambahkan validasi pada field `from_email` untuk memastikan alamat email mengandung karakter `@`.

### 📁 Modified Files

- `lib/models/types.ts`
- `components/admin/mail-servers/AddMailServerModal.tsx`
- `components/admin/mail-servers/EditMailServerModal.tsx`

## [1.12.1] - 2026-03-27

### 🐛 Fixed

- **Mail Server Validation**: Menghapus validasi email pada username field di Add/Edit Mail Server modal. Server akan melakukan validasi email saat testing koneksi.

## [1.12.0] - 2026-03-26

### ✨ Added

- **Campaign Duplication**: Implementasi fitur cloning campaign (single & bulk) dengan suffix `(duplicate)` dan status default `draft`. API: `POST /api/v1/campaigns/duplicate`.
- **Subscriber Duplication**: Implementasi fitur cloning subscriber (single & bulk) berdasarkan `contact_ids`. API: `POST /api/v1/subscribers/duplicate`.
- **Contact Duplication**: Implementasi fitur cloning global contact (single & bulk) dengan `contact_ids`. Email & phone number dikosongkan pada hasil clone untuk menghindari unique constraint conflicts. API: `POST /api/v1/contacts/duplicate`.
- **DuplicateButton Component**: Komponen reusable icon-button untuk aksi duplikasi di tabel.
- **AppButton - White Color**: Menambahkan varian warna `white` pada komponen `AppButton`.

### 🛠️ Refactor & Enhancements

- **BulkActionsBar Styling**: Memperbarui warna teks dan icon pada `BulkActionsBar` agar lebih kontras menggunakan `primary.contrastText`.
- **Duplicate Bulk Action**: Menambahkan tombol duplikasi pada toolbar aksi massal di `CampaignsTable`, `SubscribersTable`, dan `ContactTable`.

### 🐛 Fixed

- **API Error Handling**: Memperbarui parsing error pada API client agar dapat menampilkan detail validasi dari server (e.g. `smtp_username` invalid) alih-alih hanya pesan generic "Invalid request data".
- **SubscribersTable Bulk Variant**: Mengubah variant tombol bulk duplicate dari `outline` ke `primary` dan bulk delete ke `danger` untuk konsistensi UI.

### 📁 Created Files

- `lib/api/email-marketing/subscribers.ts` (Modified with `duplicateSubscribers`)
- `lib/api/contacts.ts` (Modified with `duplicateContacts`)

### 📁 Modified Files

- `lib/api/email-marketing/campaigns.ts`
- `lib/api/mail-servers.ts`
- `lib/api/index.ts`
- `lib/hooks/useCampaigns.ts`
- `lib/hooks/useSubscribers.ts`
- `lib/hooks/useContacts.ts`
- `components/email-marketing/campaigns/CampaignsClient.tsx`
- `components/email-marketing/campaigns/CampaignsTable.tsx`
- `components/email-marketing/subscribers/SubscribersClient.tsx`
- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `components/contact/ContactClient.tsx`
- `components/contact/ContactTable.tsx`
- `components/ui/app-action-buttons-table.tsx`
- `components/ui/app-button.tsx`
- `components/ui/super-table/components/BulkActionsBar.tsx`

## [1.11.2] - 2026-03-18

### ✨ Added

- **ContactTable → SuperTable**: manualPagination, client-side filter (Name/Email/Phone text filter, Position & Company select faceted), globalFilter search toggle, export Excel/CSV loop pagination, renderRowActions (Eye preview + Edit + Delete), renderBulkActions sequential loop per ID, Add Contact + Import toolbar mobile responsive (Import: border biru icon-only, Add: bg biru icon-only), Preview Dialog popup info lengkap, autoResetPageIndex: false
- **✅ Semua 12 tabel selesai dimigrasi ke SuperTable!**

### 🐛 Fixed

- **ContactTable — Bulk delete**: Ganti endpoint DELETE /contacts dengan body contact_ids (500 error) ke sequential loop deleteContact per ID. Menampilkan successCount/failCount informatif. Contact linked ke resource lain (FOREIGN_KEY_VIOLATION) akan di-skip dengan pesan error yang jelas.
- **ContactTable — Filter tidak berfungsi**: Root cause: manualFiltering: true membuat MRT tidak menjalankan client-side filter. Fix: hapus manualFiltering: true, tambah filterVariant text pada Name/Email/Phone, filterVariant select pada Position/Company.
- **ContactTable — Mobile buttons**: Import dan Add Contact button disesuaikan dengan pattern SubscribersTable (Import: border biru icon-only, Add: bg solid biru icon-only di mobile view).

### 📁 Modified Files

- `components/contact/ContactTable.tsx`
- `components/contact/ContactClient.tsx`
- `components/contact/columns.tsx` [NEW]
- `components/contact/modal/DeleteMultipleContactModal.tsx`
- `app/demo/super-table/page.tsx`

## [1.11.1] - 2026-03-17

### 🐛 Fixed

- **LeadDataTable — Infinite loop**: Fixed runtime error `Maximum update depth exceeded` saat pertama kali filter. Root cause: MRT `autoResetPageIndex` reset pageIndex setiap kali data/filter berubah dan trigger setState loop tanpa henti. Fix: `autoResetPageIndex: false` ditambahkan ke SuperTable core (types.ts + useTableConfig.tsx).
- **LeadDataTable — Filter pindah ke SuperTable**: LeadFilters custom component dihapus dari parent, diganti columnFilters SuperTable: Status (select), Source (select), Assigned To (select), Last Contacted (date-range). Kanban View tetap sync via onStateChange + shared filteredLeads useMemo di lead-management.tsx.
- **LeadDataTable — Search toggle**: `globalFilterAlwaysVisible: false` agar search bar toggle show/hide via icon kaca pembesar seperti tabel lain, bukan selalu tampil.
- **LeadDataTable — Date range Last Contacted**: accessorFn return Date object (bukan string) agar MRT betweenInclusive filterFn berfungsi dengan benar. Cell renderer disesuaikan ke getValue<Date | null>().
- **LeadDataTable — handleTableStateChange**: Tambahkan useRef + JSON.stringify deep comparison agar setState hanya dipanggil jika columnFilters benar-benar berubah nilainya.

### 📁 Modified Files

- `components/lead-management/lead-management-table/data-table.tsx`
- `components/lead-management/lead-management-table/columns.tsx`
- `components/lead-management/lead-management.tsx`
- `components/ui/super-table/types.ts`
- `components/ui/super-table/hooks/useTableConfig.tsx`
- `app/demo/super-table/page.tsx`

## [1.11.0] - 2026-03-17

### ✨ Added

- **Industry Solution Pages**: Developed a full suite of marketing landing pages for **Sales, Customer Service, Marketing, Human Resource,** and **Operations** industries at `/solusi/[industry]`.
- **Dynamic Industry Components**: Implemented custom sections (`Hero`, `Challenges`, `Solutions`, `ImpactCTA`) for each industry with optimized "Glassmorphism" UI and interactive mockups.
- **Automated WhatsApp Links**: Integrated `getWhatsAppLink` utility across all solution Hero and CTA buttons to trigger context-aware WhatsApp messages.
- **Multilingual Support**: Added comprehensive Indonesian and English localization for all five new industry solution pages in `lib/utils/strings.ts`.
- **Public Route Accessibility**: Configured `AuthenticatedLayout.tsx` to whitelist the new solution routes, allowing public unauthenticated access.
- **Enhanced Navigation**: Updated `SolutionMenu.tsx` (Desktop & Mobile) to include direct links to the newly created industry solution modules.

### 📁 Created Files

- `app/solusi/sales/page.tsx`
- `app/solusi/customer-service/page.tsx`
- `app/solusi/marketing/page.tsx`
- `app/solusi/human-resource/page.tsx`
- `app/solusi/operasional/page.tsx`
- `components/solusi/sales/*`
- `components/solusi/customer-service/*`
- `components/solusi/marketing/*`
- `components/solusi/human-resource/*`
- `components/solusi/operasional/*`

### 📁 Modified Files

- `lib/utils/strings.ts`
- `components/home/SolutionMenu.tsx`
- `components/layout/AuthenticatedLayout.tsx`

## [1.10.7] - 2026-03-17

### ✨ Added

- **CompanyTable → SuperTable**: manualPagination,
  manualSorting, manualFiltering, globalFilter search,
  server-side filter Industry & Location (multi-select array),
  filter Status client-side (API tidak support param status),
  bulk delete dengan confirmation modal (Promise.all),
  export Excel/CSV loop pagination, Print PDF toolbar,
  row click navigation ke profile detail,
  mobile responsive toolbar

### 🐛 Fixed

- **SubscribersTable**: mobile buttons Import dan Add
  styling disesuaikan referensi CampaignsTable
  (Import: border biru text biru, Add: bg solid biru text putih)

### 📁 Modified Files

- components/omnichannel/company/company-table/CompanyTable.tsx
- components/omnichannel/CompanyIntelligenceClient.tsx
- components/email-marketing/subscribers/SubscribersTable.tsx
- components/email-marketing/subscribers/SubscribersClient.tsx
- app/demo/super-table/page.tsx

## [1.10.6] - 2026-03-17

### 🐛 Fixed

- **CompanyTable — filterValue.some crash**: Fixed runtime crash
  `TypeError: filterValue.some is not a function` pada MRT_SelectCheckbox.
  Root cause: columnFilters di-restore dari URL sebagai string bukan array.
- **useUrlSync.ts — Array serialization**: Serialize & deserialize
  columnFilters kini support array value dengan separator pipe `|`.
  Format: `industry:Tech|Finance` untuk array,
  `status:success` untuk single value.
- **useTableConfig.tsx — Defense layer**: Sanitasi columnFilters
  di state sebelum dipass ke MRT dihapus karena clash dengan internal
  array state mutation MRT saat multiple selection terjadi.
- **CompanyTable — Status filter**: Fix case mismatch antara
  filterSelectOptions vs data API lowercase. Pakai format
  `{ value: "success", label: "Success" }`. Hapus
  `columnFilterModeOptions: undefined` yang konflik.
- **CompanyTable — Status client-side**: API tidak support param
  status, difilter client-side di CompanyIntelligenceClient.
- **CompanyTable — manualFiltering**: Set `manualFiltering={true}`
  konsisten dengan manualPagination & manualSorting. Sebelumnya
  false menyebabkan filter hanya cocokkan baris halaman aktif.
- **CompanyTable — filterFn conflict**: Hapus
  `filterFn: 'arrIncludesSome'` eksplisit dari kolom Industry &
  Location. MRT v3 auto-set filterFn dari filterVariant.

### 📁 Modified Files

- components/omnichannel/company/company-table/CompanyTable.tsx
- components/omnichannel/CompanyIntelligenceClient.tsx
- components/ui/super-table/hooks/useUrlSync.ts
- components/ui/super-table/hooks/useTableConfig.tsx

## [1.10.5] - 2026-03-17

### ✨ Added

- **DepartmentsTableMember → SuperTable**: manualPagination,
  server-side filter Position & Status, bulk delete
  sequential, export Excel/CSV loop pagination,
  fix status badge dari hardcoded ke dynamic API value,
  AddMemberButton di toolbar

### 📁 Modified Files

- components/organization/departments-table/DepartmentsTableMember.tsx
- app/organization/[id]/page.tsx

## [1.10.4] - 2026-03-17

### ✨ Added

- **DepartmentsTableList → SuperTable**: manualPagination,
  server-side filter Department (hardcoded select) &
  Branch (dynamic dari API), bulk delete sequential,
  export Excel/CSV loop pagination, Print PDF toolbar,
  row click navigation, mobile responsive

### 📁 Modified Files

- components/organization/departments-table/DepartmentsTableList.tsx
- components/organization/OrganizationClient.tsx

## [1.10.3] - 2026-03-17

### ✨ Added

- **QuotationTable → SuperTable**: manualPagination,
  client-side status filter (Accepted/Pending/Rejected),
  date range filter server-side, export Excel/CSV
  loop pagination, accessorFn Rupiah formatting,
  mobile responsive toolbar

### 📁 Modified Files

- components/quotation/QuotationTable.tsx
- components/quotation/QuotationClient.tsx
- lib/store/quotation/index.ts

## [1.10.2] - 2026-03-16

### ✨ Added

- **CampaignsTable → SuperTable**: manualPagination,
  client-side status filter (Draft/In Queue/Sending/
  Sent/Canceled), bulk delete dengan skip otomatis
  untuk non-Draft, export Excel/CSV loop pagination,
  mobile responsive toolbar

### 📁 Modified Files

- components/email-marketing/campaigns/CampaignsTable.tsx
- components/email-marketing/campaigns/CampaignsClient.tsx

## [1.10.1] - 2026-03-16

### ✨ Added

- **TableListUsers → SuperTable**: manualPagination,
  server-side filter Position & Status, dynamic
  position options, bulk delete sequential,
  export loop pagination, Print PDF toolbar,
  mobile responsive

### 📁 Modified Files

- components/users/users-table/TableListUsers.tsx
- components/users/UsersClient.tsx

## [1.10.0] - 2026-03-16

### ✨ Added

- **SuperTable Core**: Komponen tabel universal dengan dukungan manualPagination, columnFilters, export Excel/CSV, bulk actions, dan urlSync
- **RolesTable → SuperTable**: Server-side pagination & search, export loop pagination, facetedValues, urlSync, densityToggle, fullScreenToggle
- **TicketTable → SuperTable**: Column filters per kolom (Priority/Status select, Agent UUID dropdown), bulk delete sequential dengan progress toast, export loop pagination, mobile responsive toolbar
- **ProductTable → SuperTable**: accessorFn formatting (Rupiah & persen), bulk delete sequential, export do...while loop, race condition fix dengan useRef prevState
- **Demo Page /demo/super-table**: Integration checklist, filter variants demo, accessorFn formatting demo, bulk delete demo, server-side simulation

### 🐛 Fixed

- Generic constraint TData diubah dari Record<string,unknown> ke object untuk kompatibilitas semua TypeScript interface
- Double pagination dihapus dari RolesTable dan TicketTable
- Export kosong karena Authorization header tidak terkirim ke API
- Export 422 error karena limit melebihi batas backend

#### 📁 Modified Files

- components/roles/RolesClient.tsx
- components/roles/roles-table/RolesTable.tsx
- components/roles/roles-button-open-modal/AddRoleButton.tsx
- components/support/tickets/TicketTable.tsx
- app/support/tickets/page.tsx
- components/product/ProductTable.tsx
- components/product/ProductClient.tsx
- components/ui/super-table/types.ts
- components/ui/super-table/SuperTable.tsx
- components/ui/super-table/hooks/useTableConfig.tsx
- components/ui/super-table/hooks/useTableState.ts
- components/ui/super-table/hooks/useTableExport.ts
- components/ui/super-table/components/BulkActionsBar.tsx
- app/demo/super-table/page.tsx

#### 📁 Created Files

- (tidak ada file baru, hanya modifikasi)

---

## [1.9.7] - 2026-03-13

### Detail Versi 1.9.7

#### ✨ Enhancements - WhatsApp Redirect & Dynamic Messaging

- **Global WhatsApp Redirect Integration**: Implemented a standardized WhatsApp redirect system for all "Mulai Uji Coba Gratis" (Hero) and CTA buttons across 12 product and solution landing pages.
- **Dynamic Messaging Utility (`getWhatsAppLink`)**: Created a centralized utility to generate context-aware WhatsApp messages tailored to specific industry sectors (CRM Sales, IT & SaaS, Finance, etc.) while adhering to the "Smartsales" branding.
- **Hero & CTA Components Coverage**: Updated 24 components (12 Hero + 12 CTA) with reactive path tracking to trigger personalized WhatsApp redirects.
- **Unified Brand Voice**: Migrated all dynamic WhatsApp interest messages to use "Smartsales" branding.

#### 📁 Files Created

- `lib/utils/wa-link.ts`

#### 📁 Files Modified

- `CHANGELOG.md`
- `components/crm-sales/*` (Hero, Cta)
- `components/crm-services/*` (Hero, Cta)
- `components/public-omnichannel/*` (Hero, Cta)
- `components/ticket-public/*` (Hero, Cta)
- `components/solution-finance/*` (Hero, ImpactCta)
- `components/solution-fmcg/*` (Hero, ImpactCta)
- `components/solution-hotel/*` (Hero, ImpactCta)
- `components/solution-it-saas/*` (Hero, ImpactCta)
- `components/solution-logistics/*` (Hero, ImpactCta)
- `components/solution-outsourcing/*` (Hero, ImpactCta)
- `components/solution-retail/*` (Hero, ImpactCta)
- `components/solution-travel/*` (Hero, ImpactCta)

## [1.9.6]

### Detail Versi - 2026-03-18

#### 🛠️ Hotfixes

- **Notification Visibility Fix**: Resolved a z-index conflict where error notifications were being covered by modals (such as the Import Contact modal). The `Toaster` component in `app/layout.tsx` now uses a `zIndex` of `100000` to ensure it stays above all UI overlays.
- **Mobile Responsiveness - CRM Modules**: Fixed layout overflow issues on mobile devices for card components in the CRM Sales and CRM Services sections. Optimized grid spacing, padding, and font sizes to ensure content fits within smaller screen widths.

#### 📁 Files Modified

- `app/layout.tsx`
- `components/crm-sales/CrmSalesClient.tsx`
- `components/crm-services/CrmServicesClient.tsx`
- `components/crm-sales/CrmSalesFeatures.tsx`
- `components/crm-services/CrmServicesWhyChoose.tsx`

### Detail Versi - 2026-03-13

#### ✨ Enhancements - Industry Specific Solution Pages (Extended)

- **Logistics Solution Page (`/solusi/logistik`)**: Introduced a dedicated marketing page for the logistics sector.
  - Implemented "Operational & Pickup Pipeline" Kanban board mockup.
  - Added industry-specific challenge sections (Resi Menumpuk, Pickup Terlewat, Investigasi Lambat).
  - Integrated CRM Sales, Omnichannel, and Ticketing for logistics operations.
- **FMCG Solution Page (`/solusi/fmcg`)**: Added a comprehensive solution page for Fast-Moving Consumer Goods.
  - Designed "Distributor Order Pipeline" mockup for order management.
  - Showcased field canvassing and store visit tracking (GPS) features.
  - Detailed the unified ordering center via WhatsApp API.
- **Retail Industry Solution Page (`/solusi/ritel`)**: Implemented a new marketing page for the retail sector.
  - Created "Member Promo Campaign" and "Customer Member Profile" mockups.
  - Highlighted loyalty management, stock check via WhatsApp, and after-sales warranty claims.
- **IT & SaaS Solution Page (`/solusi/it-saas`)**: Developed a dedicated solution page for the IT sector.
  - Designed "IT Project Sales Pipeline" mockup for B2B deal management.
  - Implemented Helpdesk Center via WhatsApp and Bug/Incident management ticketing sections.
- **Outsourcing Solution Page (`/solusi/outsourcing`)**: Created a marketing page for the outsourcing industry.
  - Implemented "Recruitment & Placement Pipeline" mockup.
  - Showcased candidate database management and mass communication via WhatsApp Broadcast.

#### 🏗️ Global Navigation & Layout

- **Solution Menu**: Updated the `SolutionMenu` component to include the new industry solution pages.
- **Authenticated Layout**: Configured all new solution routes in the `AuthenticatedLayout` to ensure public accessibility and consistent UI.

#### 📁 Files Created

- `app/solusi/logistik/page.tsx`
- `app/solusi/fmcg/page.tsx`
- `app/solusi/ritel/page.tsx`
- `app/solusi/it-saas/page.tsx`
- `app/solusi/outsourcing/page.tsx`
- `components/solution-logistics/*`
- `components/solution-fmcg/*`
- `components/solution-retail/*`
- `components/solution-it-saas/*`
- `components/solution-outsourcing/*`

#### 📁 Files Modified

- `CHANGELOG.md`
- `components/home/SolutionMenu.tsx`
- `components/layout/AuthenticatedLayout.tsx`

## [1.9.5] - 2026-03-11

### Detail Versi 1.9.4

#### ✨ Enhancements - Company Intelligence Bulk Operations

- **Bulk Save to CRM**: Implemented bulk selection and save functionality for company intelligence search results:
  - Added checkbox selection on each company result card
  - Implemented "Select All" checkbox in the results header with indeterminate state support
  - Added "Save Selected to CRM" button that appears when companies are selected
  - Shows count of selected companies in both the header text and the bulk save button
  - Bulk save uses a single API request (`POST /company-intelligence/bulk-save-to-crm`) with array of cache_ids
  - Selection state is automatically cleared after successful bulk save
  - Loading state with disabled button during bulk save operation
  - Individual "Save To CRM" buttons remain available for single company saves

#### 📁 Files Modified

- `components/data-intelligence/CompanyResultCard.tsx`
- `app/data-intelligence/industry-leaders/results/page.tsx`
- `lib/api/company-intelligence.ts`

## [1.9.4] - 2026-03-11

### Detail Versi 1.9.4

#### ✨ Enhancements - Industry Specific Solution Pages

- **Tour & Travel Solution Page (`/solusi/tour-travel`)**: Implemented a comprehensive marketing page for the travel sector.
  - Added "Sales Pipeline Paket Liburan" Kanban board mockup.
  - Created industry-specific pain point sections (Pesan Menumpuk, Data Tercecer, Reschedule).
  - Showcased integrated CRM, Omnichannel, and Ticketing applications for travel agents.
- **Hotel Industry Solution Page (`/solusi/perhotelan`)**: Created a dedicated hospitality solution page.
  - Designed "Sales Pipeline Reservasi" mockup for guest booking management.
  - Implemented sections for hospitality challenges and specific module applications (Room Reservation Profile, Shared WhatsApp, Guest Service Tickets).
  - Added hospitality impact metrics (+35% occupancy, etc.).
- **Multilingual Support**: Expanded `lib/utils/strings.ts` with hundreds of new localized strings (Indonesian & English) for Travel and Hotel sectors.
- **Global Navigation & Security**:
  - Integrated both industry pages into the `SolutionMenu` dropdown.
  - Configured `AuthenticatedLayout` to allow public unauthenticated access to these routes.

#### 📁 Files Created

- `app/solusi/tour-travel/page.tsx`
- `app/solusi/perhotelan/page.tsx`
- `components/solution-travel/*` (Hero, Challenges, Solutions, Impact CTA, Client)
- `components/solution-hotel/*` (Hero, Challenges, Solutions, Impact CTA, Client)

#### 📁 Files Modified

- `lib/utils/strings.ts`
- `components/layout/AuthenticatedLayout.tsx`
- `components/home/SolutionMenu.tsx`

## [1.9.3] - 2026-03-10

### Detail Versi 1.9.3

#### ✨ Enhancements - Data Governance & Destructive Actions

- **Global "Delete All" Functionality**: Implemented a standardized way to clear data across core modules, protected by severe confirmation dialogs.
  - **Subscribers**: Added `deleteAllSubscribers` API and the corresponding `Delete All Data` action in the Subscribers list.
  - **Contacts**: Added `deleteAllContacts` API and integrated the `Delete All Data` action in the Contacts toolbar.
  - **Mailing List Subscribers**: Added list-specific `deleteAllMailingListSubscribers` functionality to remove all subscribers from a specific list without deleting them from global contacts.
- **UI Standardization**:
  - Standardized Table and Toolbar props (`onEdit`, `onDeleteRequest`, `onDeleteAllRequest`) across multiple components for better consistency.
  - Implemented high-contrast, red-themed warning modals for irreversible destructive actions.

#### 📁 Files Modified

- `lib/api/email-marketing/subscribers.ts`
- `lib/api/contacts.ts`
- `lib/api/email-marketing/mailing-lists.ts`
- `lib/hooks/useSubscribers.ts`
- `lib/hooks/useContacts.ts`
- `lib/hooks/useMailingLists.ts`
- `components/contact/ContactClient.tsx`
- `components/contact/ContactToolbar.tsx`
- `components/contact/ContactTable.tsx`
- `components/email-marketing/subscribers/SubscribersClient.tsx`
- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `app/email-marketing/mailing-lists/[id]/page.tsx`

## [1.9.2] - 2026-03-10

### Detail Versi 1.9.1

#### 🧪 Testing & Quality Assurance — Comprehensive Unit Test Expansion

- **Cookies Utility Tests** (`cookies.test.ts`): Validates `AUTH_COOKIE_NAME` constant, `hasAuthToken` behavior for valid/dummy/missing tokens, and auth action function existence.
- **Auth Tokens Utility Tests** (`auth-tokens.test.ts`): Validates `generateSecureToken` output length, `generateTokenWithExpiration` timing accuracy, `isTokenExpired` for past/future dates, and `hashToken` deterministic consistency.
- **Error Handler Utility Tests** (`error-handler.test.ts`): Validates string error passthrough, fallback messages for null/undefined, nested `data.detail` extraction, Axios-style `response.data.detail`, details array formatting with field names, standard `Error.message` extraction, and `handleError` return value.
- **Taxonomy Utility Tests** (`taxonomy.test.ts`): Validates data integrity for industry/geographic/role taxonomies, `normalizeIndustry` exact and unknown lookups, `normalizeLocation` for Jakarta Pusat/Surabaya/unknown cities, and `getIndustryBreadcrumb` for known/unknown categories.
- **Debounce Utility Tests** (`debounce.test.ts`): Validates return type, delayed execution, rapid-fire call cancellation, and default 300ms delay behavior.
- **Strings / Localization Tests** (`strings.test.ts`): Validates default language (Indonesian), Indonesian/English string resolution, language switching, `formatString` placeholder replacement, fallback for missing keys, and key consistency across languages for critical UI strings.
- **Middleware Route Logic Tests** (`middleware-routes.test.ts`): Validates protected route detection, public route exclusion, auth route exact matching, and redirect logic for authenticated users on auth routes, unauthenticated users on protected routes, and unauthenticated users on public routes.

#### 📁 Files Created

- `lib/tests/cookies.test.ts`
- `lib/tests/auth-tokens.test.ts`
- `lib/tests/error-handler.test.ts`
- `lib/tests/taxonomy.test.ts`
- `lib/tests/debounce.test.ts`
- `lib/tests/strings.test.ts`
- `lib/tests/middleware-routes.test.ts`

## [1.9.1] - 2026-03-09

### Detail Versi 1.9.1

#### ✨ Enhancements - Public Marketing Pages

- **Omnichannel Public Page (`/public-omnichannel`)**: Created a dedicated public marketing route highlighting Omnichannel features.
  - Added dynamic hero mockup showcasing a unified inbox across WhatsApp, Instagram, and Web.
  - Built interactive collaboration section featuring bouncing CSS keyframe animations for floating cards.
  - Implemented bilingual (ID/EN) translation strings for all sections.
- **Ticket Creation Integration Page (`/public-ticket`)**: Created a new public page detailing the ticketing module.
  - Built custom interactive flowcharts demonstrating data flowing from chats directly to CRM.
  - Added 3-column feature highlights for 1-Click Ticketing, Escalation, and Monitoring.
- **Finance Solution Page (`/solusi-keuangan`)**: Implemented industry-specific solution page for the financial sector.
  - Designed custom Kanban board mockups ("Pipeline Pengajuan Kredit").
  - Added alternating layout demonstrating CRM Sales, Omnichannel, and Ticketing applications in finance.
- **CRM Service Page Refinement**: Ported the internal CRM Service page into a public-facing variant showcasing service request workflows.
- **Navigation & Access**:
  - Updated `ProductMenu` and `SolutionMenu` components to seamlessly route to these new public endpoints.
  - Configured `AuthenticatedLayout` to safely bypass these routes from access-control middleware, allowing prospective users to view them without logging in.

#### 📁 Files Created

- `app/public-omnichannel/page.tsx`
- `app/public-ticket/page.tsx`
- `app/solusi-keuangan/page.tsx`
- `components/public-omnichannel/*` (Hero, Features, Collaboration, CTA)
- `components/ticket-public/*` (Hero, Features, Integration, CTA)
- `components/solution-finance/*` (Hero, Challenges, Solutions, Impact CTA)

#### 📁 Files Modified

- `components/home/ProductMenu.tsx`
- `components/home/SolutionMenu.tsx`
- `components/layout/AuthenticatedLayout.tsx`
- `lib/utils/strings.ts`

## [1.9.0] - 2026-03-08

### Detail Versi 1.9.0

#### ✨ Enhancements - Campaigns & Infrastructure

- **Campaigns - Workflow Optimization**: Major overhaul of the campaign draft saving process to prioritize user speed and flexibility:
  - **Relaxed Draft Validation**: Only the **Email Subject** is now required to save a draft.
  - **Atomic Send Validation**: Strict validation for Mail Sender, Content, and Recipients is now deferred until the final "Send" action.
  - **Label Refinement**: Removed mandatory markers (`*`) from elective fields to align with the new elective validation logic.
  - **Error Visibility**: Implemented context-aware error messages that only appear when relevant to the user's current action.
- **Data Governance - Global Taxonomy**: Introduced a comprehensive industry and geographic mapping layer:
  - Added `INDUSTRY_TAXONOMY` with multi-level sector classifications.
  - Implemented `GEOGRAPHIC_TAXONOMY` covering all Indonesian provinces and cities.
  - Added normalization helpers to standardize user input for CRM and Campaign data.
- **Testing & Quality Assurance**:
  - Created a high-volume **Mock Data Generator** for stress-testing campaign listings with 500+ records.
  - Implemented a functional **Validation Test Suite** to ensure draft/send logic integrity.

#### 🏗️ Architectural Refactoring

- **Component Decoupling**: Extracted `RecipientSourceSelector` into a standalone modular component to reduce logic duplication in Add/Edit modals.
- **Centralized Constants**: Migrated magic strings and error messages to `lib/constants/campaign.ts` for improved maintainability.
- **Type Safety**: Updated `CreateCampaignData` and `UpdateCampaignData` interfaces to support elective fields for legacy and future drafts.

#### 🐛 Bug Fixes

- **TypeScript - AppButton Propping**: Fixed a type error where the redundant `variant` prop was passed to the custom `AppButton` component.
- **Campaign Payloads - Property Alignment**: Synchronized the frontend `mail_sender_id` property with the backend update, resolving a mapping issue during campaign creation.

#### 📁 Files Created

- `lib/utils/taxonomy.ts`
- `lib/mocks/campaign-data.ts`
- `lib/constants/campaign.ts`
- `lib/tests/campaign-validation.test.ts`
- `components/email-marketing/campaigns/modals/RecipientSourceSelector.tsx`

#### 📁 Files Modified

- `package.json`
- `components/email-marketing/campaigns/modals/AddCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/EditCampaignModal.tsx`
- `lib/types/email-marketing.ts`

## [1.8.35] - 2026-03-06

### Detail Versi 1.8.35

#### ✨ Enhancements

- **Campaigns - Mail Sender Management**: Added edit and delete functionality for mail senders directly in the campaign modals:
  - Added "Edit" and "Delete" buttons next to the selected mail sender dropdown
  - Edit button opens a dialog to update the sender name via `PUT /mail-senders/{id}`
  - Delete button shows confirmation before removing via `DELETE /mail-senders/{id}`
  - Both buttons use consistent AppButton styling with primary blue and danger red colors
  - After deletion, the mail sender selection is automatically cleared
- **Campaigns - Subscriber Selection Improvements**: Enhanced the subscriber selection experience in Add Campaign and Edit Campaign modals with pagination and search functionality:
  - Added pagination controls showing 10 subscribers per page instead of limiting to 1000 total
  - Implemented search field to filter subscribers by email or name
  - Search automatically resets to page 1 when typing
  - Pagination controls only appear when there are multiple pages
  - Shows appropriate "No subscribers found" message when search returns no results
- **Campaign Statistics - Refresh Button**: Added a refresh icon button in the Campaign Statistics modal header that refetches the latest campaign data from the backend API (`/api/v1/campaigns/{campaign_id}`):
  - Icon spins during data refresh for visual feedback
  - Tooltip shows "Refresh statistics" on hover
  - Updates all campaign stats (delivered, opened, clicked, bounced) in real-time
  - Positioned next to the "Campaign Statistics" title for easy access

#### 🐛 Bug Fixes

- **Campaigns - Subscriber Limit Removed**: Fixed the 10-subscriber limit in campaign creation/editing modals. Previously, only the first 10 subscribers were available for selection even when more existed in the system. Now all subscribers are accessible through pagination and search.
- **Sidebar - Icon Layout Shift**: Fixed text movement issue in the sidebar when scrolling. Custom icons (Omnichannel, Sales, Data Intelligence) now have explicit width/height attributes and min-width/min-height styles to prevent layout shifts during image loading.
- **Campaigns - Button Color Consistency**: Fixed inconsistent blue colors between "+ Add New Mail Sender" link and action buttons. All buttons now use the same primary blue (#5479EE) from the AppButton component.

#### 📁 Files Created

- `components/email-marketing/campaigns/modals/MailSenderManager.tsx`

#### 📁 Files Modified

- `lib/api/email-marketing/mail-senders.ts`
- `lib/hooks/useMailSenders.ts`
- `components/email-marketing/campaigns/modals/AddCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/EditCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/ViewCampaignStatsModal.tsx`
- `components/layout/Sidebar.tsx`

## [1.8.34] - 2026-03-05

### Detail Versi 1.8.34

#### ✨ Enhancements

- **Subscribers - Bulk Delete**: Implemented a true bulk delete API request allowing users to delete multiple subscribers simultaneously, replacing the previous sequential one-by-one deletion flow.
- **Mailing Lists - Bulk Delete Subscribers**: Added checkboxes and a "Delete Selected" bulk action to the mailing list subscribers table, allowing for the rapid removal of multiple subscribers from a specific mailing list via a dedicated API endpoint.
- **Campaigns - Mail Senders Integration**: Swapped the campaign creation/editing flow from relying on Mail Servers to using Mail Senders. Features include:
  - Add & Edit Campaign modals now use the `/mail-senders` API to fetch sending domains.
  - Added a new, inline "+ Add New Mail Sender" button directly in the Campaign modal.
  - Implemented an inline 2-step `AddMailSenderDialog` that supports sender creation followed by immediate OTP validation (sending `name`, `email`, and `otp`).
  - Adjusted underlying backend payload property from `mail_server_id` to `mail_sender_id` as specified by the updated API schema.

#### 🐛 Bug Fixes

- **Edit Campaign Modal**: Fixed an issue where the `Button` component was not imported, causing a `ReferenceError` when opening the modal after the mail senders integration.

## [1.8.33] - 2026-03-05

### Detail Versi 1.8.33

#### ✨ Enhancements

- **Add Lead - Contact Picker**: The Name autocomplete dropdown now shows a maximum of 10 results. When more results are available, a "Show More" link opens a full Contact Picker dialog with a searchable, paginated table (Name, Email, Phone, Company columns).
- **Edit Lead - Contact Picker**: The "Detail Lead" (edit) modal now uses the same Name autocomplete with contact search, 10-item limit, "Show More", and Contact Picker dialog — replacing the plain text input.
- **Add Lead - Phone Number**: Phone number validation now allows an optional `+` prefix (e.g. `+628123456789`).
- **Add Lead - Company Label**: Removed the red `*` (required indicator) from the Company label for consistency.

#### 🐛 Bug Fixes

- **Add Lead - Null Safety**: Fixed a crash in the contact search filter when contacts have null email or company values.
- **Add Lead - Selection Validation**: Fixed validation error persisting after selecting a contact from the autocomplete dropdown.
- **Edit Contact - ID in Payload**: Removed `id` from the PUT request body — the backend uses JSONB and was storing the `id` as a custom field.

#### 📁 Files Modified

- `components/lead-management/ContactPickerDialog.tsx` [NEW]
- `components/lead-management/add-lead-form.tsx`
- `components/lead-management/lead-detail-modal.tsx`
- `components/contact/modal/EditContactModal.tsx`

## [1.8.32] - 2026-03-06

### Detail Versi 1.8.32

#### ✨ Enhancements

- **Pricing Page**: Added a new pricing trial component and a localization utility with various pricing-related strings.

#### 📁 Files Modified

- `components/price/PricingTrial.tsx` [NEW]
- `lib/utils/strings.ts`

## [1.8.31] - 2026-03-05

### Detail Versi 1.8.31

#### ✨ Omnichannel Enhancements & Dynamic Channels

- **Unified Contacts API**: Refactored the Omnichannel Contact listing to use the new `/omnichannels/inbox/contacts` API via the `useOmnichannelContacts` hook. This provides unified access to contact details, dynamic channel availability, latest conversations, and unread counts.
- **Dynamic Channel Selection**: Chat mode toggles (WhatsApp and Email) in the Chat Header now appear dynamically based on the contact's `channel_types`.
- **Intelligent Conversation Routing**: Switching tabs automatically looks up and mounts the existing conversation ID for that specific channel type referencing the `useInbox` hook.
- **Optimized Create Payload**: Creating new conversations for existing contacts now correctly prioritizes the `contact_id` reference instead of the raw `to` field.
- **Email Composer Redesign**: Implemented a collapsible, rich text Email Composer complete with styling toolbar, "Reply via Email" toggle, and self-clearing Send/Cancel buttons.
- **Email Sync Actions**: Added "Refresh" (24h sync) and "Full Sync" action buttons safely tucked in the Contact Sidebar for quick inbox synchronization without cluttering the chat view.
- **Responsive Layout**: Re-engineered the chat interface for smaller screens. The Chat Header correctly wraps, and the Contact Details column transforms into a sliding overlay drawer with a backdrop on laptop sizes (`< xl` breakpoint).
- **UI & Sentiment Polish**: Surfaced `sentiment_label` at the top of the chat header. Softened the read tick icon color and unified outbound message bubbles to use the primary brand blue (`#5479EE`).

#### 📁 Files Modified

- `components/omnichannel/OmnichannelClient.tsx`
- `components/omnichannel/MessageList.tsx`
- `lib/api/omnichannel.ts`
- `lib/hooks/useOmnichannel.ts`
- `lib/types/omnichannel.ts`

## [1.8.30] - 2026-03-05

### Detail Versi 1.8.30

#### ✨ Enhancements

- **Add Lead - Contact Picker**: The Name autocomplete dropdown in the "Add New Lead" form now shows a maximum of 10 results. When more results are available, a "Show More" link appears at the bottom that opens a full Contact Picker dialog with a searchable, paginated table (Name, Email, Phone, Company columns) for easier contact selection.

#### 🐛 Bug Fixes

- **Add Lead - Null Safety**: Fixed a crash in the contact search filter when contacts have null email or company values, which caused the autocomplete dropdown to silently break and show no results.

#### 📁 Files Modified

- `components/lead-management/ContactPickerDialog.tsx` [NEW]
- `components/lead-management/add-lead-form.tsx`

## [1.8.29] - 2026-03-04

### Detail Versi 1.8.29

#### 🐛 Bug Fixes

- **Dashboard Sales Funnel**: Fixed an issue where the Sales Funnel chart would appear completely blank (no axes or labels) if the backend returned an object containing an `items` array instead of a direct array, or if it returned an empty dataset. The chart data mapping now safely extracts the items array and always fills all 6 funnel stages (Prospect, Qualified, Negotiation, Proposal, Closed - Won, Closed - Lost) with zero-counts when no data is present, ensuring the chart structure always renders properly.

#### 📁 Files Modified

- `components/dashboard/DashboardClient.tsx`

## [1.8.28] - 2026-03-04

### Detail Versi 1.8.28

#### 🎨 Pricing UI Redesign & Brand Alignment

- **Exclusive Card Overhaul**: Completely redesigned the "Exclusive" (formerly Enterprise) pricing card with a high-contrast primary blue background (`#5479EE`) and white text for a premium look.
- **Multi-line Price Layout**: Refactored the "Hubungi Kami" / "Contact Us" text into a two-line layout with increased font size (2.1rem) and integrated the contract duration text directly after the second line for better spatial efficiency.
- **WhatsApp Themed CTA**: Updated all pricing card action buttons to use the WhatsApp green theme (`#25D366`) with darker hover states for a more actionable UI.
- **Recommended Badge**: Replaced the "Popular" tag with a "Recommended" badge using a bold green background to align with the new CTA styling.
- **Feature Visuals**: Applied strikethrough decorations to features 4 & 5 on the Free Trial card to clearly communicate plan limitations.
- **Improved Contrast**: Adjusted feature icons and list text colors to maintain high accessibility on both light and dark card backgrounds.

#### 🌐 Localization & Copy Updates

- **Plan Renaming**: Globally updated the second pricing tier name from "Enterprise" to "Exclusive" in both English and Indonesian locales.
- **Contractual Strings**: Standardized the contract duration text for the Exclusive plan to " / sesuai kontrak" (ID) and "/ per contract" (EN).
- **Tag Updates**: Updated localized plan tags to "Recommended" across all languages.

#### 📁 Files Modified

- `components/price/PricingCards.tsx`
- `lib/utils/strings.ts`

## [1.8.27] - 2026-03-04

### Detail Versi 1.8.27

#### ✨ Enhancements

- **Campaigns Table Pagination**: Successfully migrated the Campaigns module from client-side array slicing to full backend server-side pagination and debounced textual searching.
  - Implemented dynamic argument passing for `page`, `limit` and `search` inside `useCampaigns` hook.
  - Mapped URLSearchParams directly within `lib/api/email-marketing/campaigns.ts`.
  - Re-mapped the Data Table payload schema and correctly extracted `data.total` for accurate dynamic pagination markers, greatly improving listing performance on heavy databases.

#### 📁 Files Modified

- `components/email-marketing/campaigns/CampaignsTable.tsx`
- `lib/api/email-marketing/campaigns.ts`
- `lib/hooks/useCampaigns.ts`
- `lib/types/email-marketing.ts`

## [1.8.26] - 2026-03-04

### Detail Versi 1.8.26

#### 🏗️ Navigation & UI Polish

- **Compact Menus**: Refined `ProductMenu` and `SolutionMenu` with a more compact design, reducing `minHeight` from 400px to 280px and optimizing internal padding/spacing for a sleeker look.
- **WhatsApp Localization**: Implemented multi-language support for all WhatsApp interest messages across `Hero`, `WhatsAppFloatingButton`, and `PricingCards`.
- **FAQ Refinement**: Cleaned up the `FAQ` component to strictly use localized strings, ensuring consistent branding and translations.

#### 📁 Files Modified

- `components/layout/FAQ.tsx`
- `components/layout/WhatsAppFloatingButton.tsx`
- `components/home/Hero.tsx`
- `components/home/ProductMenu.tsx`
- `components/home/SolutionMenu.tsx`
- `components/price/PricingCards.tsx`
- `lib/utils/strings.ts`

## [1.8.25] - 2026-03-04

### Detail Versi 1.8.25

#### 🐛 Bug Fixes

- **Contact Import - Name Only Required**: Fixed the 'Import Contacts' button disabled state logic to only require the Name field to be valid, previously it mistakenly required both Name and Email data to be present.

#### 📁 Files Modified

- `components/contact/modal/ImportContactModal.tsx`

## [1.8.24] - 2026-03-04

### Detail Versi 1.8.24

#### 🎨 Global Branding & UI Consistency

- **SmartSales Rebranding**: Finalized the revert of project-wide branding from "SuperContact" back to "SmartSales".
  - **Sidebar**: Switched to high-quality SVG primary logo and added `logo3d.png` for collapsed state.
  - **Email Templates**: Rebranded all HTML and Text email templates, including subject lines.
  - **Site-wide Branding**: Updated logo and brand name in `Navbar`, `Footer`, `Hero` analytics, `EmailVerification`, and `PrintableTable`.
  - **Metadata**: Updated root `layout.tsx` title, description, and OpenGraph tags.
  - **Strings**: Refined localized string constants in `lib/utils/strings.ts`.

#### 🔐 Authentication Flow & Layout

- **Login Page**: Added a "Kembali ke Beranda" (Back to Home) button with icon and hover effects for better navigation.
- **Forgot Password**: Refactored the layout to use a centered card design with shadow and rounded corners.
- **OTP Verification**: Aligned layout with the centered card design to match the password recovery flow.
- **New Password**: Unified the password reset page styling with the new card design and fixed zoom responsiveness.
- **Zoom Optimization**: Resolved layout shifts and misalignment issues when the browser is zoomed (125%-200%) by migrating from fixed margins to dynamic flexbox centering.

#### 📁 Files Modified

- `app/layout.tsx`
- `app/(auth)/login/page.tsx`
- `app/(auth)/forgot-password/page.tsx`
- `app/(auth)/forgot-password/verify-otp/page.tsx`
- `app/(account)/new-password/page.tsx`
- `app/(account)/email-verification/page.tsx`
- `components/layout/Navbar.tsx`
- `components/layout/Footer.tsx`
- `components/layout/Sidebar.tsx`
- `components/ui/printable-table.tsx`
- `lib/utils/strings.ts`
- `lib/utils/email-templates.ts`

## [1.8.23] - 2026-03-02

### Detail Versi 1.8.23

#### ✨ Data Intelligence & Optimization

- **Server-Side Pagination & Search**: Shifted subscriber lists from front-end pagination to highly efficient backend server-side pagination.
  - **All Subscribers**: Updated the table to dynamically fetch chunked pages and pass search queries directly to the backend.
  - **Mailing List Details**: The subscriber table within a specific mailing list now uses server-side pagination, ensuring fast load times even for mailing lists with thousands of contacts.
  - **Debounced Search**: Input searches are now throttled by 500ms to prevent spamming the API with requests while typing.

#### 📁 Files Modified

- `app/email-marketing/mailing-lists/[id]/page.tsx`
- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `lib/api/email-marketing/mailing-lists.ts`
- `lib/api/email-marketing/subscribers.ts`
- `lib/hooks/useMailingLists.ts`
- `lib/hooks/useSubscribers.ts`

## [1.8.22] - 2026-03-01

### Detail Versi 1.8.22

#### ✨ Enhancements

- **Subscriber Preview Popup**: Added an eye icon (👁) button to subscriber table rows on both the All Subscribers page and the Mailing List Subscriber tab. Clicking the icon opens a preview popup showing full subscriber details: email, phone, company, position, address, creation date, subscription status, and custom fields.
- **Subscriber Custom Fields (Preview)**: Custom fields (e.g. "occupation") are displayed in the preview popup under an "Additional Info" section in a 2-column grid.
- **Subscriber Custom Fields (Edit)**: The Edit Subscriber modal now loads and displays custom fields. Users can edit values, delete fields, and add new custom fields.

#### 📁 Files Modified

- `components/email-marketing/subscribers/SubscriberPreviewPopup.tsx` [NEW]
- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `components/email-marketing/subscribers/modals/EditSubscriberModal.tsx`
- `app/email-marketing/mailing-lists/[id]/page.tsx`
- `lib/types/email-marketing.ts`

## [1.8.21] - 2026-03-01

### Detail Versi 1.8.21

#### 🐛 Bug Fixes

- **Preview Popup - View Full Details**: Fixed "View Full Details" button not navigating to the contact detail page. The popup now closes before triggering navigation.
- **Edit Contact Modal - Custom Fields**: The edit modal now loads and displays existing custom fields (e.g. "occupation"). Users can edit values, delete fields, and add new custom fields. Custom fields are included in the PUT payload.

#### ✨ Enhancements

- **Contact Detail - Custom Fields**: The contact detail page now displays custom fields (like "Occupation") below the Address row, matching the same style as other contact info rows.

#### 📁 Files Modified

- `components/contact/ContactTable.tsx`
- `components/contact/modal/EditContactModal.tsx`
- `components/contact/detail/sections/ContactInfo.tsx`
- `lib/models/types.ts`

## [1.8.20] - 2026-03-01

### Detail Versi 1.8.20

#### 🐛 Bug Fixes

- **Contact Import - Name Only Required**: For contact import, only the Name field is now required (previously both Name and Email were required). Email remains required for subscriber imports only.

#### ✨ Enhancements

- **Contact Table - New Columns**: Added separate Email and Address columns to the contact table, toggleable via column visibility settings.
- **Contact Table - Preview Popup**: Added an eye icon (👁) button in each row's action column. Clicking it opens a preview popup showing the full contact details including email, phone, company, position, address, subscription status, custom fields, and creation date. The popup also has "View Full Details" and "Edit" action buttons.
- **Contact Table - Avatars**: Updated the name column avatar to show the contact's initial letter instead of a plain blue circle.

#### 📁 Files Modified

- `components/contact/modal/ImportContactModal.tsx`
- `components/contact/ContactTable.tsx`
- `components/contact/ContactClient.tsx`
- `lib/models/types.ts`

## [1.8.19] - 2026-03-01

### Detail Versi 1.8.19

#### 🐛 Bug Fixes

- **Individual Intelligence Pagination**: Fixed pagination showing more cards than the "per page" setting. The API paginates by companies (each with multiple key people), so setting "10 per page" could display 20-30+ cards. Switched to client-side pagination: all companies are fetched at once, key people are flattened, and the flattened list is paginated locally so "10 per page" now shows exactly 10 people cards.

#### 📁 Files Modified

- `components/intelligence-individual/IndividualClient.tsx`

## [1.8.18] - 2026-02-28

### Detail Versi 1.8.18

#### 🐛 Bug Fixes

- **Checkout Redirect Fix**: Fixed "Checkout Failed - Invalid checkout response received" error when upgrading subscription plan. The backend migrated from Midtrans to Xendit, returning `payment_redirect_url` instead of `midtrans_redirect_url`. Updated the checkout handler and `CheckoutResponseData` type to match the new API response.

#### 📁 Files Modified

- `components/subscription/SubscriptionClient.tsx`
- `lib/api/billings.ts`

## [1.8.17] - 2026-02-28

### Detail Versi 1.8.17

#### 🐛 Bug Fixes & UI Polish

- **AppButton Loading Spinner**: Fixed the `isLoading` prop to actually render a `CircularProgress` spinner. Previously it only disabled the button without visual feedback.
- **Page Loading Indicator**: Added a global `loading.tsx` at the app root level to display a centered spinner during all page transitions.
- **Import Email Required**: Made email a required field in both Import Subscriber and Import Contact modals. Rows missing email are now marked invalid and skipped during import.
- **Import Button Styling**: Standardized all Import buttons (Contact, Subscriber, Mailing List) to use `outline` variant with a downward arrow (`Download`) icon instead of `Upload` for correct semantics.
- **Add Deal Modal Cancel Button**: Removed the confirmation popup when clicking the Cancel button in the Add Deal modal. Backdrop click still triggers confirmation.

#### 📁 Files Created

- `app/loading.tsx`

#### 📁 Files Modified

- `components/ui/app-button.tsx`
- `components/quotation/QuotationTable.tsx`
- `components/email-marketing/subscribers/modals/ImportSubscriberModal.tsx`
- `components/contact/modal/ImportContactModal.tsx`
- `components/contact/ContactToolbar.tsx`
- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `app/email-marketing/mailing-lists/[id]/page.tsx`
- `components/pipeline/AddDealModal.tsx`

## [1.8.16] - 2026-02-28

### Detail Versi 1.8.16

#### 🐛 Bug Fixes & UI Polish

- **Import Modals (Subscriber & Contact)**: Removed the confirmation popup when clicking the "Cancel" button in Import Subscriber and Import Contact modals. Clicking Cancel now immediately closes the modal. The confirmation popup is still shown when clicking on the backdrop (background overlay) to prevent accidental data loss.
- **Add Contact Modal**: Removed the confirmation popup from the Cancel button. Backdrop click still triggers confirmation.

#### 📁 Files Modified

- `components/email-marketing/subscribers/modals/ImportSubscriberModal.tsx`
- `components/contact/modal/ImportContactModal.tsx`
- `components/contact/modal/AddContactModal.tsx`

## [1.8.15] - 2026-02-27

### Detail Versi 1.8.15

#### ✉️ Enhanced Bulk Import with Custom Column Mapping

- **Import Subscribers Modal**: Enhanced with 3-step wizard and custom column mapping

  - Step 1: Upload Excel/CSV file with drag-and-drop
  - Step 2: Map columns with customizable field mapping UI
  - Step 3: Preview data before importing
  - Add custom fields dynamically (e.g., Gender, Company)
  - Combine multiple columns into Name field (first_name + last_name)
  - Fixed endpoint to `/api/proxy/subscribers/bulk`
- **Import Contact Modal**: Added same 3-step wizard with custom column mapping

  - Default fields: Name, Email, Phone Number, Position, Company, Address
  - Support for custom fields creation
  - Payload format: `{ "contacts": [...] }`
  - Uses `/api/proxy/contacts/bulk` endpoint

#### 🐛 Bug Fixes

- **Google Fonts**: Removed all Poppins font imports to fix build timeout issues on restricted networks
- **Localization**: Created custom LocalizedStrings implementation to replace react-localization dependency

#### 📁 Files Modified

- `components/email-marketing/subscribers/modals/ImportSubscriberModal.tsx`
- `components/contact/modal/ImportContactModal.tsx`
- `app/(auth)/forgot-password/verify-otp/page.tsx`
- `lib/utils/strings.ts`

## [1.8.14] - 2026-02-27

### Detail Versi 1.8.14

#### ✉️ Email Marketing - Bulk Import Subscribers

- **Import Subscribers Modal**: Added bulk import functionality for subscribers via Excel/CSV files

  - Drag-and-drop file upload with .xlsx and .csv support
  - Auto-mapping of columns (Name, Email, Phone Number)
  - Validation for required fields (Name and Email)
  - Support for both subscriber page and mailing list page imports
  - Uses `/subscribers/bulk` API endpoint with `target` parameter
- **Subscribers Page**: Added Import button next to Add Subscriber button
- **Mailing List Detail Page**: Added Import button to bulk add subscribers to specific mailing list

#### 📁 Files Created

- `components/email-marketing/subscribers/modals/ImportSubscriberModal.tsx`

#### 📁 Files Modified

- `components/email-marketing/subscribers/SubscribersTable.tsx`
- `components/email-marketing/subscribers/SubscribersClient.tsx`
- `app/email-marketing/mailing-lists/[id]/page.tsx`

## [1.8.13] - 2026-02-27

### Detail Versi 1.8.13

#### 🐛 Bug Fixes & UI Polish

- **Hamburger Button on Topbar**: Fixed an issue where the hamburger button on Topbar was showing double on all screen sizes. Now it is showing only one hamburger button on all screen sizes.

#### 📁 Files Modified

- `components/layout/Topbar.tsx`

## [1.8.12] - 2026-02-26

### Detail Versi 1.8.12

#### 🐛 Bug Fixes & UI Polish

- **WhatsApp Floating Button**: Fixed an issue where the WhatsApp floating button would briefly appear during the loading screen immediately after a successful login. The button is now strictly hidden for authenticated users to prevent this flash before redirection.

#### 📁 Files Modified

- `components/layout/AuthenticatedLayout.tsx`

## [1.8.11] - 2026-02-26

### Detail Versi 1.8.11

#### 🎨 Landing Page & UI Responsiveness

- **TrustedBy Section**: Overhauled the brand logos footer layout for mobile devices using a 2-column Grid. Ensured the last item centers dynamically if the total count is odd. Applied distinct custom sizing for targeted logos (Eckerd and Dribbble).
- **CTA & FAQ Components**: Refined vertical padding (`py`, `pb`) specifically for mobile viewports to ensure consistent and balanced spacing.
- **Footer Updates**: Improved the newsletter subscription form layout to be full-width and stacked vertically on small screens for better accessibility.
- **Company & Pricing**: Cleaned up redundant bottom margins on the CTA wrapper within the Company page and adjusted mobile vertical padding in the PricingTrial section.

#### 📁 Files Modified

- `components/layout/TrustedBy.tsx`
- `components/layout/CTA.tsx`
- `components/layout/FAQ.tsx`
- `components/layout/Footer.tsx`
- `components/company/CompanyClient.tsx`
- `components/price/PricingTrial.tsx`

## [1.8.10] - 2026-02-26

### Detail Versi 1.8.10

#### 📇 Contact Tasks

- **Status & Priority Badges**: Updated the `Task` interface to use strict union types for `priority` and `status`. Added color-coded priority badges (High: Red, Medium: Orange, Low: Green) below task descriptions for better visual hierarchy.
- **Task Status Icons**: Added UI support for the "in_progress" task status in the Contact Detail page, displaying a primary blue (`#5479EE`) circle icon with three dots (`MoreHorizontal`). Adjusted the status timeline line spacing.

#### 📁 Files Modified

- `components/contact/detail/sections/ContactTasks.tsx`
- `lib/models/types.ts`

## [1.8.9] - 2026-02-26

### Detail Versi 1.8.9

#### 📇 Contact Detail Page

- **Enhanced Loading & Empty States**: Upgraded the loading state to use a centered `CircularProgress` indicator and redesigned the empty state (contact not found) with a styled, descriptive container to improve user experience.

#### 📁 Files Modified

- `components/contact/detail/ContactDetailClient.tsx`

## [1.8.8] - 2026-02-26

### Detail Versi 1.8.8

#### 🧹 UI Component Cleanup & Refactoring

- **Component Standardization**: Replaced all usages of `Button` from `@/components/ui/button` with the more robust `AppButton` across the entire codebase to ensure UI consistency.
- **Removal of Unused Components**: Deleted unused UI components including `button`, `accordion`, `alert-dialog`, `alert`, `app-timepicker`, `aspect-ratio`, `custom-icon`, `native-select`, `progress`, `sheet`, and `use-mobile` to simplify the project structure and reduce bundle size.

#### 📁 Files Modified

- `components/ui/accordion.tsx` [DELETE]
- `components/ui/alert-dialog.tsx` [DELETE]
- `components/ui/alert.tsx` [DELETE]
- `components/ui/app-timepicker.tsx` [DELETE]
- `components/ui/aspect-ratio.tsx` [DELETE]
- `components/ui/button.tsx` [DELETE]
- `components/ui/custom-icon.tsx` [DELETE]
- `components/ui/native-select.tsx` [DELETE]
- `components/ui/progress.tsx` [DELETE]
- `components/ui/sheet.tsx` [DELETE]
- `components/ui/use-mobile.tsx` [DELETE]
- 14 other files modified to replace Button with AppButton.

## [1.8.7] - 2026-02-26

### Detail Versi 1.8.7

#### 📇 Contact Detail Page

- **Modular Contact Detail**: Refactored `ContactDetailClient.tsx` into smaller, manageable sections (`ContactHeader`, `ContactInfo`, `ContactTags`, `ContactNotes`, and `ContactTasks`) for improved code readability and maintainability.
- **State Management**: Moved local states specific to certain sections (e.g., note input state, active tabs) into their respective component modules.
- **UI Tweaks**: Updated the "Back" button styling on the Contact Detail page to use an `outline` variant with the `primary` theme color.
- **Code Clean Up**: Fixed Tailwind class naming convention warnings (`break-words` updated to `wrap-break-word`).

#### 📁 Files Modified

- `components/contact/detail/ContactDetailClient.tsx`
- `components/contact/detail/sections/ContactHeader.tsx` [NEW]
- `components/contact/detail/sections/ContactInfo.tsx` [NEW]
- `components/contact/detail/sections/ContactTags.tsx` [NEW]
- `components/contact/detail/sections/ContactNotes.tsx` [NEW]
- `components/contact/detail/sections/ContactTasks.tsx` [NEW]

## [1.8.6] - 2026-02-25

### Detail Versi 1.8.6

#### 🎫 Support Tickets

- **Modal Confirmation Fixes**: Adjusted the behavior of the confirmation popup in the Add Ticket and Edit Ticket modals. Clicking the "Cancel" button now immediately closes the modal without a prompt, while clicking on the backdrop (shadow area) or pressing Escape retains the confirmation popup to prevent accidental data loss.

#### 📁 Files Modified

- `components/support/tickets/modals/AddTicketModal.tsx`
- `components/support/tickets/modals/EditTicketModal.tsx`

## [1.8.5] - 2026-02-25

### Detail Versi 1.8.5

#### Subscription & Billing

- **Midtrans Billing Integration**: Implemented API endpoints for fetching billing plans (`GET /billings/plans`), fetching current billing status (`GET /billings/current`), and initiating plan checkouts (`POST /billings/checkout`) inside `lib/api/billings.ts`.
- **Dynamic Subscription UI**: Replaced static pricing tiers with real billing plans fetched from the backend. The active plan and cycle end date are now dynamically displayed. The "Upgrade" action will trigger the `checkoutBillingPlan` endpoint and redirect users to the Midtrans snap page.
- **Menu Relocation**: Moved the "My Subscription" / "Subscription / Billing" navigation link from the top-right profile dropdown menu to the main left `Sidebar` under the **ADMIN** section for better visibility.

## [1.8.4] - 2026-02-25

### Detail Versi 1.8.4

#### 🎯 Individual Intelligence - Bulk Selection

- **Select All Feature**: Added a "Select All" button in selection mode for bulk selection/deselection of individuals in the grid.

#### 📁 Files Modified

- `components/intelligence-individual/IndividualClient.tsx`

## [1.8.3] - 2026-02-26

### Detail Versi 1.8.3

#### Subscription & Billing

- **Payload Key Migration**: Standardized the login payload to use `plan_name` (formerly `subscription_status`) and began capturing `plan_expires_at` systematically.
- **My Subscription Page**: Created a newly dedicated `/subscription` page summarizing the user's active billing plan and account owner details.
- **Midtrans Prep**: Built up the upgrade and payment management layout explicitly designed with placeholders for upcoming Midtrans payment gateway integrations.
- **Profile Navigation**: Added a direct quick-link to the new Subscription management page within the top-right user profile dropdown menu, marked with a `CreditCard` icon.

#### 📇 Contact Management

- **Edit Contact Action**: Changed the primary destructive action in the Edit Contact modal from "Delete" to "Cancel" for safer UX. Clicking Cancel now immediately dismisses the modal without requiring secondary confirmation.
- **Search Debouncing**: Implemented a 500ms debounce guard on the search input to optimize network utilization.
- **Loading & Error Feedback**: Integrated `CircularProgress` and `notify` alert systems to provide clear status updates during data fetching and saving operations.

#### 📁 Files Modified

- `components/contact/modal/EditContactModal.tsx`
- `components/contact/ContactClient.tsx`

## [1.8.2] - 2026-02-25

### Detail Versi 1.8.2

#### 🎯 Individual Intelligence - Person Refinement

- **Person-based Grid**: Refactored the display logic to flatten the API response, ensuring every key person from a company is shown as an individual, selectable card.
- **Design Restoration**: Restored the original "Company Title" layout while maintaining a unique card per person, preserving visual consistency with existing designs.
- **Standardized UI**: Switched the selection checkbox to use the `AppInput` component for consistency with the rest of the application.
- **Data Integrity**: Verified the flattening logic to ensure 100% visibility of key people returned by the backend.

#### 📁 Files Modified

- `components/intelligence-individual/IndividualClient.tsx`
- `components/intelligence-individual/IndividualCard.tsx`
- **Payload Key Migration**: Standardized the login payload to use `plan_name` (formerly `subscription_status`) and began capturing `plan_expires_at` systematically.

#### Subscription & Billing

- **My Subscription Page**: Created a newly dedicated `/subscription` page summarizing the user's active billing plan and account owner details.
- **Midtrans Prep**: Built up the upgrade and payment management layout explicitly designed with placeholders for upcoming Midtrans payment gateway integrations.
- **Profile Navigation**: Added a direct quick-link to the new Subscription management page within the top-right user profile dropdown menu, marked with a `CreditCard` icon.

#### 📇 Contact Management

- **Edit Contact Action**: Changed the primary destructive action in the Edit Contact modal from "Delete" to "Cancel" for safer UX. Clicking Cancel now immediately dismisses the modal without requiring secondary confirmation.
- **Search Debouncing**: Implemented a 500ms debounce guard on the search input to optimize network utilization.
- **Loading & Error Feedback**: Integrated `CircularProgress` and `notify` alert systems to provide clear status updates during data fetching and saving operations.

#### 📁 Files Modified

- `components/contact/modal/EditContactModal.tsx`
- `components/contact/ContactClient.tsx`

#### 🎯 Individual Intelligence - Bulk Selection

- **Select All Feature**: Added a "Select All" button in selection mode for bulk selection/deselection of individuals in the grid.

## [1.8.1] - 2026-02-25

### Detail Versi 1.8.1

#### Subscription & Billing

- **My Subscription Page**: Created a newly dedicated `/subscription` page summarizing the user's active billing plan and account owner details.
- **Midtrans Prep**: Built up the upgrade and payment management layout explicitly designed with placeholders for upcoming Midtrans payment gateway integrations.
- **Profile Navigation**: Added a direct quick-link to the new Subscription management page within the top-right user profile dropdown menu, marked with a `CreditCard` icon.

#### 📇 Contact Management

- **Edit Contact Action**: Changed the primary destructive action in the Edit Contact modal from "Delete" to "Cancel" for safer UX. Clicking Cancel now immediately dismisses the modal without requiring secondary confirmation.
- **Search Debouncing**: Implemented a 500ms debounce guard on the search input to optimize network utilization.
- **Loading & Error Feedback**: Integrated `CircularProgress` and `notify` alert systems to provide clear status updates during data fetching and saving operations.

#### 📁 Files Modified

- `components/contact/modal/EditContactModal.tsx`
- `components/contact/ContactClient.tsx`

## [1.8.0] - 2026-02-25

### Detail Versi 1.8.0

#### 🎯 Data Intelligence - Individual Profiles

- **Real API Integration**: Successfully wired the Individual Intelligence page to the `/api/v1/company-intelligence/individual` endpoint, replacing all dummy data with real-time backend results.
- **Server-side Capabilities**: Implemented server-side pagination, text-based search, and multi-select filters for Industry and Location.
- **Save to CRM**: Added bulk "Save to CRM" functionality using the `/api/v1/company-intelligence/individual/save-to-contact` endpoint. Users can now select multiple key people across different companies and save them directly to their CRM in a single action.
- **Improved Data Display**: Refactored `IndividualCard` to elegantly handle the `key_people` array, displaying primary person details and indicating total person counts per company.
- **Industry Hierarchy**: Updated industry badges with responsive font scaling for better readability on smaller screens.

#### ⚡ Performance & Stability

- **Redundant Call Fix**: Resolved an issue where the API was being called three times on page load by stabilizing authentication and search debouncer dependencies.
- **Memoized Auth**: Wrapped `getToken` in `useCallback` within `AuthContext` to prevent cascading re-renders in consumer components.

#### Files Modified

- `components/intelligence-individual/IndividualClient.tsx`
- `components/intelligence-individual/IndividualCard.tsx`
- `lib/api/company-intelligence.ts`
- `lib/types/individual-intelligence.ts`
- `lib/context/AuthContext.tsx`
- `app/data-intelligence/individual/page.tsx`

## [1.7.8] - 2026-02-25

### Detail Versi 1.7.8

#### ✉️ Email Marketing & Campaigns

- **Campaign Stats Preview**: Added a live HTML preview of the campaign message directly alongside the delivery statistics in the "Campaign Statistics" modal for immediate visual review of drafted and sent campaigns.
- **Visual Builder State Preservation**: Fixed an issue where the Unlayer visual builder would lose its drag-and-drop design state after saving as a draft. The rich design JSON is now seamlessly embedded and hydrated from within the `html_content` payload.
- **Simple Editor Saving**: Fixed a race condition where saving a campaign from the Simple Editor tab would sometimes overwrite the content with an empty visual builder state.
- **Editor Default State**: Campaigns now always open in the "Editor Sederhana" (Simple Editor) tab by default. This ensures the Visual Builder's iframe fully mounts in the background before use, preventing empty canvas loads.

#### 📁 Files Modified

- `components/email-marketing/campaigns/EmailTabbedEditor.tsx`
- `components/email-marketing/campaigns/modals/AddCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/EditCampaignModal.tsx`
- `components/email-marketing/campaigns/modals/ViewCampaignStatsModal.tsx`

## [1.7.7] - 2026-02-24

### Detail Versi 1.7.7

- **Campaign Editor Type**: Added support for `editor_type` tracking in `POST` and `PUT` payloads to differentiate between Simple Editor and Visual Builder.
- **Campaign Statistics**: Added a new popup view to visualize delivery statistics (Delivered, Opened, Clicked, Bounced) on the Campaigns table.
- **Mailing List Campaigns**: Implemented a new "Campaign Terkirim" tab fetching real data from `GET /mailing-lists/{mailing_list_id}/campaigns` replacing dummy states on the mailing list details page.

#### 📁 Files Modified

- `lib/api/email-marketing/mailing-lists.ts`
- `lib/hooks/useMailingLists.ts`
- `app/email-marketing/mailing-lists/[id]/page.tsx`
- `components/email-marketing/campaigns/CampaignsClient.tsx`
- `components/email-marketing/campaigns/modals/ViewCampaignStatsModal.tsx`

## [1.7.6] - 2026-02-24

### Detail Versi 1.7.6

#### 🏗️ Contact Module Architecture & Modularity

- **Sub-component Extraction**: Refactored `ContactClient.tsx` by extracting the toolbar and table logic into standalone components (`ContactToolbar.tsx` and `ContactTable.tsx`) to improve maintainability and readability.
- **Modal Organization**: Centralized all contact-related modals into a dedicated `components/contact/modal/` directory.
- **Naming Consistency**: Standardized modal filenames by appending the `Modal` suffix (e.g., `AddContactModal.tsx`, `EditContactModal.tsx`).
- **Dependency Resolution**: Updated all import references in the main contact page and detail page.
- **Import Fixes**: Resolved broken relative imports in the moved modal components by implementing absolute path aliases.

#### 📁 Files Modified

- `app/contact/detail/[id]/page.tsx`
- `components/contact/ContactClient.tsx`
- `components/contact/ContactTable.tsx` [NEW]
- `components/contact/ContactToolbar.tsx` [NEW]
- `components/contact/modal/AddContactModal.tsx` [MOVED/RENAMED]
- `components/contact/modal/AddTaskModal.tsx` [MOVED/RENAMED]
- `components/contact/modal/DeleteContactModal.tsx` [MOVED/RENAMED]
- `components/contact/modal/DeleteMultipleContactModal.tsx` [MOVED/RENAMED]
- `components/contact/modal/EditContactModal.tsx` [MOVED/RENAMED]
- `components/contact/modal/ImportContactModal.tsx` [MOVED/RENAMED]

## [1.7.5] - 2026-02-24

### Detail Versi 1.7.5

#### 🏗️ Contact Module Refactoring & UI Fixes

- **Architectural Cleanup**: Relocated all contact-related components from a generic `modal` folder to a dedicated `components/contact/` directory for better project structure.
- **New Contact Management**:
  - Introduced `ContactClient.tsx` to centralize contact list logic, searching, filtering, and bulk actions.
  - Refactored `app/contact/page.tsx` to utilize the new modular `ContactClient`.
- **Modal Overlay Standard**: Standardized modal overlays across contact management components to ensure full-screen coverage.
- **UI Consistency Fixes**:
  - Implemented **React Portals** for `ImportContactModal`, `EditContact`, and `DeleteContact` to fix backdrop truncation issues.
  - Standardized all contact modals to use a clean opaque backdrop without blur for optimal performance and design consistency.
  - Set universal `z-index: 9999` for all contact-related overlays.

#### 📁 Files Modified

- `app/contact/page.tsx`
- `app/contact/detail/[id]/page.tsx`
- `components/contact/ContactClient.tsx` [NEW]
- `components/contact/AddContact.tsx` [RENAMED]
- `components/contact/AddTaskModal.tsx` [RENAMED]
- `components/contact/DeleteContact.tsx` [RENAMED]
- `components/contact/DeleteMultipleContact.tsx` [RENAMED]
- `components/contact/DetailContact.tsx` [RENAMED]
- `components/contact/EditContact.tsx` [RENAMED]
- `components/contact/ImportContactModal.tsx` [RENAMED]

## [1.7.4] - 2026-02-24

### Detail Versi 1.7.4

#### ✨ Landing Page Enhancements & Global Setup

- **Global Constants**: Introduced `lib/constants/constants.tsx` to centralize business contact information (`NO_WA`, `EMAIL`).
- **WhatsApp Integration**:
  - **Conditional Rendering**: The WhatsApp floating button in `AuthenticatedLayout` is now restricted to landing routes (`/`, `/price`, `/company`) only.
  - **Dynamic Messaging**: Standardized WhatsApp redirect links in `Hero` and `PricingCards` to use the global `NO_WA` constant and include context-specific messages (e.g., product/plan name).
- **CTA & Forms**:
  - **Validation**: Added field validation to the CTA form; the submit button is now disabled until Name, Email, and Message are filled.
  - **Email Integration**: Updated the `mailto` link in the CTA component to use the new global `EMAIL` constant.
- **UI/UX Improvements**:
  - **Pricing Cards**: Refined price display logic for better readability.
  - **Company Hero**: Updated the "Hubungi Kami" button to link directly to the official Solvera contact page.

#### 📁 Files Modified

- `components/layout/AuthenticatedLayout.tsx`
- `components/company/CompanyHero.tsx`
- `components/home/Hero.tsx`
- `components/price/PricingCards.tsx`
- `components/layout/CTA.tsx`
- `lib/constants/constants.tsx` [NEW]

## [1.7.3] - 2026-02-24

### Detail Versi 1.7.3

#### 🏗️ Refactoring & Performance

- **Inbox Component Refactor**: Major architectural improvement of the Inbox system.
  - Split the massive `InboxClient.tsx` into clean, modular sub-components: `ChatSidebar`, `ChatHeader`, `MessageList`, `MessageItem`, `ChatInput`, `ContactList`, and `ChatModals`.
  - Extracted shared logic and state management into a dedicated `useChat` custom hook.
  - Improved code readability and maintainability by separating concerns.
- **UI/UX Improvements**:
  - **Auto-scroll**: Implemented automatic scrolling to the latest message on initial load and when receiving new messages.
  - **Selected Messages**: Improved selection logic and visual feedback in chat.
- **Bug Fixes & Optimizations**:
  - **Infinite Fetch Fix**: Resolved multiple infinite network fetching loops in the chat and notifications systems.
  - **API Fetch Optimization**: Reduced redundant `count` API calls by 66% through stabilization of the `AuthContext` and `getToken` function.
  - **Memoization**: Applied `useMemo` and `useCallback` to core providers and hooks to prevent cascading re-renders.

#### 📁 Files Modified

- `components/inbox/InboxClient.tsx`
- `components/inbox/MessageList.tsx`
- `components/inbox/MessageItem.tsx`
- `components/inbox/ChatSidebar.tsx`
- `components/inbox/ChatHeader.tsx`
- `components/inbox/ChatInput.tsx`
- `components/inbox/ContactList.tsx`
- `components/inbox/ChatModals.tsx`
- `lib/hooks/useChat.ts`
- `lib/context/AuthContext.tsx`
- `components/layout/Topbar.tsx`

## [1.7.2] - 2026-02-24

### Detail Versi 1.7.2

#### ✨ New Features & Improvements

- **Omnichannel Chat**: Added in-app image attachments preview with Next.js `Image`. Clicking on a chat image now seamlessly opens a full-screen lightbox modal instead of opening in a new tab.
- **Next Config**: Whitelisted `vercel-storage.com` in `next.config.mjs` to support Next image optimization for message attachments.

#### 📁 Files Modified

- `components/omnichannel/MessageList.tsx`
- `next.config.mjs`
- `package.json`
- `package-lock.json`

## [1.7.1] - 2026-02-24

### Detail Versi 1.7.1

#### 🎨 UI/UX Improvements

- **Analytics Dashboard Cards**: Fixed an issue where the `CardStatistik` component's height was uneven and large numbers (like Average Deal Size) would wrap poorly or get cut off. Fixed applying `height: 100%`, `white-space: nowrap`, responsive font scaling, and text truncation (`text-overflow: ellipsis`) so cards align perfectly in grid view and big numbers always fit nicely.

#### 📁 Files Modified

- `components/ui/card-stat.tsx`
- `package.json`

## [1.7.0] - 2026-02-23

### Detail Versi 1.7.0

#### Added

- **Landing Page Refactor**: Completely redesigned the landing page with high-quality assets and responsive sections.
- **New Components**:
  - **Hero**: Interactive slider with localized content.
  - **Productivity**: Feature highlights with animations.
  - **Company**: New section for vision, mission, and story.
  - **Pricing**: Interactive pricing plan comparison.
  - **FAQ**: Categorized frequently asked questions.
  - **Footer**: Redesigned site footer with localized links.
  - **WhatsAppFloatingButton**: Quick access to customer support.
- **Localization**: Full support for Indonesian and English languages.
  - **LanguageContext**: for global state management.
  - **lib/utils/strings.ts**: for centralized translation strings.
- **Dependencies**:
  - **framer-motion**: for smooth UI animations.
  - **react-slick & slick-carousel**: for interactive sliders.
  - **react-localization**: for efficient string management.

#### Changed

- **Navbar**: Optimized for responsiveness. Added a mobile side drawer and interactive desktop dropdowns for "Product" and "Solution" menus.
- **Middleware**: Updated route protection to allow public access to landing, company, and price pages.
- **SEO**: Updated `RootLayout` with comprehensive meta tags, open graph support, and Poppins font integration.
- **Authentication Flow**: Updated redirection logic to handle new landing page routes.
- **Assets**:
  - Added multiple UI illustrations, logos, and icons for the new landing page sections.

## [1.6.21] - 2026-02-23

### Detail Versi 1.6.21

#### 📇 Contact Management

- **Phone Number Validation**: Removed format restrictions for phone number field
  - Removed minimum/maximum character length validation (10-15 characters)
  - Now accepts numbers and symbols (e.g., +, -, (, ), spaces, dots)
  - Still prevents letters/words from being entered
  - Supports international phone formats like +1-234-567-8900, (123) 456-7890, etc.
  - Applied to both Add Contact and Edit Contact modals

#### 💬 Omnichannel Communication System

- **Unified Inbox**: Implemented complete omnichannel communication platform

  - Multi-channel support for WhatsApp and Email in a single interface
  - Real-time conversation management with message history
  - Conversation list with unread count, last message preview, and timestamps
  - Custom time formatting utility to avoid external dependencies
  - **Real-time Updates**: Automatic polling for new messages and conversations
    - Inbox polls every 10 seconds for new conversations
    - Conversation view polls every 5 seconds for new messages
    - Supports webhook-based message delivery from WhatsApp/Email
- **Account Management**:

  - Connect WhatsApp accounts via Twilio integration (phone number, account SID, auth token)
  - Connect Email accounts with Gmail IMAP/SMTP support (email, app password, display name)
  - Account list with delete functionality and confirmation modal
  - Settings page with tabbed interface for managing multiple accounts
- **Conversation Features**:

  - Message list with sent/received differentiation and timestamps
  - Message input with text and file upload support
  - Auto-scroll to latest messages
  - Mark conversations as read automatically
  - Delete conversation functionality
  - New conversation modal with dynamic fields based on channel type
- **API Integration**:

  - Complete API client with endpoints for accounts, inbox, conversations, and messages
  - React Query hooks for data fetching with proper cache invalidation
  - TypeScript type definitions for all data structures
  - Error handling with user-friendly notifications
  - Fixed API response parsing to handle nested data structures
- **Navigation**:

  - Omnichannel menu restored in sidebar with Unified Inbox submenu
  - Accessible from main navigation under Apps section
- **Bug Fixes**:

  - Fixed TypeScript errors in AccountList component (button props, modal imports)
  - Fixed ConversationView to handle both API field name variations (contact_name vs external_contact_name)
  - Fixed inbox data parsing to extract conversations from nested response structure
  - Added automatic refetch when navigating back to inbox from conversation

#### 🎨 Navigation

- **Sidebar Cleanup**: Removed unused Power icon import from Sidebar component

#### 📁 Files Modified

- `components/modal/AddContact.tsx`
- `components/modal/EditContact.tsx`
- `components/layout/Sidebar.tsx`
- `lib/hooks/useOmnichannel.ts`
- `lib/api/omnichannel.ts`
- `lib/types/omnichannel.ts`
- `components/omnichannel/AccountList.tsx`
- `components/omnichannel/ConversationView.tsx`
- `components/omnichannel/InboxList.tsx`

#### 📁 Files Created (Omnichannel)

- `lib/api/omnichannel.ts`
- `lib/hooks/useOmnichannel.ts`
- `lib/types/omnichannel.ts`
- `components/omnichannel/ConnectWhatsAppForm.tsx`
- `components/omnichannel/ConnectEmailForm.tsx`
- `components/omnichannel/AccountList.tsx`
- `components/omnichannel/InboxList.tsx`
- `components/omnichannel/NewConversationModal.tsx`
- `components/omnichannel/MessageList.tsx`
- `components/omnichannel/MessageInput.tsx`
- `components/omnichannel/ConversationView.tsx`
- `app/omnichannel/page.tsx`
- `app/omnichannel/settings/page.tsx`
- `app/omnichannel/conversations/[id]/page.tsx`

## [1.6.20] - 2026-02-20

### Detail Versi 1.6.20

#### 🎫 Support Tickets

- **Filter Improvements**: Enhanced filter dropdowns
  - Fixed placeholder text color to match other pages (gray instead of black)
  - Added "All Status" and "All Priority" options to clear filters
  - Consistent styling across all filter components

#### 📇 Contact Management

- **Table Layout**: Improved action column spacing
  - Increased right padding on Action column for better icon spacing
  - Trash and edit icons now have more breathing room from table edge

## [1.6.19] - 2026-02-20

### Detail Versi 1.6.19

#### 📇 Contact Management

- **Import Validation**: Enhanced Excel/CSV import validation
  - Name field is now required for all imported contacts
  - Rows without names are automatically skipped with warning notification
  - Shows count of skipped rows due to missing name field
  - Improved error messages for better user feedback

#### 🎨 Navigation

- **Sidebar Update**: Hidden Omnichannel section from sidebar navigation
  - Omnichannel and Unified Inbox menu items temporarily hidden

## [1.6.18] - 2026-02-20

### Detail Versi 1.6.18

#### 🎨 UI Components

- **AppAutocomplete Consistency**: Fixed height inconsistency between AppSelect and AppAutocomplete components
  - Changed from minHeight to fixed height of 40px to match AppSelect
  - Standardized border radius to 8px
  - Standardized font size to 14px and line height to 20px
  - Matched padding and border styles for consistent appearance
  - Fixes filter height mismatch in Support Tickets and other pages

#### 📇 Contact Management

- **Import Validation**: Enhanced Excel/CSV import validation
  - Name field is now required for all imported contacts
  - Rows without names are automatically skipped with warning notification
  - Shows count of skipped rows due to missing name field
  - Improved error messages for better user feedback

#### 🎨 Navigation

- **Sidebar Update**: Hidden Omnichannel section from sidebar navigation
  - Omnichannel and Unified Inbox menu items temporarily hidden

#### 🔧 Build & Deployment

- **Postinstall Script**: Updated to handle environments without git
  - Added `|| true` to git config command to prevent CI/CD failures
  - Allows builds to proceed in Docker containers without git installed

## [1.6.17] - 2026-02-20

### Detail Versi 1.6.17

#### 👥 User Management

- **Admin Level Option**: Added "Admin" as a level option in Add User and Edit User modals
  - Level dropdown now includes: Admin, Manager, Staff
- **Total Users Display**: Updated Manage Users statistics card
  - Changed "Session" label to "Total Users"
  - Now uses API stats data (`data.stats.total`, `data.stats.active`, `data.stats.pending`)
  - More efficient and accurate user count display

## [1.6.16] - 2026-02-20

### Detail Versi 1.6.16

#### 🎯 Data Intelligence & Company Management

- **Industry Leaders Search Caching**: Implemented client-side caching for industry leaders search results
  - Results are cached in sessionStorage after first search
  - Cache is cleared when clicking "Temukan Perusahaan" button for fresh search
  - Client-side filtering for instant search within cached results
- **Company Intelligence Profile**: Fixed key people and subsidiaries display
  - Now handles both raw_data and root-level data structures
  - Properly displays key people after saving company to CRM
- **Company Table Email Display**: Updated to show email addresses instead of "N/A"
  - Priority: email → domain → ticker → dash
- **Export Functionality**: Added export button to My Target Companies page
  - Export to CSV feature
  - Print functionality
  - Styled to match Manage Users page design

#### 📧 Email Marketing - Subscribers

- **Simplified Requirements**: Modified subscriber forms to require only Name and Email
  - Phone Number, Position, Company, and Address are now optional
  - Applied to both Add Subscriber and Edit Subscriber modals
  - Improved data flexibility for subscriber management

#### 🎨 UI/UX Improvements

- **Modal Backdrop Fix**: Fixed full-height backdrop for Add Contact modal
  - Ensures backdrop covers entire viewport on all screen sizes (1920x1080+)
  - Prevents body scroll when modal is open
- **Lead Management Enhancement**: Improved contact selection in Add New Leads
  - Name autocomplete now displays both contact name and company name
  - Format: "Contact Name - Company Name"
  - Prevents confusion when multiple contacts have the same name
  - Two-line dropdown display for better readability

#### 🔧 Configuration

- **Font Optimization**: Disabled Next.js font optimization to skip Google Fonts fetching
  - Resolves SSL certificate errors in corporate networks
  - Prevents build delays from font download failures

#### 📁 Files Modified

- `app/data-intelligence/industry-leaders/results/page.tsx`
- `app/data-intelligence/industry-leaders/page.tsx`
- `app/data-intelligence/industry-leaders/profile/[id]/page.tsx`
- `components/omnichannel/company/company-table/CompanyTable.tsx`
- `components/omnichannel/CompanyIntelligenceClient.tsx`
- `components/email-marketing/subscribers/modals/AddSubscriberModal.tsx`
- `components/email-marketing/subscribers/modals/EditSubscriberModal.tsx`
- `components/modal/AddContact.tsx`
- `components/lead-management/add-lead-form.tsx`
- `next.config.mjs`

## [1.6.15] - 2026-02-20

### Detail Versi 1.6.15

#### 🔐 Authentication

- **Login Feedback**: Optimized error handling in `LoginPage` to display specific backend error messages and increased the notification duration to 5 seconds for better readability.

#### 🏢 Organization

- **Department Management**: Temporarily removed the `manager_id` requirement and selection field from both "Add Department" and "Edit Department" modals.

#### 📁 Files Modified

- `app/(auth)/login/page.tsx`
- `components/organization/departments-modal/add-departments.tsx`
- `components/organization/departments-modal/edit-departments.tsx`
- `lib/api/departments.ts`
- `package.json`

## [1.6.14] - 2026-02-19

### Detail Versi 1.6.14

#### 👥 User Management & Modal Standardization

- **Modal Synchronization**: Aligned "Add User" and "Edit User" modals for a consistent look and feel (size, header styling, and grid layout).
- **Field Pairings**: Implemented logical side-by-side field arrangements (Email | Full Name, Employee ID | Department, Branch | Level, Role Access | Position).
- **Edit User Enhancements**:
  - Added "Employee ID" field.
  - Implemented dynamic "Position" selection based on the selected Department.
- **Stability**: Added defensive null checks for department and role data to resolve `Cannot read properties of null (reading 'department_name')` errors.

#### 📇 Contact Management Refinements

- **Simplified Requirements**: Modified "Add Contact" and "Edit Contact" flows to make only the **Name** field required.
- **Optional Fields**: Email, Phone Number, Company, and Position are now optional, providing more flexibility during data entry.
- **UI Clean Up**: Removed required asterisks from all non-name fields.

#### 🔐 Authentication & Profile UI

- **User Context Persistence**: Updated `AuthContext` to track and persist `userCompany` and `userSubscription` status in local storage.
- **Profile Dropdown Enhancements**:
  - Added **Company Name** display to the dropdown header.
  - Added a styled **Subscription Badge** (e.g., TRIAL, ACTIVE) next to the user's role.
  - Increased dropdown width (320px) and refined padding (2.5) for improved readability and a more premium feel.
  - Implemented ellipsis truncation for long email and company strings.

#### 📁 Files Modified

- `components/users/users-modal/add-users.tsx`
- `components/users/users-modal/edit-users.tsx`
- `components/modal/AddContact.tsx`
- `components/modal/EditContact.tsx`
- `components/layout/ProfileDropdown.tsx`
- `lib/context/AuthContext.tsx`
- `lib/api/users.ts`

## [1.6.13] - 2026-02-19

### Detail Versi 1.6.13

#### 🎯 "My Target Companies" & CRM Integration Refactor

- **"My Target Companies" Page Refactor:**

  - Renamed page title to "My Target Companies".
  - Implemented **Tab Navigation**: Added switcher for "Dashboard List" vs "Industry Leaders".
  - **Refactored Filters**: Moved filters (Industry, Location, Search, Export) to a single row and removed input labels for a cleaner, modern look.
  - **Table Updates**:
    - Removed "Insight Score" column to match design.
    - Added "Action" column with a delete button (placeholder functionality).
  - UI Clean Up: Removed boxed "Core Criteria" layout.
- **"Save to CRM" UX Enhancement:**

  - Replaced native `alert()` popups with premium `notify` toast notifications (`success` and `error`) across:
    - `Data Intelligence > Industry Leaders > Results Page`
    - `Data Intelligence > Industry Leaders > Profile Page`

#### 📁 Files Modified

- `components/omnichannel/CompanyIntelligenceClient.tsx`
- `components/omnichannel/company/company-table/CompanyTable.tsx`
- `app/data-intelligence/industry-leaders/results/page.tsx`
- `app/data-intelligence/industry-leaders/profile/[id]/page.tsx`
- `app/(auth)/login/page.tsx`

#### 🔗 API Integration

- **"My Target Companies" List:**
  - Integrated `getMyTargetCompanies` API endpoint (`/company-intelligence/my-target-companies`) to fetch dynamic company lists.
  - Updated `CompanyStats` to display real-time summary metrics from the API response.

#### 📁 Files Modified (API)

- `lib/api/company-intelligence.ts`
- `lib/types/company-intelligence.ts`
- `components/omnichannel/CompanyIntelligenceClient.tsx`
- `components/omnichannel/company/CompanyStats.tsx`

#### ✨ Features

- Added delete functionality to "My Target Companies" table with confirmation modal.
- Removed "ESTIMASI HASIL" count from Industry Leaders filter summary card.
- Removed "Export" button from "My Target Companies" page.
- Enabled row click navigation to company profile from "My Target Companies" list.
- Updated company profile to fetch details from target list when accessed via "My Target Companies".
- Added bulk delete functionality to "My Target Companies" list.
- Fixed issue where selected items remained checked after deletion.
- Updated "Department" dropdown options in "Add User" modal.
- Added "Employee ID" field to "Add User" modal.
- Refactored "Add User" modal to display all fields in a unified side-by-side grid layout.
- Fixed vertical alignment issue between Email and Full Name fields in "Add User" modal.
- Implemented dynamic "Position" dropdown options in "Add User" modal based on the selected "Department".
- Updated "Select Position" filter in User List with specific job titles (Brand Manager, Content Writer, etc.).
- Replaced "Finance" with "Customer Support" in Organization filters and "Add Department" modal.

#### 🐛 Bug Fixes

- Fixed `Cannot read properties of undefined (reading 'length')` error by adding defensive checks for API response data in `CompanyIntelligenceClient` and `CompanyTable`.
- Fixed `TypeError` in `getDynamicChipStyle` by handling undefined labels and adding fallback values for industry and financial status in `CompanyTable`.

## [1.6.12] - 2026-02-18

### Detail Versi 1.6.12

#### 🚀 Navigation & Component Restoration

- **Sidebar Integration:**
  - Restored **Omnichannel** (Unified Inbox) and **Data Intelligence** (Target Customer, Company, Individual) sections to the primary sidebar.
- **Company Profile Enhancements:**
  - Restored the **Recent Signals** section with its timeline view and "Add Signal" capabilities.
  - Implemented a robust **Company Document Management** system:
    - **PDF Upload:** New interface for uploading PDF documents (up to 10MB).
    - **Document Listing:** Dynamic fetching and display of company documents from the backend API.
    - **PDF Preview:** Integrated iframe-based PDF viewer with fallback states and "Open in New Tab" option.
    - **Standardized Deletion:** Integrated `ConfirmationPopup` for secure document removal.

#### 🔧 Infrastructure & Bug Fixes

- **WebSocket Connectivity:**
  - Implemented dynamic WebSocket URL resolution logic in the **Unified Inbox** to automatically derive protocol and host from `NEXT_PUBLIC_API_URL` when `NEXT_PUBLIC_WS_URL` is missing, resolving connection issues in production/Vercel environments.
- **Inbox UI Cleanup:**
  - Removed unused states and orphaned handlers to maintain a clean and performant codebase.

#### 📁 Files Modified

- `components/layout/Sidebar.tsx`
- `components/admin/CompanyProfileClient.tsx`
- `components/inbox/InboxClient.tsx`
- `lib/api/company-profile.ts`
- `lib/types/company-profile.ts`
- `components/omnichannel/company/detail-company/CompanyDocumentsCard.tsx`

## [1.6.11] - 2026-02-16

### Detail Versi 1.6.11

#### 🛠️ Error Handling & UX Improvements

- **Global Error Handling:**

  - Implemented `handleError` across **Notes** and **Tasks** modules to provide consistent and user-friendly error messages from backend responses.
  - Enhanced `getErrorMessage` utility to properly format field names by replacing underscores with spaces (e.g., `reminder_date` -> `reminder date`).
- **Note Management:**

  - **Default Reminder Date:** The "Add Note" modal now automatically pre-fills the reminder date with the current date, improving user convenience.

#### 📁 Files Modified

- `lib/utils/errorHandler.ts`
- `components/modal/AddNote.tsx`
- `components/modal/AddTaskModal.tsx`
- `components/modal/EditNote.tsx`
- `app/contact/detail/[id]/page.tsx`

## [1.6.10] - 2026-02-17

### Detail Versi 1.6.10

#### 🛠️ CI/CD Pipeline Optimization

- **Pipeline Structure:**
  - Consolidated build stages to remove redundant steps and improve execution efficiency.
  - Streamlined deployment workflow for faster release cycles.

#### 📁 Files Modified

- `.gitlab-ci.yml`
- `.gitlab-ci.yml.bak`

## [1.6.9] - 2026-02-16

### Detail Versi 1.6.9

#### 🏢 Company Profile API Response Alignment

- **Company Profile (Admin):**
  - Adjusted backend response mapping to match actual payload structure from `/internal/company-profile`:
    - `overview` (`name`, `headquarters`, `founded_year`, `status`)
    - `metrics` array (`total_employees`, `active_employees`, `departments_count`)
    - `key_people` list
    - `departments` list for organization summary
- **Key People API:**
  - Updated mapper to support `/internal/company-profile/key-people` response shape (`items` list).
  - Mapped `manage_user_id`, `full_name`, `manage_user_position`, and `department_branch` into UI model.
- **Result:**
  - Company Profile and Key People pages now render real backend fields consistently.
- **UI Cleanup:**
  - Removed the "AI Intelligence Summary" section from the admin Company Profile page.
- **About Field Mapping:**
  - Updated description fallback order to use `overview.about` first, then fallback to legacy fields/default message.

#### 📁 Files Modified

- `lib/api/company-profile.ts`
- `components/admin/CompanyProfileClient.tsx`
- `app/admin/company-profile/key-people/page.tsx`

## [1.6.8] - 2026-02-16

### Detail Versi 1.6.8

#### 🛠️ Proxy Auth & Redirect Handling

- **API Proxy (`/api/proxy/[...path]`):**
  - Added bearer token fallback from `access_token` cookie when `Authorization` header is missing.
  - Added manual redirect handling (`301/302/307/308`) to preserve auth headers across upstream redirects.
  - Improved proxy behavior for chat-related endpoints that previously returned `401` after redirect hops.

#### 👥 User Management Modal Improvements

- **Add User Modal:**
  - Added `Full Name` field and validation.
  - Updated field layout to match requested pairings:
    - Full Name + Department
    - Branch + Level
    - Role Access + Position
  - Included `fullname` in create payload.
- **Edit User Modal:**
  - Aligned form layout with Add User modal.
  - Added editable `Full Name` field and payload mapping.
  - Removed visible `Status` field from form UI to keep consistency with Add User flow.
- **User Detail (Eye) Modal:**
  - Replaced hardcoded values with API-backed data:
    - department, branch, level, position, role access.
  - Fixed Role Access mapping to use `role.role_name`.
  - Improved status badge mapping for case variations (`Active/active`, etc.).

#### 🎨 Sidebar Navigation Update

- **Admin Menu:**
  - Hid `Company Profile` menu item by commenting it out (not deleted), so it can be re-enabled easily.

#### 🏢 Company Profile Backend Integration

- **Company Profile (Admin):**
  - Integrated backend GET endpoints:
    - `/internal/company-profile`
    - `/internal/company-profile/key-people?page=1&limit=12`
    - `/internal/company-profile/organization-structure`
  - Added dynamic mapping for company overview, AI summary, key people list, and organization structure count.
  - Added new API and type modules for company profile domain.
- **Key People Navigation:**
  - Updated "View All Employees" from the company profile card to open admin company profile key-people route.
  - Added new page: `/admin/company-profile/key-people` with backend-powered key-people list and breadcrumb context under Company Profile.

#### 📚 Documentation Sync

- **README consistency fixes:**
  - Synced script list with `package.json` (`type-check`, `release`, `tag:delete`, etc.).
  - Updated framework version to match actual dependency (`Next.js 14.2.5`).
  - Added `BACKEND_URL` to required environment variables.
  - Updated lint troubleshooting command to `npx eslint . --fix`.

#### 📁 Files Modified

- `app/api/proxy/[...path]/route.ts`
- `components/users/users-modal/add-users.tsx`
- `components/users/users-modal/edit-users.tsx`
- `components/users/users-modal/detail-users.tsx`
- `components/layout/Sidebar.tsx`
- `lib/types/manage-users.ts`
- `components/admin/CompanyProfileClient.tsx`
- `components/omnichannel/company/detail-company/CompanyDetailStats.tsx`
- `components/omnichannel/company/detail-company/KeyPeopleCard.tsx`
- `components/omnichannel/company/detail-company/OrganizationStructureCard.tsx`
- `app/admin/company-profile/key-people/page.tsx`
- `lib/api/company-profile.ts`
- `lib/types/company-profile.ts`
- `README.md`

## [Release to Staging 2026-02-13]

---

## [1.6.7] - 2026-02-13

### Detail Versi 1.6.7

#### 🛠️ Bug Fixes & UI Improvements

- **Managed Users:**
  - Fixed can't delete user
- **Tickets Management:**
  - Fixed style input add ticket, change page header & fix error id ticket showing on modal delete.

#### 📁 Files Modified

- `components/users/UsersClient.tsx`
- `components/users/users-table.tsx`
- `components/support/tickets/TicketsClient.tsx`
- `app/support/tickets/page.tsx`

---

## [1.6.6] - 2026-02-13

### Detail Versi 1.6.6

#### 🛠️ Bug Fixes & UI Improvements

- **Mail Servers:**
  - Disabled the status change switch for system mail servers to prevent unauthorized configuration changes.
- **Departments Table:**
  - Fixed alignment styling issues to ensure visual consistency.

#### 📁 Files Modified

- `components/admin/mail-servers/MailServerClient.tsx`
- `components/organization/departments-table/DepartmentsTableList.tsx`

---

## [1.6.5] - 2026-02-13

### Detail Versi 1.6.5

#### 🛡️ Global Error Handling & Stability

- **Unified Error Handling:**
  - Integrated `handleError` utility across **Roles**, **Departments**, **Contacts**, and **Notes** modules.
  - Replaced generic error messages with specific feedback from the backend, ensuring users understand why an action failed (e.g., validation errors, duplication).

#### 👥 Role & Contact Management

- **Role Protection:**
  - Disabled **Edit** and **Delete** permissions for default system roles (**Admin**, **Manager**, **Staff**) to prevent accidental system lockouts.
  - Visual feedback added to disabled buttons with custom tooltips.
- **Data Safety:**
  - Implemented `ConfirmationPopup` for **Add Contact** and **Import Contact** modals.
  - Prevents accidental loss of filled data when closing the modal or clicking cancel.

#### 📁 Files Modified

- `components/roles/RolesClient.tsx`
- `components/roles/roles-modal/AddRoleModal.tsx`
- `components/roles/roles-table/RolesTable.tsx`
- `components/organization/OrganizationClient.tsx`
- `components/modal/AddContact.tsx`
- `components/modal/EditContact.tsx`
- `components/modal/ImportContactModal.tsx`
- `app/notes/page.tsx`

---

## [1.6.4] - 2026-02-13

### Detail Versi 1.6.4

#### 🔒 Profile Security & Account Management

- **Recent Devices Section:**
  - Integrated `/profile-security/profile/security/devices` endpoint to display active session information.
  - Added a responsive table showing Browser (with dynamic icons), Device, Location, and Recent Activity.
- **Account Deactivation Flow:**
  - Added a confirmation checkbox requirement to the account deactivation process for safety.
  - Standardized the "Deactivate Account" button styling in the "Delete Account" card.

#### 🏢 Organization Structure Enhancements

- **Manager Information:**
  - Updated `DepartmentsType` to include full manager profile data (`fullname`, `avatar_url`, `avatar_initial`).
  - Enhanced the Organization Structure table to display manager avatars and full names for better visual identification.
- **Search Optimization:**
  - Updated search functionality to prioritize Manager Name and ID, improving administrative efficiency.

#### 🎨 UI/UX & Technical Fixes

- **Spacing Refinement:**
  - Added consistent bottom padding to the Profile Settings container to improve page rhythm and prevent content overlap with footer elements.
- **Build Stability:**
  - Resolved "Unexpected token `div`" JSX syntax errors in `ProfileClient.tsx` and `ProfileUserSettingClient.tsx` by correcting return statements and React imports.

#### 📁 Files Modified

- `CHANGELOG.md`
- `components/organization/departments-table/DepartmentsTableList.tsx`
- `components/organization/OrganizationClient.tsx`
- `components/profile/ProfileClient.tsx`
- `components/profile-user-setting/ProfileUserSettingClient.tsx`
- `lib/types/Departments.ts`

---

## [1.6.3] - 2026-02-13

### Detail Versi 1.6.3

#### 🖨️ Print Functionality Refactor

- **Reusable Print Infrastructure:**

  - Introduced `PrintableTable` component to layout print views consistently.
  - Migrated from manual `window.open` + `document.write` to `react-to-print` for reliability.
  - Fixed issues where zero values were incorrectly displayed as dashes.
- **Module Updates:**

  - Standardized print functionality across **Contacts**, **Support Tickets**, **Company Intelligence**, **Organization**, and **User Management** modules.

#### 📁 Files Created

- `components/ui/printable-table.tsx`

#### 📁 Files Modified

- `app/contact/page.tsx`
- `app/support/tickets/page.tsx`
- `components/omnichannel/CompanyIntelligenceClient.tsx`
- `components/organization/OrganizationClient.tsx`
- `components/users/UsersClient.tsx`

---

## [1.6.2] - 2026-02-13

### Detail Versi 1.6.2

#### ✨ Universal Export Functionality

- **Module-wide Export:**
  - Implemented `ExportPopover` component across key system modules: **Support Tickets**, **Omnichannel**, **Organization (Departments)**, and **User Management**.
  - Users can now export table data directly from these pages for better data portability and reporting.

#### 🏢 Organization & Department Management

- **Enhanced Structure:**
  - Refactored Department management into dedicated sub-components (`DepartmentsTableList`, `DepartmentsTableFilter`) for better maintainability and performance.
  - Improved "Add Department" and "Department Info" modals for a smoother user experience.
  - Updated API (`lib/api/departments.ts`) and hooks (`useDepartments`) to support these UI improvements.

#### 👥 User & Role Management

- **User Management Enhancements:**
  - Refined User Management UI with updated `TableListUsers` and `UsersClient`.
  - Upgraded "Add User" and "User Detail" modals.
  - Improved User interaction statistics with `card-stat-user` updates.
- **Role Permissions:**
  - Enhanced UX for editing and deleting role permissions (`EditPermissionsButton`, `DeleteRolesPermissionsButton`).

#### ♻️ UI Standardization & Refactor

- **Table Consistency:**
  - Standardized table implementations in **Email Marketing** (Campaigns, Mailing Lists, Subscribers), **Products**, and **Support Tickets**.
- **Component Updates:**
  - Updated `card-stat` and `app-action-buttons-table` for consistent styling and behavior across the application.

#### 📁 Files Created

- `app/support/tickets/ExportPopover.tsx`
- `components/omnichannel/ExportPopover.tsx`
- `components/organization/ExportPopover.tsx`
- `components/users/ExportPopover.tsx`
- `components/ui/app-action-buttons-table.tsx`

#### 📁 Highlights of Modified Files

- `components/users/UsersClient.tsx`
- `components/organization/OrganizationClient.tsx`
- `lib/api/departments.ts`

---

## [1.6.1] - 2026-02-12

### Detail Versi 1.6.1

#### ✨ Notification System & Profile Enhancements

- **Integrated Notification System:**

  - **Real-time Data:** Replaced mock notifications with real backend data using `/notifications` and `/notifications/unread-count` endpoints.
  - **Read Status Management:** Implemented "Mark as Read" (individual) and "Mark All as Read" functionalities hitting backend `PATCH` endpoints.
  - **Dynamic UI:** Added a live unread count badge to the Topbar and unread highlights (bold text/blue background) in both the modal and main page.
  - **Filtering:** Added an "Only show unread" toggle on the `/notifications` page for better user focus.
- **Profile & Avatar Management:**

  - **Binary Avatar Upload:** Implemented new `uploadAvatar` API to support binary image uploads to `/user-profile/avatar`.
  - **Unified Save Flow:** Integrated avatar upload directly into the "Save Changes" workflow in Profile Settings.
  - **Premium Notifications:** Migrated all profile-related success and error messages to use the standard `notify` utility for a consistent, premium UI experience.
- **Technical Fixes:**

  - **Proxy Configuration:** Updated `BACKEND_URL` environment variable usage in `route.ts` and `next.config.mjs` for better Vercel compatibility.
  - **Robust API Parsing:** Enhanced API layers to handle nested `data.notifications` structures and various unread count field names.
  - **Bug Fix:** Resolved a `ReferenceError` in `NotificationItem` caused by missing prop destructuring.

#### 📁 Files Modified

- `lib/api/notifications.ts` - New read status API functions & response standardization.
- `lib/api/users.ts` - New avatar upload API and profile update refinements.
- `components/modal/Notification.tsx` - Backend integration & UI fixes.
- `app/notifications/page.tsx` - Full backend sync & filtering logic.
- `components/profile-user-setting/ProfileUserSettingClient.tsx` - Avatar upload & notify integration.
- `components/layout/Topbar.tsx` - Dynamic unread count fetching.
- `app/api/proxy/[...path]/route.ts` - Env variable alignment.
- `next.config.mjs` - Proxy rewrite stability fix.

## [1.6.0] - 2026-02-12

### Detail Versi 1.6.0

#### ✨ Mail Server Management Overhaul

- **Updated Status Management:**

  - **Status Switch:** Replaced the "Priority" column with an interactive "Status" switch. Users can now toggle mail servers between `Active` and `Inactive` directly from the list, with immediate visual feedback and API synchronization.
  - **Refined Loading State:** Status toggle loading indicator is now scoped to the specific row being updated, ensuring other rows remain interactive.
- **Enhanced CRUD Operations:**

  - **Delete Functionality:** Implemented a dedicated delete confirmation modal with robust error handling to prevent accidental data loss and inform users of dependency constraints.
  - **Refined Edit Modal:** Standardized the `EditMailServerModal` to match the "Add New" experience, including making the password field optional during updates.
  - **Connection Testing:** Added a "Test Connection" feature directly in the mail server list, allowing users to verify SMTP configurations without sending actual emails.
  - **Connection Logs:** Implemented a log viewer modal to display detailed results of connection tests, including error codes and timestamps.
- **Robust Error Handling:**

  - **Structured Error Support:** Improved the API client to correctly parse and display structured error messages from the backend, providing users with clear, actionable feedback instead of generic error alerts.

#### 📁 Files Modified

- `app/admin/mail-servers/page.tsx`
- `lib/api/mail-servers.ts`
- `lib/hooks/useMailServers.ts`
- `components/admin/mail-servers/AddMailServerModal.tsx`
- `components/admin/mail-servers/EditMailServerModal.tsx`
- `components/admin/mail-servers/DeleteMailServerModal.tsx`
- `components/admin/mail-servers/ConnectionStatusModal.tsx`
- `package.json`

---

## [1.5.2] - 2026-02-11

### Detail Versi 1.5.2

#### ✨ General Enhancements & Bug Fixes

- **Contact Management:**

  - **CSV Export:** Fixed `phone` and `position` column mapping in Contact CSV export to ensure accurate data validation.
  - **Import Validation:** Improved error handling in `ImportContactModal` to display specific validation messages from the backend (e.g., duplicate emails).
  - **Phone Validation:** Implemented strict numeric input, length validation (10-15 digits), and real-time error feedback in `AddContact` and `EditContact` modals.
  - **Print Layout:** Refined the "Print Contact List" feature with a clean HTML table layout, branding header, and improved readability.
- **Note & Task Management:**

  - **Time Picker Upgrade:** Replaced legacy time pickers with `StaticTimePicker` in `AddNote`, `EditNote`, and `AddTaskModal` for a consistent 24-hour format and better user experience.
  - **Legacy Support:** Added fallback parsing for legacy time formats (e.g., "09:30 AM") in `EditNote` to prevent errors when editing older notes.
- **Technical Fixes:**

  - **Date Adapter:** Resolved version mismatch between `@mui/x-date-pickers` and `date-fns` v3 by switching to `AdapterDateFnsV3`.
  - **Type Safety:** Enhanced type definitions for contact export and import structures.

#### 📁 Files Modified

- `app/contact/page.tsx`
- `components/modal/ImportContactModal.tsx`
- `components/modal/AddContact.tsx`
- `components/modal/EditContact.tsx`
- `components/modal/AddNote.tsx`
- `components/modal/EditNote.tsx`
- `components/modal/AddTaskModal.tsx`
- `package.json`

---

## [1.5.2] - 2026-02-11

### Detail Versi 1.5.2

#### ✨ Analytics Dashboard Enhancements

- **Universal Date Filter:**

  - Added comprehensive filtering system with Date Range Picker, Format Selection (CSV/Excel), and Quick Filters (Last 30 Days / This Month).
  - Integrated filter logic with all analytics charts and summaries.
- **Team Performance Overview:**

  - Restored "Team Performance" section with its own independent date range picker.
  - Replaced the temporary "Product Performance" view in this section to align with user requirements.
- **Sales Trend Insights:**

  - Added per-person total sales summary above the chart for quick comparison.
  - Applied consistent "Rupiah" formatting to Y-axis (compact) and Tooltips (full currency) for better readability.
- **UX Improvements:**

  - Implemented `maxDate={new Date()}` on all date pickers (Dashboard & Analytics) to prevent future date selection.
  - Improved chart legends and visual hierarchy.

#### 📁 Files Modified

- `components/analytics/AnalyticsDashboardClient.tsx`
- `components/dashboard/DashboardClient.tsx`
- `components/ui/app-datepicker.tsx`

---

## [1.5.1] - 2026-02-10

### Detail Versi 1.5.1

#### ✨ Feature Enhancements & Bug Fixes

- **Confirmation Dialogs:**

  - Standardized all destructive actions (like lead deletion) and form discards to use the new red danger-themed `ConfirmationPopup`.
  - Replaced browser-native `confirm()` and generic warning modals in Lead Detail, Add Lead, and Pipeline Detail for a premium, consistent feel.
- **Quotation Builder:**

  - Improved the discount field: switched to a text input with an automatic "%" symbol for better precision and alignment.
  - Aligned the "Notes" and "Discount" fields perfectly within the product table rows.
  - Simplified the interface by removing the "Include All Products" toggle and automatically merging lead items with the global product list.
- **Pipeline & Type Safety:**

  - Fixed a TypeScript error where `avatar_initial` was required in `DealCardProps` but could be undefined.
  - Globalized absolute imports for `ConfirmationPopup` to prevent build issues.

#### 📁 Files Modified

- `components/lead-management/lead-management-table/kanban-view.tsx`
- `components/pipeline/AddDealModal.tsx`
- `components/quotation/ProductsServicesTable.tsx`
- `components/quotation/QuotationFormClient.tsx`
- `lib/types/Pipeline.ts`

---

## [1.5.0] - 2026-02-10

### Detail Versi 1.5.0

#### ✨ Feature Enhancements & Bug Fixes

- **Authentication & Core UI:**

  - Fixed Auth response parsing to correctly handle nested `role` and `company` fields.
  - Improved profile dropdown to display real-time user role from auth context.
  - Persisted user role and company in `localStorage` for UI consistency and faster loading.
- **Product Management:**

  - Implemented smart SKU generation logic: abbreviations for single-word companies (e.g., SOL) and acronyms for multi-word companies (e.g., SGT).
  - Integrated `notify` system for all Product CRUD actions (Create, Update, Delete).
- **Support Tickets:**

  - Upgraded agent selection and filtering to use `AppAutocomplete` for a smoother research/selection experience.
  - Integrated dynamic agent fetching from the new `/tickets/assignable-agents` endpoint.
  - Fixed "Unassigned" agent display by correctly mapping nested `assigned_agent` objects.
- **Quotation Module:**

  - Added "Include All Products" toggle in product selection for better flexibility.
  - Refined product selection to prioritize lead-specific items by default, reducing manual search time.
  - Added support for `item_others` to allow custom entries in quotations.
  - Implemented Quotation Success Modal with Copy Link, View Quotation, and PDF download features.
  - Standardized Quotation status filters for consistent search performance.
- **Lead & Contact Management:**

  - Implemented dynamic, debounced search for Lead Name field in "Add Lead" form, fetching results directly from the contacts API.
  - Added safety client-side filtering for Contact search results to ensure high-relevance matches (e.g., filtering out "Contoh Nama" for specific searches like "afif").
  - Standardized Pipeline/Lead/Ticket filters to use consistent `AppAutocomplete` and `AppSelect` components.
  - Fixed Contact table search logic to correctly filter by name, email, and company.
- **Unified Inbox & Routing:**

  - Fixed Omnichannel routing logic to ensure unified inbox correctly handles incoming messages from different sources.

#### ♻️ Refactor

- **State Management:** Consolidated fetching logic in various modules to reduce redundant API calls.
- **UI Components:** Standardized buttons to `AppButton` and selects to `AppSelect/AppAutocomplete` across major modules for a premium look and feel.

#### 📁 Highlights of Modified Files

- `lib/context/AuthContext.tsx` - Auth response fix and localStorage persistence
- `components/lead-management/add-lead-form.tsx` - Dynamic contact search integration
- `components/quotation/QuotationFormClient.tsx` - Lead-aware product selection
- `components/quotation/ProductsServicesTable.tsx` - "Include All Products" toggle
- `components/support/tickets/TicketForm.tsx` - Dynamic agent autocomplete
- `components/product/AddProductModal.tsx` - Smart SKU generation logic
- `lib/hooks/useContacts.ts` - Search parameter support
- `lib/hooks/useAssignableAgents.ts` - New hook for dynamic agent fetching

### Added

- Initial project setup placeholder

---

## [1.5.0] - 2026-02-10

### Detail Versi 1.5.0

#### ✨ Fitur Baru: Sales Dashboard

- **Deskripsi:**
  - **Sales Dashboard Page:** Implementasi halaman Sales Dashboard (`/dashboard`) dengan integrasi penuh ke backend API (`/api/v1/sales/dashboard/*`).
  - **Stat Cards:** Menampilkan Total Sales Value, Top Deals Value, dan Average Deal Size dengan growth indicator (trend up/down) dan formatting Rupiah.
  - **Sales Funnel Chart:** Bar chart distribusi pipeline per stage (Prospect, Qualified, Negotiation, Proposal, Closed-Won, Closed-Lost) dengan toggle **Weekly/Monthly** yang memanfaatkan parameter `group_by` dari backend API.
  - **Product Performance Chart:** Horizontal bar chart menampilkan top 10 produk berdasarkan value, dengan **independent date range filter** menggunakan `AppDatePicker` component.
  - **Top Deals Table:** Tabel 5 deal terbesar dengan kolom Date, Salesperson, Customer, Deal Value, dan Status badge berwarna.
  - **Global Filters:** Date range picker dan quick filter (Last 30 Days / This Month) untuk filtering data dashboard secara keseluruhan.
  - **Export Feature:** Export data dashboard ke CSV atau Excel (client-side conversion menggunakan `xlsx` library).
  - **API Service:** `lib/api/sales-dashboard.ts` baru dengan type definitions (`DashboardSummary`, `FunnelPeriodData`, `ProductItem`, `TopDealItem`) dan fungsi API (`fetchDashboardSummary`, `fetchSalesFunnel`, `fetchProductPerformance`, `fetchTopDeals`, `exportDashboard`).
  - **Impact:** Memberikan overview performa sales secara visual dan interaktif untuk Supervisor dan Manager.

#### 🎨 UI/UX Enhancement

- **Deskripsi:**
  - **AppDatePicker Fix:** Memperbaiki TypeScript error pada `CustomPickersDay` component dengan proper type casting.
  - **Card Stat Icons:** Update icon stat cards menggunakan Lucide React icons (`UsersRound`, `UserRoundCheck`, `UserRoundSearch`).
  - **Responsive Layout:** Dashboard layout yang responsif dengan Material UI Grid system.
  - **Number Formatting:** Compact notation untuk angka besar dengan tooltip untuk detail lengkap.

#### 📁 Files Created

- `lib/api/sales-dashboard.ts` - API service dan type definitions untuk Sales Dashboard

#### 📁 Files Modified

- `components/dashboard/DashboardClient.tsx` - Implementasi lengkap Sales Dashboard client component
- `components/ui/app-datepicker.tsx` - Fix TypeScript error pada CustomPickersDay
- `components/ui/card-stat.tsx` - Penyesuaian untuk icon baru
- `app/dashboard/page.tsx` - Halaman dashboard dengan banner

---

## [1.4.3] - 2026-02-11

### Detail Versi 1.4.3

#### ✨ Peningkatan UI

- **Notification System:**

  - **Halaman Notifikasi:** Menambahkan halaman baru `/notifications` untuk melihat semua notifikasi dengan filter "Only show unread" dan pengelompokan tanggal (Today, Yesterday).
  - **Overlay Fix:** Memperbaiki masalah overlay notifikasi sidebar dengan menggunakan `React Portal` dan `z-index: 1300`, memastikan modal tampil di atas semua elemen UI.
- **User Profile & Settings:**

  - **UI Refinement:** Mengganti header manual dengan komponen `PageHeader` yang standar pada halaman Profile dan Profile Settings.
  - **Component Standardization:** Mengganti input native/lama dengan `AppInput` dan `AppSelect` yang memiliki prop `isBgWhite` untuk konsistensi visual.
  - **Action Buttons:** Memperbarui tombol aksi menggunakan `AppButton` standar.

#### 📁 Files Modified

- `components/modal/Notification.tsx` - Implementasi React Portal dan fix z-index.
- `app/notifications/page.tsx` - Halaman baru notifikasi.
- `components/profile/ProfileClient.tsx` - Implementasi PageHeader & AppButton.
- `components/profile-user-setting/ProfileUserSettingClient.tsx` - Implementasi PageHeader & AppInput standardization.

---

## [1.4.2] - 2026-02-09

### Detail Versi 1.4.2

#### ✨ Quotation Leads API Integration & UX Enhancements

- **Quotation Leads API:**

  - Implemented unified `/api/v1/quotations/lead` endpoint for combined lead, contact, and product data.
  - Created new TypeScript interfaces: `QuotationLeadItem`, `QuotationLead`, and `QuotationLeadsResponse` in `lib/api/quotations.ts`.
  - Implemented `fetchQuotationLeads()` API function with search parameter support.
  - Created `useQuotationLeads` React Query hook with server-side search functionality.
  - Replaced separate API calls (`/leads`, `/contacts`, `/products`) with single unified endpoint, reducing network requests by 66%.
- **Client Name Field:**

  - Replaced `AppSelect` with `AppAutocomplete` for searchable client name selection.
  - Implemented server-side search with 300ms debounce to prevent excessive API calls.
  - Added `filterOptions` to disable client-side filtering and use server-filtered results.
  - Added `getOptionKey` to use unique lead IDs as keys, fixing duplicate key warnings for leads with same contact names.
- **SKU Dropdown:**

  - Implemented contextual placeholder messages based on application state:
    - "Please select client name first" when no client is selected.
    - "No Products" when client has no products.
    - "Select SKU" when products are available.
  - Disabled SKU dropdown until a client is selected.
  - Products now derived directly from selected lead's items instead of separate product store.
- **Salesperson Field:**

  - Changed from hardcoded value to auto-populated from selected lead's `user.fullname`.
  - Made field read-only (disabled) to prevent manual editing.
  - Updated placeholder to "Select client to view salesperson".
- **Data Intelligence - Target Customer:**

  - Renamed "Industry Leader" to "Target Customer" in sidebar navigation.
  - Moved Target Customer to the top of Data Intelligence section for better visibility.
  - Updated page headers in `/data-intelligence/industry-leaders` to use `PageHeader` component.
  - Updated page headers in `/data-intelligence/industry-leaders/results` to use `PageHeader` component.

#### ♻️ Refactor

- **Quotation Form State Management:**
  - Removed `useGetProductStore` hook and separate product fetching logic.
  - Consolidated salesperson into `clientData` state object.
  - Improved state initialization and data flow in `QuotationFormClient`.

#### 📁 Files Modified

- `lib/api/quotations.ts` - Added quotation leads types and API function
- `lib/hooks/useQuotationLeads.ts` - New hook for quotation leads
- `components/quotation/QuotationFormClient.tsx` - Integrated new API and removed product store
- `components/quotation/ClientDetailForm.tsx` - Added autocomplete with search
- `components/quotation/ProductsServicesTable.tsx` - Added contextual empty states

---

## [1.4.1] - 2026-02-09

### Detail Versi 1.4.1

#### Revert

- **InboxClient:**
  - Revert InboxClient to state before post-deploy modifications.

---

## [1.4.0] - 2026-02-06

### Detail Versi 1.4.0

#### ✨ Fitur Baru

- **Inbox & Chat Client:**
  - Implementasi inbox dan chat client lengkap dengan fitur real-time messaging, voice notes, dan integrasi API.

---

## [1.3.5] - 2026-02-06

### Detail Versi 1.3.5

#### ✨ Fitur Baru

- **Contact Management:**
  - Add `AppDatePicker` and `AppAutocomplete` UI components.
  - Enhance contact table page with new UI components and improved styling.

---

## [1.3.4] - 2026-02-05

### Detail Versi 1.3.4

#### 🐛 Bug Fix

- **Department Management:**
  - Fixed issue with department management page not displaying data.
  - Added loading state and error handling for department data.

---

## [1.3.3] - 2026-02-03

### Detail Versi 1.3.3

#### ✨ Fitur Baru

- **Lead Management & Contacts:**

  - Introduce Lead Management component with table and Kanban views, and Contact Management page with data table and CRUD operations.
  - Implement contact listing and detail pages.
  - Implement initial lead management, quotation, pipeline, and product features with new UI components.
- **Email Marketing & Notes:**

  - Implement comprehensive email marketing functionality including mailing lists, subscribers, and campaigns, alongside new UI components and dedicated pages for notes and contact.
  - Implement notes page with listing, search, sort, add, and edit functionalities.
- **Product Management:**

  - Implement product creation and editing modal with auto-generated SKU and price formatting.
- **UI Components & UX:**

  - Introduce and integrate new `AppInput`, `AppTextarea`, `AppTimePicker`, `AppDatePicker`, and `AppButton` UI components across various forms and modals.
  - Display contact initials using Material-UI Avatar component instead of a plain div.
  - Improve login page responsiveness and replace contact list placeholder with MUI Avatar component.
- **Utilities & Notifications:**

  - Add notification utility with success, error, warning, and info types.
  - Enhance error and notification messages with React node support, improved multi-line formatting, and user-friendly field labels.

---

## [1.3.2] - 2026-02-02

### Detail Versi 1.3.2

#### 🚀 Lead Management Stability & Restructuring

- **Stability Fix**: Resolved "Maximum update depth exceeded" crash and "status.toLowerCase is not a function" error by lifting filter state and implementing memoized filtering.
- **Unified Card Layout**: Integrated Filters, View Mode toggles (Table/Kanban), and "Add Lead" button into a single, cohesive card structure.
- **Improved Performance**: Refactored `LeadFilters` into a pure controlled component to eliminate redundant re-renders.

#### 🎨 Support Ticket UI & UX Standardization

- **Refined Layout**: Migrated the Ticket Management page to a card-based structure with a unified search/action toolbar and MUI `TablePagination`.
- **High-Fidelity Modals**:
  - Enforced a strictly compliant **22px bold** title design for Add/Edit Ticket modals.
  - Eliminated default padding/margin on modal headers for precise design alignment.
  - Applied forceful white backgrounds (`isBgWhite={true}`) to all form inputs and selects.
  - Standardized label font weight to `bold` for better readability.
- **Data Mapping Fix**: Resolved the "Unassigned" agent bug by correctly mapping nested `assigned_agent` objects and displaying human-readable `ticket_code` (e.g., `TKT-005`).

#### 🎨 General UI Standardization

- **Header Color Sync**: Globally standardized table header backgrounds to `bg-[#EEF2FD]!` across all modules.
- **Table Refinement**: Applied the standard 24px padding and consistent border styling to the Contact Management table.

---

## [1.3.1] - 2026-02-02

### Changed

- Standardized table UI across the application (Leads, Quotations, Products, Email Marketing, and Contacts) with consistent 24px padding and margins.
- Improved table containers with standardized borders and rounded corners.
- Fixed Ticket Management background and assigned agent identification.
- Fixed Lead Table "stick to card" issue by adjusting spacing and borders.

---

### Detail Versi 1.3.1

#### 🎨 UI/UX Enhancement

- **Table Standardization:**

  - **Contact Module:** Refactored Contacts table to align with Sales/Product design standards (MUI Table, consistent header styling, white card container).
  - **Email Marketing:** Refactored `CampaignsTable`, `SubscribersTable`, and **Mailing List Detail tables** to match the standardized design.
- **Visual Improvements:**

  - **Ticket Management:** Updated page background color to white (`#ffffff`) for a cleaner look.

---

## [1.3.0] - 2026-01-30

### Detail Versi 1.3.0

#### ✨ Fitur Baru: Ticket Management Module

- **Deskripsi:**
  - **Ticket Management System:** Implementasi modul manajemen tiket lengkap di bawah menu Support > Tickets.
  - **Full CRUD Capabilities:**
    - **List View:** Tabel tiket dengan filter status, prioritas, dan agen, serta pencarian.
    - **Add Ticket:** Modal form untuk membuat tiket baru dengan validasi.
    - **Edit Ticket:** Kemampuan untuk mengedit detail tiket yang ada.
    - **Delete Ticket:** Fitur penghapusan tiket dengan konfirmasi modal.
  - **API Integration:** Integrasi penuh dengan endpoint `/tickets` (GET, POST, PUT, DELETE) menggunakan React Query untuk manajemen state yang efisien.
  - **Reusable Components:** Penggunaan komponen UI yang konsisten seperti `TicketStatusBadge`, `TicketPriorityBadge`, dan form reusable.

#### 📁 Files Created

- `app/support/tickets/page.tsx`
- `components/support/tickets/TicketTable.tsx`
- `components/support/tickets/TicketForm.tsx`
- `components/support/tickets/TicketBadges.tsx`
- `components/support/tickets/modals/AddTicketModal.tsx`
- `components/support/tickets/modals/EditTicketModal.tsx`
- `lib/api/tickets.ts`
- `lib/hooks/useTickets.ts`
- `lib/types/Ticket.ts`

## [1.2.7] - 2026-01-30

### Detail Versi 1.2.7

#### 🐛 Bug Fix

- **Quotation PDF Generation**
  - Fixed issues with PDF generation for quotations.
  - Implemented `html2canvas-pro` and `jspdf` for reliable client-side PDF creation.

## [1.2.6] - 2026-01-29

### Detail Versi 1.2.6

#### 🐛 Bug Fix

- **fix: add timeout to all API calls**
  - Replaced direct `fetch` calls with a new `fetchWithTimeout` utility across all API modules.
  - Added a default timeout of 30 seconds to prevent requests from hanging indefinitely.
  - Improved error handling for timeout scenarios.

#### 📁 Files Modified

- `lib/api/api-client.ts`
- `lib/api/auth.ts`
- `lib/api/contacts.ts`
- `lib/api/departments.ts`
- `lib/api/email-marketing/campaigns.ts`
- `lib/api/email-marketing/mailing-lists.ts`
- `lib/api/email-marketing/subscribers.ts`
- `lib/api/leads.ts`
- `lib/api/manage-users.ts`
- `lib/api/notes.ts`
- `lib/api/quotations.ts`
- `lib/api/users.ts`

---

## [1.2.5] - 2026-01-29

### Detail Versi 1.2.5

#### ✨ User & Organization Management Enhancements

- **User Management:**

  - Implemented managed user API, types, and React Query hooks; refactored components to utilize them.
  - Added support for pagination, search, and filtering by position and status.
- **Department Management:**

  - Implemented comprehensive department management with new API endpoints, dedicated components, and improved type definitions.
- **Role Management:**

  - Enhanced role management by centralizing permissions and updating the Add Role modal with permission selection.

#### 🐛 Bug Fix

- **fix: user management page**
  - Resolved stability issues and improved component rendering on the user management page.

---

## [1.2.4] - 2026-01-27

### Detail Versi 1.2.4

#### ✨ Lead Management Enhancements & Validation

- **Comprehensive Validation:**

  - Implemented mandatory field validation for all lead fields in both `AddLeadForm` and `LeadDetailModal`.
  - Fields validated: Name, Email, Phone, Company, Industry, Company Size, Office Location, Lead Status, Lead Source, Assigned To, and Tag.
  - Added real-time visual feedback with red highlighting and specific error messages.
- **Editable & Sync Details:**

  - Upgraded `LeadDetailModal` to allow editing of contact information (Name, Email, Phone, Company) which was previously restricted.
  - Standardized Lead Source options to "Manual Entry", "Web Form", and "WhatsApp" across all modals.
  - Normalized `company_size` values to a consistent format (e.g., "1-50 Employees") with automatic space removal in payloads.
- **Reliability & Performance:**

  - **API Safety:** Integrated standardized error handling in `lib/api/leads.ts` with try-catch blocks and a centralized response helper to prevent crashes and improve user feedback.
  - **Smooth UI:** Optimized the `useLeads` hook using `keepPreviousData` to ensure stable transitions during pagination in both Kanban and Table views.
  - **Payload Fix:** Corrected an issue where `phone_number` and `company` were missing from create/update payloads when selecting existing contacts.

---

## [1.2.3] - 2026-01-27

### Detail Versi 1.2.3

#### 🐛 Bug Fix

- **fix: pipeline + notes double added + leads**
  - **Pipeline:** Fixed TypeScript argument mismatch and ensured stage updates are correctly persisted to the API during drag-and-drop operations.
  - **Notes:** Added submission locking (`isSubmittingRef`) to prevent duplicate note creation when clicking the submit button multiple times.
  - **Leads:**
    - Implemented server-side pagination for the Leads table.
    - Fixed Kanban status update error when dropping a card onto another card by correctly resolving the target status name.

---

## [1.2.2] - 2026-01-27

### Detail Versi 1.2.2

#### ✨ Fitur Baru: Import Contact Modal Enhancements

- **Deskripsi:**
  - **UI/UX Improvement:**
    - Mengubah tampilan tombol Cancel dan Import Data menjadi komponen `AppButton` dengan gaya yang konsisten.
    - Mengubah warna tombol Cancel menjadi biru dan tombol Import Data menjadi biru dengan efek hover.
    - Mengubah tampilan tombol Cancel menjadi "Cancel" dan tombol Import Data menjadi "Import Data".
    - Mengubah tampilan tombol Cancel menjadi "Cancel" dan tombol Import Data menjadi "Import Data".

## [1.2.1] - 2026-01-27

### Detail Versi 1.2.1

#### ✨ Fitur Baru: AppInput Component Enhancements

- **Deskripsi:**
  - **Checkbox Support:** Ditambahkan dukungan `type="checkbox"` yang secara otomatis merender komponen MUI Checkbox dengan gaya yang konsisten.
  - **Icon Support:** Ditambahkan props opsional `startIcon` dan `endIcon` untuk kustomisasi elemen visual di dalam input field.
  - **Register Page Integration:** Diintegrasikan penggunaan checkbox pada halaman registrasi untuk persetujuan Syarat & Ketentuan.
  - **Updated Documentation:** Memperbarui `REUSABLE_COMPONENTS_GUIDE.md` dengan instruksi penggunaan fitur baru ini.

---

## [1.2.0] - 2026-01-27

### Detail Versi 1.2.0

#### ♻️ Refactor: Reusable Components Standardization

- **Deskripsi:**
  - **Core Components Update:** Standardized and upgraded core UI components (`AppButton`, `AppInput`, `AppSelect`, `AppDatePicker`, `AppAlert`) using Material UI (MUI) for better accessibility and design consistency.
  - **ConfirmModal System:** Implemented a new context-based confirmation system (`useConfirmation`) for streamlined approval/deletion flows.
  - **Enhanced Input Features:** Added password visibility toggles and customizable background colors to `AppInput`.
  - **Date Range Support:** Extended `AppDatePicker` to support full date range selection modes.
  - **Design Token Integration:** Applied consistent primary color (#5479EE) and refined typography across all updated components.
  - **Documentation:** Created `REUSABLE_COMPONENTS_GUIDE.md` for clear implementation guidance.

#### 📁 Files Created

- `REUSABLE_COMPONENTS_GUIDE.md`

---

## [1.1.2] - 2026-01-26

### Detail Versi 1.1.1

#### ♻️ Refactor

- **Deskripsi:**
  - **Company Intelligence Migration:** Moved Company Intelligence page from "Omnichannel" to "Data Intelligence" section in the Sidebar to better organize the application structure.
  - **Navigation Update:** Updated `Sidebar.tsx` to reflect the new route `/data-intelligence/company-intelligence` and removed the old link from Omnichannel.
  - **Breadcrumbs:** Updated breadcrumbs in Company Intelligence pages to show "Data Intelligence" instead of "Omnichannel".

## [1.1.1] - 2026-01-23

### Detail Versi 1.1.1

#### 🐛 Bug Fix

- **Fixing DND for Updated Components same as Pipeline**

  -DND Bug

  -Fix Structure type for Users in Leads

## [1.1.0] - 2026-01-26

### Detail Versi 1.1.0

#### ♻️ Refactor & Code Cleanup

- **Deskripsi:**
  - **Codebase Conflict Resolution:** Resolved git conflicts and standardized authentication implementation across contact-related modals (`AddContact`, `EditContact`, `DeleteContact`, `AddNote`).
  - **MUI Date Adapter Optimization:** Optimized `MuiLocalizationProvider` to use `AdapterDateFnsV3` and downgraded `@mui/x-date-pickers` to v7.23.0 to resolve version mismatch with simple `@mui/material` v5 installation, preventing "Module not found" errors.
  - **Type Safety Enhancements:** Improved type definitions in `useContacts` hook to ensure secure and type-safe token retrieval.

#### 🐛 Bug Fix

- **Deskripsi:**
  - **MUI Date Picker Adapter Error:** Fixed `ENOENT: no such file or directory` error by correcting the import path for `AdapterDateFns` and ensuring `date-fns` v3 compatibility.
  - **Import not found errors**: Fixed "Module not found" errors for `@mui/material/version` by aligning `@mui/x-date-pickers` version with the project's `@mui/material` version.

#### ✨ Fitur Baru

- **Deskripsi:**
  - **Bulk Import Data Contacts:**
    - **Import Interface:** A new streamlined modal (`ImportContactModal`) for bulk importing contacts.
    - **File Support:** Support for `.xlsx` (Excel) and `.csv` files.
    - **Smart Integration:** Drag-and-drop support, template download, and automatic data parsing.
    - **Seamless API:** Direct integration with `/api/proxy/contacts/bulk` for secure data submission.

## [1.0.0] - 2026-01-23

### Detail Versi 1.0.0

#### ♻️ Refactor & Code Cleanup

- **Deskripsi:**
  - **Remove ui-mui folder into one ui folder**
  - **Update Context to hit Proxy instead of direct BE**
  - **Type Definitions Consolidation:** Merged duplicate `lib/type/` folder into `lib/types/` for better organization. Moved 7 type files (Company.ts, Departments.ts, Pipeline.ts, Products.ts, Quotation.ts, Role.ts, Users.ts) and updated 18 import statements across the codebase from `@/lib/type/` to `@/lib/types/`.
  - **Route Structure Cleanup:** Removed redundant `app/(dashboard)/` route group folder including duplicate layout.tsx and unused pages (email-marketing duplicate, contact, mailing-list, mytask, notes, notification). Moved 3 active pages to proper locations:

    - `app/(dashboard)/profile/page.tsx` → `app/profile/page.tsx`
    - `app/(dashboard)/inbox/page.tsx` → `app/inbox/page.tsx`
    - `app/(dashboard)/profile-user-setting/page.tsx` → `app/profile-user-setting/page.tsx`
  - **Dependencies Cleanup:** Removed 8 unused npm packages from package.json:

    - `@formkit/drag-and-drop`
    - `@radix-ui/react-popover`
    - `@radix-ui/react-select`
    - `@radix-ui/react-tabs`
    - `@tanstack/react-table`
    - `react-day-picker`
    - `react-redux`
    - `@reduxjs/toolkit`
  - **Impact:** Cleaner codebase structure, reduced bundle size, eliminated confusion from duplicate folders and unused dependencies.

#### 🎨 UI/UX Enhancement

- **Email Marketing Button Standardization:**
  - **Consistent Styling:** Updated all email marketing table buttons to use custom blue color (`#5D87FF`) matching lead-management style with hover effect (`#4570ea`).
  - **Button Updates:**
    - CampaignsTable.tsx - "Create Campaign" button
    - MailingListsTable.tsx - "Create New List" button
    - SubscribersTable.tsx - "Add Subscriber" button
    - Mailing List Detail page - "Tambah Subscriber" button
  - **Impact:** Consistent visual design across all email marketing modules, improved user experience with unified button styling.

#### 📁 Files Modified

```
lib/types/ (consolidated from lib/type/)
├── Company.ts
├── Departments.ts
├── Pipeline.ts
├── Products.ts
├── Quotation.ts
├── Role.ts
└── Users.ts

app/
├── profile/page.tsx (moved from (dashboard))
├── inbox/page.tsx (moved from (dashboard))
├── profile-user-setting/page.tsx (moved from (dashboard))
└── email-marketing/mailing-lists/[id]/page.tsx (updated)

components/email-marketing/
├── campaigns/CampaignsTable.tsx (updated)
├── mailing-lists/MailingListsTable.tsx (updated)
└── subscribers/SubscribersTable.tsx (updated)

package.json (cleaned up)
```

#### 🗑️ Files Removed

```
app/(dashboard)/ (entire folder removed)
lib/type/ (merged into lib/types/)
```

#### 🐛 Bug Fix

- **Deskripsi:**
  - **Contact:** Update contact data fetching to use an authenticated external API endpoint.

#### ✨ Fitur Baru

# Email Marketing Section - Mail Marketing, All Subscribers, and Campaigns

# Email Marketing Module

### 1. Subscribers Module

- ✅ Subscribers table with search and pagination
- ✅ Add subscriber (manual or import from contacts)
- ✅ Edit subscriber
- ✅ Delete single or multiple subscribers
- ✅ All using mock data

**Test at:** `/email-marketing/subscribers`

### 2. Campaigns Module

- ✅ Campaigns table with search and pagination
- ✅ Status badges (Draft, Sending, Sent, etc.)
- ✅ Add campaign modal
- ✅ View statistics (placeholder)
- ✅ Edit campaign (placeholder)
- ✅ Delete campaign
- ✅ All using mock data

**Test at:** `/email-marketing/campaigns`

### 3. Mailing Lists Module

- ✅ Mailing lists display with contact counts
- ✅ Add mailing list
- ✅ Edit mailing list (placeholder)
- ✅ Delete mailing list
- ✅ Click to view details (link ready)
- ✅ All using mock data

**Test at:** `/email-marketing/mailing-lists`

## 📁 Files Created

### Components

```
components/email-marketing/
├── subscribers/
│   ├── SubscribersTable.tsx
│   └── modals/
│       ├── AddSubscriberModal.tsx
│       └── EditSubscriberModal.tsx
├── campaigns/
│   ├── CampaignsTable.tsx
│   └── modals/
│       └── AddCampaignModal.tsx
└── mailing-lists/
    ├── MailingListsTable.tsx
    └── modals/
        └── AddMailingListModal.tsx
```

### Pages

```
app/email-marketing/
├── subscribers/page.tsx
├── campaigns/page.tsx
└── mailing-lists/page.tsx
```

### Supporting Files

```
lib/
├── types/email-marketing.ts
└── data/email-marketing-mock.ts

components/forms/
└── RichTextEditor.tsx

app/layout.tsx (updated with Toaster)
```

## 🧪 Testing

All three modules are ready to test with mock data:

1. **Subscribers**: Full CRUD operations working
2. **Campaigns**: Create, view, delete working (edit/view stats are placeholders)
3. **Mailing Lists**: Create, delete working (edit is placeholder, detail page not yet created)

## 🔄 Switching to Real API

When your backend is ready, search for comments in the code:

```typescript
// TODO: Replace with real API call when backend is ready
// MOCK DATA - Remove this when backend is ready
```

Then uncomment the real API calls and remove the mock data imports.

## 📝 What's Not Included (Can Add Later)

1. **Campaign Edit Modal** - Currently shows "coming soon" toast
2. **Campaign View Statistics Modal** - Currently shows "coming soon" toast
3. **Mailing List Edit Modal** - Currently shows "coming soon" toast
4. **Mailing List Detail Page** - Link is ready at `/email-marketing/mailing-lists/[id]`
5. **Visual Email Editor** - Using simple HTML textarea instead
6. **AI Email Generation** - Not implemented
7. **Email Templates** - Not implemented

## 🎨 Features Included

- ✅ Clean, consistent UI using MUI components
- ✅ Toast notifications for all actions
- ✅ Loading states
- ✅ Error handling
- ✅ Search functionality
- ✅ Pagination
- ✅ Confirmation dialogs for deletions
- ✅ Status badges for campaigns
- ✅ Responsive design
- ✅ Mock data for testing

## 🚀 Next Steps

1. **Test all three modules** to ensure they work as expected
2. **Report any issues or desired changes**
3. **When backend is ready**, we can easily switch from mock to real API
4. **Optional**: Add the missing features listed above

## 💡 Notes

- All components stil use standard MUI Table (no DataGrid dependency issues)
- All icons use Lucide React (already in your project)
- Toast notifications work globally
- Mock data simulates realistic API delays
- Code is clean and well-commented for easy maintenance

## [0.5.1] - 2026-01-14

### Detail Versi 0.5.1

#### ♻️ Refactor Add Contact Modal

- **Deskripsi:**
  - **Modal Architecture:** Refactor Add Contact modal dari SweetAlert2-based container menjadi standalone React modal (overlay).
  - **Separation of Concerns:** Memisahkan lifecycle modal React dari SweetAlert2 untuk menghindari konflik state dan unmount tidak terduga.
  - **Validation Handling:** Validasi form dipindahkan sepenuhnya ke React state agar error tidak memicu penutupan modal.
  - **Technical Notes:** SweetAlert2 kini digunakan hanya untuk feedback (success dan global error), bukan sebagai container UI.
  - **Impact:** Arsitektur UI lebih stabil, predictable, dan mudah di-maintain.

#### 🐛 Bug Fix Contact Form Modal

- **Deskripsi:**
  - **Unexpected Modal Close:** Fix issue di mana Add Contact modal tertutup saat terjadi error validasi atau API error.
  - **Reopen Failure:** Fix bug modal tidak bisa dibuka kembali setelah error tanpa reload halaman.
  - **User Experience:** Modal tetap terbuka saat validasi gagal sehingga user dapat langsung memperbaiki input.
  - **Impact:** Menghilangkan kebutuhan reload halaman dan mencegah kehilangan input user.

### [0.5.0] - 2026-01-14

#### ✨ Fitur Baru

- **Deskripsi:**
  - **Inbox:** Slicing inbox page.

---

## [0.4.1] - 2026-01-14

### Detail Versi 0.4.1

#### 🚀 Peningkatan Performa

- **Sidebar:** Hapus console.log.

## [0.4.0] - 2026-01-14

### Detail Versi 0.4.0

#### ✨ Fitur Baru

- **Deskripsi:**
  - **Data Intelligence:** Tambah item sidebar baru yaitu Data Intelligence dengan child menu yaitu Company, Industry Leader, dan Individual.
  - **Data Intelligence Icon:** Tambah icon untuk Data Intelligence.
  - **Technical Notes:**
    - Belum ada desain halaman Data Intelligence dari Tim UI/UX.

## [0.3.0] - 2026-01-14

### Detail Versi 0.3.0

#### ✨ Fitur Baru

- **Deskripsi:**
  - **Security Page:** Slicing security tab di halaman profile setting.

## [0.2.1] - 2026-01-13

### Detail Versi 0.2.1

#### 🎨 UI/UX Enhancement

- **Account Settings:**
  - **Profile Settings:** Penyesuaian layout dan desain halaman pengaturan akun untuk konsistensi dengan desain baru.

## [0.2.0] - 2026-01-13

### Detail Versi 0.2.0

#### 🎨 UI/UX Enhancement

- **Profile Page Revamp:**
  - **New Dashboard UI:** Implementasi halaman profile baru dengan desain dashboard modern, cover image, dan ringkasan informasi user.
  - **Responsive Design:** Penyesuaian layout untuk tampilan mobile dan desktop yang konsisten.

#### ♻️ Refactor

- **Settings Migration:**
  - **Account Settings Move:** Memindahkan form pengaturan akun dari halaman utama profile ke sub-halaman `/profile/settings`.
  - **Navigation Update:** Menambahkan tombol "Settings" di halaman profile untuk akses cepat ke konfigurasi akun.

---

## [0.1.1] - 2025-01-09

### Detail Versi 0.1.1

#### ✨ Fitur Baru

- **Deskripsi:**
  - **Forgot Password Flow:** Implementasi _end-to-end_ fitur lupa kata sandi mulai dari request email, input OTP, hingga set password baru.
  - **UI/UX Implementation:**
    - Halaman input email dengan validasi client-side.
    - Halaman verifikasi OTP dengan _countdown timer_ dan fitur resend.
    - Halaman reset password baru dengan validasi match password.
  - **Security:** Handling expired token dan generic success message untuk mencegah _email enumeration_.
  - **Technical Notes:**
    - Integrasi endpoint `POST /api/v1/auth/otp/resend` (Request OTP)
    - Integrasi endpoint `POST /api/v1/auth/otp/verify` (Verify OTP)
    - Integrasi endpoint `POST /api/v1/auth/otp/reset-password` (New Password)
    - Redirect otomatis ke `/login` setelah sukses reset.
  - **Impact:** User dapat memulihkan akses akun secara mandiri tanpa bantuan admin, melengkapi _core auth flow_.
