// Semua info usaha di satu tempat. Ganti di sini, bukan di komponen.
export const site = {
  name: 'Daun Slada',
  tagline: 'Home Kitchen',
  phoneDisplay: '0815-6688-533',
  // Nomor WhatsApp format internasional tanpa tanda +
  waNumber: '628156688533',
  waText: 'Halo Bu Yuni, mau tanya menu hari ini.',
  instagram: 'daunslada.co',
  address: 'Jl. Bulustalan V no 658',
  city: 'Semarang, Jawa Tengah',
  mapsUrl: 'https://maps.app.goo.gl/s69kWRnkWM56Jqhm6',
  hoursShort: 'Sen–Sab 09.00–21.00',
  hoursLong: 'Senin–Sabtu, 09.00–21.00 WIB. Minggu libur.',
};

export const wa = (text: string = site.waText) =>
  `https://wa.me/${site.waNumber}?text=${encodeURIComponent(text)}`;

export const igUrl = `https://instagram.com/${site.instagram}`;
