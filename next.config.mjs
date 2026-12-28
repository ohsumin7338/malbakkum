import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js'

const headers = dev => [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
  { key: 'Content-Security-Policy', value: [
    "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self'", `connect-src 'self'${dev ? ' ws:' : ''}`, "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
  ].join('; ') },
]

/** @returns {import('next').NextConfig} */
export default function config(phase) {
  const dev = phase === PHASE_DEVELOPMENT_SERVER
  return {
    distDir: process.env.MALBAKKUM_DIST || '.next',
    poweredByHeader: false,
    // /dev 화면(page.dev.tsx)은 개발 서버에서만 경로가 된다. 운영 빌드에는 파일 자체가 들어가지 않는다.
    pageExtensions: dev ? ['tsx', 'ts', 'dev.tsx'] : ['tsx', 'ts'],
    outputFileTracingRoot: import.meta.dirname,
    // 날마다 문제를 바꾸며 다시 그릴 때 읽는 파일
    outputFileTracingIncludes: { '/*': ['./data/**/*.json', './assets/fonts/*.ttf'] },
    async headers() { return [{ source: '/:path*', headers: headers(dev) }] },
  }
}
