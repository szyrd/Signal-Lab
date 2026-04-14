/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',

  // Proxy /grafana/* to internal Grafana so the reviewer can use localhost:3000/grafana
  async rewrites() {
    const grafanaUrl = process.env.GRAFANA_URL ?? 'http://localhost:3002';
    return [
      { source: '/grafana', destination: `${grafanaUrl}/grafana` },
      { source: '/grafana/:path*', destination: `${grafanaUrl}/grafana/:path*` },
    ];
  },

  // Allow cross-origin API calls in dev
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
      },
    ];
  },
};

export default nextConfig;
