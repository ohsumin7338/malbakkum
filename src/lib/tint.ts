import { contextByKey } from '@/core/contexts.mjs'

/** 독자 한 부류에 색지 한 장. 색이 바뀌는 만큼 말도 바뀐다. 먹색 글자와의 대비는 모두 7:1을 넘는다(tests/unit/tint.test.mjs). */
export const INK = '#1D2128'
export const PAPERS: Record<string, string> = {
  romance: '#F7A8B8', relationship: '#FBB98A', leadership: '#93BDF0', habit: '#F8CF4F', children: '#C3DF6E', beginner: '#A5E0E6', fiction: '#E5B3D6',
  nonfiction: '#C2CDD3', psychology: '#8FD6B8', mystery: '#B3B4C6', scifi: '#A9C7B0', biography: '#E3C08D', business: '#9FCBD8', money: '#D8D36A',
  comfort: '#F6C9BB', teen: '#B7DB9A', comics: '#FFC96B', history: '#D2B7A0', science: '#8ED0CF', japanese: '#F2B5A0', essay: '#CFC4E0', general: '#D3D8DA',
}
export const tintOf = (context: string) => PAPERS[contextByKey(context).key] ?? PAPERS.general
