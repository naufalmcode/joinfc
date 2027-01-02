# PRD: Sistem Taktik & Animasi Sepak Bola Dinamis 30 FPS

## 1. Ringkasan Proyek
Dokumen kebutuhan produk (*Product Requirements Document*) ini mendefinisikan spesifikasi lengkap untuk papan taktik sepak bola 2D berbasis *keyframe interpolation* (interpolasi antar titik kunci) dengan target **30 FPS** (*frames per second* / bingkai per detik) agar pergerakan pemain, umpan, dan bola terlihat mulus dan dinamis.

- **Referensi Formasi:** EA Sports FC 27 (44 varian formasi)
- **Referensi Gaya Bermain:** Football Manager FM26/FM27 (11 *tactical style presets*)
- **Fokus Implementasi Utama:** Formasi **4-3-3 Defend / 4-3-3 (3)** (`GK, LB, CB1, CB2, RB, CDM1, CDM2, CM, LW, RW, ST`)
- **4 Skenario Wajib:** Menguasai Bola (*In Possession*), Menyerang (*Attacking*), Bertahan (*Out of Possession*), dan Bola Hilang (*Defensive Transition*)
- **Arah Serangan Tim Sendiri:** Kiri (`x = 0`) → Kanan (`x = 100`)
- **Konvensi Sumbu Y:** `y = 0` = Sayap Kiri (atas: `LB`/`LW`), `y = 100` = Sayap Kanan (bawah: `RB`/`RW`)
- **Target Frame Rate:** **30 FPS** *fixed-timestep* (`33.33 ms` per *frame* logis)

---

## 2. Referensi Formasi EA Sports FC 27 (44 Varian)
Mencakup seluruh varian *Kick Off* dan *Ultimate Team* (label bernomor seperti `(2)` menandakan varian mode untuk bentuk yang sama).

### 2.1 Formasi 3 Bek (6 Varian)
- `3-1-4-2`
- `3-4-1-2`
- `3-4-2-1`
- `3-4-3`
- `3-4-3 Flat` (Sejajar)
- `3-5-2`

### 2.2 Formasi 4 Bek (32 Varian)
- `4-1-2-1-2`
- `4-1-2-1-2 (2)`
- `4-1-2-1-2 Narrow` (Sempit)
- `4-1-2-1-2 Wide` (Lebar)
- `4-1-3-2`
- `4-1-4-1`
- `4-2-1-3`
- `4-2-2-2`
- `4-2-3-1`
- `4-2-3-1 (2)`
- `4-2-3-1 Narrow` (Sempit)
- `4-2-3-1 Wide` (Lebar)
- `4-2-4`
- `4-3-1-2`
- `4-3-2-1`
- `4-3-3`
- `4-3-3 (2)`
- `4-3-3 (3)`
- `4-3-3 (4)`
- `4-3-3 Attack` (Menyerang)
- `4-3-3 Defend` (Bertahan)
- `4-3-3 Flat` (Sejajar)
- `4-3-3 Holding` (Bertahan/Jangkar)
- `4-4-1-1 Midfield` (Gelandang)
- `4-4-2`
- `4-4-2 (2)`
- `4-4-2 Flat` (Sejajar)
- `4-4-2 Holding` (Bertahan/Jangkar)
- `4-5-1`
- `4-5-1 (2)`
- `4-5-1 Attack` (Menyerang)
- `4-5-1 Flat` (Sejajar)

### 2.3 Formasi 5 Bek (6 Varian)
- `5-2-1-2`
- `5-2-3`
- `5-3-2`
- `5-3-2 Holding` (Bertahan/Jangkar)
- `5-4-1`
- `5-4-1 Flat` (Sejajar)

*Catatan Meta FC 27:* Tiga formasi paling populer di komunitas dan *pro player* adalah **4-3-1-2**, **4-2-1-3**, dan **4-1-2-1-2 Narrow**, sedangkan **4-4-1-1** populer sebagai opsi paling seimbang.

---

## 3. Referensi Strategi / Gaya Bermain Football Manager (11 Preset)

