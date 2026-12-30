// YouTube에 올릴 그림(1280x720). 앱의 객석 그림과 글꼴을 그대로 쓴다.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import { at } from './lib/util.mjs'
import { hall } from '../src/core/crowd.mjs'
const font = fs.readFileSync(at('assets/fonts/BagelFatOne-Regular.ttf')).toString('base64'), svg = hall({ on: i => i === 10, n: 18, cols: 6, w: 1280, h: 590, gap: 96 })
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } })
await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/ttf;base64,${font})}body{margin:0;background:#211E2E;overflow:hidden}h1{position:absolute;left:44px;top:18px;margin:0;font:400 124px/1.06 B;color:#FFF6E2;text-shadow:0 5px 0 #17151F}svg{position:absolute;left:0;bottom:-70px}</style><svg width="1280" height="590" viewBox="0 0 1280 590">${svg}</svg><h1>그 말, AI가<br><span style="color:#FFD35C">벌써</span> 했어요</h1>`)
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: at('demo/thumbnail.png') }); await b.close(); console.log('그림: demo/thumbnail.png')
