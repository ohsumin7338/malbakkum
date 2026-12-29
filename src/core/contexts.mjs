// @ts-check
// 질문 원문에서 '어떤 청중인가'를 읽는 편집 규칙. GenRank의 분류가 아니라 말바꿈의 자체 분류다.
// opener(첫마디)와 echo(이어받은 말 뒤에 붙는 말)는 전부 직접 쓴 예문이다. AI 답변 인용도, 책 줄거리도 아니다.

/** @typedef {{ key: string, echo: string, short: string, label: string, match: RegExp, opener: string | null, situation?: boolean }} Context */

/** @type {Context[]} 위에서부터 먼저 맞는 것 하나. 목적과 상황이 장르보다 먼저다. */
export const CONTEXTS = [
  { key: 'relationship', echo: '이 말을 꺼내기 어려웠던 사람이 한 명쯤 떠오르시죠?', short: '인간관계 책', label: '사람 사이가 고민인 독자', match: /인간\s?관계|대인|대화법|소통|커뮤니케이션|사람들?과의/, opener: '미안하다는 말을 자꾸 내일로 미룬 적 있나요?', situation: true },
  { key: 'leadership', echo: '이 말을 회의에서 먼저 꺼낸 사람이 누구였나요?', short: '리더십 책', label: '팀을 이끄는 독자', match: /리더|팀장|관리자/, opener: '조용해진 회의에서 마지막으로 먼저 물어본 게 언제였나요?', situation: true },
  { key: 'business', echo: '가게 문을 닫고 나서야 떠오른 적 있으신가요?', short: '사업 책', label: '사업을 꾸리는 독자', match: /창업|경영|사업가|비즈니스|마케팅|스타트업/, opener: '사업 계획서를 덮고 싶어진 날, 가방에 한 권만 넣는다면요?', situation: true },
  { key: 'money', echo: '통장 앞에서도 똑같이 말할 수 있을까요?', short: '돈 공부 책', label: '돈 공부를 시작한 독자', match: /재테크|투자|주식|경제|부자|돈\s?(공부|관리)/, opener: '통장 앱을 열기 전에 숨부터 고르는 분, 여기 계신가요?', situation: true },
  { key: 'comfort', echo: '오늘은 그 말도 내려놓고 쉬어 가셔도 됩니다.', short: '위로가 되는 책', label: '지친 하루를 보낸 독자', match: /위로|힐링|번아웃|지친|지칠|우울|불안/, opener: '오늘은 힘내라는 말 대신 옆자리에 조용히 앉아 있을게요.', situation: true },
  { key: 'children', echo: '아이가 이 말의 뜻을 물으면 뭐라고 답하시겠어요?', short: '어린이책', label: '아이와 함께 읽는 독자', match: /어린이|아이(?!디어|돌|템)|유아|초등|동화|그림책|자녀/, opener: '잠들기 전에 "한 번만 더"를 듣고 싶은 부모님, 계시죠?', situation: true },
  { key: 'teen', echo: '교실에서 이 말을 들으면 누가 제일 먼저 웃을까요?', short: '청소년책', label: '청소년 독자', match: /청소년|중학생|고등학생|십대|10대/, opener: '독후감은 잠시 잊고, 짝꿍한테 뺏기기 싫은 책부터 골라 볼까요?', situation: true },
  { key: 'habit', echo: '이 말을 내일 아침 첫 줄에 적어 보면 어떨까요?', short: '자기계발서', label: '생활을 바꾸고 싶은 독자', match: /습관|자기\s?계발|동기\s?부여|생산성|시간\s?관리/, opener: '이번 달도 작심삼일이었다면, 넷째 날에 할 일부터 정해 봅시다.', situation: true },
  { key: 'psychology', echo: '그 말을 할 때 표정은 어땠을까요?', short: '심리학 책', label: '사람 마음이 궁금한 독자', match: /심리학/, opener: '그 사람이 왜 그랬을까, 잠들기 전까지 추리해 본 적 있나요?' },
  { key: 'mystery', echo: '하필 그 말을 왜 했을까요? 거기서부터 의심해 봅시다.', short: '추리 소설', label: '긴장감을 찾는 독자', match: /추리|미스터리|스릴러|범죄/, opener: '오늘 밤 불을 끄기 전에 딱 한 가지만 의심해 보세요.' },
  { key: 'scifi', echo: '이 말이 주문이 되는 세상이라면 무엇이 열릴까요?', short: '판타지', label: '낯선 세계를 찾는 독자', match: /SF|공상\s?과학|과학\s?소설|판타지/i, opener: '내일 아침 세상의 규칙 하나가 바뀐다면, 무엇부터 확인하시겠어요?' },
  { key: 'romance', echo: '좋아하는 사람이 이 말을 했다면 밤새 곱씹으셨겠죠?', short: '로맨스 소설', label: '연애 이야기를 찾는 독자', match: /로맨스|연애/, opener: '답장을 썼다 지운 적이 있다면, 오늘은 당신 쪽 자리입니다.' },
  { key: 'biography', echo: '누군가는 이 말 하나로 인생의 방향을 틀었을지 모릅니다.', short: '전기', label: '다른 인생이 궁금한 독자', match: /전기(?!차|\s?자동차)|자서전|회고록|평전|위인/, opener: '이력서에 못 쓴 1년이 있다면, 남의 인생부터 펼쳐 봅시다.' },
  { key: 'comics', echo: '이 말을 말풍선에 넣으면 누구 얼굴이 떠오르나요?', short: '만화책', label: '그림으로 읽는 독자', match: /만화|코믹스|그래픽\s?노블|웹툰/, opener: '글자만 보면 졸린 분, 오늘은 그림부터 따라가셔도 됩니다.' },
  { key: 'history', echo: '백 년 전 사람도 같은 말을 했을까요?', short: '역사책', label: '옛일이 궁금한 독자', match: /역사/, opener: '교과서에서 한 줄로 지나간 사람, 이름이 기억나시나요?' },
  { key: 'science', echo: '당연한 그 말부터 정말 그런지 따져 볼까요?', short: '과학책', label: '세상의 이치가 궁금한 독자', match: /과학/, opener: '하늘이 왜 파란지 아이가 물으면, 뭐라고 답하시겠어요?' },
  { key: 'beginner', echo: '이 말 하나만 기억하고 첫 장을 펴 보셔도 됩니다.', short: '술술 읽히는 책', label: '이제 막 읽기 시작한 독자', match: /입문|처음\s?(읽|시작|접)|초보|독서를\s?시작|책과\s?친해|안\s?읽(는|던)|술술|읽기\s?쉬운|쉽게\s?읽/, opener: '끝까지 읽겠다는 약속은 빼고, 오늘은 딱 한 장만 같이 펴볼까요?', situation: true },
  { key: 'japanese', echo: '막차 안에서 혼자 되뇌어 본 적 있으신가요?', short: '일본 소설', label: '일본 소설을 찾는 독자', match: /일본\s?(소설|문학)/, opener: '막차가 끊긴 역 앞에서, 혼자 어디로 걸어가 보셨나요?' },
  { key: 'essay', echo: '일기장 맨 끝에 적어 둔 적 있으신가요?', short: '에세이', label: '하루를 곱씹는 독자', match: /에세이|산문|수필/, opener: '아무 일도 없던 하루를 세 줄로 적으면, 무엇부터 쓰시겠어요?' },
  { key: 'nonfiction', echo: '정확히 무슨 뜻인지 설명하라면 막히지 않으세요?', short: '논픽션', label: '배우려고 읽는 독자', match: /논픽션|비소설|교양|인문/, opener: '아는 척하다 들킬 뻔한 주제, 하나씩 있으시죠?' },
  { key: 'fiction', echo: '이 말로 시작하는 소설이라면 다음 줄이 궁금하지 않으세요?', short: '소설', label: '이야기를 찾는 독자', match: /소설|문학/, opener: '줄거리는 아껴 둘게요. 첫 문장만 소리 내어 읽어 봅시다.' },
]