1. **Gegenpress** (*Tekanan Balik Cepat*) — Menekan sangat agresif untuk merebut bola cepat dan langsung menyerang dengan intensitas tinggi.
2. **Control Possession** (*Kontrol Penguasaan Bola*) — Sabar mengatur tempo, mendominasi bola, memancing celah di pertahanan lawan.
3. **Tiki-Taka** (*Umpan Pendek Terstruktur*) — Dominasi penuh lewat umpan pendek cepat, pergerakan segitiga, dan tekanan tinggi saat bola hilang.
4. **Vertical Tiki-Taka** (*Umpan Pendek Vertikal*) — Bentuk lebih sempit, umpan pendek lebih cepat dan langsung menusuk ke depan.
5. **Wing Play** (*Permainan Sayap*) — Memaksimalkan sisi lapangan, tumpang tindih (*overlap*) bek sayap, dan umpan silang ke kotak penalti.
6. **Route One** (*Umpan Jauh Langsung*) — Melewati *pressing* lawan dengan umpan lambung/panjang cepat langsung ke penyerang.
7. **Fluid Counter-Attack** (*Serangan Balik Cair*) — Bertahan rapi lalu menyerang balik lewat kombinasi umpan pendek dan pelari lini kedua.
8. **Direct Counter-Attack** (*Serangan Balik Langsung*) — Menyerap tekanan dengan blok rendah, lalu melempar umpan vertikal cepat ke ruang kosong.
9. **Catenaccio** (*Pertahanan Gerendel / Berlapis*) — Memakai 3 bek tengah (*libero*/penjaga ekstra), fokus menetralisir serangan lawan secara disiplin.
10. **Park the Bus** (*Parkir Bus / Bertahan Total*) — Blok sangat dalam (*low block*), menjaga bentuk rapat untuk mengamankan skor.
11. **Clean Slate** (*Kanvas Kosong / Kustom*) — Meracik seluruh instruksi dari nol sesuai kebutuhan skuad.

---

## 4. Matriks Kombinasi Formasi + Gaya Bermain + 4 Skenario

| # | Formasi + Gaya Bermain | Menguasai Bola (*In Possession*) | Menyerang (*Attacking*) | Bertahan (*Out of Possession*) | Bola Hilang (*Defensive Transition*) |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `4-2-3-1 (Wide)` + **Gegenpress** | Umpan pendek–sedang, tempo tinggi, bangun dari belakang | 4 pemain depan menusuk (sayap memotong ke dalam, bek sayap melebar) | *High Press* (tekanan tinggi), garis tinggi, ganggu distribusi kiper | *Counter-Press* (kejar & tekan 5 detik pertama di area lawan) |
| 2 | `4-3-3 (Holding)` + **Tiki-Taka** | Tempo lambat–sedang, segitiga pendek, CDM sebagai pivot | *Work Ball Into Box* (olah sampai kotak penalti), ciptakan *overload* di *half-space* | *High Press*, garis pertahanan tinggi untuk menyempitkan lapangan | *Counter-Press*, lalu *Hold Shape* (tahan bentuk) saat bola kembali |
| 3 | `4-3-1-2` / `4-1-2-1-2 Narrow` + **Vertical Tiki-Taka** | Bentuk sempit (*narrow*), fokus tengah, umpan satu-dua cepat | Tusuk lewat CAM ke 2 ST, bek sayap naik memberi lebar | *High Press* atau *Mid Block* dengan garis agak tinggi | *Counter-Press* di tengah untuk menutup umpan vertikal lawan |
| 4 | `4-2-1-3` + **Direct Counter-Attack** | Distribusi cepat ke 2 *winger* / gelandang serang, minim operan samping | 4 pemain depan (`LW, RW, CAM, ST`) langsung lari ke belakang bek lawan | *Low/Mid Block*, 2 CDM tutup jalur tembak & terobosan | *Regroup* (segera turun merapat & lindungi belakang bek) |
| 5 | `4-4-2` / `3-5-2` + **Wing Play** | Lebar (*wide*), fokus alirkan bola ke kedua sisi | *Overlap* bek sayap, umpan silang cepat ke *target man* / ST kedua | *Mid Block* dua baris sejajar disiplin menutup sayap | *Standard* (fleksibel: tekan jika dekat, turun jika lepas) |
| 6 | `4-4-1-1` / `3-4-2-1` + **Fluid Counter-Attack** | Seimbang, kebebasan posisi untuk gelandang serang / *second striker* | Transisi cepat lewat kombinasi pendek & *late runners* (pelari telat) | *Mid Block* rapat, pancing lawan ke tengah sebelum rebut | *Counter-Press* singkat di area aman, atau cepat *Regroup* |
| 7 | `4-4-2 Holding` / `5-3-2` + **Route One** | Umpan langsung/panjang (*bypass press*), hindari risiko di depan gawang | Bola lambung ke *target forward*, pantulkan ke ST cepat | *Low/Mid Block* rapat menjaga kotak penalti | *Regroup* mundur merapatkan barisan di belakang bola |
| 8 | `5-2-1-2` / `3-4-3` + **Catenaccio** | Hati-hati, tempo sedang–rendah, 3 bek tengah amankan lini belakang | Sangat selektif/efisien lewat serangan balik & *wingback* | *Low Block*, garis dalam, *stop crosses*, 1 bek *cover/libero* | *Regroup* membentuk dinding 5 bek secepat mungkin |
| 9 | `5-4-1 Flat` + **Park the Bus** | Umpan sangat aman, tempo lambat, ulur waktu bila unggul | Minim risiko; bola panjang ke ST tunggal atau *set piece* | *Low Block* sangat rendah & rapat, tutup semua ruang tengah | *Regroup* seluruh pemain selain ST turun ke area sendiri |
| 10 | `4-3-3 (Attack)` / `4-2-4` + **Control Possession** | Tempo sabar, *play out of defence*, sirkulasi kiri–kanan merata | Banyak pemain di area lawan, bongkar blok rapat tanpa terburu-buru | *High Press* agar lawan tidak sempat mengatur serangan balik | *Counter-Press* segera agar dominasi tidak terputus |

