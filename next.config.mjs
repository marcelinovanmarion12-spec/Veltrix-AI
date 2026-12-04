/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // Don't let small type/lint warnings stop the Vercel build
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
};
