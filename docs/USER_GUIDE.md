# JOIN Football Community - Panduan Pengguna

## Daftar Isi
- [Untuk Pengunjung (User)](#untuk-pengunjung-user)
- [Untuk Admin](#untuk-admin)
- [Cara Running Lokal](#cara-running-lokal)

---

## Untuk Pengunjung (User)

### Halaman Utama
Buka **http://localhost:3000** (lokal) atau URL production untuk melihat halaman utama JOIN FC.

Di halaman utama terdapat:
- **Header/Hero** - Logo, nama komunitas, deskripsi, dan link sosial media
- **Galeri Aktivitas** - Carousel horizontal foto-foto kegiatan komunitas (klik untuk buka detail)
- **Berita & Aktivitas** - Informasi terbaru dari komunitas (mendukung multi-foto)
- **Kalender Event** - Kalender visual yang menampilkan tanggal-tanggal event (warna accent)
- **Open Events** - Event yang bisa didaftari (main bareng)
- **Jersey Launch** - Pre-order jersey komunitas
- **Voting** - Polling terbuka yang bisa diikuti user
- **Footer** - Link sosial media dan copyright

### Ganti Bahasa
Klik tombol bahasa di pojok kanan atas (dengan ikon bendera SVG):
- ID = Bahasa Indonesia (default)
- EN = English

> Bahasa berlaku untuk seluruh halaman publik **dan admin** (termasuk login, password, reports). Semua label, judul, tombol, tabel header, hint, modal konfirmasi, dan pesan error/sukses akan berubah sesuai bahasa yang dipilih.

### Masuk dan Daftar Akun
Semua halaman publik baru terbuka setelah masuk.
- **Sudah punya akun:** isi **username**, lalu klik **"Masuk"**
- **Belum punya akun:** klik **"Belum punya akun? Daftar"**, lalu isi username, nama panggilan, serta bulan dan tahun lahir
- Username dan nama panggilan tidak boleh sama dengan milik orang lain. Ketersediaannya langsung terlihat saat mengetik
- Username 4–20 karakter tanpa spasi, wajib ada huruf besar, huruf kecil, angka, dan simbol. Contoh: `@JoinFC20` atau `Jo!nFC20` (hanya contoh, tidak bisa dipakai). Besar kecilnya huruf harus sama saat masuk. Akun lama tetap bisa masuk dengan username lamanya
- Setelah akun jadi, muncul pop up berisi username dengan tombol **Salin username**. Simpan di aplikasi Catatan di HP supaya tidak lupa
- Setelah masuk, halaman yang tadi dibuka langsung tampil. HP mengingat akunnya selama 1 tahun
- Klik nama kamu di pojok kanan atas untuk mengganti nama panggilan atau keluar

> Username dipakai untuk masuk dan tidak bisa diubah, jadi jangan dibagikan. Kalau lupa, tanyakan ke admin.

### Mendaftar Event
1. Di halaman utama, klik **"Daftar Sekarang"** pada event yang diinginkan
2. Isi form:
   - Nama otomatis diambil dari nama panggilan akun
   - **Nomor WhatsApp** (wajib) - hanya angka, boleh diawali `+`, hanya terlihat admin
   - **Posisi** - Pilih Pemain atau Kiper
3. Klik **"Daftar Sekarang"**
4. Jika kuota posisi masih tersedia -> status **Registered**
5. Jika kuota penuh -> otomatis masuk **Waiting List**

**Panduan posisi (event mode match)**

- Panduan posisi **baru muncul setelah tim dibagi** dan pemain sudah dapat posisi. Saat mendaftar belum ada panduan posisi
- Setelah admin membagi tim, halaman event menampilkan **Posisi kamu**, tim kamu, panduannya, **Strategi** pilihan admin (bawaannya Strategi Join FC, animasi: lihat teman, cari ruang, mau balik, umpan pendek, tembak jauh, bola 50:50, dan offside khusus Sepak Bola), dan daftar semua tim
- Setelah mendaftar, halaman bergeser perlahan ke **Cara kerja pembagian tim**. Sentuh layar untuk menghentikannya. Kotak kuning di sana dan di pop up mengingatkan bahwa posisi yang didapat bisa bukan pilihan utama
- Sebelum tim dibagi, **Strategi** sudah bisa dilihat di bawah gambar formasi
- Tombol **Jeda**, **Putar**, **Ulang**, **Kembali**, dan **Lanjut** mengatur animasinya. Kalau HP disetel mengurangi gerakan, animasi baru jalan setelah **Putar** ditekan
6. Admin bisa mengubah status ke Confirmed/Registered/Waiting dari dashboard
7. Satu akun hanya bisa mendaftar satu kali per event

Di event mode match, **Cara kerja pembagian tim** muncul sebagai pop up saat event itu pertama kali dibuka (sekali per event di tiap HP/browser), dan tetap bisa dibaca di bagian bawah halaman.

Halaman event mode match juga menampilkan **Formasi yang dipakai**, jadi pemain tahu susunan timnya sebelum dibagi.

### Pesan Jersey
1. Di halaman utama, klik **"Pesan Jersey"** pada jersey yang diinginkan
2. Pilih nomor jersey (0-99) dari grid angka
   - Hijau = Tersedia
   - Merah = Sudah diambil (hover/tap untuk lihat nama pemilik)
3. Pilih tipe jersey: **Pemain** atau **Kiper**
4. Pilih tipe item (jika tersedia): **1 Stel** / **Baju Saja** / **Celana Saja**
5. Isi form:
   - **Nama Pendaftar** (nama lengkap pemesan)
   - **Nama Jersey** (otomatis huruf kapital saat diketik)
   - **Nomor Telepon**
   - **Ukuran** (S / M / L / XL / XXL / 3XL / 4XL / 5XL / 6XL)
   - **Ukuran Baju Khusus** (opsional) - Jika admin sudah mengatur surcharge ukuran baju, akan muncul dropdown untuk memilih ukuran baju berbeda dari ukuran utama
6. Harga ditampilkan otomatis berdasarkan ukuran, tipe item, dan ukuran baju yang dipilih
7. Klik **"Pesan Jersey #(nomor)"
**

> **Galeri desain jersey** bisa di-scroll otomatis (berganti setiap 3 detik) atau manual. Klik gambar untuk melihat ukuran penuh.

### Voting
1. Di halaman utama, klik salah satu opsi pada voting yang sedang buka
2. Setelah memilih, hasil voting ditampilkan (progress bar + persentase)
3. Setiap user hanya bisa vote 1 kali per polling (disimpan di localStorage)

### Melihat Detail Galeri
1. Klik salah satu foto di carousel galeri
2. Akan membuka halaman detail (`/highlight/[id]`) dengan gambar besar, judul, dan deskripsi

### Tombol Kembali ke Beranda
Setiap halaman detail (event, jersey, voting, galeri) memiliki tombol **"Kembali ke Beranda"** berbentuk button dengan warna sesuai tema yang dipilih admin.

---

## Untuk Admin

### Login Admin
1. Buka **http://localhost:3000/manage-jfc**
2. Masukkan password admin (default: `admjoinfc2020`)
3. Klik **"Masuk"**

### Dashboard
Setelah login, Anda akan melihat dashboard dengan ringkasan:
- Jumlah open events
- Jumlah jersey launches
- Jumlah foto galeri

### Menu Admin (Sidebar - 8 Menu)

#### 1. Dashboard
Halaman ringkasan statistik.

#### 2. Pengaturan
Mengatur konfigurasi website:
- **Informasi Umum** - Nama situs, deskripsi, logo
- **Sosial Media** - Link Instagram dan WhatsApp
- **Background Header** - Pilih gradient warna atau gambar upload
- **Warna Tema** - Primary, Secondary, Accent (berlaku di semua halaman termasuk admin)

> **Ubah Password:** Klik link **"Ubah Password Admin"** di bawah form pengaturan, akan diarahkan ke halaman khusus ubah password (`/manage-jfc/dashboard/password`).

> **Upload Gambar:** Logo dan Hero menggunakan pola *deferred upload* - gambar dipilih dan di-preview dulu (border kuning putus-putus), baru benar-benar diupload saat klik **"Simpan Pengaturan"**.

#### 3. Galeri
Mengelola foto-foto aktivitas komunitas:
- Klik **"Tambah Foto Aktivitas"** untuk menambah
- Isi judul, deskripsi (mendukung rich text: bold, italic, list, heading), dan upload foto
- Upload menggunakan pola *deferred upload* - gambar di-preview dulu (border kuning), baru diupload saat submit
- Hover foto untuk edit/hapus
- Konfirmasi hapus menggunakan popup modal (bukan alert browser)
- Klik foto di homepage membuka halaman detail (`/highlight/[id]`)

#### 4. Berita
Mengelola berita dan artikel:
- Klik **"Tambah Berita"** untuk menambah
- **Mendukung multi-foto** - bisa upload lebih dari 1 gambar per berita
- Bisa hapus foto individual jika salah upload
- Upload menggunakan pola *deferred upload* - gambar dipilih dan di-preview dulu (border kuning putus-putus), baru benar-benar diupload saat klik **"Tambah"** atau **"Simpan"**
- Di daftar berita, thumbnail menampilkan max 2 foto + badge "+N" jika lebih

#### 5. Events
**Pilih prioritas posisi:** tombol membuka pop up; ketuk dari posisi yang paling disukai, yang terpilih jadi daftar bernomor (✕ untuk membatalkan). Kalau semua harus diurutkan, cukup pilih favorit lalu "Isi sisanya otomatis". Admin memakai pop up yang sama lewat tombol Ubah.
**Kapten:** bawaannya tanpa kapten. Sebelum Bagi Tim bisa pilih "Kapten: pilih sendiri" (langsung pilih namanya, maksimal satu per tim, boleh kurang; kalau lebih dari satu otomatis dipisah ke tim berbeda) atau "diacak otomatis". Setelah dibagi, kapten tetap bisa diganti per tim.
**Upload logo:** setelah pilih file muncul **pratinjau**; pilih **Hapus background** (bisa diatur lagi) atau **Pakai aslinya**, lalu simpan. Logo yang sudah tersimpan bisa diketuk untuk dilihat besar dan **diganti namanya**.
**Rekening:** menu **Rekening** berisi semua rekening yang pernah dipakai, masing-masing bisa diset **Aktif** atau **Tidak aktif**. Di kotak "Rekening pembayaran" pada form event, rekening aktif bisa dipilih untuk mengisi ketiga kolomnya.
**Tipe lapangan:** pilih Rumput Tanah atau Rumput Sintetis saat buat/edit event; pemain melihatnya di beranda dan halaman event.
**Tutup event:** skor wajib diisi (tanda *), pencetak gol opsional.

**Judul acara:** kolom paling atas, pilih Sparing, Internal, atau Tambah judul baru (judul yang pernah dibuat muncul lagi). Centang **Ada lawan** untuk mengisi nama lawan, boleh dikosongkan (otomatis tercentang kalau pilih Sparing). Di bawahnya kolom deskripsi.

**Warna baju:** di halaman pemain, baju di formasi mengikuti warna tim (sebelum dibagi tim memakai warna Tim 1).

**Kapten:** di samping tombol Bagi Tim pilih "diacak otomatis" atau "tanpa kapten". Di tiap tim, kapten bisa diganti atau diset **Tanpa kapten** (jadi bisa semua tim, sebagian, atau tidak ada).

**AI di poster (opsional):**
- *Hapus latar pakai AI*: tombol "Pisahkan orang dari latar" di Hapus latar (lanjutan). Gratis, diproses di perangkat; pertama kali mengunduh model (±26 MB).
- *Atur gambar pakai AI*: ada di tiap foto poster, logo, sponsor, dan gambar tambahan. Pilih contoh perintah atau tulis sendiri. Contoh "Hapus latar logo, logonya tetap utuh" hanya membuang latar; logonya tetap dari gambar asli. Salinan kecil gambar dikirim ke Cloudflare. Pengaktifannya sama dengan Buat latar. Kalau belum aktif, perintahnya bisa disalin ke aplikasi AI lain.
- *Buat latar pakai AI*: perlu diaktifkan sekali. 1) Buat akun gratis di dash.cloudflare.com. 2) Menu Workers AI → Use REST API → buat API Token, salin juga Account ID. 3) Di Vercel: Settings → Environment Variables → isi `CF_ACCOUNT_ID` dan `CF_AI_TOKEN` → Redeploy. Jangan kirim token lewat chat.