---

## 5. Spesifikasi Fokus Proyek: Formasi 4-3-3 Defend

### 5.1 Sistem Koordinat Lapangan
- Rasio dimensi lapangan standar: **`105 : 68`** (normalisasi `x ∈ [0, 100]`, `y ∈ [0, 100]`).
- Area penalti tim sendiri: `x ∈ [0, 15.5]`, `y ∈ [21, 79]`.
- Area penalti lawan: `x ∈ [84.5, 100]`, `y ∈ [21, 79]`.
- Gawang lawan: `x = 100`, `y ∈ [42.5, 57.5]`.

### 5.2 Daftar Pemain Tim Sendiri (11 Pemain)
| ID | Posisi | Posisi Dasar `[x, y]` | Peran Dinamis |
| :--- | :--- | :--- | :--- |
| `GK` | Kiper | `[6, 50]` | *Build-up* & *sweeper keeper* (penjaga gawang penyapu) |
| `LB` | Bek Kiri | `[22, 18]` | Penahan sisi kiri & *rest defense* (bek ke-3 saat RB maju) |
| `CB1` | Bek Tengah Kiri | `[19, 39]` | Penjaga area kiri-tengah & distribusi aman |
| `CB2` | Bek Tengah Kanan | `[19, 61]` | Poros awal *build-up* ke kanan |
| `RB` | Bek Kanan | `[22, 82]` | Pelari *overlap* (naik tinggi di sayap kanan) |
| `CDM1` | Gelandang Bertahan Kiri | `[34, 38]` | Pivot tengah & pemutar arah (*switch play*) |
| `CDM2` | Gelandang Bertahan Kanan | `[34, 62]` | Penghubung kanan & *cover* ruang RB saat bola hilang |
| `CM` | Gelandang Tengah | `[48, 50]` | Pemantul *half-space* & pelari kedua ke kotak penalti |
| `LW` | Sayap Kiri | `[64, 18]` | Lebar kiri & merapat tiang jauh saat umpan silang |
| `RW` | Sayap Kanan | `[64, 82]` | Penetrasi sayap kanan & pemberi umpan tarik |
| `ST` | Penyerang Tengah | `[73, 50]` | Penyelesaian akhir & *pressing* bek lawan |

