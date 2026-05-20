/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Apache 前段で /example/* をリバースプロキシする運用に合わせる。
  basePath: '/example',
  // Docker (Dockerfile) で server.js 直起動するための standalone 出力。
  output: 'standalone',
  // oracledb は computed require と native binding を持つので
  // Next.js のバンドル対象から外す。詳細は CLAUDE.md を参照。
  serverExternalPackages: ['oracledb'],
};

export default nextConfig;
