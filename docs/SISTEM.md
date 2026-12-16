# Dokumentasi Sistem — AMR dan Assessment Lisna

Dokumen ini menjelaskan **daftar modul, fungsi, alur proses, dan hubungan antar-modul**.
Diperbarui setiap batch. Status: **Batch 2** (fondasi + Data Pelanggan + Data Kegiatan + upload foto).

---

## 1. Daftar modul & status

| # | Modul | Controller / file | Fungsi | Status |
|---|---|---|---|---|
| 1 | Autentikasi | `AuthController`, `Auth`, `Csrf` | Login dengan pilihan subsistem/instansi, logout, ganti subsistem aktif, session aman | ✅ Batch 1 |
| 2 | Manajemen pengguna | `Auth` (method user), `Acl` | CRUD user sesuai role (superadmin: semua; admin: staff/petugas; staff: petugas), set instansi | 🚧 Batch 4 (logika inti sudah ada di `Auth`) |
| 3 | Master instansi/subsistem | `Instansi` | CRUD instansi, prefix tabel, pembuatan tabel per-instansi otomatis | 🚧 Batch 4 (logika inti sudah ada di `Instansi`) |
| 4 | Master form | `jenis_kegiatan`, `form_options`, `Options` | Dropdown jenis kegiatan + opsi kondisi box/meter/SR/shuntrip/pembatas/pemakaian (data sudah dipakai form kegiatan; CRUD-nya Batch 4) | 🚧 CRUD Batch 4 |
| 5 | Data pelanggan | `Pelanggan`, `PelangganController`, `views/pelanggan/*` | CRUD + pencarian + paginasi + snapshot pelanggan per instansi | ✅ Batch 2 |
| 6 | Data kegiatan | `Kegiatan`, `KegiatanController`, `views/kegiatan/*` | Form input lengkap sesuai aplikasi Android (10 foto, validasi kondisional, filter, detail) | ✅ Batch 2 |
| 7 | Upload foto | `Upload` | Simpan/hapus/layani foto dengan format path & nama file lama | ✅ Batch 2 |
| 8 | Import/Export CSV | (Batch 3) | Import pelanggan terbaru, export pelanggan, export kegiatan range tanggal | ⏳ Batch 3 |
| 9 | Dashboard | `DashboardController` | Ringkasan statistik pelanggan/kegiatan per instansi, lintas instansi (superadmin), dan per jenis kegiatan | ✅ Batch 1–2 |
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

### 2.3a Data pelanggan (✅ berjalan)

```
Staff/Admin → Data Pelanggan → [Tambah Pelanggan] / [Ubah]
    │  form: ID Pelanggan, Nama, Alamat, Tarif/Daya, No Meter,
    │        Merk/Tipe Meter, No/Merk/Tipe Modem, No GSM + Provider,
    │        Data Box (berkas), Kode Box, Nomor Box, Nomor Urut, Nomor Map
    ▼
Pelanggan::validate() → ID Pelanggan wajib & unik per instansi, Nama wajib
    ├─ gagal → 422 + error per field
    └─ valid → create/update (+ audit) → daftar pelanggan
Daftar: pencarian q (ID, nama, alamat, no meter, no modem, GSM), paginasi 25/hal
Hapus: soft delete (hanya superadmin/admin); pelanggan terhapus tidak bisa dipilih di form kegiatan
Snapshot: saat kegiatan disimpan, data pelanggan disalin ke baris kegiatan
          (nama, alamat, tarif_daya, nomor_meter, merk/type_meter, gsm, provider,
           nomor_modem, merk/type_modem, data_box←berkas, nomor_box, nomor_urut,
           kode_box, nomor_map) → riwayat tetap utuh walau pelanggan berubah
```

### 2.4 Input data kegiatan (✅ berjalan, mengikuti UI Android)

