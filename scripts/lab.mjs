import fs from 'node:fs'
import { createClient } from './lib/client.mjs'
import { at, env, readJson, writeAtomic } from './lib/util.mjs'
import { passages, stem, tokens } from '../src/core/words.mjs'
const key = env('GENRANK_API_KEY'); if (!key) process.exit(3)
const conf = readJson(at('lab.json')), client = createClient({ key, ledgerFile: at('.cache/genrank/ledger.json'), log: m => console.log(m), limits: { minute: 24, day: 800, month: 6000 } })
const out = { keys: [], questions: {}, subjects: {} }
const cached = async (f, get) => { const p = at(`.cache/genrank/raw/${f}.json`), h = readJson(p); if (h) return h; const v = await get(); fs.mkdirSync(at('.cache/genrank/raw'), { recursive: true }); writeAtomic(p, JSON.stringify(v)); return v }
try {
  const c = await cached('categories', () => client.get('/categories', { language: 'ko' }))
  out.keys = c.categories.filter(x => new RegExp(conf.keys).test(x.key + x.name_ko)).map(x => [x.key, x.name_ko, x.questions, x.level])
  const runs = await client.get('/runs', { language: 'ko' }); const weeks = [...new Set(runs.runs.filter(r => r.scope === 'national' && r.status === 'completed').map(r => r.week_start))].sort().reverse().slice(0, conf.weeks); out.weeks = weeks
  for (const [room, cats] of Object.entries(conf.rooms)) {
    const qs = new Map
    for (const k of cats) { const r = await cached(`q-${k}`, () => client.get(`/categories/${k}/questions`, { language: 'ko', limit: 200 })).catch(e => { if (['quota', 'auth'].includes(e.kind)) throw e; console.log(k, e.kind); return { questions: [] } }); for (const q of r.questions) if (q.status === 'active' && !q.region_id) qs.set(q.slug, q.text) }
    out.questions[room] = Object.fromEntries(qs)
    if (conf.listOnly?.includes(room)) continue
    const S = new Map, only = conf.match?.[room] && new RegExp(conf.match[room])
    for (const slug of [...qs].filter(([, t]) => !only || only.test(t)).map(x => x[0])) for (const w of weeks) {
      let r; try { r = await cached(`${w}-${slug}`, () => client.get(`/questions/${slug}/results`, { language: 'ko', week: w })) } catch (e) { if (['quota', 'auth'].includes(e.kind)) throw e; continue }
      out.sample ??= { keys: Object.keys(r.responses?.[0] ?? {}), statuses: [...new Set((r.responses ?? []).map(x => x.status))] }
      for (const a of r.responses ?? []) { if (!a.response_text) continue; for (const [id, s] of passages(a.response_text, a.entities)) { const e = a.entities.find(x => x.id === id), v = S.get(id) ?? { name: e.name, slug: e.slug, answers: [] }; v.answers.push({ q: slug, w, m: a.model_id, s }); S.set(id, v) } }
    }
    const all = [...S.values()].flatMap(v => v.answers.map(a => a.s)); out.never ??= {}; out.never[room] = { passages: all.length, answers: new Set([...S.values()].flatMap(v => v.answers.map(a => a.q + a.w + a.m))).size, words: Object.fromEntries((conf.never ?? []).map(w => [w, all.filter(s => new RegExp(w).test(s)).length])) }
    out.subjects[room] = [...S.values()].sort((a, b) => b.answers.length - a.answers.length).slice(0, conf.top).map(v => {
      const n = new Map; for (const a of v.answers) for (const [s, t] of new Map(tokens(a.s).map(t => [stem(t), t]))) { const x = n.get(s) ?? { c: 0, f: {} }; x.c++; x.f[t] = (x.f[t] ?? 0) + 1; n.set(s, x) }
      const len = v.answers.map(a => a.s.length).sort((a, b) => a - b)
      return { name: v.name, slug: v.slug, n: v.answers.length, qs: new Set(v.answers.map(a => a.q)).size, len: len[len.length >> 1], words: [...n].filter(([, x]) => x.c > 1).sort((a, b) => b[1].c - a[1].c).slice(0, 45).map(([s, x]) => `${s}:${x.c}:${Object.entries(x.f).sort((a, b) => b[1] - a[1])[0][0]}`).join(' ') }
    })
  }
} catch (e) { out.error = `${e.kind ?? e.name}: ${e.message}` }
out.calls = client.stats.calls; out.day = client.ledger.dayCount
writeAtomic(at('lab-out.json'), JSON.stringify(out, null, 1) + '\n'); console.log(out.error ?? 'ok', out.calls)
