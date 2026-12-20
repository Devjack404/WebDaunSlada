/**
 * Gerak halaman Daun Slada.
 *
 * Urutan pemuatan dibuat bertahap supaya main thread tidak tersumbat saat halaman pertama tampil:
 * 1. Langsung: interaksi dasar (menu HP, header, progres geser kategori, nav aktif) dan intro hero
 *    (hanya GSAP inti + SplitText untuk judul hero).
 * 2. Saat browser senggang: ScrollTrigger dimuat lewat dynamic import, lalu animasi tiap section
 *    baru disiapkan ketika section itu mendekati layar (IntersectionObserver).
 * 3. Setelah halaman selesai dimuat dan senggang: Lenis (scroll halus, desktop saja).
 *
 * Semua animasi hanya memakai transform dan opacity. Animasi mati total kalau pengguna memilih
 * "kurangi gerakan", dan dibuat lebih ringan di HP.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

declare global {
  interface Window {
    __motionReady?: boolean;
  }
}

const root = document.documentElement;
const reduce =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('no-motion');
const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

let lenis: Lenis | null = null;
let ST: typeof ScrollTriggerType | null = null;

const idle = (fn: () => void, timeout = 1500) =>
  'requestIdleCallback' in window
    ? window.requestIdleCallback(fn, { timeout })
    : window.setTimeout(fn, 200);

if (reduce) {
  root.classList.add('no-motion');
} else {
  window.__motionReady = true;
  gsap.registerPlugin(SplitText);
}

const header = document.querySelector<HTMLElement>('[data-header]');
initHeader();
const menu = initMenu();
initAnchors();
initKatProgress();
initActiveNav();
if (!reduce) initMotion();

/* =========================================================
   Interaksi dasar
   ========================================================= */

function initHeader() {
  if (!header) return;
  let scrolled = false;
  const update = () => {
    const next = window.scrollY > 8;
    if (next !== scrolled) header.classList.toggle('is-scrolled', (scrolled = next));
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
}

function initMenu() {
  const btn = document.querySelector<HTMLButtonElement>('[data-burger]');
  const panel = document.querySelector<HTMLElement>('[data-mmenu]');
  if (!btn || !panel) return { close: () => {} };

  const label = btn.querySelector('.sr-only');
  const backdrop = document.createElement('div');
  backdrop.className = 'menu-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.append(backdrop);

  let open = false;
  const set = (next: boolean, returnFocus = false) => {
    if (next === open) return;
    open = next;
    btn.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Tutup menu' : 'Buka menu';
    root.classList.toggle('menu-open', open);

    if (open) {
      panel.hidden = false;
      lenis?.stop();
      if (!reduce) {
        gsap.fromTo(panel, { yPercent: -6, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out' });
        gsap.from(panel.querySelectorAll('nav a, .btn'), {
          y: 18,
          autoAlpha: 0,
          duration: 0.4,
          ease: 'power2.out',
          stagger: 0.04,
          delay: 0.08,
        });
      }
      panel.querySelector<HTMLAnchorElement>('nav a')?.focus({ preventScroll: true });
    } else {
      panel.hidden = true;
      lenis?.start();
      if (returnFocus) btn.focus();
    }
  };

  btn.addEventListener('click', () => set(!open));
  backdrop.addEventListener('click', () => set(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) set(false, true);
  });
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches) set(false);
  });

  return { close: () => set(false) };
}

function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute('href') ?? '';
    menu.close();
    if (hash.length < 2) return;
    const target = document.querySelector<HTMLElement>(hash);
    if (!target || !lenis) return; // tanpa Lenis: biarkan scroll-behavior bawaan
    e.preventDefault();
    const h = header?.offsetHeight ?? 0;
    lenis.scrollTo(target, { offset: hash === '#top' ? -h : -(h + 16), duration: 1.2 });
    history.pushState(null, '', hash);
  });
}

