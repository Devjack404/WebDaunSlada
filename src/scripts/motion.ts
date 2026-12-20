/**
 * Gerak halaman Daun Slada.
 * - Interaksi dasar (menu HP, header, progres geser kategori, nav aktif) selalu jalan.
 * - Animasi GSAP hanya jalan kalau pengguna tidak memilih "kurangi gerakan".
 * - Di HP animasi dibuat lebih ringan: tanpa Lenis, tanpa parallax mouse, scrub lebih sedikit.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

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

if (reduce) {
  root.classList.add('no-motion');
} else {
  window.__motionReady = true;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  if (isDesktop && finePointer) initLenis();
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

function initLenis() {
  lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function initHeader() {
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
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
        gsap.fromTo(
          panel,
          { clipPath: 'inset(0% 0% 100% 0% round 0 0 28px 28px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0 0 28px 28px)', duration: 0.55, ease: 'power3.out', clearProps: 'clipPath' },
        );
        gsap.from(panel.querySelectorAll('nav a, .btn'), {
          y: 18,
          autoAlpha: 0,
          duration: 0.45,
          ease: 'power2.out',
          stagger: 0.04,
          delay: 0.1,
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
    const offset = hash === '#top' ? -(header?.offsetHeight ?? 0) : -((header?.offsetHeight ?? 0) + 16);
    lenis.scrollTo(target, { offset, duration: 1.2 });
    history.pushState(null, '', hash);
  });
}

function initKatProgress() {
  const track = document.querySelector<HTMLElement>('[data-kat-track]');
  const bar = document.querySelector<HTMLElement>('[data-kat-progress]');
  if (!track || !bar) return;
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    const frac = Math.min(1, track.clientWidth / Math.max(track.scrollWidth, 1));
    const ratio = max > 0 ? track.scrollLeft / max : 0;
    bar.style.width = `${frac * 100}%`;
    bar.style.transform = `translateX(${(ratio * (1 - frac) * 100) / Math.max(frac, 0.01)}%)`;
  };
  update();
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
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
   Animasi GSAP
   ========================================================= */

