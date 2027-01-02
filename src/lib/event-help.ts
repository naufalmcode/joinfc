// What each field of the event form is for and how to fill it. The first
// line of every entry says what it is for, the second how to fill it.

export type EventHelpKey =
  | "title" | "description" | "date" | "startTime" | "endTime" | "location" | "locationUrl" | "surface"
  | "bankName" | "accountNumber" | "accountName" | "opponent" | "fee" | "goalkeeperFee" | "maxPlayers" | "maxGoalkeepers"
  | "matchMode" | "gameType" | "formation" | "teamSize" | "teamCount" | "teamOrder" | "choiceMode" | "positions" | "strategy";

export const eventHelp: Record<"id" | "en", Record<EventHelpKey, [string, string]>> = {
  id: {
    title: ["Judul acara. Tampil di beranda, halaman event, dan poster.", "Pilih Sparing, Internal, atau Tambah judul baru. Judul yang pernah dibuat muncul lagi di pilihan."],
    description: ["Info tambahan untuk pemain.", "Boleh kosong. Misalnya warna baju yang dibawa atau jam kumpul."],
    date: ["Hari event diadakan.", "Urutannya tahun/bulan/hari (YYYY/MM/DD). Bisa dipilih dari kalender."],
    startTime: ["Jam event dimulai, waktu Jakarta (WIB).", "Format 24 jam, jadi jam 7 malam adalah 19:00."],
    endTime: ["Jam event selesai, waktu Jakarta (WIB).", "Format 24 jam. Kalau lebih kecil dari jam mulai, dianggap selesai keesokan harinya."],
    location: ["Nama tempat main.", "Tulis nama lapangannya, misalnya \"Lapangan ABC Cibubur\"."],
    locationUrl: ["Supaya pemain bisa membuka lokasi di Google Maps.", "Di Google Maps klik Bagikan, salin link, lalu tempel di sini. Boleh kosong."],
    surface: ["Jenis lapangannya, supaya pemain membawa sepatu yang cocok.", "Pilih Rumput Tanah atau Rumput Sintetis. Boleh tidak ditentukan."],
    bankName: ["Bank atau e-wallet tujuan pembayaran.", "Misalnya BCA, Mandiri, atau GoPay."],
    accountNumber: ["Nomor yang ditransfer pemain. Pemain bisa menyalinnya.", "Hanya angka, tanpa spasi atau titik."],
    accountName: ["Nama pemilik rekening, supaya pemain yakin transfernya benar.", "Tulis sesuai nama di rekening."],
    opponent: ["Centang kalau main melawan tim lain.", "Isi nama lawannya, misalnya Garuda FC. Namanya tampil di event dan poster."],
    fee: ["Biaya daftar per pemain (HTM).", "Ketik angkanya saja, titik ribuan muncul sendiri. Boleh kosong."],
    goalkeeperFee: ["HTM khusus kiper, kalau beda dari pemain.", "Boleh kosong, artinya sama dengan pemain. Isi 0 kalau kiper gratis."],
    maxPlayers: ["Batas jumlah pemain.", "Kalau sudah penuh, pendaftar berikutnya masuk waiting list."],
    maxGoalkeepers: ["Batas jumlah kiper, dihitung terpisah dari pemain.", "Kalau sudah penuh, kiper berikutnya masuk waiting list."],
    matchMode: ["Pemain memilih posisi, lalu kamu membagi mereka ke tim dengan tombol Bagi Tim.", "Centang kalau mau pakai pembagian tim. Jumlah pemain mengikuti jumlah tim dan posisi."],
    gameType: ["Menentukan pilihan formasi dan gambar lapangan.", "Pilih sesuai lapangan: Mini Soccer atau Sepak Bola."],
    formation: ["Susunan satu tim. Posisi per tim di bawah terisi otomatis.", "Pilih formasinya. Posisinya masih bisa diubah."],
    teamSize: ["Berapa orang dalam satu tim, termasuk kiper.", "Mini Soccer: 7, 8, atau 9. Sepak Bola selalu 11."],
    teamCount: ["Berapa tim yang akan dibuat.", "Misalnya 2. Total slot = jumlah tim × pemain per tim."],
    teamOrder: ["Cara pemain dibagi ke tim, dipakai Bagi Tim dan Generate Line-Up.", "Berurutan: di tiap posisi, yang lunas duluan masuk Tim 1, berikutnya Tim 2. Acak: timnya diundi dan jumlahnya diratakan. Posisi tetap mengikuti prioritas."],
    choiceMode: ["Cara pemain memilih posisi saat daftar.", "Satu posisi saja, urutkan sebagian (minimal 1), atau wajib urutkan semua."],
    strategy: ["Cara main tim. Animasinya tampil ke pemain, mengikuti formasi.", "Yang bertanda bintang cocok untuk formasi ini, tapi semua boleh dipilih. Bawaannya Strategi Join FC."],
    positions: ["Posisi yang ada di tiap tim dan berapa orang di tiap posisi.", "Pilih posisinya, isi jumlah orang di kotak angka, ✕ untuk menghapus, atau tambah posisi baru."],
  },
  en: {
    title: ["The title of the event. Shown on the home page, the event page and posters.", "Choose Sparing, Internal, or Add a new title. Titles used before are offered again."],
    description: ["Extra information for players.", "Optional. For example the shirt colour to bring or when to gather."],
    date: ["The day of the event.", "Year/month/day (YYYY/MM/DD). You can pick it from the calendar."],
    startTime: ["When the event starts, Jakarta time (WIB).", "24-hour clock, so 7 pm is 19:00."],
    endTime: ["When the event ends, Jakarta time (WIB).", "24-hour clock. Earlier than the start time means the next day."],
    location: ["The name of the venue.", "Write the name of the pitch, such as \"ABC Pitch Cibubur\"."],
    locationUrl: ["Lets players open the venue in Google Maps.", "In Google Maps choose Share, copy the link and paste it here. Optional."],
    surface: ["The kind of pitch, so players bring the right boots.", "Choose natural grass or synthetic turf. May be left unset."],
    bankName: ["The bank or e-wallet that receives payments.", "For example BCA, Mandiri or GoPay."],
    accountNumber: ["The number players transfer to. They can copy it.", "Digits only, without spaces or dots."],
    accountName: ["The account holder, so players know they are paying the right person.", "Write it as it appears on the account."],
    opponent: ["Tick it when you play another team.", "Type their name, such as Garuda FC. It is shown on the event and the poster."],
    fee: ["The registration fee per player.", "Type the digits only, separators appear by themselves. Optional."],
    goalkeeperFee: ["The goalkeeper's own fee, when it differs from a player's.", "Optional: empty means the same as a player's. Type 0 when goalkeepers play free."],
    maxPlayers: ["The most players who can play.", "Once full, later registrations go to the waiting list."],
    maxGoalkeepers: ["The most goalkeepers, counted apart from players.", "Once full, later goalkeepers go to the waiting list."],
    matchMode: ["Players choose positions, then you put them into teams with Split Teams.", "Tick it to use teams. The number of players follows the teams and positions."],
    gameType: ["Decides the formations offered and the pitch drawing.", "Pick what you play: Mini Soccer or Football."],
    formation: ["How one team lines up. The positions below are filled in for you.", "Pick a formation. You can still change positions."],
    teamSize: ["How many players a team has, goalkeeper included.", "Mini Soccer: 7, 8 or 9. Football is always 11."],
    strategy: ["How the team plays. Players see it animated in the formation.", "Those under the star suit this formation, but any can be chosen. Join FC tactics is the default."],
    teamCount: ["How many teams to make.", "For example 2. Places = teams × players per team."],
    teamOrder: ["How players are shared among the teams, by Split teams and Generate Line-Up.", "In order: at each position, who paid first goes to team 1, the next to team 2. Random: the teams are drawn and kept even. Positions still follow priority."],
    choiceMode: ["How players choose positions when registering.", "One position, rank some (at least 1), or rank them all."],
    positions: ["The positions in each team and how many players each takes.", "Pick the position, enter the number, ✕ removes it, or add another."],
  },
};
