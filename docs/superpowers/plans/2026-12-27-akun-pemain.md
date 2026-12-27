# Akun Pemain (Tahap 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pemain masuk dengan username (daftar dulu kalau belum punya) sebelum membuka halaman mana pun, dan pendaftaran event terhubung ke akunnya.

**Architecture:** Aturan nama, usia, dan tampilan data ada di modul murni yang bisa diuji langsung dengan Node. `PlayerService` memakai pola repository/service yang sudah ada. Sesi pemain memakai cookie dan tabel terpisah dari admin; `src/proxy.ts` hanya melihat cookie, sedangkan API memeriksa sesinya.

**Tech Stack:** Next.js 16.2.3, React 19, Prisma 6.19.3 (PostgreSQL Neon), Node 24 `node --test`. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-27-akun-pemain-dan-panduan-posisi-design.md` (Tahap 1)

## Global Constraints

- Baca `node_modules/next/dist/docs/` sebelum memakai API Next.js. File pengalihan bernama `proxy.ts`, bukan `middleware.ts`.
- Username: wajib, unik, tidak bisa diubah, 3–20 karakter `a-z 0-9 . _`, disimpan huruf kecil.
- Nama panggilan: wajib, unik, bisa diubah, 2–20 karakter; huruf besar/kecil dan spasi berlebih diabaikan saat dibandingkan.
- Lahir: bulan dan tahun saja. Usia dihitung menurut WIB dan hanya dikirim ke admin.
- Sesi pemain 1 tahun. Nama cookie `jfc_player_token`, `httpOnly`, `sameSite: "lax"`, `secure` di produksi.
- Username orang lain, nomor HP, data pembayaran, dan data lahir tidak pernah dikirim ke pemain.
- Database hanya ditambah. Kolom baru di tabel lama boleh kosong.
- `createdAt` diisi `jakartaNow()` seperti tabel lain.
- Teks baru tersedia di `id` dan `en` dalam `src/lib/i18n/translations.ts`.
- API mengirim kode kesalahan; halaman menerjemahkannya. Kode: `usernameInvalid`, `usernameTaken`, `usernameNotFound`, `nicknameInvalid`, `nicknameTaken`, `birthInvalid`, `alreadyRegistered`.
- **Jangan push ke `main` sebelum Task 6**, karena push langsung menaikkan versi live.

## Review Focus

1. Admin yang juga masuk sebagai pemain: halaman event tetap tahu bahwa dia sudah terdaftar. (Task 3)
2. Cookie masih ada tapi akunnya sudah dihapus: diarahkan ke halaman masuk tanpa berputar-putar. (Task 4)
3. Dua orang mendaftar nama yang sama bersamaan: satu berhasil, satu mendapat pesan "sudah dipakai", bukan error 500. (Task 2)
4. Menekan "Daftar" event dua kali cepat: hanya satu pendaftaran. (Task 3)
5. Link masuk dengan `next` ke situs lain, seperti `//evil.com`: diarahkan ke beranda. (Task 1)

## Susunan file

| File | Tugas |
|---|---|
| `src/lib/player-rules.ts` | Aturan nama, lahir, usia, dan alamat tujuan (murni) |
| `src/lib/event-view.ts` | Data event untuk pemain dan admin (murni) |
| `src/lib/repositories/player.repository.ts` | Akses tabel pemain |
| `src/lib/services/player.service.ts` | Daftar, cari, ganti nama, hapus |
| `src/lib/player-auth.ts` | Cookie dan sesi pemain, `getViewer()` |
| `src/app/api/players/**` | API pemain dan admin |
| `src/app/masuk/page.tsx` | Masuk dan daftar |
| `src/app/profil/page.tsx` | Profil |
| `src/components/PlayerBar.tsx` | Nama pemain, bahasa, dan penjaga sesi |
| `src/app/manage-jfc/dashboard/players/page.tsx` | Admin → Pemain |

---

### Task 1: Aturan nama, usia, dan alamat tujuan

**Files:**
- Create: `src/lib/player-rules.ts`
- Modify: `package.json`, `tsconfig.json`
- Test: `tests/player-rules.test.mts`

**Interfaces:**
- Produces:
  - `normalizeUsername(raw: string): string`
  - `isValidUsername(username: string): boolean` (menerima hasil normalisasi)
  - `cleanNickname(raw: string): string`
  - `nicknameKey(raw: string): string`
  - `isValidNickname(raw: string): boolean`
  - `isValidBirth(month: number, year: number, now?: Date): boolean`
  - `ageFromBirth(month: number, year: number, now?: Date): number`
  - `safeNextPath(raw: string | null | undefined): string`

