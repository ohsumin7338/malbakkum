import { defineConfig } from '@playwright/test'
const size = (name, width, height, touch) => ({ name, use: { viewport: { width, height }, hasTouch: touch, isMobile: touch } })
export default defineConfig({
  testDir: 'tests/e2e', outputDir: 'test-results', workers: 2, timeout: 45000, reporter: [['list'], ['json', { outputFile: 'test-results/report.json' }]],
  use: { baseURL: process.env.BASE_URL, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write', 'microphone'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] }, screenshot: 'only-on-failure' },
  projects: [size('360x800', 360, 800, true), size('390x844', 390, 844, true), size('1440x900', 1440, 900, false)],
})