function initKatProgress() {
  const track = document.querySelector<HTMLElement>('[data-kat-track]');
  const bar = document.querySelector<HTMLElement>('[data-kat-progress]');
  if (!track || !bar) return;
  // Ukuran dibaca sekali dan saat ukuran berubah, bukan di setiap event scroll.
  let max = 0;
  let frac = 1;
  let ticking = false;
  const paint = () => {
    ticking = false;
    const ratio = max > 0 ? track.scrollLeft / max : 0;
    bar.style.transform = `translateX(${(ratio * (1 - frac) * 100) / Math.max(frac, 0.01)}%)`;
  };
  const measure = () => {
    max = track.scrollWidth - track.clientWidth;
    frac = Math.min(1, track.clientWidth / Math.max(track.scrollWidth, 1));
    bar.style.width = `${frac * 100}%`;
    paint();
  };
  track.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(paint);
      }
    },
    { passive: true },
  );
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(track);
  else {
    measure();
    window.addEventListener('resize', measure);
  }
}

function initActiveNav() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.header__nav a'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((l) => [l.hash.slice(1), l]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.removeAttribute('aria-current'));
        byId.get(entry.target.id)?.setAttribute('aria-current', 'true');
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  byId.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
}

/* =========================================================
   Pemuatan bertahap
   ========================================================= */

function initMotion() {
  const fontsReady = Promise.race([
    document.fonts?.ready ?? Promise.resolve(),
    new Promise((r) => setTimeout(r, 1200)),
  ]);
  fontsReady.then(() => {
    requestAnimationFrame(heroIntro);
    // ScrollTrigger tidak dibutuhkan untuk intro hero, jadi dimuat saat senggang.
    idle(() => void loadScrollTrigger(), 800);
  });

  if (isDesktop && finePointer) {
    const afterLoad = () => idle(() => void loadLenis(), 2500);
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, { once: true });
  }
}

async function loadScrollTrigger() {
  const mod = await import('gsap/ScrollTrigger');
  ST = mod.ScrollTrigger;
  gsap.registerPlugin(ST);
  connectLenis();
  heroScroll();
  lazySections();
  if (document.readyState !== 'complete') window.addEventListener('load', () => ST?.refresh(), { once: true });
}

async function loadLenis() {
  const { default: LenisCtor } = await import('lenis');
  lenis = new LenisCtor({ lerp: 0.12, smoothWheel: true });
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  if (root.classList.contains('menu-open')) lenis.stop();
  connectLenis();
}

/** Sambungkan Lenis ke ScrollTrigger, apa pun yang selesai dimuat lebih dulu. */
let lenisConnected = false;
function connectLenis() {
  if (lenisConnected || !lenis || !ST) return;
  lenisConnected = true;
  lenis.on('scroll', ST.update);
}

/**
 * Animasi section disiapkan hanya saat section sudah dekat dengan viewport.
 * Sebelum itu tidak ada SplitText, tidak ada ScrollTrigger, dan tidak ada pembacaan layout.
 */
function lazySections() {
  const scenes: Array<[string, (el: HTMLElement) => void]> = [
    ['.kategori', sceneKategori],
    ['.nongkrong', sceneNongkrong],
    ['.tentang', sceneTentang],
    ['.galeri', sceneGaleri],
    ['.lokasi', sceneLokasi],
    ['.footer', sceneFooter],
  ];
  const map = new Map<Element, (el: HTMLElement) => void>();
  scenes.forEach(([sel, fn]) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) map.set(el, fn);
  });

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const fn = map.get(entry.target);
        if (fn) requestAnimationFrame(() => fn(entry.target as HTMLElement));
      });
    },
    { rootMargin: '0px 0px 60% 0px' },
  );
  map.forEach((_, el) => io.observe(el));
}

const once = (trigger: Element, start = 'top 85%') => ({ trigger, start, once: true });

/** Judul section naik dari balik garisnya sendiri. */
function splitHeadings(scope: HTMLElement) {
  scope.querySelectorAll<HTMLElement>('.h-sec, .h-cta').forEach((h) => {
    SplitText.create(h, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 110,
          duration: 1,
          ease: 'power4.out',
          stagger: 0.1,
          scrollTrigger: once(h, 'top 88%'),
        }),
    });
  });
}

