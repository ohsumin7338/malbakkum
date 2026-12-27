// 전부 지어낸 책, 질문, 숫자다. 실제 GenRank 측정과 아무 관계가 없다.
// API 응답과 같은 모양이라 정규화부터 선별까지 실제 코드가 그대로 돈다.
const MODELS = ['test-m1', 'test-m2', 'test-m3', 'test-m4', 'test-m5', 'test-m6']
const BOOKS = {
  t1: '가상의 우산 가게', t2: '연습용 달력', t3: '없는 역의 대합실', t4: '모의 정원사', t5: '가짜 지도 읽기', t6: '시험용 등대',
  t7: '빈 의자의 순서', t8: '예시로 만든 섬', t9: '임시 편지함', t10: '가정의 숲', t11: '표본 상자', t12: '견본 산책로',
}
const QUESTIONS = [
  ['test-beginner', '[가상] 책을 처음 읽기 시작하는 사람에게 추천할 책은?', { t1: 15, t2: 9, t3: 6, t7: 4, t5: 1 }],
  ['test-relationship', '[가상] 인간관계가 어려울 때 읽을 만한 책은?', { t1: 3, t4: 11, t5: 7, t8: 2, t2: 1 }],
  ['test-leader', '[가상] 처음 팀장이 된 사람에게 권할 리더십 책은?', { t4: 6, t9: 12, t10: 5, t2: 3 }],
  ['test-comfort', '[가상] 지친 하루 끝에 위로가 되는 책은?', { t3: 8, t7: 10, t11: 4, t1: 2 }],
  ['test-mystery', '[가상] 밤새 읽게 되는 추리 소설은?', { t6: 13, t3: 3, t12: 7, t8: 5 }],
  ['test-habit', '[가상] 습관을 바꾸고 싶을 때 읽는 책은?', { t2: 14, t9: 4, t12: 3, t10: 8 }],
]
export const WEEKS = ['2026-12-27', '2026-12-20']

export function rawResult(slug, text, hits, week, shift = 0) {
  const from = new Date(Date.parse(week) - 21 * 864e5).toISOString().slice(0, 10)
  return {
    question: { id: `q-${slug}`, slug, text, status: 'active', intent: 'best', topic: 'test' },
    week_start: week, methodology_version: 'test-0', models: MODELS.map(model_id => ({ model_id, name: model_id })), responses: [],
    entities: Object.keys(hits).map(id => ({ id, slug: BOOKS[id].replaceAll(' ', '-'), name: BOOKS[id] })),
    cells_4w: {
      from_week: from, to_week: week,
      cells: Object.entries(hits).flatMap(([id, n]) => {
        let left = Math.max(0, n - shift)
        return MODELS.map(model_id => { const m = Math.min(4, left); left -= m; return { entity_id: id, model_id, trials: 4, mentions: m, mean_rank: 1, cited: null } })
      }),
    },
  }
}
export const rawEdition = (week, shift = 0, questions = QUESTIONS) => questions.map(([s, t, h]) => rawResult(s, t, h, week, shift))
export const SYNTHETIC_QUESTIONS = QUESTIONS
