/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.API_PROXY_TARGET || 'http://localhost:7153'}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
