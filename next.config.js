/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    // The browser must always check for a new service worker.
    return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] }];
  },
}

module.exports = nextConfig