### 5.3 Daftar Pemain Lawan (11 Pemain Konteks)
`oGK`, `oLB`, `oCB1`, `oCB2`, `oRB`, `oCM1`, `oCM2`, `oCAM`, `oLW`, `oRW`, `oST` — bergerak reaktif mengikuti posisi bola dan pemain tim sendiri untuk menunjukkan konteks tekanan (*pressing*) serta blok bertahan.

---

## 6. Spesifikasi Engine Animasi Dinamis (30 FPS)

- **Alasan Pemilihan 30 FPS:** Pada 10 FPS, gerakan *sprint* dan umpan kencang terlihat patah-patah (*choppy*). Pada **30 FPS**, gerakan sudah mulus (*smooth*) namun beban *render* tetap ringan.
- **Fixed Timestep:** `FRAME_MS = 1000 / 30 = 33.33 ms` (gunakan akumulator `deltaTime` agar kecepatan konsisten di layar 60 Hz maupun 120 Hz).
- **Easing Interpolasi Pemain (*Cubic Ease-In-Out*):**

    ease(t) = t < 0.5 ? 4 * t^3 : 1 - ((-2 * t + 2)^3) / 2

- **Interpolasi Bola:**
  - Posisi datar (`x, y`): bergerak halus dari titik pengirim ke penerima.
  - Ketinggian (`loft` / efek umpan lambung): `loftHeight * sin(π * t)` disertai bayangan jatuh di permukaan rumput di bawah bola.
- **Efek Visual Dinamis:**
  1. **Motion Trail (Jejak Gerak):** Garis tipis transparan menelusuri 10–16 *frame* terakhir untuk pergerakan pemain & bola.
  2. **Garis Umpan & Arah Lari:** Panah solid kuning untuk umpan aktif; panah putus-putus hijau untuk arah lari tanpa bola.
  3. **Pulse Ring Pembawa Bola:** Lingkaran kuning berdenyut lembut di sekeliling pemain yang sedang membawa bola.
  4. **Highlight Zona Taktik:**
     - *Menyerang:* Koridor progresi kanan (`CDM2 - RB - CM - RW`).
     - *Bola Hilang:* Ruang kosong belakang `RB` (`COVER RUANG RB`).
     - *Bertahan:* Area **`ZONE 14`** (depan kotak penalti sendiri).
  5. **Efek Gol:** Jaring gawang kanan bergetar (`sin(frame * 1.9) * 3px`) + badge **`GOL!`**.
  6. **Efek Transisi:** Badge merah **`BOLA HILANG!`** muncul saat bola terpotong lawan.

---

## 7. Detail 4 Skenario & Timeline Keyframe (30 FPS)

### 7.1 Skenario Menyerang (*Attacking*) — Total `270 frame` (`9.00 detik`)
| Step | Frame | Waktu | Bola | Aksi & Pergerakan Utama |
| :---: | :---: | :---: | :--- | :--- |
| 0 | `0` | `0.00s` | `GK` | Bola berawal dari GK. CB1 & CB2 melebar, CDM1 & CDM2 siap menerima operan. |
| 1 | `26` | `0.87s` | `GK → CB2` | GK *passing* ke CB2 (sisi kanan). RB bersiap naik. |
| 2 | `56` | `1.87s` | `CB2 → CDM1` | CB2 *passing* ke CDM1 di tengah. CDM2 menjemput sedikit ke kanan. |
| 3 | `88` | `2.93s` | `CDM1 → CDM2` | CDM1 *passing* ke CDM2 sambil **RB dan RW maju**. LB menahan di belakang (*rest defense* bek ke-3). |
| 4 | `122` | `4.07s` | `CDM2 → RB` | CDM2 *passing* ke RB yang sudah maju tinggi di koridor kanan. |
| 5 | `152` | `5.07s` | `RB → CM` | RB *passing* diagonal ke CM di *half-space* kanan. |
| 6 | `184` | `6.13s` | `CM → RW` | CM *passing* ke RW, lalu **CM dan ST sprint maju** masuk kotak penalti (LW merapat ke tiang jauh). |
| 7 | `214` | `7.13s` | `RW → ST` | RW *passing* datar tajam ke ST di depan gawang. |
| 8 | `242` | `8.07s` | `ST → [99.6, 44.5]` | ST menendang bola ke sudut kiri gawang (tiang jauh). **GOL!** |
| 9 | `270` | `9.00s` | `[100.8, 44.2]` | Bola bersarang di jaring (jaring bergetar), lalu *loop* ulang. |

