/** @type {import('next').NextConfig} */
const nextConfig = {
  // Native modules run on the server only; don't let webpack try to bundle them.
  experimental: { serverComponentsExternalPackages: ["better-sqlite3", "sharp"] },
  async redirects() {
    return [{ source: "/", destination: "/teacher", permanent: false }];
  },
};
export default nextConfig;