```
Petugas/Staff/Admin buka form (index.php?r=kegiatan&aksi=create)
    │
    ▼
Isi ID Pelanggan → tombol [Cek]
    │  fetch GET index.php?r=pelanggan&aksi=cek&id_pelanggan=...
    ▼
Sistem cari di {prefix}_pelanggans (instansi aktif)
    ├─ ketemu → JSON data pelanggan → JS isi otomatis:
    │            Nama, Alamat, Tarif/Daya, No Meter, No Modem, No GSM,
    │            Data Box, Kode Box, Nomor Map (panel read-only)
    └─ tidak    → pesan "Pelanggan ... tidak ditemukan"
    │
    ▼
Pilih Jenis Kegiatan (dropdown master jenis_kegiatan)
    │  JS menandai blok kondisional yang relevan
    ├─ Ganti/Pasang Modem → wajib No Modem Baru, Merk, Tipe
    ├─ Ganti/Pasang GSM   → wajib Provider GSM Baru + Nomor GSM Baru (6-20 angka)
    └─ Segel              → wajib Segel Lama & Segel Baru
    │
    ▼
Isi Data Kondisi (dropdown dari form_options), Tegangan/Arus R/S/T,
Stand KWH (WBP/LWBP1/LWBP2/Total/Kvarh), Error CT/KWH, Nomor Segel,
Lainnya (Peruntukan, Telepon, Kesimpulan, Petugas), upload 10 foto (preview)
    │
    ▼
POST multipart → Csrf::requireValid() → Auth::requirePermission('kegiatan.create')
    │
    ▼
Kegiatan::validate()
    ├─ ID Pelanggan wajib ada di {prefix}_pelanggans instansi aktif
    ├─ jenis kegiatan wajib
    ├─ field kondisional wajib sesuai jenis
    ├─ angka (koma Indonesia diterima: 229,5 → 229.5)
    ├─ koordinat "lat,lng" valid (lat -90..90, lng -180..180)
    ├─ panjang teks ≤ 255
    └─ file foto: JPEG/PNG valid (getimagesize), ≤ 5 MB
    │  gagal → 422, form tampil lagi dengan pesan per field (nilai terisi ulang)
    ▼ valid
Kegiatan::create()
    ├─ Upload::store() per foto:
    │    uploads/data_kegiatans/{YYYY} {M}/{id_pelanggan}/{YYYY-MM-DD HH.MM.SS}/{acak16}.jpeg
    │    (format direktori & nama sama dengan aplikasi lama)
    ├─ INSERT {prefix}_data_kegiatans (kolom form + snapshot pelanggan + user_id + petugas)
    └─ gagal DB → file yang sudah tersimpan dihapus (rollback)
    │
    ▼
Redirect detail kegiatan (aksi=view&id=...) + audit 'kegiatan.create'

Edit (aksi=edit&id=):
    ├─ unggah foto baru → file lama dihapus setelah DB sukses
    ├─ centang "Hapus foto lama" → kolom di-NULL-kan & file dihapus
    └─ ganti ID pelanggan → snapshot pelanggan diperbarui

Hapus (aksi=delete): soft delete (deleted_at) → foto tetap tersimpan sebagai arsip
Foto (aksi=foto&id=&kolom=): cek login + izin kegiatan.view + instansi → stream file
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
- **form_options**: mengisi dropdown kondisi_box, kondisi_meter, kondisi_sr, shuntrip, pembatas, pemakaian, provider (dibaca lewat `Options`).
- **Upload / foto**: file disimpan di `uploads/` dengan path lama; kolom `foto_*` menyimpan path relatif; foto dilayani lewat route berizin (`kegiatan&aksi=foto`).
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
| Navigasi | `app/Navigation.php` | Menu sidebar + flag `ready` per modul (pelanggan & kegiatan sudah `ready`) |
| Opsi form | `app/Options.php` | `jenisKegiatan()`, `byGroup()`, `allGroups()`, `values()` — sumber dropdown form kegiatan |
| Pelanggan | `app/Pelanggan.php` | `paginate()`, `find()`, `findByPelangganId()`, `validate()`, `create/update/delete`, `snapshot()`, `splitTarifDaya()` |
| Kegiatan | `app/Kegiatan.php` | `validate()`, `toFloat()`, `conditionalRules()`, `create/update/delete`, `withPelanggan()`, `stats()` |
| Upload foto | `app/Upload.php` | `FOTO_FIELDS` (10 kolom), `relativeDir()`, `randomName()`, `validateUploadedFile()`, `store()`, `delete()`, `absolutePath()` |
| Router web | `index.php` | Switch `$_GET['r']` → controller (`login`, `logout`, `switch-instansi`, `dashboard`, `pelanggan`, `kegiatan`) |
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
