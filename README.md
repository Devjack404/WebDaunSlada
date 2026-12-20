# Daun Slada Home Kitchen · Web statis

Landing page satu halaman untuk warung Bu Yuni (Daun Slada), dibuat dengan **Astro** (HTML statis), **GSAP + ScrollTrigger + SplitText** untuk animasi, dan **Lenis** untuk scroll halus di desktop. Gaya ditulis dengan CSS biasa dan variabel CSS, tanpa Tailwind.

Acuan desain: `landing-page-desktop-1440-v7` (bentuk "daun") dan `landing-page-mobile-390-v2` (footer ringkas).

## Perintah

Butuh Node.js 18.20+ atau 20+ (sudah dicoba di Node 22).

```bash
npm install        # pasang dependensi
npm run dev        # server pengembangan di http://localhost:4321
npm run build      # hasil statis ke folder dist/
npm run preview    # cek hasil build secara lokal
```

Folder `dist/` bisa diunggah ke hosting statis mana pun (Vercel, Netlify, Cloudflare Pages, GitHub Pages).

## Struktur

```
src/
  data/site.ts          Nomor WA, alamat, jam buka, Instagram, link Maps. Ubah info usaha di sini.
  layouts/Layout.astro  <head>, font, SEO, JSON-LD Restaurant, pengaman animasi
  pages/index.astro     Semua section halaman
  components/
    Icon.astro          Ikon SVG yang warnanya mengikuti teks
    Torn.astro          Tepi kertas sobek di awal section
  styles/global.css     Token desain + gaya semua section
  scripts/motion.ts     Menu HP, header, progres geser kategori, dan semua animasi GSAP
  assets/img, icons     Foto, cutout, bahan, ikon, logo (masih dummy)
```

## Sistem desain

- **Warna**: forest `#1F4D2B`, leaf `#2C7638`, sage `#5FA052`, lime `#B9D86A`, embun `#E6F0D6`, cream `#F6F0E1`, amber `#F2B33D`, tinta `#1D2A1F`.
- **Tipografi**: Bebas Neue untuk judul besar, Clarity City untuk teks. Skala teks 13/14/16/18/20, judul 32/40/56/64/88.
- **Bentuk daun**: sudut kiri-atas dan kanan-bawah membulat besar, dua sudut lain kecil (`--leaf-lg`, `--leaf-md`, `--leaf-sm`).
- **Breakpoint**: HP (dasar, acuan 390), tablet `768px`, desktop `1024px`, kategori 5 kolom mulai `1200px`, lebar konten maksimal 1256px (acuan 1440).

## Animasi

- Hero: panel hijau tersapu masuk, judul muncul per huruf (SplitText), piring berputar masuk, bahan (cabai, selada, bawang) muncul lalu melayang, parallax mengikuti mouse di desktop.
- Kategori: kartu "dibagikan" seperti kartu remi di desktop, meluncur dari kanan di HP. Di HP/tablet kartu bisa digeser dengan bar progres.
- Judul section naik dari balik garis, menu andalan terbuka dengan clip-path, foto nongkrong parallax, polaroid meloncat, tag tentang jatuh memantul, foto galeri dijatuhkan ke meja, pin peta memantul.
- **prefers-reduced-motion**: semua animasi GSAP dan Lenis dimatikan, isi langsung tampil.
- **HP**: tanpa Lenis, tanpa parallax mouse dan konfeti, amplitudo melayang lebih kecil.
- Pengaman: kalau skrip animasi gagal dimuat dalam 3 detik, isi hero tetap ditampilkan.
- **Pemuatan bertahap**: saat halaman dibuka hanya GSAP inti + SplitText (untuk intro hero) yang dijalankan. ScrollTrigger dimuat saat browser senggang, animasi tiap section baru disiapkan ketika section itu mendekati layar, dan Lenis dimuat setelah halaman selesai dimuat. Semua animasi hanya memakai transform dan opacity.

## Catatan

- Foto dan logo masih contoh (dummy). Ganti file di `src/assets/img` dan `src/assets/icons` dengan nama yang sama.
- Peta memakai kartu "Buka di Google Maps" (tanpa iframe) supaya halaman tetap ringan. Link ada di `site.mapsUrl`.
- Tidak ada harga di halaman. Semua tombol pesan membuka WhatsApp dengan pesan yang sudah terisi.
- Ganti `site` di `astro.config.mjs` dengan domain asli sebelum online.