- [ ] **Step 1:** Di `package.json` tambah script `"test": "node --test \"tests/*.test.mts\""`. Di `tsconfig.json` tambah `"allowImportingTsExtensions": true`.
- [ ] **Step 2: Tulis tes yang gagal**

```ts
import test from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/lib/player-rules.ts";

test("username", () => {
  assert.equal(r.normalizeUsername("  Budi.10 "), "budi.10");
  for (const ok of ["abc", "budi_10", "a.b", "a".repeat(20)]) assert.equal(r.isValidUsername(ok), true, ok);
  for (const bad of ["ab", "a".repeat(21), "budi 10", "budi-10", "búdi", ""]) assert.equal(r.isValidUsername(bad), false, bad);
});

test("nickname ignores case and extra spaces", () => {
  assert.equal(r.cleanNickname("  Budi   Kecil "), "Budi Kecil");
  assert.equal(r.nicknameKey("BUDI  kecil "), r.nicknameKey("Budi Kecil"));
  assert.equal(r.isValidNickname(" B "), false);
  assert.equal(r.isValidNickname("Bo"), true);
  assert.equal(r.isValidNickname("x".repeat(21)), false);
});

test("age changes at the start of the birth month in WIB", () => {
  assert.equal(r.ageFromBirth(5, 1998, new Date("2026-04-30T16:59:00Z")), 27);
  assert.equal(r.ageFromBirth(5, 1998, new Date("2026-04-30T17:00:00Z")), 28);
  assert.equal(r.ageFromBirth(5, 1998, new Date("2026-06-15T00:00:00Z")), 28);
});

test("birth range", () => {
  const now = new Date("2026-12-27T00:00:00Z");
  assert.equal(r.isValidBirth(1, 1940, now), true);
  assert.equal(r.isValidBirth(12, 2021, now), true);
  for (const [m, y] of [[0, 1998], [13, 1998], [1, 1939], [1, 2022], [1.5, 1998], [NaN, 1998]])
    assert.equal(r.isValidBirth(m, y, now), false, `${m}/${y}`);
});

test("next path stays inside the site", () => {
  assert.equal(r.safeNextPath("/event/abc?x=1"), "/event/abc?x=1");
  for (const bad of [null, "", "event", "//evil.com", "/\\evil.com", "https://evil.com", "/\t/evil.com", "/masuk?next=/"])
    assert.equal(r.safeNextPath(bad), "/", String(bad));
});
```

- [ ] **Step 3:** `npm test` → gagal, modul belum ada.
- [ ] **Step 4:** Isi `player-rules.ts`. Rentang lahir: tahun ≥ 1940 dan usia ≥ 5. `safeNextPath` membandingkan origin hasil `new URL(raw, "http://x")` dan mengembalikan path + query hasil URL itu. Modul ini tidak boleh mengimpor lewat `@/`.
- [ ] **Step 5:** `npm test` dan `npx tsc --noEmit` → lolos.
- [ ] **Step 6:** Commit `Add player name, age and redirect rules`.

---

### Task 2: Tabel pemain, sesi, dan API

**Files:**
- Modify: `prisma/schema.prisma`, `src/lib/interfaces/repository.interfaces.ts`, `src/lib/interfaces/service.interfaces.ts`, `src/lib/container.ts`
- Create: `src/lib/repositories/player.repository.ts`, `src/lib/services/player.service.ts`, `src/lib/player-auth.ts`
- Create: `src/app/api/players/route.ts`, `.../players/me/route.ts`, `.../players/session/route.ts`, `.../players/availability/route.ts`, `.../players/[id]/route.ts`
- Test: `tests/api/setup.mts`, `tests/api/players.test.mts`; script `"test:api": "node --test --test-concurrency=1 \"tests/api/*.test.mts\""`

