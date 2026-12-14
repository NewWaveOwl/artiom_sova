import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://newwaveowl.github.io',
  base: '/artiom_sova',
  output: 'static',
  integrations: [react()],
  devToolbar: { enabled: false },
});
