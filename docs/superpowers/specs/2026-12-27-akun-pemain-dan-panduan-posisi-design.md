# Akun Pemain, Jenis Main, dan Panduan Posisi

> Catatan 2027-01-02: futsal sudah dihapus dari Join FC. Bagian tentang futsal di dokumen ini hanya riwayat.

Status: menunggu persetujuan
Tanda **(usulan)** berarti keputusan yang saya isi sendiri, bukan permintaan langsung.

## Tujuan

Pemain datang ke lapangan sudah tahu posisinya, batas areanya, dan tugasnya, tanpa admin menjelaskan satu per satu. Pesan utamanya: **keluar posisi boleh, tapi harus rela capek balik.**

**Berhasil kalau:** pemain bisa membuka link event, melihat posisi dan timnya, lalu paham areanya dalam waktu kurang dari satu menit di HP.

**Gagal kalau:** masuknya merepotkan, animasinya berat atau membingungkan, atau animasinya tidak sesuai formasi event.

**Tidak termasuk:** PIN atau password, login Google/WhatsApp, foto profil, statistik pemain, pembatalan pendaftaran oleh pemain, video, dan animasi yang bisa digeser pemain.

## Tahapan

Dikerjakan berurutan. Tiap tahap bisa langsung dipakai dan punya rencana kerja sendiri.

1. Akun pemain dan halaman masuk
2. Jenis main dan formasi
3. Panduan posisi beranimasi

---

## Tahap 1: Akun pemain dan halaman masuk

### Masuk dan daftar

- Semua halaman pemain (beranda, event, jersey, voting, aktivitas) baru terbuka setelah masuk. Halaman admin tidak berubah.
- Masuk cukup dengan **username**. Kalau belum punya, daftar dulu.
- Setelah masuk atau daftar, pemain langsung ke halaman yang tadi dibuka.
- HP mengingat pemain selama 1 tahun, dan ada tombol keluar **(usulan)**.

Isi pendaftaran:

| Data | Aturan |
|---|---|
| Username | Wajib, unik, tidak bisa diubah. 3–20 karakter: huruf, angka, titik, garis bawah; huruf besar/kecil dianggap sama **(usulan)** |
| Nama panggilan | Wajib, unik, bisa diubah pemain. 2–20 karakter; huruf besar/kecil dan spasi berlebih diabaikan saat dibandingkan **(usulan)** |
| Bulan dan tahun lahir | Wajib, tanpa tanggal |

- Ketersediaan username dan nama panggilan dicek saat mengetik.
- Keunikan juga dikunci di database, supaya dua pendaftaran bersamaan tidak lolos.

### Siapa melihat apa

- **Pemain lain:** hanya nama panggilan.
- **Admin:** username, nama panggilan, dan usia. Usia dihitung dari bulan dan tahun lahir pada zona waktu WIB.
- Username tidak dikirim ke pemain lain, karena tanpa PIN username berfungsi seperti kunci.
- Nomor HP dan data pembayaran pendaftar event tidak lagi dikirim ke publik. Sekarang nomor HP ikut terkirim walau tidak tampil.

### Perubahan pada pendaftaran event

- Form tidak lagi menanyakan nama. Nomor HP tetap opsional.
- Satu akun hanya bisa daftar sekali per event **(usulan)**. Teman yang ikut membuat akunnya sendiri.
- Kalau nama panggilan diganti, namanya ikut berubah di semua pendaftaran event miliknya, termasuk laporan Excel.
- Pendaftar lama tetap ada tanpa akun.

Form jersey dan voting tidak berubah **(usulan)**, karena nama di jersey bisa berbeda dari nama panggilan.

### Halaman baru

- **Profil pemain:** ganti nama panggilan, lihat username sendiri, keluar.
- **Admin → Pemain (usulan):** daftar dengan pencarian, usia, ubah nama panggilan, dan hapus akun. Menghapus akun tidak menghapus riwayat pendaftarannya.

---

## Tahap 2: Jenis main dan formasi

