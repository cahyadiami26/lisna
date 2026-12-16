# Progress Pengerjaan

Catatan batch/step yang sudah selesai dan sedang berjalan.

---

## Batch 1 — Fondasi sistem ✅ (selesai)

- [x] Analisis referensi: SQL dump 4 database lama, screenshot form Android, 3 CSV (import pelanggan, export pelanggan, export kegiatan), logo
- [x] Merancang database tunggal `lisnatel_single` + penggabungan 4 subsistem (lihat `design.md`)
- [x] Membuat & memperbarui `design.md`, `progress.md`, `readme.md`
- [x] Konfigurasi `config/config.php` + `config/config.local.example.php` (override lokal)
- [x] Core: `app/Database.php` (mysqli + prepared statement), `app/Auth.php`, `app/Acl.php`, `app/Csrf.php`, `app/Audit.php`, `app/Instansi.php`, `app/View.php`, `app/helpers.php`, `app/Navigation.php`
- [x] Skema `sql/schema.sql` (tabel master) dan seed `sql/seed.sql` (roles, 4 instansi, 12 jenis kegiatan, opsi form, 4 akun demo)
- [x] `tools/install.php` — membuat database `lisnatel_single`, tabel master, seed, dan tabel per-instansi (`{prefix}_pelanggans`, `{prefix}_data_kegiatans`, `{prefix}_kegiatans`)
- [x] Halaman login dengan dropdown subsistem/instansi + validasi hak akses instansi (user_instansi)
- [x] Dashboard: statistik pelanggan/kegiatan per instansi & mode "Semua Instansi" (superadmin), tabel status modul
- [x] Layout responsif tema gelap, CSS & JS dasar, logo/favicon
- [x] Front controller `index.php` + `router.php` (built-in server) + `.htaccess`
- [x] Uji lokal: lint semua PHP, install DB (MySQL 5.7), login superadmin & admin, validasi akses instansi salah ditolak, dashboard semua instansi

### File utama batch 1
- `index.php`, `router.php`, `.htaccess`, `.gitignore`
- `config/config.php`, `config/config.local.example.php`
- `app/*.php`, `app/controllers/AuthController.php`, `app/controllers/DashboardController.php`
- `views/layout/*`, `views/auth/login.php`, `views/dashboard/index.php`, `views/errors/error.php`
- `assets/css/app.css`, `assets/js/app.js`, `assets/img/*`
- `sql/schema.sql`, `sql/seed.sql`, `tools/install.php`

### Akun demo (seed)
| Email | Password | Role | Instansi |
|---|---|---|---|
| superadmin@lisna.test | Superadmin@2026 | superadmin | semua instansi |
| admin@lisna.test | Admin@2026 | admin | Teluk Naga AMR |
| staff@lisna.test | Staff@2026 | staff | Teluk Naga AMR |
| petugas@lisna.test | Petugas@2026 | petugas | Teluk Naga AMR |

---

## Batch 2 — Data Pelanggan & Data Kegiatan ✅ (selesai)

