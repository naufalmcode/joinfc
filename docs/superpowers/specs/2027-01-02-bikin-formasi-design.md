# Bikin Formasi (Admin): Detail Kebutuhan

> Catatan 2027-01-02: futsal sudah dihapus dari Join FC. Bagian tentang futsal di dokumen ini hanya riwayat.

Status: **dikerjakan**, versi lengkap (2027-01-02): cara A, termasuk futsal dan nama posisi buatan sendiri. Bagian "Yang perlu dipastikan" dan baris "posisi dengan nama buatan sendiri" di bawah sudah diputuskan begitu.

## Tujuan
Admin bisa membuat susunan sendiri (misalnya Mini Soccer 7 orang 3-2-1) dengan mengatur posisi di lapangan, menyimpannya, lalu memakainya di event mana pun.

## Keadaan sekarang
- Formasi bawaan: Mini Soccer 7/8/9, Sepak Bola 4-4-2, 4-3-3, 4-2-3-1, 3-5-2.
- Jumlah pemain per posisi bisa diubah di form event, tetapi letaknya di lapangan diatur otomatis dan susunan itu tidak bisa disimpan untuk dipakai lagi.

## Cara membuatnya
| Cara | Admin melakukan | Untung | Rugi |
|---|---|---|---|
| **A. Geser di lapangan (saran)** | Menggeser kaos ke tempat yang diinginkan | Bebas, yang dilihat sama dengan hasil gambar | Paling banyak dikerjakan |
| B. Isi angka per baris | Mengetik "3-2-1" | Cepat dibuat | Letak tidak bisa diatur, misalnya tengah agak mundur |
| C. Bawaan + geser | Hanya menyalin bawaan lalu menggeser | Sedikit lebih sederhana | Tidak bisa mulai dari nol atau mengubah jumlah pemain |

## Kebutuhan (cara A)

### Halaman "Formasi" (menu admin baru)
1. Daftar formasi: bawaan dan buatan sendiri, dengan gambar kecil.
2. Tombol **Buat formasi**, **Ubah**, **Salin**, **Hapus**. Formasi bawaan hanya bisa disalin.

### Layar pembuatan
1. Isi **nama** (maks. 30 huruf), **jenis main** (Mini Soccer atau Sepak Bola), dan **jumlah pemain per tim** (Mini Soccer 5-9, Sepak Bola 10-11).
2. Bisa mulai dari salinan formasi yang sudah ada.
3. Lapangan dengan kaos bernomor yang bisa **digeser** dengan jari di HP maupun mouse.
4. Ketuk kaos untuk memilih posisinya: Bek, Tengah, Sayap, Striker, dan seterusnya sesuai jenis main. Kiper selalu satu dan tetap di depan gawang.
5. Tombol **Kembalikan** untuk membatalkan perubahan yang belum disimpan.

### Aturan
- Tepat satu kiper.
- Kaos tidak boleh bertumpuk atau keluar lapangan. Kalau terlalu dekat, tidak bisa disimpan dan diberi tahu kaos yang mana.
- Nama formasi tidak boleh kembar untuk jenis main yang sama.

### Dipakai di event
1. Pilihan **Formasi** di form event berisi bawaan dan buatan sendiri.
2. Jumlah pemain per posisi terisi otomatis, dan pembagian tim mengikutinya.
3. Event menyimpan **salinan** formasinya. Mengubah atau menghapus formasi tidak mengubah event yang sudah dibuat.

### Ikut menyesuaikan
- Gambar tim (PNG): letak kaos persis seperti yang digeser.
- Nomor punggung: tetap kiper 1, lalu dari belakang ke depan menurut letak di lapangan.
- Panduan posisi beranimasi: area pemain mengikuti letaknya.

## Yang tidak termasuk
- Formasi berbeda untuk tiap tim dalam satu event.
- Menggeser pemain per event setelah tim dibagi.
- Gambar panah taktik.
- Posisi dengan nama buatan sendiri (supaya setiap posisi tetap punya panduan).

## Dampak teknis
- Perlu **satu tabel baru** di database untuk menyimpan formasi. Data lama tidak diubah. Akan diminta izin terpisah sebelum ditambahkan.
- Hanya admin yang bisa membuat, mengubah, dan menghapus.

## Yang perlu dipastikan
1. Cara pembuatan A, B, atau C? (saran: A)
2. Futsal perlu dibuat formasinya juga? (saran: tidak dulu, karena pemainnya berputar)
3. Cukup satu formasi untuk semua tim dalam satu event? (saran: ya)
4. Perlu nama posisi buatan sendiri, misalnya "Libero"? (saran: tidak dulu)
