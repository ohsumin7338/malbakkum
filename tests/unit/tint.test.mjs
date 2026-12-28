import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { CONTEXTS } from '../../src/core/contexts.mjs'

// tint.ts는 앱에서만 읽으므로 색 값만 꺼내 같은 식으로 다시 계산한다
const src = fs.readFileSync('src/lib/tint.ts', 'utf8'), papers = Object.fromEntries([...src.matchAll(/(\w+): '(#[0-9A-F]{6})'/g)].map(m => [m[1], m[2]])), INK = src.match(/INK = '(#\w+)'/)[1]
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4 }).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0), ratio = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((x, y) => y - x); return (p + .05) / (q + .05) }
test('독자마다 다른 색지가 있고, 그 위의 글자가 잘 읽힌다', () => {
  for (const { key } of CONTEXTS) { assert.ok(papers[key], key); assert.ok(ratio(rgb(papers[key]), rgb(INK)) >= 7, `${key} 먹`); assert.ok(ratio(rgb(papers[key]), rgb('#3B424B')) >= 4.5, `${key} 안내 글`) }
  assert.equal(new Set(Object.values(papers)).size, Object.keys(papers).length)
})
