# Prinsip dan cara berpikir JOIN FC

Rangkuman aturan yang disampaikan pemilik proyek. Dibaca sebelum mengerjakan apa pun.
Kalau permintaan baru bertentangan dengan isi file ini, yang baru berlaku, lalu file ini diperbarui.

## Cara berpikir

1. **Mudah untuk orang awam.** Kata-kata sederhana, langkah sesedikit mungkin. Kalau ada cara yang lebih gampang dari yang sekarang, ganti.
2. **Layar HP lebih dulu.** Pemain dan admin memakai HP. Cek di lebar 375px.
3. **Aksi berupa tombol**, bukan tulisan bergaris bawah. Beri jarak, jangan dempet. Isian panjang dibuka lewat pop up.
4. **Yang satu kesatuan dikumpulkan** dalam satu kotak berjudul (contoh: data rekening).
5. **Bantu di tempatnya.** Tiap kolom admin punya ikon (i) yang bisa diklik: untuk apa dan cara isinya.
6. **Wajib dan opsional harus kelihatan.** Yang wajib diberi tanda `*`, sisanya ditulis opsional.
7. **Beri pilihan, jangan memaksa.** Bawaannya yang paling sederhana (tanpa kapten, isi tim berurutan); yang lain bisa dipilih admin. Fitur AI selalu opsional.
8. **Setiap aksi harus kelihatan hasilnya.** Ada tanda saat diproses, pesan kalau gagal, dan data berubah tanpa refresh browser.
9. **Kalau ketemu error atau hal janggal, sekalian dibetulkan** dan dilaporkan.

## Admin dan pemain

- Yang mengatur tim, posisi, kapten, dan pembayaran **hanya admin**.
- Pemain hanya melihat dan mengatur miliknya sendiri. Jangan tampilkan tombol yang bukan haknya.
- Posisi, nama di formasi, dan panduan posisi baru muncul ke pemain **setelah tim dibagi** dan dia sudah lunas. Saat mendaftar tidak ada tombol panduan posisi.
- Nomor punggung tidak ditampilkan di formasi halaman pemain (tiap orang sudah punya jersey).

## Aturan permainan

- Tidak ada kata "cadangan". Yang kelebihan daftar namanya **waiting list**.
- Waiting list **naik otomatis** kalau ada yang batal, kiper maupun pemain.
- Jumlah pemain per tim, termasuk kiper: **Mini Soccer 7** (bawaan), 8, atau 9, **Sepak Bola 11**. Tidak ada futsal. Formasi, strategi, dan videonya mengikuti jenis main.
- Letak di formasi, dari belakang ke depan: GK, CB, CDM, CM, CAM, CF, ST. RB/LB di antara CB dan CDM. RWB/LWB di antara CDM dan CM. RM/LM di antara CM dan CAM, RW/LW di antara CAM dan ST.
- Pemain ditempatkan sesuai **skala prioritas dan posisi yang tersedia**, bukan diacak.
- Yang lunas didahulukan. Yang bayar belakangan mengisi tempat kosong tanpa memindahkan yang lain.
- Daftar sebagai **kiper**: satu pilihan saja. Sebagai **pemain**: urutkan prioritas posisi.
- Boleh minta satu tim (seluruh tim atau beberapa orang).
- Batal bagi tim = semua hasil pembagian hilang.
- Tutup event: **skor wajib**, sisanya opsional.

## Tampilan dan tulisan

