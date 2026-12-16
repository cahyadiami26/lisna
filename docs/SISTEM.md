# Dokumentasi Sistem — AMR dan Assessment Lisna

Dokumen ini menjelaskan **daftar modul, fungsi, alur proses, dan hubungan antar-modul**.
Diperbarui setiap batch. Status: **Batch 1** (fondasi).

---

## 1. Daftar modul & status

| # | Modul | Controller / file | Fungsi | Status |
|---|---|---|---|---|
| 1 | Autentikasi | `AuthController`, `Auth`, `Csrf` | Login dengan pilihan subsistem/instansi, logout, ganti subsistem aktif, session aman | ✅ Batch 1 |
| 2 | Manajemen pengguna | `Auth` (method user), `Acl` | CRUD user sesuai role (superadmin: semua; admin: staff/petugas; staff: petugas), set instansi | 🚧 Batch 4 (logika inti sudah ada di `Auth`) |
| 3 | Master instansi/subsistem | `Instansi` | CRUD instansi, prefix tabel, pembuatan tabel per-instansi otomatis | 🚧 Batch 4 (logika inti sudah ada di `Instansi`) |
| 4 | Master form | `jenis_kegiatan`, `form_options` | Dropdown jenis kegiatan + opsi kondisi box/meter/SR/shuntrip/pembatas/pemakaian | 🚧 Batch 4 |
| 5 | Data pelanggan | (Batch 2) | CRUD + pencarian pelanggan per instansi | ⏳ Batch 2 |
| 6 | Data kegiatan | (Batch 2) | Form input lengkap sesuai aplikasi Android + upload foto | ⏳ Batch 2 |
| 7 | Upload foto | (Batch 2) | Simpan foto dengan format path & nama file lama | ⏳ Batch 2 |
| 8 | Import/Export CSV | (Batch 3) | Import pelanggan terbaru, export pelanggan, export kegiatan range tanggal | ⏳ Batch 3 |
| 9 | Dashboard | `DashboardController` | Ringkasan statistik pelanggan/kegiatan per instansi & lintas instansi | ✅ Batch 1 |
| 10 | API v1 | (Batch 5) | Endpoint JSON + token Bearer untuk Android | ⏳ Batch 5 |
| 11 | Audit log | `Audit` | Catat aksi pengguna (login, CRUD, import) | ✅ Batch 1 (tabel & helper) |
| 12 | Migrasi data lama | `tools/migrate_legacy.php` | Impor dump 4 database lama ke database tunggal | ⏳ Batch 6 |

---

## 2. Alur proses utama

### 2.1 Login & pemilihan subsistem

```
[Buka aplikasi]
      │
      ▼
[Sudah login?] --tidak--> [Halaman login]
                              │ pilih Subsistem/Instansi (dropdown dari tabel instansi aktif)
                              │ isi email + password
                              ▼
                    Auth::attempt(email, password, instansi_id)
                              │
              ┌───────────────┼─────────────────────────┐
              ▼               ▼                         ▼
     password valid?   user punya akses?        instansi aktif?
              │               │                         │
             YA ──────────────┴─────────── YA ──────────┘
              │
              ▼
     Session dibuat (instansi_id aktif), audit log 'auth.login'
              │
              ▼
     [Dashboard dibatasi instansi aktif]
```

### 2.2 Ganti subsistem (multi-instansi)

- Dropdown topbar → POST `index.php?r=switch-instansi` + CSRF → `Auth::setInstansi()` (cek `Instansi::allowedFor`) → flash + kembali ke halaman asal.
- Superadmin melihat semua instansi; user lain hanya yang terdaftar di `user_instansi`.

### 2.3 Menambah instansi baru (rencana Batch 4, logika inti sudah ada)

```
Superadmin → form Instansi (kode, nama, jenis AMR/ASSESSMENT, prefix_tabel)
    │
    ▼
Instansi::validate() → cek format kode/prefix, keunikan
    │
    ▼
Instansi::create()
    ├─ INSERT instansi
    └─ createTables(prefix):
         ├─ {prefix}_pelanggans
         ├─ {prefix}_data_kegiatans
         └─ {prefix}_kegiatans
    │
    ▼
Instansi baru muncul di dropdown login & switcher; tidak perlu database baru.
```

### 2.4 Input data kegiatan (rencana Batch 2, mengikuti UI Android)

```
Petugas buka form → isi ID Pelanggan → tombol [Cek]
    │
    ▼
Sistem cari di {prefix}_pelanggans (instansi aktif)
    ├─ ketemu → isi otomatis: Nama, Alamat, Tarif/Daya, No Meter, No Modem, No GSM,
    │            Data Box, Kode Box, Nomor Map
    └─ tidak    → tampilkan pesan "Pelanggan tidak ditemukan"
    │
    ▼
Pilih Jenis Kegiatan (dropdown) → field kondisional (Ganti Modem / Ganti GSM / Segel)
    │
    ▼
Isi kondisi (dropdown), pengukuran (angka), segel, lainnya, upload foto (10 slot)
    │
    ▼
Submit → validasi server → simpan {prefix}_data_kegiatans (snapshot pelanggan + field form)
    │
    ▼
Foto disimpan ke uploads/data_kegiatans/{YYYY} {M}/{id_pelanggan}/{tanggal jam}/{random16}.jpeg
    │
    ▼
Path relatif disimpan di kolom foto_* → tampil di laporan/detail
```

