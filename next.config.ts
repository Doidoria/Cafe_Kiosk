import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 같은 네트워크의 태블릿 등에서 개발 서버 접속 시 .env.local 의 DEV_ORIGINS(쉼표 구분)에 IP 추가
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(',').map((o) => o.trim()).filter(Boolean) ?? [],

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;