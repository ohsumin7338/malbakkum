# 말바꿈

**같은 책인데, 누구에게 한 말일까요?** [바로 써 보기](https://malbakkum.vercel.app)

서로 다른 두 독서 질문에 함께 추천된 책 한 권을 두 사람에게 다르게 소개해 보는 1분 말하기 연습입니다. 발표 동아리의 즉흥 발표 진행자와 취업 스터디원이 "청중에 맞춰 말하라"는 말을 듣고 무엇을 바꿔야 할지 모를 때 씁니다. 가입이 없고, 쓴 문장은 서버로 가지 않습니다.

1. 첫마디를 읽고 두 독자 중 누구에게 한 말인지 고릅니다.
2. 두 질문의 실제 언급 기록과, 한쪽 질문에만 나온 "옆자리 책"을 봅니다.
3. 두 사람에게 할 첫 문장을 쓰고 **같은 말 접기**를 당깁니다. 겹친 말이 접히고 그 사람에게만 한 말이 남습니다.
4. 한 문장을 고치고, 원하면 옆 사람에게 화면을 건네 확인한 뒤 연습지 한 장으로 저장합니다.

데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/content-books) API

## 실행

Node.js 20.9 이상이 필요합니다. Windows PowerShell과 macOS에서 명령이 같습니다. PowerShell이 `npm.ps1` 실행을 막으면 보안 설정을 바꾸지 말고 `npm` 대신 `npm.cmd`를 쓰세요.

```
npm install
```

`.env.example`을 `.env.local`로 복사하고 `GENRANK_API_KEY`에 키를 저장합니다. 키는 [GenRank.com](https://www.genrank.com/api-key)에서 받습니다.

```
npm run ready
```

동기화, 검증, 테스트, 타입 검사, 린트, 빌드, 키 노출 검사, 브라우저 테스트와 화면 캡처, 시연 영상, 제출자료 갱신이 차례로 돕니다. 키가 없으면 동기화만 `blocked`가 되고 나머지는 가상 자료로 하는 내부 리허설로 진행합니다. 가상 자료로는 공개용 빌드를 만들 수 없습니다.

| 명령 | 하는 일 |
|---|---|
| `npm run probe` | 확인용 질문 두 개만 읽어 응답 모양과 언급 수를 출력 |
| `npm run sync` | 최신 완료 판을 받아 `data/` 갱신 |
| `npm run dev` | 개발 서버. `/dev`는 가상 자료 화면이며 운영 빌드에는 없음 |
| `npm run build`, `npm start` | 운영 빌드와 실행 |
| `npm test`, `npm run e2e -- --build` | 단위 테스트, 빌드 뒤 브라우저 테스트 |
| `npm run video` | 실제 앱을 조작하는 시연 영상 |

영상을 MP4로 만들려면 [ffmpeg](https://ffmpeg.org/)가 필요합니다. 없으면 WebM으로 남깁니다.

## 사용한 API 경로

기본 주소는 `https://www.genrank.com/api/v2`이고 모두 `language=ko`입니다.

| 경로 | 쓰임 |
|---|---|
| `GET /categories/content-books/questions` | 도서 질문 목록. 제외 규칙 적용 |
| `GET /runs` | 완료된 한국판 측정 주 확인 |
| `GET /questions/{slug}/results?week=` | 4주 집계 셀(`cells_4w`) |
| `GET /entities/{id}` | 화면에 나갈 항목이 책인지 확인 |

방문자가 앱을 쓰는 동안에는 API를 부르지 않습니다. 빌드할 때 최소 파생 자료만 정적 페이지로 만듭니다. 받은 응답은 측정 주별로 `.cache/`에 정규화해 두고 같은 판은 다시 부르지 않습니다. 자체 상한은 분당 8건, 하루 80건, 월 800건입니다. 계산과 한계는 [docs/DATA.md](docs/DATA.md)에 있습니다.

## 배포와 주간 갱신

Vercel 같은 Next.js 호스팅에 저장소를 연결하고 빌드합니다. Vercel에서는 운영 주소를 자동으로 읽고, 다른 호스팅에서는 환경 변수 `NEXT_PUBLIC_SITE_URL`에 배포 주소를 넣습니다. **배포 환경에는 API 키가 필요 없습니다.**

`.github/workflows/weekly.yml`은 저장소 변수 `GENRANK_SYNC_ENABLED=true`와 비밀값 `GENRANK_API_KEY`가 있을 때만 돕니다. 월, 화, 수요일에 새 완료 판을 확인하고, 검증을 통과하면 `data/`만 커밋합니다. 실패하면 이전 판과 배포가 그대로 남습니다.

## 만든 방법과 라이선스

코드와 문서 작성에 Claude(Anthropic)를 사용했습니다. 앱 안에서는 AI를 부르지 않습니다. 첫마디 예문은 직접 쓴 창작 문장이며 AI 답변 인용이나 책 줄거리가 아닙니다.

코드는 MIT입니다. 글꼴 [나눔명조](assets/fonts/NanumMyeongjo-OFL.txt)와 [IBM Plex Sans KR](assets/fonts/IBMPlexSansKR-OFL.txt)은 SIL OFL 1.1입니다. `data/`의 측정값은 MIT 대상이 아니며 [GenRank.com 약관](https://www.genrank.com/terms#data-license)을 따릅니다.
