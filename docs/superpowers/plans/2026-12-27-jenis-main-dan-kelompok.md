# Jenis Main, Formasi, dan Kelompok Satu Tim (Tahap 2) Implementation Plan

> Catatan 2027-01-02: futsal sudah dihapus dari Join FC. Bagian tentang futsal di dokumen ini hanya riwayat.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admin memilih jenis main sehingga posisi terisi otomatis, dan bisa mengelompokkan pendaftar yang minta satu tim sebelum tim dibagi.

**Architecture:** Daftar posisi dan formasi ada di modul murni baru. Aturan kelompok masuk ke `splitTeams` yang sudah ada, sebagai fungsi murni yang dipakai server dan halaman admin. Database hanya bertambah dua kolom yang boleh kosong.

**Tech Stack:** Next.js 16.2.3, React 19, Prisma 6.19.3 (PostgreSQL Neon), Node 24 `node --test`. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-27-akun-pemain-dan-panduan-posisi-design.md` (Tahap 2)

## Global Constraints

- Baca `node_modules/next/dist/docs/` sebelum memakai API Next.js.
- Mini Soccer: 7 = 1 Kiper, 2 Bek, 1 Tengah, 2 Sayap, 1 Striker; 8 = Bek jadi 3; 9 = Bek 3 dan Tengah 2.
- Sepak Bola: 11 per tim, pilihan 4-4-2, 4-3-3, 4-2-3-1, 3-5-2.
- Futsal: minimal 5 per tim, 1 Kiper dan sisanya "Pemain", tanpa prioritas posisi.
- Admin tetap bisa mengubah jumlah, menambah, dan menghapus posisi. "Lainnya" memakai nama bebas.
- Tanpa kelompok, hasil bagi tim mengikuti aturan yang sekarang.
- Masuk kelompok tidak membuat seseorang lebih didahulukan untuk main. Siapa yang main dan siapa waiting list tetap ditentukan urutan lunas.
- `groupNumber` tidak pernah dikirim ke pemain.
- Event lama tetap jalan tanpa diubah.
- Database hanya ditambah. Teks baru tersedia di `id` dan `en`.
- Kerjakan di branch. **Jangan push ke `main` sebelum Task 6.**

## Review Focus

1. Admin mengganti formasi setelah ada pendaftar: pilihan posisi mereka yang masih ada tidak hilang. (Task 1)
2. Dua kiper dalam satu kelompok, padahal satu tim hanya butuh satu: admin diperingatkan, dan pembagian tetap jalan. (Task 2)
3. Beberapa kelompok yang masing-masing muat, tapi tidak muat bersama, misalnya tiga kelompok berisi 4 orang di 2 tim berisi 7: ada pesan jelas, tim lama tidak berubah. (Task 2, 3)
4. Anggota kelompok ada yang masuk waiting list karena belum lunas: admin tahu siapa orangnya. (Task 2)
5. Pendaftar dihapus atau event lain dimasukkan ke kelompok: kelompok tetap benar, ID asing ditolak. (Task 3)

## Susunan file

| File | Tugas |
|---|---|
| `src/lib/formations.ts` | Jenis main, posisi, formasi, giliran futsal (murni) |
| `src/lib/team-split.ts` | Bagi tim dengan kelompok, pemeriksaan kelompok (murni) |
| `src/app/api/events/[id]/groups/route.ts` | Simpan kelompok |
| `src/app/manage-jfc/dashboard/events/EventForm.tsx` | Pilihan jenis main dan formasi |
| `src/app/manage-jfc/dashboard/events/MatchDetail.tsx` | Dipindah dari `page.tsx`; kelompok, hasil tim, giliran |

---

### Task 1: Jenis main dan formasi

**Files:** Create `src/lib/formations.ts`, `tests/formations.test.mts`. Modify `src/lib/team-split.ts` (`MatchPosition.role?: string`, ikut dibaca `parseMatchPositions`).

**Interfaces — Produces:**
- `type GameType = "futsal" | "miniSoccer" | "football"`, `isGameType(value: unknown): value is GameType`
- `ROLES: Record<GameType, { role: string; name: string }[]>`. Mini Soccer: `kiper, bek, tengah, sayap, striker`. Futsal: `kiper, pemain`. Sepak Bola: `kiper, bekTengah, bekSayap, gelandangBertahan, gelandangTengah, gelandangSerang, sayap, striker`.
- `FORMATIONS: Record<"miniSoccer" | "football", { id: string; counts: Record<string, number> }[]>` dengan `id` `"7" | "8" | "9"` dan `"4-4-2"` dst.
- `buildPositions(type: GameType, formation: string, current: MatchPosition[]): MatchPosition[]`. Untuk futsal `formation` adalah jumlah per tim. Posisi dengan peran yang sama di `current` memakai `id` lamanya; selain itu `id` = peran. Kiper diberi `isGoalkeeper: true`, lainnya `false`.
- `roleOf(position: MatchPosition): string | undefined`: `role`, atau dicocokkan dari nama untuk event lama.
- `paidOrder<T extends { id; paymentStatus; paidAt; createdAt }>(regs: T[]): T[]`: urutan prioritas yang sekarang ada di `EventService.splitTeams`, dipindah ke sini.
- `futsalTurns<T>(outfieldInPaidOrder: T[]): { starters: T[]; turns: T[] }`: 4 pertama main dulu, sisanya Giliran 1, 2, dan seterusnya.

Isi Sepak Bola selain 1 kiper:

| Formasi | Bek Tengah | Bek Sayap | Gel. Bertahan | Gel. Tengah | Gel. Serang | Sayap | Striker |
|---|---|---|---|---|---|---|---|
| 4-4-2 | 2 | 2 | – | 2 | – | 2 | 2 |
| 4-3-3 | 2 | 2 | – | 3 | – | 2 | 1 |
| 4-2-3-1 | 2 | 2 | 2 | – | 1 | 2 | 1 |
| 3-5-2 | 3 | – | 1 | 2 | – | 2 | 2 |

- [ ] **Step 1: Tulis tes yang gagal:** jumlah tiap formasi 7/8/9/11; isi Mini Soccer sama dengan Global Constraints; futsal `"7"` = 1 Kiper + 6 Pemain, `"3"` dinaikkan jadi 5; pindah 7 → 8 dari posisi lama ber-`id` acak bernama "Bek" mempertahankan `id` itu; `roleOf` mengenali Kiper, Bek, Tengah, Sayap, Striker tanpa membedakan huruf besar/kecil, dan `undefined` untuk nama lain; `futsalTurns` untuk 3, 4, dan 6 orang.
- [ ] **Step 2:** `npm test` → gagal karena modul belum ada. **Step 3:** Implementasi. **Step 4:** `npm test` → lolos.
- [ ] **Step 5:** Commit `Add game types and formations`.

### Task 2: Bagi tim dengan kelompok

**Files:** Modify `src/lib/team-split.ts`. Create `tests/team-split.test.mts`.

**Interfaces — Produces:**
- `SplitPlayer` mendapat `group?: number | null`.
- `splitTeams(players, positions, teamCount, random?)` tetap mengembalikan `SplitResult`; melempar `GroupError` (dengan `code: "groupTooBig" | "groupsDontFit"`) kalau mustahil.
- `checkGroups(players: SplitPlayer[], positions: MatchPosition[], teamCount: number): GroupIssue[]` dengan `GroupIssue = { kind: "tooBig" | "dontFit" | "extraGoalkeepers" | "onWaitingList"; group?: number; playerIds: string[] }`. Kelompok berisi satu orang diabaikan.

Algoritma, hanya kalau ada kelompok berisi minimal dua orang:
1. Jalankan aturan yang sekarang tanpa kelompok untuk menentukan siapa yang main dan siapa waiting list.
2. Cari tim untuk tiap kelompok dengan backtracking berdasarkan jumlah anggota yang main. Tidak ada susunan yang muat → `groupsDontFit`.
3. Bagikan posisi menurut prioritas. Sebuah pilihan diterima hanya kalau semua orang yang belum kebagian masih bisa ditempatkan: anggota kelompok di timnya, yang lain di tim mana pun. Periksa dengan pencocokan slot. Setelah itu isi sisa slot, kiper terakhir.
4. Pemain tanpa kelompok dibagikan ke slot yang tersisa seperti sekarang.
5. Ulangi langkah 2–4 dengan 20 susunan acak dan pakai yang paling banyak memenuhi pilihan posisi. Dengan begitu dua kelompok yang sama-sama punya kiper tidak ditaruh di satu tim kalau bisa dihindari.

- [ ] **Step 1: Tulis tes yang gagal,** masing-masing diulang dengan 200 seed, 4 tim Mini Soccer 7 kecuali disebut lain:
  - 5 orang satu kelompok dan 23 lainnya: kelima orang satu tim, semua slot terisi, tidak ada slot dobel
  - satu kelompok 7 orang: mengisi satu tim penuh
  - tiga kelompok (3, 4, 5 orang): masing-masing utuh
  - dua kelompok yang masing-masing punya satu kiper: keduanya tetap jadi kiper, di tim berbeda
  - dua kiper dalam satu kelompok: tetap satu tim, `checkGroups` berisi `extraGoalkeepers`
  - 8 orang satu kelompok: `groupTooBig`; tiga kelompok 4 orang di 2 tim: `groupsDontFit`
  - 30 pendaftar: waiting list-nya orang yang sama dengan atau tanpa kelompok; anggota kelompok yang masuk waiting list muncul di `onWaitingList`
  - tanpa kelompok: posisi tiap pemain sama dengan hasil kode sebelum perubahan (nilai harapan ditulis di tes dari kode lama)
  - 44 pemain, 4 tim Sepak Bola, 5 kelompok: selesai di bawah 1 detik
- [ ] **Step 2:** Jalankan → gagal. **Step 3:** Implementasi. **Step 4:** Lolos.
- [ ] **Step 5:** Commit `Keep requested groups together when splitting teams`.

### Task 3: Database dan API

**Files:** Modify `prisma/schema.prisma` (`Event.gameType String?`, `EventRegistration.groupNumber Int?`), `src/lib/services/event.service.ts`, `src/lib/repositories/event.repository.ts`, kedua file `src/lib/interfaces/*.ts`, `src/app/api/events/route.ts`, `src/app/api/events/[id]/route.ts`, `src/app/api/events/[id]/split-teams/route.ts`. Create `src/app/api/events/[id]/groups/route.ts`, `tests/api/match.test.mts`.

**Interfaces:**
- Consumes: Task 1 dan 2.
- Produces: `PUT /api/events/[id]/groups` khusus admin, isi `{ groups: string[][] }` berisi ID pendaftaran. Mengganti semua kelompok event itu dalam satu transaksi, dengan nomor 1, 2, dan seterusnya. Kesalahan 400: `groupTooSmall` (kurang dari 2), `groupDuplicate` (satu orang di dua kelompok), `groupUnknown` (bukan pendaftar event ini).
- `gameType` diterima saat membuat dan mengubah event; nilai lain disimpan sebagai `null`.
- Pendaftaran dengan hanya satu posisi selain kiper tidak perlu mengirim urutan: `positionPrefs` kosong dengan `position: "player"` diisi otomatis.

- [ ] **Step 1: Tulis tes yang gagal:** simpan dan baca `gameType`; futsal mendaftar sebagai Pemain dan Kiper tanpa prioritas; kelompok tersimpan, diganti, dan dikosongkan; tiga kode kesalahan; pemain dan pengunjung mendapat 401 di `/groups`; `groupNumber` tidak ada di respons pemain; bagi tim menaruh kelompok di satu tim; bagi tim yang mustahil menjawab 400 dan tim lama tidak berubah.
- [ ] **Step 2:** `npm run test:api` → gagal. **Step 3:** Implementasi. **Step 4:** Semua tes, `tsc`, `eslint` → lolos.
- [ ] **Step 5:** Commit `Store game type and team groups`.

### Task 4: Form event dan halaman pendaftaran

**Files:** Modify `EventForm.tsx`, `src/app/event/[id]/page.tsx`, `src/app/page.tsx`, `translations.ts`.

- [ ] **Step 1:** Di mode match tampil tiga tombol jenis main. Mini Soccer: pilihan 7/8/9. Sepak Bola: pilihan formasi. Futsal: isian jumlah per tim, minimal 5. Memilihnya mengisi posisi lewat `buildPositions`.
- [ ] **Step 2:** Nama posisi menjadi dropdown dari `ROLES`; peran yang sudah dipakai tidak bisa dipilih lagi; "Lainnya" menampilkan isian nama. Centang kiper hanya tampil untuk "Lainnya". Event lama tanpa jenis tampil dengan posisi yang sekarang.
- [ ] **Step 3:** Di halaman pendaftaran, kalau posisi selain kiper hanya satu, langkah prioritas tidak tampil. Jenis main tampil di halaman event dan beranda.
- [ ] **Step 4: Periksa di browser** dengan database tes: buat ketiga jenis event, ubah 7 → 8 pada event yang sudah ada pendaftarnya, edit event lama, lalu daftar futsal di 375×812.
- [ ] **Step 5:** `tsc`, `eslint` → lolos. Commit `Choose game type and formation for events`.

### Task 5: Kelompok dan hasil tim di admin

**Files:** Create `MatchDetail.tsx` (dipindah dari `page.tsx`). Modify `page.tsx`, `translations.ts`, `src/components/MatchGuide.tsx`.

- [ ] **Step 1:** Tabel peserta mendapat centang. Kalau minimal dua orang dicentang, muncul tombol "Jadikan satu kelompok". Kelompok tampil sebagai "Kelompok A: Andi, Budi, Caca" dengan tombol keluarkan per orang dan "Bubarkan".
- [ ] **Step 2:** Di atas tombol bagi tim, tampilkan hasil `checkGroups` dengan nama orangnya. `tooBig` dan `dontFit` mematikan tombolnya; peringatan lain tidak. Kalau kelompok berubah setelah tim dibagi, tertulis bahwa tim perlu diacak ulang.
- [ ] **Step 3:** Hasil tim menandai anggota kelompok. Untuk futsal tampil "Main dulu" dan "Giliran 1, 2, ...". Tambahkan penjelasan kelompok di `MatchGuide`.
- [ ] **Step 4: Periksa di browser** dengan 28 pendaftar di 4 tim: buat satu kelompok 7 orang dan satu kelompok 3 orang, bagi tim, acak ulang tiga kali; lalu kelompok 8 orang, dua kiper, dan event futsal.
- [ ] **Step 5:** Semua tes, `tsc`, `eslint` → lolos. Commit `Group players who want the same team`.

### Task 6: Pemeriksaan akhir dan live

- [ ] **Step 1:** Semua tes, `tsc`, `eslint`, `next build` → lolos. Perbarui `docs/USER_GUIDE.md` dan `docs/TECHNICAL.md`.
- [ ] **Step 2:** Pemeriksaan seluruh branch oleh satu pemeriksa terpisah, lalu perbaiki temuannya.
- [ ] **Step 3:** Hapus skema `joinfc_test`. Jumlah baris di `public` sama sebelum dan sesudahnya.
- [ ] **Step 4:** `prisma migrate diff` hanya boleh berisi `ADD COLUMN` untuk `events.gameType` dan `event_registrations.groupNumber`. Selain itu, berhenti dan tanyakan. Jalankan, lalu pastikan diff berikutnya kosong.
- [ ] **Step 5:** Gabungkan ke `main` dan push.