- Bahasa Indonesia yang mudah dimengerti (English tetap tersedia).
- Waktu **WIB**, format **24 jam**. Admin: `YYYY/MM/DD`. Pemain: tanggal bulan tahun.
- Nama klub ditulis **Join FC** (bukan huruf kapital semua). Poster memakai `#JoinTheGame`, warna bawaannya kuning kunyit seperti logo (`#feaa03`).
- Di **sparing** tidak ada "Tim 1 VS Tim 2": semua tim kita adalah Join FC melawan klub lain. Kalau bawa 2 tim, poster menulis Join FC (2 Tim).
- Uang: hanya angka, ditulis `Rp` dengan titik pemisah ribuan.
- HTM pemain dan HTM kiper bisa beda. HTM kiper kosong berarti sama dengan pemain, 0 berarti kiper gratis. Di form admin dan di tampilan harga, **kiper di atas pemain**.
- Nomor WhatsApp: hanya angka dan `+`.
- Username unik, gabungan huruf besar, huruf kecil, angka, dan simbol. Contoh yang ditampilkan tidak boleh dipakai.
- Spasi di awal dan akhir username dipotong otomatis; spasi di tengah ditolak.
- Pesan validasi menyebut **sebab yang memang terjadi**, bukan daftar kemungkinan.
- Nomor rekening bisa disalin sekali ketuk.
- **Generate Line-Up** (tombol di kartu event) (langsung line up: formasi tiap tim dan daftar semua pemain, tanpa poster pertandingan; jumlah gambar = jumlah tim + 1, bisa didownload, dan sebelum tim dibagi bertanda SEMENTARA tanpa disimpan, memakai rumus dan undian yang sama dengan Bagi tim)
- **Urutan tim** (Berurutan / Acak) ditentukan saat membuat event, bukan saat membagi. Berurutan tidak ada undian dan **tiap posisi diisi sendiri-sendiri**: yang lunas duluan di posisi itu masuk Tim 1, berikutnya Tim 2 (walau Tim 1 jadi lebih ramai selagi belum penuh). berbeda dari **Buat poster** (menu kiri). Menu kiri langsung ke isiannya, tanpa langkah pilih event dulu.
- Gambar yang diunggah tidak boleh jadi buram: bawaannya resolusi asli, ukuran lain jadi pilihan.
- Animasi langsung main, tanpa minta izin.
- Animasi strategi = satu tim (formasi + strategi), tampil di bawah formasi dan di Preview admin. Animasi khusus pemain (posisi, aturan balik, tugas di strategi) dipisah dan baru muncul setelah dapat posisi.
- Video panduan: jumlah lawan sama dengan jumlah pemain, satu bar saja, gerakannya mengalir dan tidak terlalu pendek, bolanya 3D dan menggelinding sesuai arah.
- Tiap video tim dimulai dari susunan formasinya, baru bergerak sesuai ciri strateginya (contoh Tiki-Taka: umpan pendek terus sampai depan kotak penalti, baru tembak). Tulisan "GOL!" muncul setelah bola di dalam jaring.
- Pengecualian: **4-3-3 (Defend) + Strategi Join FC** mengikuti `docs/PRD_ANIMASI_433.md` (urutan dan frame dari tabelnya, 30 FPS, lapangan tetap tegak). Bagian Bola Hilang dan Bertahan mulai dari posisi di PRD, bukan dari formasi.
- Panduan posisi untuk kombinasi itu mengikuti `docs/PRD_PERAN_433.md`, ditulis dengan kata sederhana: dua aturan emas, 4 situasi, boleh keluar posisi dan siapa yang menutup, serta "kalau lupa balik" (aturan lama yang tidak dihilangkan).
- Kecepatan, tombol tampilan (jejak, garis, lawan, zona), daftar langkah, FPS, angka frame dan detik, serta tombol maju/mundur per gambar pada video itu **hanya di halaman admin**. Pemain tidak memerlukannya.
- Setiap data yang sedang dimuat menampilkan bar dan persen, di halaman pemain maupun admin.

## Cara bekerja

- Setelah tiap perubahan: tes, build, **commit dan push ke main** tanpa bertanya.
- Perubahan database yang hanya **menambah** (tabel atau kolom baru) selalu diizinkan; dijalankan sebelum kode yang memakainya di-push, lalu dilaporkan. Yang **menghapus atau mengubah data** yang sudah ada tetap ditanyakan dulu.
- Fitur besar: jelaskan kebutuhannya dulu (brainstorming) sebelum dikerjakan.
- Laporan singkat, bahasa awam, pakai "saya". Sebut apa yang belum dicoba.