Saat membuat event, admin memilih **Futsal**, **Mini Soccer**, atau **Sepak Bola**. Dalam mode match, posisi terisi otomatis.

| Jenis | Per tim | Formasi awal |
|---|---|---|
| Mini Soccer | 7 | 1 Kiper, 2 Bek, 1 Tengah, 2 Sayap, 1 Striker |
| | 8 **(usulan)** | 1 Kiper, 3 Bek, 1 Tengah, 2 Sayap, 1 Striker |
| | 9 **(usulan)** | 1 Kiper, 3 Bek, 2 Tengah, 2 Sayap, 1 Striker |
| Sepak Bola | 11 | Admin memilih: 4-4-2, 4-3-3, 4-2-3-1, atau 3-5-2 **(usulan)** |
| Futsal **(usulan)** | 5 di lapangan | 1 Kiper, 4 Pemain, sisanya bergiliran |

- Admin tetap bisa mengubah jumlah, menambah, atau menghapus posisi.
- Posisi dipilih dari daftar, bukan diketik, supaya animasinya cocok. Ada pilihan "Lainnya" dengan nama bebas, tapi tanpa panduan **(usulan)**.
- Posisi Sepak Bola: Kiper, Bek Tengah, Bek Sayap, Gelandang Bertahan, Gelandang Tengah, Gelandang Serang, Sayap, Striker **(usulan)**.
- Event lama tetap jalan. Posisinya dicocokkan dari nama (Bek, Tengah, Sayap, Striker, Kiper), dan jenisnya bisa diisi admin lewat Edit Event.

**Kelompok yang minta satu tim** (diminta pemilik pada 2026-12-27; contohnya ada 4 tim dan sekelompok pemain minta satu tim):
- Kelompoknya boleh beberapa orang saja atau satu tim penuh. Satu event bisa punya beberapa kelompok. Satu pemain hanya bisa ada di satu kelompok.
- Bagi tim menempatkan satu kelompok utuh di tim yang sama, lalu membagi pemain lain ke tempat yang tersisa **(usulan)**.
- Kalau kelompoknya melebihi isi satu tim, atau posisinya tidak muat, admin diberi tahu sebelum tim dibagi **(usulan)**.
- Kelompoknya dibuat admin (disetujui pemilik pada 2026-12-27). Pemain memintanya lewat chat seperti biasa, dan pemain lain tidak melihat kelompoknya.

**Khusus futsal (usulan):**
- Pendaftar cukup memilih Pemain atau Kiper, tanpa prioritas posisi.
- Admin mengisi jumlah orang per tim, minimal 5.
- Setelah tim dibagi, tiap tim punya urutan masuk berdasarkan yang lebih dulu lunas: 4 pemain pertama main dulu, sisanya "Giliran 1", "Giliran 2", dan seterusnya. Durasi giliran diatur sendiri di lapangan.

Pilihan Pemain atau Kiper di awal, cara memilih prioritas, dan aturan bagi tim tidak berubah.

---

## Tahap 3: Panduan posisi beranimasi

### Di mana munculnya

- **Saat daftar:** tiap pilihan posisi punya tombol "Lihat panduan".
- **Setelah tim dibagi:** di halaman event muncul kartu "Posisi kamu: Bek · Tim 2" beserta panduannya, dan daftar semua tim.
- **Sebelum tim dibagi:** tertulis bahwa posisi final menunggu pembagian tim.
- **Waiting list:** diberi tahu bahwa dia di waiting list, dan tetap bisa membuka panduan posisi pilihannya.

### Isi tiap posisi

1. **Area kamu:** area di lapangan menyala.
2. **Saat diserang:** tugas dan pergerakannya.
3. **Saat menyerang:** tugas dan pergerakannya.
4. **Peringatan keluar posisi**, wajib di semua posisi termasuk Kiper:
   keluar area → area berkedip merah "⚠️ KAMU KELUAR POSISI" → lawan memakai ruang kosong → lari balik → area hijau "✓ Posisi aman".

