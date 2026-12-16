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

## Batch berikutnya (menunggu konfirmasi)

- [ ] **Batch 2**: CRUD pelanggan, form kegiatan lengkap + upload foto (format path lama), dashboard statistik lengkap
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