- [x] Model `app/Pelanggan.php`: daftar + pencarian (ID pelanggan, nama, alamat, no meter, no modem, GSM) + paginasi 25/halaman, detail, cari berdasarkan ID Pelanggan (tombol Cek), validasi (ID wajib & unik per instansi, nama wajib), `cleanInput`, `create/update/delete` (soft delete via `deleted_at`), `snapshot()` untuk disalin ke kegiatan, `splitTarifDaya()`/`joinTarifDaya()`, audit log (`pelanggan.create/update/delete`)
- [x] Model `app/Options.php`: `jenisKegiatan()` dari master `jenis_kegiatan`, opsi dropdown per grup dari `form_options` (kondisi_box, kondisi_meter, kondisi_sr, shuntrip, pembatas, pemakaian, provider)
- [x] Model `app/Upload.php`: format direktori & file lama dipertahankan — `uploads/data_kegiatans/{YYYY} {M}/{id_pelanggan}/{YYYY-MM-DD HH.MM.SS}/{16-acak}.jpeg`; validasi `getimagesize` + JPEG/PNG, maks 5 MB, nama acak 16 karakter, `store/delete/absolutePath`; nilai DB path relatif tanpa `uploads/`
- [x] Model `app/Kegiatan.php`: `TEXT_FIELDS`/`NUMERIC_FIELDS`, aturan kondisional (Ganti/Pasang Modem → No/Merk/Tipe Modem Baru; Ganti/Pasang GSM → Provider & Nomor GSM Baru; Segel → Segel Lama & Baru), konversi angka format Indonesia (`0,85` → `0.85`), validasi koordinat GPS `lat,lng`, validasi panjang teks & file foto, `create/update/delete` (foto disimpan dulu, rollback file bila DB gagal; update hapus file lama yang diganti atau dicentang `hapus_foto`), `withPelanggan()`, `stats()`
- [x] Controller `app/controllers/PelangganController.php`: daftar/cari/paginasi, tambah/ubah/hapus, endpoint JSON `aksi=cek` (`?r=pelanggan&aksi=cek&id_pelanggan=...` atau `&q=...`), izin `pelanggan.view/create/update/delete`, CSRF di semua POST
- [x] Controller `app/controllers/KegiatanController.php`: daftar + filter (kata kunci, jenis, tanggal dari–sampai, petugas) + paginasi, form tambah/ubah (multipart), detail, hapus (soft), layani foto `aksi=foto&id=&kolom=` dengan cek instansi & izin `kegiatan.view` (foto instansi lain → 404), izin `kegiatan.view/create/update/delete`
- [x] View `views/pelanggan/index.php` (tabel + cari + paginasi + aksi sesuai role) dan `views/pelanggan/form.php` (kelompok Data Pelanggan, Modem & GSM, Box & Arsip)
- [x] View `views/kegiatan/form.php` — mengikuti screenshot Android: Data Pelanggan (ID Pelanggan + tombol **Cek**, panel read-only Nama/Alamat/Tarif-Daya/No Meter/No Modem/No GSM/Data Box/Kode Box/Nomor Map terisi otomatis via JS), Data Kegiatan (Pilih Jenis Kegiatan, Lokasi GPS + tombol Cek, No BA, Data Sesudah, blok kondisional modem/GSM/segel), Data Kondisi (dropdown dari master opsi), Tegangan R/S/T, Arus R/S/T, Stand KWH (WBP, LWBP1, LWBP2, Total, Kvarh), Error CT/KWH, Nomor Segel (Pintu Luar Atas/Bawah, Terminal KWH, Modem), Lainnya (Peruntukan, Telepon, Kesimpulan, Petugas), 10 slot foto dengan preview & centang hapus foto lama, tombol **Kirim / Reset Form**
- [x] View `views/kegiatan/index.php` (filter + tabel + jumlah foto per kegiatan) dan `views/kegiatan/view.php` (detail snapshot pelanggan + seluruh field + galeri foto)
- [x] JS `assets/js/app.js`: tombol Cek pelanggan (fetch JSON), Cek/validasi GPS (termasuk ambil `navigator.geolocation` jika kosong), tampil/sembunyi blok kondisional berdasarkan jenis kegiatan, preview foto sebelum upload, reset form, konfirmasi hapus
- [x] CSS `assets/css/app.css`: filter bar, tabel data, form-card/fieldset, grid read-only pelanggan, blok kondisional, grid upload foto, galeri foto, detail-list, tombol sticky Kirim/Reset
- [x] Routing `index.php`: tambah route `pelanggan` dan `kegiatan`; menu sidebar `Data Pelanggan` & `Data Kegiatan` aktif (`ready => true`); perbaikan `app/bootstrap.php` memuat `app/View.php` agar `render_error()` selalu tersedia (403 dari `Auth::requirePermission`)
- [x] Dashboard: tabel "Kegiatan per Jenis (Instansi Aktif)" + tautan ID pelanggan → detail kegiatan + status modul batch 2 = Selesai
- [x] Uji lokal (PHP 8.5 wasm + MySQL 5.7): lint semua PHP OK; login admin → daftar pelanggan kosong → tambah pelanggan → cari → JSON cek pelanggan (200/404); form kegiatan (10 slot foto, 12 jenis) → submit multipart dengan 2 foto → file tersimpan `uploads/data_kegiatans/2026 12/546401377028/2026-12-16 10.49.40/<acak>.jpeg` → detail menampilkan 2 foto → route foto 200 byte-identik; edit kegiatan (ganti jenis ke Ganti GSM, hapus foto_mcb, ganti foto_kwh) → file lama terhapus, file baru tersimpan; validasi 422 (koordinat, ID pelanggan tak ditemukan, field modem wajib, file bukan gambar); petugas: pelanggan create → 403, kegiatan form → 200; superadmin pindah instansi → data kegiatan/pelanggan instansi lain tidak terlihat (foto 404, detail 302); hapus kegiatan (soft) → tidak tampil; pelanggan ID duplikat → 422