Penutupnya selalu: **"Keluar posisi? Harus rela capek balik!"**

| Posisi | Keluar posisi saat | Akibatnya |
|---|---|---|
| Kiper | Maju meninggalkan gawang | Lawan menendang dari jauh ke gawang kosong |
| Bek | Ikut menyerang | Striker lawan bebas di depan gawang |
| Tengah | Terlalu maju atau melebar | Lawan leluasa lewat tengah |
| Sayap | Masuk ke tengah atau tidak turun | Sisi lapangan kosong, bek dikeroyok |
| Striker | Turun terlalu jauh | Tidak ada yang bisa dioper di depan |

- Posisi Sepak Bola lainnya mengikuti pola yang sama.
- **Futsal:** animasinya menunjukkan pola perputaran. Yang dihitung keluar posisi adalah meninggalkan tempat tanpa ada yang mengisi.
- **Posisi berisi dua orang**, misalnya 2 Bek: kedua areanya menyala, dengan keterangan untuk berbagi kiri dan kanan **(usulan)**.
- Teks tugas ditulis dalam Bahasa Indonesia dan Inggris, lalu diperiksa kamu sebelum dipakai.

### Tampilan

- Lapangan dari atas seperti papan taktik, gawang sendiri di bawah. Kamu, teman, lawan, dan bola dibedakan warna dan bentuknya.
- Berjalan otomatis per adegan, dengan tombol jeda, ulang, dan pindah adegan.
- Kalau HP diatur untuk mengurangi animasi, yang tampil gambar diam per adegan.

---

## Pilihan cara yang dipertimbangkan

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| **A. Animasi digambar aplikasi (dipilih)** | Ringan, otomatis mengikuti formasi | Tampilan sederhana |
| B. Video per posisi | Realistis | Dibuat satu per satu, boros kuota |
| C. Animasi yang bisa digeser pemain | Lebih interaktif | Lebih banyak pengerjaan; bisa ditambahkan di atas A |

Untuk masuk akun, dipertimbangkan username saja atau username + PIN. **Dipilih username saja** karena paling mudah. Risikonya diterima: siapa pun yang tahu username bisa masuk sebagai pemain itu.

## Batasan teknis

- Next.js 16 di proyek ini berbeda dari versi umum. Baca panduan di `node_modules/next/dist/docs/` sebelum menulis kode.
- Pengecekan masuk memakai `src/proxy.ts` yang sudah ada, diperluas ke halaman pemain. API tetap memeriksa sesi sendiri, karena proxy hanya melihat ada tidaknya cookie. Sesi yang sudah tidak berlaku diarahkan kembali ke halaman masuk.
- Pengalihan setelah masuk hanya boleh ke alamat di dalam situs.
- Database hanya ditambah, tanpa mengubah atau menghapus data lama. Kolom baru di tabel lama boleh kosong. Database diperbarui sebelum kode di-push.
- Pendaftaran event menyimpan tautan ke akun, dan kolom nama yang sudah ada diperbarui saat nama panggilan berubah. Jadi laporan dan tampilan lama tetap jalan.
- Animasi memakai SVG tanpa pustaka tambahan. Data area dan gerakan dipisahkan dari komponen gambarnya, sehingga formasi baru cukup menambah data.
- Waktu tetap WIB. Teks baru tersedia dalam Bahasa Indonesia dan Inggris.

## Pengujian

- **Logika:** keunikan nama, hitungan usia (sebelum, saat, dan setelah bulan lahir), isi formasi per jenis, urutan giliran futsal, dan pencocokan posisi event lama.
- **Privasi:** respons untuk pemain tidak memuat username orang lain, nomor HP, data pembayaran, atau data lahir.
- **Animasi:** setiap posisi di setiap formasi punya area, tugas, dan adegan peringatan.
- **Browser:** alur dari link event sampai melihat panduan, di ukuran HP.

## Diserahkan ke pembuat

Susunan file, bentuk tabel, warna dan kecepatan animasi, serta kata-kata tombol, selama mengikuti gaya situs yang sekarang.
