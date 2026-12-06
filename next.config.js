/** @type {import('next').NextConfig} */
const nextConfig = {
  // Languages are in the address (/sw, /lg, /ar). English has no prefix. The browser's language is not used to
  // redirect: a visitor chooses, and the choice stays in the address.
  i18n: { locales: ['en', 'sw', 'lg', 'ar'], defaultLocale: 'en', localeDetection: false },
  async headers() {
    // The browser must always check for a new service worker.
    return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] }];
  },
}

module.exports = nextConfig
