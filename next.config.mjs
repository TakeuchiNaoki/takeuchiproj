/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // oracledb は computed require と native binding を持つので
  // Next.js のバンドル対象から外す。詳細は CLAUDE.md を参照。
  serverExternalPackages: ['oracledb'],
};

export default nextConfig;
