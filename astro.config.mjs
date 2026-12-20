// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://daunslada.example',
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
  image: { responsiveStyles: false },
});