**Poster:** selain logo, skor, foto, dan sponsor, ada **Gaya tulisan** (pilih tulisannya: semua, judul, tanggal, VS/skor, nama tim, pencetak gol, sponsor, atau #JoinTheGame; lalu atur font, ukuran, tebal, miring, warna, dan garis tepi), garis tepi logo, **Tambahan** tulisan atau gambar yang bisa digeser langsung di poster (pengaturannya sama), dan **Hapus latar (lanjutan)**: kepekaan warna dan rapikan tepi. Tombol **Pilih warna dan hapus sendiri** membuka alat seperti Photoshop: ketuk warna lalu hapus, penghapus dan pengembali yang ukurannya bisa diatur, perbesar, dan urungkan. Semua diproses di perangkat, tidak disimpan.

Di form event, klik ikon **ⓘ** di sebelah tiap kolom untuk melihat kegunaan dan cara mengisinya.

Mengelola open events (main bareng):
- **Buat Event Baru** (tombol, formnya muncul sebagai pop up) - Isi judul, lokasi, link Google Maps, tanggal, rekening bank, maks pemain, maks kiper
- **Lihat Peserta** - Klik "Lihat" pada event untuk melihat daftar pendaftar
  - Daftar terpisah: Kiper di atas, Pemain di bawah
  - Waiting list otomatis ketika kuota posisi penuh
  - Admin bisa mengubah status via dropdown: **Waiting** ↔ **Registered** ↔ **Confirmed**
  - Admin bisa pindah posisi (Kiper ↔ Pemain), hapus registrasi
- **Download Report** - Klik "Report" pada setiap event untuk download Excel, atau klik "Download Semua Event" di atas untuk semua event sekaligus
- **Toggle Open/Close** - Buka/tutup pendaftaran event
- **Edit/Hapus** - Ubah atau hapus event

**Mode match (bagi tim)**

- Pilih jenis main: **Mini Soccer** (7, 8, atau 9 orang, 5 formasi per jumlah) atau **Sepak Bola** (11 orang, 29 formasi EA Sports FC 27, ditambah 3-5-2 Wing Back). Posisi terisi otomatis dan tetap bisa diubah
- Event lama belum punya jenis main. Pilih lewat **Edit Event**; pilihan posisi pendaftar yang sudah ada tidak hilang
- **Minta satu tim**: buka detail event, centang nama-namanya, lalu klik **Jadikan satu kelompok**. Kelompok selalu ditaruh di tim yang sama, tapi tidak didahulukan untuk main. Pemain tidak melihat kelompok ini
- **Bagi Tim**: yang lunas lebih dulu didahulukan. Yang tidak kebagian tempat masuk waiting list
- **Urutan tim** dipilih saat **membuat event** (centang Mode match, atau lewat Edit Event): **Berurutan** (bawaan) mengisi tiap posisi sendiri-sendiri: yang lunas duluan di posisi itu masuk Tim 1, berikutnya Tim 2 (nomornya sesuai daftar **Nama dan warna tim**). Contoh: gerro dan Randi sama-sama ST, gerro lunas duluan, jadi gerro ST Tim 1 dan Randi ST Tim 2. Selama pendaftar belum penuh, Tim 1 bisa lebih banyak orangnya. **Acak** mengundi timnya dan meratakan jumlah. Posisi tetap mengikuti prioritas. Bagi Tim dan Generate Line-Up memakai pilihan yang sama.
- **Nama dan warna tim** (kalau timnya lebih dari satu): klik lingkaran untuk memilih warna, isi namanya, lalu **Simpan**
- **Kapten**: terpilih acak setiap kali Bagi Tim, dan bisa diganti lewat pilihan **Kapten** di kartu tim. Di gambar tim, kapten bertanda **C**
- **Nomor punggung**: otomatis per tim mengikuti tempat di formasi, kiper nomor 1 lalu berurutan dari belakang ke depan, tidak tergantung siapa yang daftar duluan. Bisa diganti lewat **Atur nomor punggung** di kartu tim (1-99, tidak bisa kembar)
- **Buat gambar tim** (setelah tim dibagi): satu PNG formasi per tim, ditambah satu PNG daftar semua pemain kalau timnya lebih dari satu. Download semuanya sekaligus atau satu per satu

#### 6. Pemain
Melihat akun pemain: nama panggilan, username, bulan dan tahun lahir, usia, dan tanggal daftar.
- **Cari** - Berdasarkan nama panggilan atau username, misalnya untuk membantu pemain yang lupa username
- **Edit** - Ganti nama panggilan; namanya di daftar peserta event ikut berubah
- **Hapus** - Akun dihapus permanen, tapi riwayat pendaftaran event-nya tetap tersimpan

**Bayar setelah tim dibagi:** saat kamu tandai **Lunas**, pemain yang belum punya tim otomatis mengisi tempat kosong di posisi pilihannya. Pemain lain tidak dipindah. Kalau tidak ada tempat yang cocok, dia tetap tanpa tim.

**Pemain tanpa akun:** di detail event ada **Tambah pemain tanpa akun** untuk teman yang diajak (pilih posisi, dan centang Lunas kalau sudah bayar).

**Lawan dan hasil:** isi **Nama lawan** (centang **Ada lawan**) saat membuat atau mengubah event. Saat klik **Tutup**, muncul pop up untuk skor, pencetak gol, dan jumlah golnya; semuanya boleh dikosongkan. Setelah ditutup, hasilnya bisa diubah lewat **Isi / ubah hasil**. Hasil tampil di halaman event (lewat link event-nya).

**Line up dan poster:**

- **Generate Line-Up**, tombolnya di kartu event: sekali ketuk langsung jadi line up: satu gambar formasi per tim dan satu daftar semua pemain beserta timnya (2 tim = 3 gambar, 4 tim = 5 gambar), berlogo Join FC dan #JoinTheGame. Sebelum tim dibagi, gambarnya **SEMENTARA** (bertanda di judul dan nama file): pembagiannya tidak disimpan, pemain tidak melihatnya. Susunannya sama dengan hasil Bagi tim tanpa memilih kapten, selama pendaftar dan pembayarannya belum berubah. Download semua sekaligus atau satu per satu.
- **Buat poster**, ada di menu kiri: poster pertandingan dengan foto, font, dan tulisan sendiri. Langsung terbuka untuk event terdekat; event lain bisa dipilih di bagian atas.

**Poster:** buka menu **Buat poster**. Pilih **Sparing** atau **Internal** (judulnya jadi Sparing Match / Internal Match), isi skor, klik salah satu logo Join FC dari daftar gambarnya, upload logo lawan dan foto latar; posternya langsung jadi, tinggal **Download poster**. Warna tulisan dan warna hashtag bisa diatur supaya cocok dengan foto latarnya. Ukuran poster bisa dipilih (Feed, Kotak, Story, Melebar). Foto latar bisa sampai 4 dengan beberapa susunan, dan tiap foto bisa diperbesar serta digeser. Sponsor (logo dan nama, sampai 6) tampil di bagian bawah. Sponsor yang disimpan di menu **Logo** (pilih Jenis: Sponsor) otomatis terisi; namanya bisa diedit atau dihapus untuk poster itu saja. Foto tidak disimpan di server. Menu **Logo** untuk menyimpan logo-logo Join FC (boleh banyak, masing-masing diberi nama); logo lawan tidak disimpan. Latar polos di sekeliling logo dihapus otomatis; latar yang ramai atau bergradasi tidak bisa.

**Diajak siapa:** pemain boleh mengisinya saat daftar; hanya admin yang melihat.

**HTM:** saat membuat atau mengubah event, isi **HTM Pemain** dengan angka saja; titik pemisah ribuan muncul sendiri. Kalau dikosongkan, HTM tidak ditampilkan. **HTM Kiper** opsional: kosong berarti sama dengan pemain, isi 0 kalau kiper gratis. Kalau beda, pemain melihat dua baris harga.

**Mengubah pilihan dan menukar posisi:** di kolom **Prioritas** klik **Ubah**, ketuk posisi sesuai urutan, lalu **Simpan** (tempat yang sudah dibagikan tidak ikut pindah). Setelah tim dibagi, di kolom **Hasil** ada **⇄ Tukar / pindah** untuk menukar dua pemain atau memindahkan ke tempat kosong. Kapten yang pindah tim digantikan pemain yang masuk. **Bagi Ulang Tim** akan membatalkan tukaran.

**Siapa yang melihat tim:** pemain baru melihat posisi, tim, dan panduan posisinya kalau sudah **Lunas** dan tim sudah dibagi. Setelah itu formasi tiap tim tampil dengan nama pemainnya. Nomor punggung tidak ditampilkan ke pemain.

**Batal bagi tim:** tombol merah di sebelah Bagi Ulang Tim. Tim, posisi, kapten, dan nomor punggung yang diatur manual dihapus, dan yang masuk waiting list karena pembagian kembali terdaftar. Pendaftaran, pembayaran, nama dan warna tim tetap.

**Status pembayaran:** di daftar peserta ada pilihan **Belum lunas**, **Lunas**, dan **Cancel**. Cancel mengosongkan tempatnya tapi catatannya tetap ada; pilih Lunas atau Belum lunas lagi untuk mengembalikan (masuk waiting list kalau sudah penuh). Waiting list naik otomatis (yang lunas didahulukan; setelah tim dibagi, yang cocok dengan tempat kosong didahulukan, misalnya kiper diganti kiper), dan kalau tim sudah dibagi, pemain lunas mengisi tempat kosong tanpa memindahkan yang lain. **Hapus** menghilangkan catatannya sama sekali.

#### Strategi

- Di form event (mode match) pilih **Strategi**. Bawaannya **Strategi Join FC**; lainnya Control Possession, Gegenpress, Tiki-Taka, Vertical Tiki-Taka, Wing Play, Route One, Fluid Counter-Attack, Direct Counter-Attack, Catenaccio, dan Park the Bus
- Pilihan di atas untuk Sepak Bola. Mini Soccer punya 8 strategi
- Urutan mengisi: jenis main, jumlah pemain, formasi, strategi, lalu **Preview**
- Di video, jumlah lawan sama dengan jumlah pemain kita
- Yang bertanda ⭐ cocok untuk formasi yang dipilih, tapi semua boleh dipakai
- Tombol **Preview** di bawah formasi dan strategi membuka animasinya: menguasai bola, menyerang, bola hilang, dan bertahan. Geser gambarnya untuk pindah bagian. Pemain melihat animasi yang sama di halaman event
- Di menu **Formasi**, tombol **Strategi** di tiap formasi membuka animasi yang sama

- Di halaman event ada dua animasi. **Animasi strategi tim** ada di bawah formasi dan selalu tampil. **Khusus kamu** baru tampil setelah tim dibagi dan pemain dapat posisi: isinya panduan posisi dan tugasnya di strategi tim
- Di atas videonya tertulis **Strategi Join FC** dan formasinya. Gerakannya mengikuti gaya bermain yang dipilih admin; Strategi Join FC juga dimainkan sesuai formasi. Di Preview admin dan di bawah formasi isinya gerakan satu tim (menguasai bola, menyerang, bola hilang, bertahan); tugas per pemain hanya ada di **Khusus kamu**
- Tiap bagian video dimulai dari susunan formasi, tiap tim di separuh lapangannya. Satu kalimat bisa berisi beberapa operan cepat; tombol **Lanjut** dan **Kembali** berpindah per kalimat
- Khusus **4-3-3 (Defend)** dengan **Strategi Join FC**, videonya papan taktik: 4 tab (Menyerang, Menguasai Bola, Bola Hilang, Bertahan), garis waktu, maju/mundur 1 frame, kecepatan 0.5× sampai 2×, daftar langkah yang bisa diketuk, dan tombol untuk jejak, garis, lawan, serta zona. Rinciannya di `docs/PRD_ANIMASI_433.md`
- Panduan posisi pemain untuk kombinasi itu: aturan emas tim, 6 video (Menguasai Bola, Menyerang, Bertahan, Bola Hilang, Keluar posisi, Lupa balik), kartu "boleh keluar posisi?", siapa yang menutup dan kamu menutup siapa, serta aturan ngobrol di lapangan. Rinciannya di `docs/PRD_PERAN_433.md`
- Di video itu, pilihan **Kecepatan**, tombol tampilan, **Langkah-langkah**, FPS, angka frame, dan tombol maju per gambar hanya ada di Preview admin. Halaman pemain lebih ringkas

#### Resolusi logo dan poster

- **Logo**: Asli (bawaan), 512, 1024, atau 2048 piksel. Ukuran hasilnya ditulis di bawah pilihan
- **Poster**: Ikut resolusi foto (bawaan), Kecil, Sedang, Besar, atau Paling besar
- Membesarkan gambar kecil tidak menambah detailnya

#### Formasi (menu "Formasi")
Membuat susunan pemain sendiri untuk Mini Soccer atau Sepak Bola.
- Tekan **Buat formasi**, atau **Salin** dari formasi bawaan.
- Isi nama, pilih jenis main dan jumlah pemain.
- **Geser** kaos ke tempatnya, lalu **ketuk** kaos untuk memilih posisinya (bisa juga nama sendiri, mis. Libero).
- Harus tepat satu kiper, dan kaos tidak boleh bertumpuk.
- Pakai di event lewat pilihan **Formasi** di form event (mode match). Event menyimpan salinannya, jadi mengubah atau menghapus formasi tidak mengubah event lama.

#### 7. Jersey
Mengelola jersey launch:
- **Launch Jersey Baru** - Isi nama dan upload desain (bisa banyak gambar)
- **Harga Jersey:**
  - **Harga Normal** (base price) - Harga default untuk semua ukuran & tipe. Input dengan format Rupiah otomatis (Rp + pemisah ribuan)
  - **Tambahan Harga Ukuran 1 Stel** (opsional) - Surcharge untuk ukuran tertentu. Setiap entry berisi: ukuran dan nominal tambahan
  - **Tambahan Khusus Ukuran Baju** (opsional) - Surcharge jika user memilih ukuran baju berbeda dari ukuran utama. Setiap entry berisi: ukuran baju dan nominal tambahan
  - Harga akhir = Harga Normal + Tambahan Harga Ukuran + Tambahan Ukuran Baju
- Upload menggunakan pola *deferred upload* - gambar di-preview dulu, baru diupload saat submit
- **Lihat Peserta** - Klik "Lihat" untuk melihat daftar pemesanan (pendaftar, nama jersey, telepon, nomor, ukuran, ukuran baju, tipe pemain/kiper, tipe item, harga)
- **Download Report** - Klik "Report" pada setiap jersey untuk download Excel
- **Toggle Open/Close** - Buka/tutup pemesanan
- **Link Share** - Salin link `/jersey/[slug]` untuk dibagikan

#### 8. Votes
Mengelola voting/polling:
- **Buat Voting Baru** - Isi judul dan daftar opsi (nama + gambar opsional per opsi)
- Upload gambar opsi menggunakan pola *deferred upload* - di-preview dulu (border kuning), baru diupload saat submit
- Opsi bisa ditambah/kurang secara dinamis
- **Hasil Voting** - Progress bar + persentase per opsi
- **Toggle Open/Close** - Buka/tutup voting
- **Edit/Hapus** - Ubah atau hapus voting

> **Catatan:** Menu Reports tidak ada di sidebar. Fitur download report terintegrasi langsung di halaman Events dan Jersey masing-masing.

### Pola Upload (Deferred Upload)
Semua fitur upload gambar di admin menggunakan pola **deferred upload**:
1. Klik **"Pilih File"** untuk memilih gambar
2. Gambar akan di-preview dengan **border kuning putus-putus** (belum diupload)
3. Bisa hapus/ganti gambar sebelum submit
4. Gambar baru benar-benar diupload ke server saat klik tombol simpan/tambah/update

### Logout
Klik tombol **"Logout"** di bagian bawah sidebar.

---

## Cara Running Lokal

### Prasyarat
- **Node.js** versi 18 atau lebih baru - [Download](https://nodejs.org/)
- Koneksi internet (untuk akses database Neon dan Vercel Blob storage)

### Langkah-langkah

#### 1. Buka Terminal
Buka PowerShell atau Command Prompt, masuk ke folder project:
```
cd d:\Project\joinfc
```

#### 2. Install Dependencies (pertama kali atau setelah update)
```
npm install
```

#### 3. Generate Prisma Client (pertama kali atau setelah perubahan schema)
```
npx prisma generate
```

#### 4. Jalankan Server Development
```
npm run dev
```
Tunggu sampai muncul pesan: `Ready in X.Xs`

#### 5. Buka di Browser
- **User**: http://localhost:3000
- **Admin**: http://localhost:3000/manage-jfc

### Menghentikan Server

#### Cara 1: Keyboard Shortcut
Di terminal yang sedang menjalankan server, tekan `Ctrl + C`

#### Cara 2: Kill Process (jika terminal sudah tertutup)

Windows PowerShell:
```
Get-Process -Name node | Stop-Process -Force
```

Atau kill berdasarkan port:
```
netstat -ano | findstr :3000
taskkill /PID <masukkan_PID> /F
```

### Build untuk Production

```
# Build (otomatis generate Prisma client + Next.js build)
npm run build

# Jalankan production server
npx next start
```

### Deploy ke Vercel
1. Push project ke GitHub
2. Hubungkan repo ke Vercel
3. Set environment variables di Vercel:
   - `DATABASE_URL` - Connection string Neon PostgreSQL
   - `BLOB_READ_WRITE_TOKEN` - Token Vercel Blob storage (untuk upload gambar)
4. Build command sudah otomatis: `prisma generate && next build`

---

### Troubleshooting

| Masalah | Solusi |
|---------|--------|
| Port 3000 already in use | Kill proses yang menggunakan port 3000 (lihat cara di atas) |
| Cannot find module '@prisma/client' | Jalankan `npx prisma generate` |
| Database connection error | Periksa `DATABASE_URL` di file `.env` dan koneksi internet |
| jerseyType does not exist saat build | Pastikan `prisma generate` sudah dijalankan (sudah otomatis di build script) |
| Upload gambar gagal | Pastikan `BLOB_READ_WRITE_TOKEN` sudah di-set di environment |

---

*Terakhir diperbarui: April 2026*