**Interfaces:**
- Consumes: semua fungsi Task 1.
- Produces:
  - Model `Player { id, username @unique, nickname, nicknameKey @unique, birthMonth Int, birthYear Int, createdAt, updatedAt }` → `players`
  - Model `PlayerSession { id, token @unique, playerId, expiresAt, createdAt }` → `player_sessions`, terhapus bersama pemain
  - `EventRegistration.playerId String?`, `onDelete: SetNull`, `@@unique([eventId, playerId])`
  - `class PlayerError extends Error { code: string; status: number }` di `player.service.ts`
  - `playerService.register({ username, nickname, birthMonth, birthYear }): Promise<Player>`
  - `playerService.findByUsername(raw: string): Promise<Player>` (melempar `usernameNotFound`, 404)
  - `playerService.rename(id: string, nickname: string): Promise<Player>`; mengubah `players` dan `event_registrations.name` dalam satu transaksi
  - `playerService.isAvailable({ username?, nickname?, exceptId? }): Promise<{ username?: boolean; nickname?: boolean }>`
  - `playerService.list(): Promise<Player[]>`, `playerService.remove(id: string): Promise<void>`
  - `createPlayerSession(playerId: string): Promise<void>`, `getCurrentPlayer(): Promise<Player | null>`, `destroyPlayerSession(): Promise<void>`
  - `getViewer(): Promise<{ isAdmin: boolean; player: Player | null } | null>`; `null` kalau bukan keduanya

| API | Akses | Hasil |
|---|---|---|
| `POST /api/players` | umum | 201 + langsung masuk; 400 tidak valid; 409 sudah dipakai |
| `GET /api/players` | admin | `{ id, username, nickname, birthMonth, birthYear, age, createdAt }[]` |
| `GET /api/players/availability?username=&nickname=` | umum | hasil `isAvailable`; nama milik sendiri dianggap tersedia |
| `POST /api/players/session` `{ username }` | umum | 200 + cookie; 404 `usernameNotFound` |
| `DELETE /api/players/session` | umum | keluar |
| `GET /api/players/me` | pemain | `{ id, username, nickname }`; 401 |
| `PATCH /api/players/me` `{ nickname }` | pemain | sama seperti di atas |
| `PATCH /api/players/[id]` `{ nickname }`, `DELETE` | admin | 401 kalau bukan admin |

**Database tes:** skema terpisah `joinfc_test` di database yang sama. Tabel asli berada di skema `public` dan tidak tersentuh.

- [ ] **Step 1:** Tambah model dan kolom, lalu `npx prisma generate`.
- [ ] **Step 2:** Tulis `tests/api/setup.mts`: membuat Prisma client, admin session langsung di tabel, dan pembungkus `fetch` per pengguna dengan cookie sendiri. **Pengaman wajib:** berhenti kalau `DATABASE_URL` tidak memuat `schema=joinfc_test`. Setelah itu buat event penanda lewat Prisma, lalu berhenti kalau `GET /api/events/<id>` dari server tidak menemukannya. Baru boleh ada tulisan lewat API.
- [ ] **Step 3:** Siapkan skema tes: set `DATABASE_URL` proses menjadi alamat di `.env` + `&schema=joinfc_test`, jalankan `npx prisma db push --skip-generate`, lalu `npm run dev` dengan variabel yang sama.
- [ ] **Step 4: Tulis tes yang gagal** di `players.test.mts`, satu `test` per baris:
  - daftar `{ username: "Budi10", nickname: "Budi", birthMonth: 5, birthYear: 1998 }` → 201; `me` → `{ username: "budi10", nickname: "Budi" }` tanpa data lahir
  - username `BUDI10` lagi → 409 `usernameTaken`; nama panggilan `" budi "` → 409 `nicknameTaken`
  - username `ab` → 400 `usernameInvalid`; bulan 13 → 400 `birthInvalid`; body bukan teks (`username: 5`) → 400, bukan 500
  - lima `POST` bersamaan dengan username sama → tepat satu 201 dan empat 409
  - masuk dengan `" BUDI10 "` → 200; username tak dikenal → 404 `usernameNotFound`
  - ganti nama ke `"BUDI"` milik sendiri → 200; ke nama orang lain → 409
  - ganti nama → `name` pada pendaftaran event miliknya ikut berubah
  - `GET /api/players` tanpa admin → 401; dengan admin → berisi `age`
  - admin menghapus pemain → `me` milik pemain 401, pendaftarannya tetap ada dengan `playerId` kosong
- [ ] **Step 5:** `npm run test:api` → gagal.
- [ ] **Step 6:** Isi repository, service, sesi, dan API. Kesalahan Prisma `P2002` diterjemahkan ke `usernameTaken` atau `nicknameTaken` berdasarkan `meta.target`. Sesi kedaluwarsa dianggap tidak ada.
- [ ] **Step 7:** `npm run test:api`, `npm test`, `npx tsc --noEmit`, `npx eslint src tests --quiet` → lolos.
- [ ] **Step 8:** Commit `Add player accounts, sessions and API`.

---

### Task 3: Pendaftaran event dan data publik

