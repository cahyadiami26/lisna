# AMR dan Assessment Lisna

Aplikasi web **PHP native (tanpa framework)** + **MySQL/MariaDB** untuk pencatatan dan pengelolaan kegiatan lapangan kWh meter / kelistrikan rumah tangga (AMR & Assessment), dengan **satu database tunggal** untuk semua instansi/subsistem dan rencana **API endpoint** untuk aplikasi Android.

Aplikasi ini menggantikan 4 aplikasi/database terpisah:

| Subsistem lama | Database lama | Kode instansi baru | Prefix tabel di database tunggal |
|---|---|---|---|
| Teluk Naga AMR | `lisnateluknaga_amr` → `lisnatel_laporan` | `teluknaga_amr` | `lisnatel_laporan` |
| Cikupa AMR | `lisnacikupa_amr` → `lisnatel_laporan_cikupa` | `cikupa_amr` | `lisnatel_laporan_cikupa` |
| Cikupa Assessment | `lisnacikupa_assesment` → `lisnatel_laporan_cikupaassesent` | `cikupa_assessment` | `lisnatel_laporan_cikupaassesent` |
| Banten Utara AMR | `lisnabanterutara_amr` → `lisnatel_laporan_bantenutara` | `banter_amr` | `lisnatel_laporan_bantenutara` |

Semua data berada di satu database **`lisnatel_single`**; superadmin dapat menambah instansi/subsistem baru tanpa membuat database terpisah.

---

## 1. Status pengerjaan (per batch)

| Batch | Fokus | Status |
|---|---|---|
| 1 | Fondasi: database tunggal, core, installer, login (dropdown subsistem), dashboard awal, dokumen | ✅ Selesai |
| 2 | Modul pelanggan (CRUD + cari) & modul kegiatan (form lengkap + upload foto) | ⏳ Menunggu konfirmasi |
| 3 | Spreadsheet: import pelanggan CSV, export pelanggan, export kegiatan range tanggal | ⏳ Rencana |
| 4 | Manajemen user & instansi (superadmin), master jenis kegiatan & opsi form | ⏳ Rencana |
| 5 | API endpoint v1 untuk aplikasi Android + token | ⏳ Rencana |
| 6 | Migrasi data lama dari dump SQL, uji end-to-end, dokumentasi final | ⏳ Rencana |

Detail rencana: [`design.md`](design.md). Catatan pengerjaan: [`progress.md`](progress.md).

---

## 2. Persyaratan server

- PHP **≥ 7.4** (disarankan 8.1+) dengan ekstensi `mysqli`, `mbstring`, `fileinfo`, `gd`/`exif` (untuk foto)
- MySQL **≥ 5.7** atau MariaDB **≥ 10.3**
- Web server Apache (`.htaccess` disertakan) / Nginx / PHP built-in server untuk pengembangan
- Ruang tulis untuk folder `uploads/`

---

## 3. Instalasi

1. **Unggah/salin** seluruh file proyek ke direktori web (mis. `public_html/lisna`).
2. **Konfigurasi database** — salin `config/config.local.example.php` menjadi `config/config.local.php`, lalu isi kredensial:
   ```php
   return [
       'db' => [
           'host' => '127.0.0.1',
           'port' => 3306,
           'name' => 'lisnatel_single',
           'user' => 'db_user',
           'pass' => 'db_password',
       ],
   ];
   ```
   (Bisa juga lewat environment variable `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`.)
3. **Jalankan installer** (pilih salah satu):
   - CLI: `php tools/install.php`
   - Browser: buka `https://domain-anda/lisna/tools/install.php`
   - Installer membuat database `lisnatel_single`, tabel master, seed awal (roles, 4 instansi, jenis kegiatan, opsi form, akun demo), serta tabel per-instansi (`{prefix}_pelanggans`, `{prefix}_data_kegiatans`, `{prefix}_kegiatans`).
   - Opsi: `php tools/install.php --fresh` (hapus & buat ulang database — **menghapus data**), `--seed=0` (tanpa seed).
4. **Hapus/amankan** `tools/install.php` setelah selesai (`.htaccess` membatasi; `router.php` hanya mengizinkan `install.php`).
5. **Login** di halaman utama memakai akun demo lalu **ganti password**:

| Email | Password | Role | Akses |
|---|---|---|---|
| `superadmin@lisna.test` | `Superadmin@2026` | superadmin | semua instansi |
| `admin@lisna.test` | `Admin@2026` | admin | Teluk Naga AMR |
| `staff@lisna.test` | `Staff@2026` | staff | Teluk Naga AMR |
| `petugas@lisna.test` | `Petugas@2026` | petugas | Teluk Naga AMR |

### Menjalankan lokal (pengembangan)

```bash
# terminal 1 — PHP built-in server dengan router
php -S 0.0.0.0:8080 router.php

# jalankan installer terlebih dahulu (butuh MySQL/MariaDB aktif)
php tools/install.php

# buka http://localhost:8080/index.php?r=login
```

Dengan environment variable (mis. database lokal di port lain):

```bash
DB_HOST=127.0.0.1 DB_PORT=3306 DB_USER=root DB_PASS= DB_NAME=lisnatel_single php tools/install.php
```

---

## 4. Alur login & subsistem

1. Pengguna membuka halaman login → memilih **Subsistem / Instansi** dari dropdown (daftar `instansi` aktif yang dibuat superadmin).
2. Mengisi email + password → sistem memverifikasi password dan **hak akses instansi** (tabel `user_instansi`; superadmin bebas semua instansi).
3. Setelah masuk, seluruh data yang tampil dibatasi pada instansi aktif. Bila pengguna punya akses lebih dari satu instansi, tersedia dropdown **ganti subsistem aktif** di topbar.
4. Superadmin dapat melihat dashboard mode **Semua Instansi** untuk ringkasan lintas instansi.

---

## 5. Role & hak akses

| Fitur | superadmin | admin | staff | petugas |
|---|---|---|---|---|
| Akses semua instansi | ✅ | ❌ (instansi sendiri) | ❌ | ❌ |
| Master instansi / subsistem | ✅ | ❌ | ❌ | ❌ |
| Master jenis kegiatan & opsi form | ✅ | ❌ | ❌ | ❌ |
| Manajemen pengguna | semua user & role | staff + petugas instansi sendiri | tambah petugas | ❌ |
| Pelanggan: lihat | semua | instansi sendiri | instansi sendiri | instansi sendiri |
| Pelanggan: tambah/edit/hapus | ✅ | ✅ | tambah/edit | ❌ |
| Pelanggan: import CSV | ✅ | ✅ | ✅ | ❌ |
| Kegiatan: tambah/edit | ✅ | ✅ | ✅ | ✅ |
| Kegiatan: hapus | ✅ | ✅ | ✅ | ❌ |
| Kegiatan: export range tanggal | ✅ | ✅ | ✅ | ✅ |
| API token | ✅ | instansi sendiri | instansi sendiri | instansi sendiri |

Matriks izin teknis ada di `app/Acl.php` (konstanta `MATRIX`).

---

## 6. Struktur data (ringkas)

**Tabel master** (satu database `lisnatel_single`):
`roles`, `instansi`, `users`, `user_instansi`, `jenis_kegiatan`, `form_options`, `api_tokens`, `activity_logs`, `import_logs`.

**Tabel per instansi** (prefix = `instansi.prefix_tabel`, dibuat otomatis):
- `{prefix}_pelanggans` — data pelanggan (kolom sama dengan tabel `pelanggans` lama + `instansi_id`)
- `{prefix}_data_kegiatans` — data kegiatan lapangan (79 kolom sama dengan `data_kegiatans` lama + `instansi_id`)
- `{prefix}_kegiatans` — master kategori kegiatan per instansi (kompatibilitas tabel `kegiatans` lama)

Skema lengkap: [`sql/schema.sql`](sql/schema.sql) dan penjelasan di [`design.md`](design.md) bagian 3.

---

## 7. Format file upload (kompatibel data lama)

Foto kegiatan disimpan dengan pola path dan nama file yang sama seperti aplikasi lama:

```
uploads/data_kegiatans/{YYYY} {M}/{id_pelanggan}/{YYYY-MM-DD HH.MM.SS}/{16-karakter-acak}.jpeg
contoh: uploads/data_kegiatans/2026 9/546100032853/2026-09-17 07.53.26/LovAqIJanizBXXBURAq9.jpeg
```