### File utama batch 2
- `app/Options.php`, `app/Pelanggan.php`, `app/Upload.php`, `app/Kegiatan.php`
- `app/controllers/PelangganController.php`, `app/controllers/KegiatanController.php`
- `views/pelanggan/index.php`, `views/pelanggan/form.php`
- `views/kegiatan/form.php`, `views/kegiatan/index.php`, `views/kegiatan/view.php`
- Diperbarui: `index.php`, `app/Navigation.php`, `app/bootstrap.php`, `app/controllers/DashboardController.php`, `views/dashboard/index.php`, `assets/css/app.css`, `assets/js/app.js`

### Route baru (web)
| Route | Keterangan |
|---|---|
| `index.php?r=pelanggan` | daftar pelanggan + cari (`q`) + `page` |
| `index.php?r=pelanggan&aksi=create` / `aksi=edit&id=` | form tambah / ubah pelanggan (GET form, POST simpan) |
| `index.php?r=pelanggan&aksi=delete` | POST hapus (soft) |
| `index.php?r=pelanggan&aksi=cek&id_pelanggan=` (atau `q=`) | JSON pencarian pelanggan untuk tombol Cek / saran |
| `index.php?r=kegiatan` | daftar kegiatan + filter `q`, `jenis`, `dari`, `sampai`, `petugas`, `page` |
| `index.php?r=kegiatan&aksi=create` / `aksi=edit&id=` | form input / ubah kegiatan (multipart, 10 foto) |
| `index.php?r=kegiatan&aksi=view&id=` | detail kegiatan + galeri foto |
| `index.php?r=kegiatan&aksi=delete` | POST hapus (soft) |
| `index.php?r=kegiatan&aksi=foto&id=&kolom=` | layani file foto (login + izin `kegiatan.view`, cek instansi) |

### Catatan implementasi batch 2
- Foto **tidak** dihapus saat kegiatan di-soft-delete (arsip tetap aman); foto dihapus saat diganti/dicentang hapus pada form edit.
- Kolom `foto_kwh`..`foto_4` yang kosong disimpan `NULL` (bukan string `"null"` seperti data lama; data lama tetap terbaca dan ditampilkan).
- ID Pelanggan wajib sudah ada di `{prefix}_pelanggans` instansi aktif sebelum kegiatan bisa disimpan; snapshot pelanggan (nama, alamat, tarif/daya, no meter/modem/GSM, box, map) disalin ke baris kegiatan saat simpan.
- Nomor GSM baru divalidasi format `6–20` karakter angka/`+`/`-`/spasi.
- Angka pengukuran menerima koma desimal Indonesia (mis. `229,5` → `229.5`).

---
## Batch berikutnya (menunggu konfirmasi)

- [x] ~~**Batch 2**: CRUD pelanggan, form kegiatan lengkap + upload foto (format path lama), dashboard statistik lengkap~~ ✅
- [ ] **Batch 3**: Import CSV pelanggan (upsert), export pelanggan, export kegiatan range tanggal (+ log import)
- [ ] **Batch 4**: Manajemen user (per role), master instansi (superadmin), master jenis kegiatan/opsi form
- [ ] **Batch 5**: API v1 lengkap + token Bearer + dokumentasi API (docs/API.md)
- [ ] **Batch 6**: Migrasi data legacy dari dump SQL + uji end-to-end + dokumentasi final

---

## Catatan teknis

- Referensi struktur tabel: `data_kegiatans` (79 kolom di database live, 75 kolom di backup) dan `pelanggans` (22 kolom). Kolom baru `instansi_id` ditambahkan di setiap tabel per-instansi; kolom `kegiatans` lama dipertahankan sebagai master kategori per-instansi.
- Format path foto dipertahankan: `data_kegiatans/{YYYY} {M}/{id_pelanggan}/{YYYY-MM-DD HH.MM.SS}/{random16}.jpeg` (disimpan tanpa prefix `uploads/`, sama seperti dump lama).
- Tabel laporan memakai nama lama sebagai prefix per instansi: `lisnatel_laporan`, `lisnatel_laporan_cikupa`, `lisnatel_laporan_cikupaassesent`, `lisnatel_laporan_bantenutara`, dengan akhiran `_pelanggans` / `_data_kegiatans` / `_kegiatans`.
- Database default: `lisnatel_single` (dapat diubah lewat `config/config.local.php` atau env `DB_NAME`/`DB_USER`/`DB_PASS`/`DB_PORT`).
- Kompatibilitas: PHP ≥ 7.4 (diuji pada PHP 8.3–8.5), MySQL ≥ 5.7 / MariaDB ≥ 10.3.