**Files:**
- Create: `src/lib/event-view.ts`
- Modify: `src/lib/services/event.service.ts`, `src/lib/interfaces/service.interfaces.ts`, `src/app/api/events/route.ts`, `src/app/api/events/[id]/route.ts`, `src/app/api/events/[id]/register/route.ts`
- Modify: GET di `src/app/api/{calendar,highlights,jerseys,news,votes}/**`, `src/app/api/jerseys/[id]/register/route.ts`, `src/app/api/votes/[id]/vote/route.ts`
- Test: `tests/event-view.test.mts`, `tests/api/events.test.mts`

**Interfaces:**
- Consumes: `getViewer()`, `getCurrentPlayer()`.
- Produces:
  - `toPlayerEvent(event, playerId: string | null)`: `registrations` hanya berisi `{ id, name, position, status, isMe }`
  - `toAdminEvent(event, playerId: string | null)`: data lengkap ditambah `isMe`
  - `eventService.register(eventId, { player: { id: string; nickname: string }; phone: string; position: string; positionPrefs?: string[] })`

- [ ] **Step 1: Tulis tes yang gagal** di `event-view.test.mts`: untuk pendaftaran lengkap, `Object.keys(...).sort()` hasil `toPlayerEvent` sama dengan `["id","isMe","name","position","status"]`; `isMe` benar hanya untuk pemiliknya; `playerId` kosong dengan pengunjung `null` menghasilkan `isMe: false`; `toAdminEvent` tetap memuat `phone` dan `paymentStatus`.
- [ ] **Step 2: Tulis tes yang gagal** di `events.test.mts`:
  - `GET /api/events`, `/api/news`, `/api/highlights`, `/api/jerseys`, `/api/votes`, `/api/calendar` tanpa masuk → 401; `/api/settings` → 200
  - pemain daftar event → 201; nama yang tersimpan adalah nama panggilannya walau body mengirim `name` lain
  - daftar kedua kali → 409 `alreadyRegistered`; dua `POST` bersamaan → satu 201 dan satu 409
  - tanpa masuk → 401
  - respons event untuk pemain tidak memuat teks `phone`, `paymentStatus`, `playerId`, atau `username`
  - admin yang juga masuk sebagai pemain → pendaftarannya bertanda `isMe: true`
  - respons jersey untuk pemain tidak memuat `phone`; untuk admin memuat
- [ ] **Step 3:** Jalankan kedua tes → gagal.
- [ ] **Step 4:** Isi. Data event lewat `event-view.ts` di semua GET. `P2002` pada pendaftaran menjadi `alreadyRegistered`. Untuk jersey cukup buang `phone` bagi yang bukan admin (kebocoran yang sama dengan event; data lain dipakai halaman jersey).
- [ ] **Step 5:** `npm test`, `npm run test:api`, `npx tsc --noEmit`, `npx eslint src tests --quiet` → lolos.
- [ ] **Step 6:** Commit `Link event registrations to players and hide private data`.

---

### Task 4: Halaman masuk, daftar, profil, dan penjaga

**Files:**
- Create: `src/app/masuk/page.tsx`, `src/app/profil/page.tsx`, `src/components/PlayerBar.tsx`
- Modify: `src/proxy.ts`, `src/app/page.tsx`, `src/app/event/[id]/page.tsx`, `src/app/jersey/[slug]/page.tsx`, `src/app/vote/[id]/page.tsx`, `src/app/highlight/[id]/page.tsx`, `src/lib/i18n/translations.ts`
- Test: `tests/api/gate.test.mts`

**Interfaces:**
- Consumes: API Task 2, `safeNextPath`, `isMe` dari Task 3.
- Produces: `<PlayerBar />`, menggantikan `LanguageToggle` yang menempel di kanan atas halaman pemain. Isinya nama panggilan (link ke `/profil`) dan pilihan bahasa. Kalau `GET /api/players/me` menjawab 401, komponen ini pindah ke `/masuk?next=<halaman sekarang>`.

- [ ] **Step 1: Tulis tes yang gagal** di `gate.test.mts` (`redirect: "manual"`):
  - `/`, `/event/x?a=1`, `/jersey/x`, `/vote/x`, `/highlight/x`, `/profil` tanpa cookie → 307 ke `/masuk?next=` + alamat asal yang di-encode, termasuk query
  - `/masuk` tanpa cookie → 200; dengan cookie palsu → 200, bukan pengalihan
  - `/manage-jfc/dashboard` tanpa cookie admin → tetap ke `/manage-jfc`; cookie pemain tidak membuka halaman admin