Nilai yang disimpan di kolom `foto_*` adalah path relatif tanpa `uploads/` (mis. `data_kegiatans/2026 9/.../xxx.jpeg`), persis seperti dump lama.

Kolom foto & label form (mengikuti screenshot aplikasi Android):

| Kolom DB | Label form |
|---|---|
| `foto_kwh` | Foto KWH |
| `foto_mcb` | Foto MCB |
| `foto_box_app` | Foto Box |
| `foto_modem` | Foto Modem |
| `foto_ba` | Foto BA |
| `foto_bangunan` | Foto Bangunan |
| `foto_1` | Foto Modem Sesudah |
| `foto_2` | Foto Error KWH |
| `foto_3` | Foto Error CT |
| `foto_4` | Foto Faser |

---

## 8. Spreadsheet (CSV) — rencana Batch 3

Format mengikuti file contoh dari pengguna (delimiter `;`, UTF-8):

- **Import pelanggan terbaru** — header: `BERKAS;NOMOR BOX;NOMOR URUT;ID PELANGGAN;NAME;ADDRESS;TARIF;DAYA;NO METER;MERK METER;TYPE METER;NO COMM DEVICE;MERK COMM DEVICE;TYPE COMM DEVICE;NO SIM;PROVIDER;KODE BOX;NOMOR MAP`
- **Export semua pelanggan** — header: `No;ID Pel;Nama Pelanggan;Alamat;Tarif;Daya;Nomor Meter;Merk Meter;Tipe Meter;Nomor Modem;Merk Modem;Tipe Modem;Provider GSM;Nomor GSM;Berkas;Nomor Box;Nomor Urut;Kode Box;Nomor Map`
- **Export kegiatan range tanggal** — 64 kolom: `No;No BA;Jenis Kegiatan;ID Pel;Tarif;Daya;Nama Pelanggan;Alamat;...;Kesimpulan;Tanggal;Petugas`

Detail kolom & aturan upsert ada di `design.md` bagian 6.

---

## 9. API untuk aplikasi Android (rencana Batch 5)

Base URL `/api/v1`, format JSON, autentikasi Bearer token (login → token), respons seragam `{"success":bool,"message":string,"data":...}`. Rencana endpoint: `instansi`, `login`, `logout`, `me`, `pelanggan` (list/detail/create/update/delete), `kegiatan` (list/detail/create/update/delete), `upload_foto`, `dashboard`, `export_*`, `import_pelanggan`. Dokumentasi lengkap akan di `docs/API.md`.

---

## 10. Keamanan

- Password bcrypt (`password_hash` / `password_verify`), session cookie `HttpOnly` + `SameSite=Lax`, regenerasi ID saat login.
- CSRF token pada semua form POST web.
- Semua query memakai **prepared statement** (mysqli), tidak ada konkatenasi input user ke SQL.
- Otorisasi per record: setiap akses data dicek terhadap instansi yang boleh diakses user (anti-IDOR).
- Upload: whitelist ekstensi (jpg/jpeg/png), validasi `getimagesize`, batas ukuran 5 MB, nama file acak 16 karakter.
- Folder internal (`app/`, `config/`, `sql/`, `views/`, `docs/`, `tools/`) diblokir dari akses HTTP lewat `.htaccess` & `router.php`.
- API token disimpan sebagai hash SHA-256, dapat dicabut & kedaluwarsa.

---

## 11. Dokumentasi

| File | Isi |
|---|---|
| [`design.md`](design.md) | Rancangan sistem: arsitektur, skema database tunggal, mapping form Android, RBAC, format CSV, rencana API, keamanan, rencana batch |
| [`progress.md`](progress.md) | Catatan batch/step yang sudah dikerjakan |
| [`readme.md`](readme.md) | Dokumentasi sistem: instalasi, alur login, role, struktur data, upload, keamanan |
| `docs/API.md` | Dokumentasi API endpoint (menyusul Batch 5) |
| `docs/SISTEM.md` | Daftar modul, fungsi, alur proses, hubungan antar-modul (menyusul) |

---

## 12. Lisensi & kepemilikan

Aplikasi internal **Lisna Group** — "AMR dan Assessment Lisna". Logo utama: `assets/img/logo.png`.