### 7.2 Skenario Menguasai Bola (*In Possession*) — Total `300 frame` (`10.00 detik`)
Konsep mirip *build-up* menyerang, tetapi tidak memaksa umpan jika ruang depan ditutup; fokus sabar & *recycle* (putar bola).

| Step | Frame | Waktu | Bola | Aksi & Pergerakan Utama |
| :---: | :---: | :---: | :--- | :--- |
| 0 | `0` | `0.00s` | `GK` | GK membuka ruang sebagai opsi operan aman di belakang. |
| 1 | `32` | `1.07s` | `GK → CB2` | Umpan pendek aman ke CB2. |
| 2 | `66` | `2.20s` | `CB2 → CDM1` | CB2 mengalirkan bola ke CDM1. RB & RW melebar memancing blok lawan. |
| 3 | `100` | `3.33s` | `CDM1 → CDM2` | CDM1 ke CDM2; lawan mulai condong ke kanan. |
| 4 | `132` | `4.40s` | `CDM2 → RB` | RB menerima bola, tetapi jalur ke CM/RW sudah dijaga rapat. |
| 5 | `168` | `5.60s` | `RB → CDM1` | *Recycle* (putar balik) ke CDM1 di tengah untuk mencari ruang baru. |
| 6 | `204` | `6.80s` | `CDM1 → LB` | *Switch play* (ganti arah) ke LB yang naik sedikit di sisi kiri lowong. |
| 7 | `238` | `7.93s` | `LB → LW` | Umpan aman ke LW untuk menjaga tempo & menarik lawan keluar posisi. |
| 8 | `270` | `9.00s` | `LW → CB1` | Alirkan kembali ke CB1 di lini belakang. |
| 9 | `300` | `10.00s` | `CB1 → GK` | Kembali ke GK; siklus *loop* berulang sampai celah terbuka. |

### 7.3 Skenario Bola Hilang (*Defensive Transition*) — Total `240 frame` (`8.00 detik`)
Titik paling rawan dari pola menyerang: bola hilang saat `RB`, `CM`, `RW`, dan `ST` sudah telanjur naik di sisi kanan.

| Step | Frame | Waktu | Bola | Aksi & Pergerakan Utama |
| :---: | :---: | :---: | :--- | :--- |
| 0 | `0` | `0.00s` | `RB → CM` | Kondisi awal: RB, CM, RW, ST sudah tinggi di sisi kanan. |
| 1 | `30` | `1.00s` | `CM → oCM1` | **INTERCEPT!** Gelandang lawan memotong bola. Badge **`BOLA HILANG!`** muncul. |
| 2 | `72` | `2.40s` | `oCM1 → oCAM` | **Counter-Press (5 detik pertama):** CM & RW langsung menekan pembawa bola; ST menutup operan balik ke bek lawan. |
| 3 | `118` | `3.93s` | `oCAM → oLW` | **CDM2 *cover* koridor kanan** menggantikan ruang RB; **LB merapat membentuk 3 bek** bersama CB1 & CB2; LW turun diagonal. |
| 4 | `164` | `5.47s` | `oLW` | RB berhasil *sprint* balik & melakukan *double team* bersama CDM2 di kanan. CDM1 kunci area tengah. |
| 5 | `204` | `6.80s` | `oLW → oCM1` | Lawan kehabisan opsi ke depan, terpaksa umpan mundur. Bentuk tim kembali 4-5-1. |
| 6 | `240` | `8.00s` | `oCM1` | Transisi selesai, blok pertahanan kembali aman. |

### 7.4 Skenario Bertahan (*Out of Possession*) — Total `270 frame` (`9.00 detik`)
Bentuk tim berubah menjadi blok rapat **4-5-1 / 4-4-1-1** yang bergeser kompak mengikuti pergerakan bola.

