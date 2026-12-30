// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// L'adresse du site : elle sert aux aperçus de partage et aux balises de
// langue pour les moteurs de recherche. Publié par Vercel sur
// https://drop.dropletmesh.app à chaque push sur main.
export default defineConfig({
  site: process.env.SITE_URL || 'https://drop.dropletmesh.app',
  base: process.env.BASE_PATH || '/',
  integrations: [
    sitemap({
      // Les invitations (/rejoindre/) ne sont pas à indexer. La confidentialité n'est écrite
      // qu'en français et en anglais, mais chaque langue garde son adresse.
      filter: (page) => !new URL(page).pathname.startsWith('/rejoindre'),
      i18n: { defaultLocale: 'fr', locales: { fr: 'fr', en: 'en', de: 'de', es: 'es', it: 'it', pt: 'pt', ru: 'ru', zh: 'zh', ar: 'ar', hi: 'hi' } },
    }),
  ],
});