### 2.5 Import pelanggan dari CSV (rencana Batch 3)

```
Staff/Admin → pilih instansi aktif → upload CSV (delimiter ; atau ,)
    │
    ▼
Parse header (case-insensitive, mapping kolom seperti file contoh)
    │
    ▼
Per baris: ID PELANGGAN kosong → skip
           ada → UPSERT per (instansi_id, id_pelanggan)
    │
    ▼
Catat ke import_logs (total, inserted, updated, skipped) → tampil ringkasan
```

### 2.6 Export (rencana Batch 3)

- **Export pelanggan**: seluruh pelanggan instansi aktif (atau semua instansi untuk superadmin) dengan 19 kolom sesuai file contoh.
- **Export kegiatan range tanggal**: filter `created_at` antara tanggal dari–sampai (00:00:00–23:59:59), 64 kolom sesuai file contoh.

---

## 3. Hubungan antar-modul

```
                         ┌──────────────────────┐
                         │   instansi (master)  │
                         │  id, kode, prefix    │
                         └──────────┬───────────┘
              ┌─────────────────────┼──────────────────────────┐
              ▼                     ▼                          ▼
    {prefix}_pelanggans   {prefix}_data_kegiatans   {prefix}_kegiatans
        (pelanggan)            (kegiatan)            (kategori)
              │                     │
              │ pelanggan_id (FK logis)                   kegiatan_id (logis)
              └──────────◄──────────┘                          │
                                                            ▼
                                                   jenis_kegiatan (master)
                         ┌──────────────────────┐
                         │  users  ──► roles    │
                         │    │                 │
                         │ user_instansi ◄──────┤ (hak akses instansi)
                         └────┼─────────────────┘
                              │ user_id (pelaku input)
                              ▼
                    {prefix}_data_kegiatans.user_id
                              │
                              ▼
                    activity_logs / api_tokens / import_logs
```

Relasi kunci:
- **instansi ↔ semua tabel data**: filter `instansi_id` di setiap tabel per-instansi; prefix tabel ditentukan `instansi.prefix_tabel`.
- **pelanggans ↔ data_kegiatans**: `data_kegiatans.pelanggan_id` = `pelanggans.id` (logis, tanpa FK fisik agar kompatibel dump lama) + snapshot kolom pelanggan disalin ke kegiatan saat input.
- **data_kegiatans.kegiatan_id ↔ jenis_kegiatan.id**: dropdown "Pilih Jenis Kegiatan"; nama disimpan juga di `kegiatan_jenis`.
- **users ↔ instansi**: via `user_instansi` (N:M); superadmin implisit semua instansi.
- **form_options**: mengisi dropdown kondisi_box, kondisi_meter, kondisi_sr, shuntrip, pembatas, pemakaian, provider.
- **api_tokens → users**: token Bearer Android; `instansi_id` pada token membatasi scope API.

---

## 4. Komponen teknis per modul

| Komponen | File | Catatan |
|---|---|---|
| Bootstrap & autoload | `app/bootstrap.php` | Memuat config, timezone, autoload kelas `app/` & `app/controllers/` |
| Helper | `app/helpers.php` | `config()`, `e()`, `url()`, `asset()`, `upload_url()`, `flash()`, `old()`, `json_input()` |
| Database | `app/Database.php` | Singleton mysqli, prepared statement, transaksi, `tableExists()` |
| Auth | `app/Auth.php` | Session, attempt/login/logout, requireLogin/requirePermission, user CRUD |
| ACL | `app/Acl.php` | Matriks izin & assignable roles |
| CSRF | `app/Csrf.php` | Token per session, `requireValid()` |
| Instansi | `app/Instansi.php` | Master instansi, `forUser()`, `allowedFor()`, `createTables()` |
| Audit | `app/Audit.php` | Insert activity_logs (tidak menggagalkan operasi utama) |
| View | `app/View.php` | `View::render()`, partial, `render_error()` |
| Navigasi | `app/Navigation.php` | Menu sidebar + flag `ready` per modul |
| Router web | `index.php` | Switch `$_GET['r']` → controller |
| Router dev | `router.php` | Untuk `php -S`; blokir folder internal, layani aset & API |
| Proteksi Apache | `.htaccess` | RedirectMatch 404 folder internal, header keamanan, URL ramah |

---

## 5. Aturan keamanan yang diterapkan di setiap modul

1. **Autentikasi**: semua route web (kecuali login) memanggil `Auth::requireLogin()`; API memakai `Authorization: Bearer`.
2. **Otorisasi role**: `Auth::requirePermission('...')` / `Acl::can()`.
3. **Otorisasi instansi**: setiap query data memfilter instansi yang boleh diakses user (`Instansi::forUser` / `allowedFor`), dan record dicek kepemilikannya sebelum update/delete.
4. **CSRF**: setiap POST form web wajib `Csrf::requireValid()`.
5. **SQL**: prepared statement di semua tempat.
6. **Output**: semua echo data user melalui `e()`.
7. **Upload**: validasi ekstensi + isi gambar + ukuran; nama file acak.
8. **Audit**: aksi penting dicatat di `activity_logs`.