/** Teks biasa yang ditandai data-reveal (judul dianimasikan terpisah). */
function reveals(scope: HTMLElement) {
  scope.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el.matches('.h-sec')) return;
    const target = el.matches('.sec-head') ? el.querySelectorAll(':scope > :not(.h-sec)') : el;
    gsap.from(target, { autoAlpha: 0, y: 36, duration: 0.9, ease: 'power3.out', delay: 0.1, scrollTrigger: once(el) });
  });
}

/** Parallax ringan untuk dekorasi (desktop saja). */
function decoParallax(scope: HTMLElement) {
  if (!isDesktop) return;
  scope.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
    const d = parseFloat(el.dataset.depth ?? '0.4');
    gsap.fromTo(
      el,
      { y: 80 * d },
      { y: -80 * d, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  });
  const cfs = scope.querySelectorAll<HTMLElement>(':scope > .confetti .cf');
  if (cfs.length) {
    // Satu timeline per section, bukan satu ScrollTrigger per konfeti.
    const tl = gsap.timeline({
      scrollTrigger: { trigger: scope, start: 'top bottom', end: 'bottom top', scrub: 1 },
      defaults: { ease: 'none' },
    });
    cfs.forEach((cf) =>
      tl.fromTo(
        cf,
        { y: gsap.utils.random(20, 70) },
        { y: gsap.utils.random(-70, -20), rotation: gsap.utils.random(-90, 90) },
        0,
      ),
    );
  }
}

function section(scope: HTMLElement) {
  splitHeadings(scope);
  reveals(scope);
  decoParallax(scope);
}

/* =========================================================
   Hero
   ========================================================= */

function heroIntro() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  const title = hero.querySelector<HTMLElement>('[data-hero-title]');
  const panel = hero.querySelector<HTMLElement>('[data-hero-panel]');
  const plate = hero.querySelector<HTMLElement>('[data-hero-plate]');
  const ins = hero.querySelectorAll<HTMLElement>('[data-hero-in]');
  const bahan = gsap.utils.toArray<HTMLElement>('.hero .bahan');

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  // Panel hijau digeser masuk (transform saja, bentuk miringnya tetap dari CSS).
  if (panel) {
    tl.from(panel, { [isDesktop ? 'xPercent' : 'yPercent']: isDesktop ? 55 : 45, duration: 1.2, ease: 'expo.inOut' }, 0);
  }

  if (title) {
    gsap.set(title, { autoAlpha: 1 });
    // Dipecah per kata dan huruf saja. Baris sudah ada di HTML (.line) dan jadi masker lewat CSS,
    // jadi SplitText tidak perlu mengukur baris.
    const split = SplitText.create(title, { type: 'words, chars' });
    tl.from(split.chars, { yPercent: 115, duration: 1, ease: 'power4.out', stagger: 0.018 }, 0.25);
  }

  tl.fromTo(ins, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1 }, 0.7);

  if (plate) {
    tl.fromTo(
      plate,
      { autoAlpha: 0, scale: 0.8, rotation: -14, x: isDesktop ? 120 : 40 },
      { autoAlpha: 1, scale: 1, rotation: 0, x: 0, duration: 1.4, ease: 'expo.out' },
      0.45,
    );
  }

  if (bahan.length) {
    tl.fromTo(
      bahan,
      { autoAlpha: 0, scale: 0.2 },
      { autoAlpha: 1, scale: 1, duration: 0.9, ease: 'back.out(1.8)', stagger: 0.07 },
      0.85,
    );
  }

  const fab = document.querySelector('[data-fab]');
  if (fab) tl.from(fab, { scale: 0, rotation: -30, duration: 0.7, ease: 'back.out(2)' }, 1.3);

  // Bahan melayang pelan, hanya yang tampil di layar ini. Di HP amplitudo lebih kecil.
  tl.add(() => {
    bahan
      .filter((el) => el.offsetWidth > 0)
      .forEach((el, i) => {
        const amp = parseFloat(el.dataset.float ?? '1') * (isDesktop ? 1 : 0.6);
        gsap.to(el, {
          y: `+=${12 * amp}`,
          rotation: `+=${5 * amp}`,
          duration: 2.4 + i * 0.35,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        });
      });
  });

  // Parallax mouse: desktop dengan mouse saja. Ukuran hero dibaca saat resize, bukan tiap gerakan mouse.
  if (isDesktop && finePointer) {
    let movers: Array<{ d: number; x: (v: number) => void; y: (v: number) => void }> | null = null;
    const plateImg = plate?.querySelector('img');
    const px = plateImg ? gsap.quickTo(plateImg, 'xPercent', { duration: 1.2, ease: 'power3.out' }) : null;
    let w = hero.offsetWidth;
    let h = hero.offsetHeight;
    let top = hero.offsetTop;
    window.addEventListener('resize', () => {
      w = hero.offsetWidth;
      h = hero.offsetHeight;
      top = hero.offsetTop;
    });
    hero.addEventListener('pointermove', (e) => {
      movers ??= bahan.map((el) => ({
        d: parseFloat(el.dataset.depth ?? '0.3'),
        x: gsap.quickTo(el, 'xPercent', { duration: 0.9, ease: 'power3.out' }),
        y: gsap.quickTo(el, 'yPercent', { duration: 0.9, ease: 'power3.out' }),
      }));
      const nx = e.clientX / w - 0.5;
      const ny = (e.pageY - top) / h - 0.5;
      movers.forEach((m) => {
        m.x(nx * m.d * 40);
        m.y(ny * m.d * 40);
      });
      px?.(nx * -2);
    });
  }
}

