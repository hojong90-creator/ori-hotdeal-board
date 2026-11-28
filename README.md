# 🔥오리아빠의 초특가 알림방🔥 — 전용 웹 보드

카카오톡 오픈채팅방 **🔥오리아빠의 초특가 알림방🔥** 멤버 전용 보드입니다.
방 공지에 적힌 비밀번호를 넣어야 열리는 정적 웹페이지로, 생필품 최저가 기준표와 오늘의 핫딜 시간표를 한 화면에 모았습니다.

- 보드: 생필품 기준가표(검색·카테고리 필터·이미지 저장) + 오늘의 핫딜 & 알림 시간표 + 방·블로그 링크
- 빌드 없음: `index.html`, `style.css`, `app.js`, `data.json` 만으로 동작 (GitHub Pages·Vercel 등 정적 호스팅에 그대로 올리면 됩니다)

## 접속 주소

- 운영 주소(Vercel, GitHub `main` 브랜치와 자동 배포): <https://ori-hotdeal-board.vercel.app/>
- 저장소: <https://github.com/hojong90-creator/ori-hotdeal-board>

`main` 에 푸시하면 Vercel 이 자동으로 다시 배포합니다.

## 구조

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 골격 (비밀번호 게이트 → 보드 본문) |
| `style.css` | 모바일 우선 카드 UI |
| `app.js` | 잠금 해제(SHA-256), 렌더링, 검색·필터, 기준표 이미지(PNG) 생성 |
| `data.json` | 기준가표 8품목, 알림 시간표, 딜 목록, 링크, **비밀번호 해시** |

## 비밀번호 잠금 방식

- 첫 화면에서 시즌 비밀번호를 입력하면 브라우저가 `crypto.subtle.digest('SHA-256', …)` 로 해시를 만들고,
  `data.json` 의 `site.passcodeHash` 와 비교합니다.
- 통과하면 `localStorage` 에 해시를 저장해 같은 브라우저에서는 다시 묻지 않습니다.
- **평문 비밀번호는 이 저장소에 없습니다.** 비밀번호는 카톡방 상단 공지에만 두고, 저장소에는 해시만 둡니다.
- 정적 페이지이므로 소스를 열면 해시가 보입니다. 먹튀·무단 공유를 막는 심리적 관문이며, 완전 차단이 필요하면
  Vercel 서버리스 + 환경변수 같은 서버 검증 구조로 옮겨야 합니다.

## 내용 갱신

`data.json` 만 고치면 화면이 바로 바뀝니다.

- 기준가표: `items[]` — `name`, `spec`, `refPrice`(기준선 표시), `unitRule`(단위당 기준), `examples[]`(판단 근거), `category`
- 카테고리: `categories[]` (현재 `전체` / `욕실·위생` / `세탁` / `생수·식품`)
- 알림 시간표: `schedule.slots[]`
- 오늘의 딜: `deals.items[]` — `{ "channel": "토스", "time": "08:15", "name": "상품명", "price": "8,580원", "unit": "팩당 858원", "tag": "오늘끝딜", "url": "https://…" }`
  비어 있으면 `deals.emptyText` 안내가 대신 나옵니다.
- 기준일: `site.updated`

### 새 시즌 비밀번호로 바꾸기

```bash
python3 -c "import hashlib,sys; print(hashlib.sha256(sys.argv[1].encode()).hexdigest())" '새비밀번호'
```

나온 64자리 해시를 `data.json` 의 `site.passcodeHash` 에 넣고 `site.season` 을 올리세요.
해시가 바뀌면 기존에 잠금 해제했던 브라우저도 다시 비밀번호를 묻습니다.

## 로컬 확인

```bash
python3 -m http.server 8765
# 브라우저에서 http://localhost:8765
```

`index.html` 을 파일로 바로 열면(`file://`) 브라우저 보안 정책 때문에 `data.json` 을 읽지 못하고
SHA-256 기능도 막힐 수 있습니다. 반드시 http(s) 로 열어 확인하세요.

## 개인정보

이 보드는 공개 페이지입니다. 수익·정산·개인 일정 같은 비공개 정보는 넣지 않습니다.