| Step | Frame | Waktu | Bola | Aksi & Pergerakan Utama |
| :---: | :---: | :---: | :--- | :--- |
| 0 | `0` | `0.00s` | `oCB1` | Blok tengah rapat. ST berdiri di antara 2 CB lawan; LW & RW sejajar tengah; CDM1 & CDM2 mengunci **Zone 14**. |
| 1 | `44` | `1.47s` | `oCB1 → oLB` | **Force Wide:** ST menekan perlahan dan mengarahkan umpan lawan ke pinggir. |
| 2 | `92` | `3.07s` | `oLB → oLW` | **Double Team Kanan:** RB tekan oLW dibantu RW; CDM2 menutup celah dalam; LB jaga tiang jauh. |
| 3 | `140` | `4.67s` | `oLW → oCAM` | Lawan oper ke tengah → CM, CDM1, CDM2 langsung rapatkan **Zone 14** (tutup ruang tembak). |
| 4 | `188` | `6.27s` | `oCAM → oRW` | **Compact Shift:** Seluruh tim bergeser kompak ke sisi kiri (LB + LW mengunci sayap). |
| 5 | `232` | `7.73s` | `oRW → GK` | Bola terobosan lambung di belakang bek kiri disapu maju oleh GK (*sweeper keeper*). |
| 6 | `270` | `9.00s` | `GK` | Bola aman di GK, siap transisi balik ke Menguasai Bola / Menyerang. |

---

## 8. Kebutuhan Kontrol & Antarmuka (UI/UX)

- **Tab Skenario:** 4 tombol tab (`Menyerang`, `Menguasai Bola`, `Bola Hilang`, `Bertahan`) dengan warna aksen berbeda (Hijau / Biru Muda / Merah / Kuning).
- **Kontrol Pemutaran (*Playback*):**
  - `Play / Pause` (pintasan keyboard: `Space`)
  - `Restart` (ulang dari frame `0`)
  - `Step -1 Frame` / `Step +1 Frame` (pintasan keyboard: `ArrowLeft` / `ArrowRight`)
  - `Speed Selector`: `0.5×` (*slow-mo*), `1× (30 FPS)`, `1.5×`, `2×`
- **Timeline Scrubber:** Slider `0 .. totalFrames` untuk lompat ke *frame* mana pun secara presisi, disertai indikator `F X / Y` dan waktu `detik`.
- **Daftar Langkah Interaktif:** Klik salah satu step di panel samping untuk langsung melompat ke *frame* step tersebut.
- **Toggle Lapisan Visual:** `Jejak Gerak (Trail)`, `Garis Umpan & Lari`, `Tampilkan Lawan`, `Highlight Zona`.
- **HUD Real-Time:** Menampilkan nama skenario aktif, waktu berjalan (`0.00s / total`), dan indikator *FPS* (`Target: 30 FPS` vs `Aktual`).

---

## 9. Kriteria Penerimaan (*Acceptance Criteria*)

1. Animasi berjalan stabil pada **30 FPS** *fixed-timestep* di berbagai *refresh rate* monitor (60 Hz / 120 Hz).
2. Keempat skenario memuat tepat **11 pemain tim sendiri** dan **11 pemain lawan** tanpa ada koordinat keluar batas lapangan (`x ∈ [0, 100]`, `y ∈ [0, 100]`).
3. Pergerakan antar *keyframe* menggunakan *cubic ease-in-out* sehingga tidak terlihat melompat atau patah-patah.
4. Skenario **Menyerang** wajib mengikuti urutan langkah `0 → 8` persis (`GK → CB2 → CDM1 → CDM2 + RB/RW maju → RB → CM → RW + CM/ST maju → ST → GOL!`).
5. Skenario **Bola Hilang** menampilkan transisi realistis di titik rawan saat `RB`, `CM`, `RW`, dan `ST` sedang tinggi, termasuk *cover* oleh `CDM2` dan *rest defense* 3 bek oleh `LB, CB1, CB2`.
6. Semua kontrol (*play/pause*, *scrubber*, *step*, *speed*, *toggle*, klik step) memperbarui layar secara instan tanpa jeda atau galat (*error*).
7. Tata letak responsif untuk desktop (papan taktik berdampingan dengan panel langkah) maupun layar sempit/ponsel (bertumpuk rapi tanpa *horizontal scroll*).
