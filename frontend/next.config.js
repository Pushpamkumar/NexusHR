/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  /* Proxy settings to prevent CORS blocks during development:
   * routes /api/* requests directly to Express backend
   */
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:5000/api/:path*'
      },
      {
        source: '/auth/:path*',
        destination: 'http://localhost:5000/auth/:path*'
      }
    ];
  }
};

module.exports = nextConfig;