- [ ] **Step 2:** Jalankan → gagal.
- [ ] **Step 3:** Perluas `matcher` di `proxy.ts` dengan `/`, `/event/:path*`, `/jersey/:path*`, `/vote/:path*`, `/highlight/:path*`, `/profil`.
- [ ] **Step 4:** Buat `/masuk` dengan dua tampilan, Masuk dan Daftar. Kalau username tidak ditemukan, tampilkan pesan dan tombol daftar dengan username itu sudah terisi. Di Daftar, ketersediaan dicek 400 ms setelah berhenti mengetik; jawaban yang terlambat dari ketikan lama diabaikan. Lahir memakai dua dropdown, bulan dan tahun. Setelah berhasil, `window.location.replace(safeNextPath(next))`. Kalau sesi masih berlaku, langsung ke tujuan.
- [ ] **Step 5:** Buat `/profil`: username (hanya dibaca), ubah nama panggilan dengan pengecekan yang sama, dan tombol keluar.
- [ ] **Step 6:** Pasang `<PlayerBar />` di lima halaman pemain. Di halaman event, ganti isian nama dengan "Daftar sebagai <nama panggilan>". Kalau ada pendaftaran bertanda `isMe`, ganti form dengan keterangan sudah terdaftar atau masuk daftar tunggu.
- [ ] **Step 7:** Jalankan semua tes, `tsc`, dan `eslint` → lolos.
- [ ] **Step 8: Periksa di browser** pada 375×812 dengan database tes: buka link event tanpa akun → daftar → kembali ke event itu → daftar event → muncul "sudah terdaftar" → ganti nama → nama di daftar peserta berubah → keluar → masuk lagi. Lalu hapus akunnya dan muat ulang → sampai di `/masuk` dan berhenti di sana.
- [ ] **Step 9:** Commit `Require player login on public pages`.

---

### Task 5: Admin → Pemain

**Files:**
- Create: `src/app/manage-jfc/dashboard/players/page.tsx`
- Modify: `src/app/manage-jfc/dashboard/layout.tsx` (menu `navPlayers`, ikon 👥, setelah Event), `src/lib/i18n/translations.ts`

**Interfaces:**
- Consumes: `GET /api/players`, `PATCH` dan `DELETE /api/players/[id]`, `ConfirmModal`, `formatStoredWib(value, "yyyy/MM/dd")`.

- [ ] **Step 1:** Buat tabel: nama panggilan, username, lahir (`YYYY/MM`), usia, tanggal daftar (`YYYY/MM/DD`), aksi. Pencarian mencocokkan username dan nama panggilan tanpa membedakan huruf besar/kecil.
- [ ] **Step 2:** Ubah nama panggilan langsung di baris; pesan kesalahan tampil di baris itu dan isiannya tetap ada. Hapus lewat `ConfirmModal`, dengan keterangan bahwa riwayat pendaftarannya tetap tersimpan.
- [ ] **Step 3: Periksa di browser** dengan database tes: cari, ubah ke nama yang sudah dipakai (ditolak), ubah ke nama baru, hapus.
- [ ] **Step 4:** `npx tsc --noEmit`, `npx eslint src tests --quiet` → lolos. Commit `Add admin player list`.

---

### Task 6: Naikkan ke live

- [ ] **Step 1:** Jalankan `npm test`, `npm run test:api`, `npx tsc --noEmit`, `npx eslint src tests --quiet`, dan `npx next build` → semua lolos.
- [ ] **Step 2:** Hapus skema tes: `DROP SCHEMA "joinfc_test" CASCADE`. Pastikan nama skemanya persis, dan jumlah event serta pendaftaran di `public` sama sebelum dan sesudahnya.
- [ ] **Step 3:** Buat SQL dengan `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`. Isinya hanya boleh `CREATE TABLE`, `ADD COLUMN`, `CREATE INDEX`, dan `ADD CONSTRAINT`. Kalau ada `DROP` atau `ALTER COLUMN`, berhenti dan tanyakan.
- [ ] **Step 4:** Jalankan SQL itu dengan `npx prisma db execute`, lalu pastikan diff berikutnya kosong.
- [ ] **Step 5:** Perbarui `docs/USER_GUIDE.md` dan `docs/TECHNICAL.md` untuk akun pemain, `npm test`, dan `npm run test:api`.
- [ ] **Step 6:** Commit, lalu push semua commit ke `main`. Minta pemilik memastikan status "Ready" di Vercel dan mencoba daftar satu akun.