function initMotion() {
  const fontsReady = Promise.race([
    document.fonts?.ready ?? Promise.resolve(),
    new Promise((r) => setTimeout(r, 1200)),
  ]);
  fontsReady.then(() => {
    heroIntro();
    sectionHeadings();
    scrollScenes();
    ScrollTrigger.refresh();
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

function heroIntro() {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;
  const title = hero.querySelector<HTMLElement>('[data-hero-title]');
  const panel = hero.querySelector<HTMLElement>('[data-hero-panel]');
  const plate = hero.querySelector<HTMLElement>('[data-hero-plate]');
  const ins = hero.querySelectorAll<HTMLElement>('[data-hero-in]');
  // Semua bahan ikut muncul (termasuk yang tersembunyi di HP, supaya tetap tampil kalau layar diputar).
  const bahan = gsap.utils.toArray<HTMLElement>('.hero .bahan');

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  if (panel) {
    const from = isDesktop
      ? 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)'
      : 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)';
    tl.from(panel, { clipPath: from, duration: 1.2, ease: 'expo.inOut' }, 0);
  }

  if (title) {
    gsap.set(title, { autoAlpha: 1 });
    const split = SplitText.create(title, { type: 'lines, chars', mask: 'lines' });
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

  // Bahan melayang pelan; di HP hanya dua bahan dan amplitudo lebih kecil.
  tl.add(() => {
    bahan.forEach((el, i) => {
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

  // Parallax mouse: hanya desktop dengan mouse. Memakai xPercent/yPercent agar tidak bentrok dengan y melayang.
  if (isDesktop && finePointer) {
    const movers = bahan.map((el) => ({
      d: parseFloat(el.dataset.depth ?? '0.3'),
      x: gsap.quickTo(el, 'xPercent', { duration: 0.9, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'yPercent', { duration: 0.9, ease: 'power3.out' }),
    }));
    const plateImg = plate?.querySelector('img');
    const px = plateImg ? gsap.quickTo(plateImg, 'xPercent', { duration: 1.2, ease: 'power3.out' }) : null;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      movers.forEach((m) => {
        m.x(nx * m.d * 40);
        m.y(ny * m.d * 40);
      });
      px?.(nx * -2);
    });
  }

  // Saat hero discroll: piring sedikit berputar, teks naik dan memudar.
  const plateImg = plate?.querySelector('img');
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

function sectionHeadings() {
  gsap.utils.toArray<HTMLElement>('.h-sec, .h-cta').forEach((h) => {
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
          scrollTrigger: { trigger: h, start: 'top 88%', once: true },
        }),
    });
  });
}

function scrollScenes() {
  const once = (trigger: Element, start = 'top 85%') => ({ trigger, start, once: true });

  // Teks biasa yang ditandai data-reveal (judul sudah dianimasikan terpisah).
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el.matches('.h-sec')) return;
    const target = el.matches('.sec-head') ? el.querySelectorAll(':scope > :not(.h-sec)') : el;
    gsap.from(target, { autoAlpha: 0, y: 36, duration: 0.9, ease: 'power3.out', delay: 0.1, scrollTrigger: once(el) });
  });

  /* ----- Kategori: kartu "dibagikan" seperti kartu remi ----- */
  const kats = gsap.utils.toArray<HTMLElement>('[data-kat]');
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

  /* ----- Menu andalan ----- */
  gsap.utils.toArray<HTMLElement>('[data-feat]').forEach((card, i) => {
    const photo = card.querySelector('[data-feat-photo] img');
    const tl = gsap.timeline({ scrollTrigger: once(card, 'top 85%'), delay: isDesktop ? i * 0.12 : 0 });
    tl.from(card, {
      clipPath: 'inset(18% 10% 18% 10% round 32px 8px 32px 8px)',
      autoAlpha: 0,
      duration: 1,
      ease: 'expo.out',
      clearProps: 'clipPath',
    });
    if (photo) tl.from(photo, { scale: 1.35, duration: 1.4, ease: 'expo.out', clearProps: 'transform' }, 0);
    tl.from(card.querySelectorAll('.tag, .feat__body p, .feat__body .btn'), { y: 20, autoAlpha: 0, stagger: 0.08, duration: 0.6 }, 0.3);
    const deco = card.querySelector('.feat__chili, .feat__lettuce');
    if (deco) tl.from(deco, { scale: 0, rotation: -60, duration: 0.8, ease: 'back.out(2)' }, 0.45);
  });

  /* ----- Nongkrong ----- */
  const bigImg = document.querySelector('[data-parallax-img] img');
  if (bigImg) {
    gsap.fromTo(
      bigImg,
      { yPercent: -12 },
      {
        yPercent: 0,
        ease: 'none',
        scrollTrigger: { trigger: '[data-parallax-img]', start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  }
  const big = document.querySelector('[data-parallax-img]');
  if (big) {
    gsap.from(big, {
      clipPath: 'inset(0% 100% 0% 0% round 32px 8px 8px 8px)',
      duration: 1.3,
      ease: 'expo.inOut',
      clearProps: 'clipPath',
      scrollTrigger: once(big, 'top 80%'),
    });
  }
  gsap.utils.toArray<HTMLElement>('[data-pop]').forEach((el) => {
    gsap.from(el, {
      scale: 0.6,
      rotation: -16,
      autoAlpha: 0,
      duration: 1,
      ease: 'back.out(1.7)',
      delay: 0.5,
      scrollTrigger: once(el, 'top 95%'),
    });
  });
  const fas = gsap.utils.toArray<HTMLElement>('[data-fas]');
  if (fas.length) {
    gsap.from(fas, {
      x: -30,
      autoAlpha: 0,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.1,
      scrollTrigger: once(fas[0], 'top 90%'),
    });
    gsap.from(fas.map((f) => f.querySelector('.fas-ico')), {
      scale: 0,
      rotation: -90,
      duration: 0.7,
      ease: 'back.out(2)',
      stagger: 0.1,
      scrollTrigger: once(fas[0], 'top 90%'),
    });
  }

  /* ----- Tentang ----- */
  const tentang = document.querySelector('[data-tentang]');
  if (tentang) {
    const tl = gsap.timeline({ scrollTrigger: once(tentang, 'top 80%') });
    tl.from('[data-tentang-block]', { scaleX: 0, transformOrigin: 'left center', duration: 1, ease: 'expo.inOut' })
      .from(
        tentang.querySelector('.tentang__photo'),
        { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut', clearProps: 'clipPath' },
        0.25,
      );
  }
  const tags = gsap.utils.toArray<HTMLElement>('[data-tag]');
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

  /* ----- Galeri: foto dijatuhkan ke meja ----- */
  const photos = gsap.utils.toArray<HTMLElement>('[data-gph]').filter((el) => getComputedStyle(el).display !== 'none');
  if (photos.length) {
    ScrollTrigger.batch(photos, {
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

  /* ----- Lokasi ----- */
  const pin = document.querySelector('.mapcard__pin');
  if (pin) {
    gsap.from(pin, { y: -60, autoAlpha: 0, duration: 1, ease: 'bounce.out', scrollTrigger: once(pin, 'top 90%') });
  }

  /* ----- Footer CTA ----- */
  const cta = document.querySelector('[data-cta]');
  if (cta) {
    gsap.from(cta, {
      y: 50,
      scale: 0.94,
      autoAlpha: 0,
      duration: 1,
      ease: 'expo.out',
      scrollTrigger: once(cta, 'top 90%'),
    });
  }

  /* ----- Parallax ringan (desktop saja) ----- */
  if (!isDesktop) return;
  gsap.utils.toArray<HTMLElement>('main [data-depth]:not(.hero *)').forEach((el) => {
    const d = parseFloat(el.dataset.depth ?? '0.4');
    gsap.fromTo(
      el,
      { y: 80 * d },
      { y: -80 * d, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  });
  gsap.utils.toArray<HTMLElement>('.confetti').forEach((layer) => {
    layer.querySelectorAll<HTMLElement>('.cf').forEach((cf) => {
      gsap.fromTo(
        cf,
        { y: gsap.utils.random(20, 70) },
        {
          y: gsap.utils.random(-70, -20),
          rotation: gsap.utils.random(-90, 90),
          ease: 'none',
          scrollTrigger: { trigger: layer.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1 },
        },
      );
    });
  });
}
