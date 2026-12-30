/** 코 고는 소리와 깨어나는 소리. 파일 없이 그 자리에서 만든다. */
let ctx: AudioContext | null = null
export function snore(level: number) {
  ctx ??= new AudioContext(); const c = ctx, t = c.currentTime, len = 1.1, b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) { const x = i / c.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * x / len) ** 2 * (.55 + .45 * Math.sin(2 * Math.PI * 27 * x)) }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(520, t + .7); g.gain.value = .5 * level; s.connect(f).connect(g).connect(c.destination); s.start(t)
}
/** 질문을 소리 내어 읽는다. 기기에 든 목소리만 쓴다. */
export function speak(text: string) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 1.05; const v = speechSynthesis.getVoices().find(x => x.lang.startsWith('ko') && x.localService); if (v) { u.voice = v; speechSynthesis.speak(u) } } catch { /* 목소리가 없는 브라우저 */ } }
export function ding() {
  ctx ??= new AudioContext(); const c = ctx, t = c.currentTime
  for (const [i, hz] of [660, 990].entries()) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, t + i * .08); g.gain.linearRampToValueAtTime(.12, t + i * .08 + .01); g.gain.exponentialRampToValueAtTime(.001, t + i * .08 + .35); o.connect(g).connect(c.destination); o.start(t + i * .08); o.stop(t + i * .08 + .4) }
}