/** Efek saat hero discroll, disiapkan setelah ScrollTrigger dimuat. */
function heroScroll() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  const plateImg = hero.querySelector('[data-hero-plate] img');
  if (plateImg) {
    gsap.to(plateImg, {
      yPercent: isDesktop ? 10 : 6,
      rotation: isDesktop ? 6 : 3,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }
  if (isDesktop) {
    gsap.to('.hero__copy', {
      y: -70,
      autoAlpha: 0.35,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }
}

/* =========================================================
   Section
   ========================================================= */

function sceneKategori(scope: HTMLElement) {
  section(scope);

  // Kategori: kartu "dibagikan" seperti kartu remi.
  const kats = gsap.utils.toArray<HTMLElement>('[data-kat]', scope);
  if (kats.length) {
    const list = kats[0].parentElement!;
    if (isDesktop) {
      gsap.from(kats, {
        y: 140,
        rotation: (i) => (i % 2 ? 14 : -14),
        autoAlpha: 0,
        duration: 1.1,
        ease: 'expo.out',
        stagger: 0.09,
        clearProps: 'transform',
        scrollTrigger: once(list, 'top 82%'),
      });
      gsap.from(list.querySelectorAll('.kat__img > img:first-child'), {
        scale: 0.6,
        yPercent: 25,
        rotation: -10,
        duration: 1.1,
        ease: 'back.out(1.6)',
        stagger: 0.09,
        delay: 0.25,
        scrollTrigger: once(list, 'top 82%'),
      });
    } else {
      gsap.from(kats, {
        x: 70,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.08,
        clearProps: 'transform',
        scrollTrigger: once(list, 'top 85%'),
      });
    }
  }

  // Menu andalan: kartu naik dan membesar, foto di dalamnya mengecil ke ukuran normal.
  gsap.utils.toArray<HTMLElement>('[data-feat]', scope).forEach((card, i) => {
    const photo = card.querySelector('[data-feat-photo] img');
    const tl = gsap.timeline({ scrollTrigger: once(card, 'top 88%'), delay: isDesktop ? i * 0.12 : 0 });
    tl.from(card, { y: 60, scale: 0.94, autoAlpha: 0, duration: 1, ease: 'expo.out', clearProps: 'transform' });
    if (photo) tl.from(photo, { scale: 1.35, duration: 1.4, ease: 'expo.out', clearProps: 'transform' }, 0);
    tl.from(card.querySelectorAll('.tag, .feat__body p, .feat__body .btn'), { y: 20, autoAlpha: 0, stagger: 0.08, duration: 0.6 }, 0.3);
    const deco = card.querySelector('.feat__chili, .feat__lettuce');
    if (deco && isDesktop) tl.from(deco, { scale: 0, rotation: -60, duration: 0.8, ease: 'back.out(2)' }, 0.45);
  });
}

function sceneNongkrong(scope: HTMLElement) {
  section(scope);

  const big = scope.querySelector<HTMLElement>('[data-parallax-img]');
  const bigImg = big?.querySelector('img');
  if (big) {
    gsap.from(big, { x: -60, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: once(big, 'top 82%') });
  }
  if (big && bigImg) {
    gsap.fromTo(
      bigImg,
      { yPercent: -12 },
      { yPercent: 0, ease: 'none', scrollTrigger: { trigger: big, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  }
  scope.querySelectorAll<HTMLElement>('[data-pop]').forEach((el) => {
    gsap.from(el, {
      scale: 0.6,
      rotation: -16,
      autoAlpha: 0,
      duration: 1,
      ease: 'back.out(1.7)',
      delay: 0.4,
      scrollTrigger: once(el, 'top 95%'),
    });
  });
  const fas = gsap.utils.toArray<HTMLElement>('[data-fas]', scope);
  if (fas.length) {
    const tl = gsap.timeline({ scrollTrigger: once(fas[0], 'top 90%') });
    tl.from(fas, { x: -30, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.1 }).from(
      fas.map((f) => f.querySelector('.fas-ico')),
      { scale: 0, rotation: -90, duration: 0.7, ease: 'back.out(2)', stagger: 0.1 },
      0,
    );
  }
}

function sceneTentang(scope: HTMLElement) {
  section(scope);

  const media = scope.querySelector<HTMLElement>('[data-tentang]');
  if (media) {
    const tl = gsap.timeline({ scrollTrigger: once(media, 'top 80%') });
    tl.from(media.querySelector('[data-tentang-block]'), {
      scaleX: 0,
      transformOrigin: 'left center',
      duration: 1,
      ease: 'expo.inOut',
    }).from(media.querySelector('.tentang__photo'), { y: 50, autoAlpha: 0, duration: 1, ease: 'expo.out' }, 0.3);
  }
  const tags = gsap.utils.toArray<HTMLElement>('[data-tag]', scope);
  if (tags.length) {
    gsap.from(tags, {
      y: -50,
      rotation: (i) => (i % 2 ? 18 : -18),
      autoAlpha: 0,
      duration: 0.9,
      ease: 'bounce.out',
      stagger: 0.1,
      scrollTrigger: once(tags[0], 'top 92%'),
    });
  }
}

function sceneGaleri(scope: HTMLElement) {
  section(scope);

  // Foto dijatuhkan ke meja. Foto yang disembunyikan di HP ikut di-batch tanpa masalah.
  const photos = gsap.utils.toArray<HTMLElement>('[data-gph]', scope);
  if (photos.length && ST) {
    ST.batch(photos, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) =>
        gsap.from(batch, {
          y: 80,
          scale: 0.9,
          rotation: () => gsap.utils.random(-8, 8),
          autoAlpha: 0,
          duration: 1,
          ease: 'expo.out',
          stagger: 0.08,
        }),
    });
  }
}

function sceneLokasi(scope: HTMLElement) {
  section(scope);
}

function sceneFooter(scope: HTMLElement) {
  section(scope);
  const cta = scope.querySelector('[data-cta]');
  if (cta) {
    gsap.from(cta, { y: 50, scale: 0.94, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: once(cta, 'top 90%') });
  }
}
