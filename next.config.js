/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // External packages for server components (moved from experimental in Next.js 15+)
  // These packages have issues when bundled - they need native Node.js handling
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', 'unpdf', 'canvas'],

  // Enable experimental features if needed
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb', // For file uploads
    },
  },

  // Turbopack configuration (Next.js 16+ uses Turbopack by default)
  turbopack: {},
}

export default nextConfig
