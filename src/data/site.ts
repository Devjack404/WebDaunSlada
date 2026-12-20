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
  // URL src dari kode embed Google Maps (Bagikan > Sematkan peta)
  mapsEmbed:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d13563.661215461247!2d110.39824471737532!3d-6.9893892306815335!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e708b0031bac88b%3A0x8624aaa215607303!2sDaun%20Slada%20Home%20Kitchen!5e0!3m2!1sid!2sid!4v1797732847653!5m2!1sid!2sid',
  hoursShort: 'Sen–Sab 09.00–21.00',
  hoursLong: 'Senin–Sabtu, 09.00–21.00 WIB. Minggu libur.',
};

export const wa = (text: string = site.waText) =>
  `https://wa.me/${site.waNumber}?text=${encodeURIComponent(text)}`;

export const igUrl = `https://instagram.com/${site.instagram}`;