/** @type {Context} */
export const GENERAL = { key: 'general', echo: '이 말에서 떠오르는 책이 있으신가요?', short: '좋은 책', label: '좋은 책을 묻는 독자', match: /$^/, opener: null }

/** @param {string} text @returns {Context} */
export function contextOf(text) {
  return CONTEXTS.find(c => c.match.test(text)) ?? GENERAL
}

/** @param {string} key @returns {Context} */
export function contextByKey(key) {
  return CONTEXTS.find(c => c.key === key) ?? GENERAL
}

/** @type {[RegExp, string][]} */
const OUT = [
  [/(작가|저자|소설가|시인)(는|은|가|를|들|\s?추천|\s?알려|\?|$)/, '작가를 묻는 질문'],
  [/출판사|서점|문고|도서관|중고책/, '출판사나 서점을 묻는 질문'],
  [/전자책|이북|오디오북|구독|플랫폼|어플|앱(?=[을은이도 ]|$)|사이트|리더기|북클럽|어디서|어디에서/, '책이 아니라 서비스를 묻는 질문'],
  [/[『』《》〈〉「」]/, '특정 제목을 지목한 질문'],
  [/\bvs\b|비교|차이점?/i, '비교 대상이 정해진 질문'],
]

/**
 * @param {{ text: string, intent?: string | null, status?: string | null, region_id?: string | null, gate?: { published?: boolean } | null }} q
 * @returns {string | null} 제외 이유. 쓸 수 있으면 null
 */
export function excludeReason(q) {
  if (q.status !== 'active') return '운영이 끝난 질문'
  if (q.region_id) return '지역 질문'
  if (q.gate && q.gate.published !== true) return '공개 기준 미달'
  if (q.intent === 'compare') return '비교 대상이 정해진 질문'
  for (const [re, why] of OUT) if (re.test(q.text)) return why
  return null
}

/**
 * 화면용 책 제목. 겉을 싼 낫표와 뒤에 붙은 구분용 괄호를 뗀다. 원래 표기는 링크한 원본 페이지에 있다.
 * @param {string} name
 */
export function titleOf(name) {
  const s = name.trim().replace(/\s*\([^()]*\)$/, '').replace(/^[《『〈「]\s*(.+?)\s*[》』〉」]$/, '$1').trim()
  return s || name.trim()
}

const NOT_BOOK = /출판사?$|출판그룹|서점|문고$|북스$|밀리의\s?서재|교보|예스24|yes24|알라딘|리디(북스)?$|윌라|시리즈$|전집$|세트$/i

/** @param {string} name */
export function looksLikeBook(name) {
  return name.trim().length > 0 && !NOT_BOOK.test(name.trim())
}

/** GenRank 엔티티 상세의 type이 책이 아님을 분명히 말할 때만 거른다. @param {string} type */
export function typeIsNotBook(type) {
  return /person|people|author|writer|publisher|store|shop|retail|company|organi[sz]ation|platform|service|app\b|series/i.test(type)
}

/** 이어받은 말로 이 독자에게 할 말을 만든 예문 @param {string} key @param {string} word */
export const echoOf = (key, word) => `‘${word}’, ${contextByKey(key).echo}`
/** @param {string} key */
export const firstOf = key => contextByKey(key).opener ?? '요즘 가방에 한 권만 넣는다면, 무엇을 넣으시겠어요?'
