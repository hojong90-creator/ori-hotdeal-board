# 오리아빠 초특가 알림방 — 전용 웹 보드 (v2)

카카오톡 오픈채팅방 **오리아빠 초특가 알림방** 멤버 전용 보드입니다.
방 공지에 적힌 비밀번호를 넣어야 열리는 정적 웹페이지로, 생필품 18품목 최저가 기준표와 오늘의 핫딜 시간표를 한 화면에 모았습니다.

- 게이트 화면: 3D 오리아빠 캐릭터(`assets/ori-mascot.png`)와 비밀번호 입력
- 보드: 기준가 신뢰 안내, 핫딜 시간표 2줄, 기준가표 18품목(기본은 접혀 있고 `18품목 전체 보기`로 펌침, 검색·카테고리 필터), 기준표 이미지(3열 바둑판 PNG `오리아빠_생필품_기준가표_2026_11.png`) 저장, 12월 할인 치트시트(세일 캘린더, 결제 전 체크, 멤버십 본전), 가구별 쟁임량과 연간 절약(탭 4개), 오늘의 딜, 방 입장 링크
- 빌드 없음: `index.html`, `style.css`, `app.js`, `data.json`, `assets/` 만으로 동작 (정적 호스팅에 그대로 올리면 됩니다)

## 접속 주소

- 운영 주소(Vercel, GitHub `main` 브랜치와 자동 배포): <https://ori-hotdeal-board.vercel.app/>
- 저장소: <https://github.com/hojong90-creator/ori-hotdeal-board>

`main` 에 푸시하면 Vercel 이 자동으로 다시 배포합니다.

## 구조

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 골격 (비밀번호 게이트, 보드 본문) |
| `style.css` | 화이트 베이스 리테일 에디토리얼 UI (모바일 우선) |
| `app.js` | 잠금 해제(SHA-256), 렌더링, 검색과 필터, 기준표 펼치기/접기, 기준표 이미지(PNG, Blob 다운로드) 생성 |
| `data.json` | 기준가표 18품목(정가와 기준가), 신뢰 안내, 알림 시간표, 할인 치트시트, 가구별 쟁임량, 딜 목록, 링크, 비밀번호 해시 |
| `assets/ori-mascot.png` | 3D 오리아빠 캐릭터 누끼(투명 PNG) |

## 디자인 규칙

- 팔레트: 화이트 `#FFFFFF`, 쿨 서피스 `#F7F8FA`, 딥 슬레이트 `#0F172A`, 시그니처 오렌지 `#FF6B00`, 기준가 통과 에메랄드 `#059669`
- 폰트: Pretendard 웹폰트(jsDelivr CDN), 숫자는 `font-variant-numeric: tabular-nums` 로 정렬
- 문장부호: 가운뎃점과 화살표 표기는 쓰지 않습니다. 구분은 쉼표, 마침표, 줄바꿈으로 합니다
- 기준표 이미지: 1080px 폭, 3열 바둑판 타일(품목명, 규격, 기준가, 단위당 기준 배지). 상단 헤더와 하단 안내만 얇게 넣습니다

## 비밀번호 잠금 방식

- 첫 화면에서 비밀번호를 입력하면 브라우저가 `crypto.subtle.digest('SHA-256', ...)` 로 해시를 만들고, `data.json` 의 `site.passcodeHash` 와 비교합니다.
- 통과하면 `localStorage` 에 해시를 저장해 같은 브라우저에서는 다시 묻지 않습니다.
- **평문 비밀번호는 이 저장소에 없습니다.** 비밀번호는 카톡방 상단 공지에만 두고, 저장소에는 해시만 둡니다.
- 정적 페이지이므로 소스를 열면 해시가 보입니다. 무단 공유를 막는 심리적 관문이며, 완전 차단이 필요하면 서버 검증 구조로 옮겨야 합니다.

## 내용 갱신

`data.json` 만 고치면 화면과 이미지가 함께 바뀝니다.

- 기준가표: `items[]` 의 `name`, `spec`, `refPrice`(기준가 표시), `unitRule`(단위당 기준), `examples[]`(판단 근거), `category`
- 카테고리: `categories[]` (현재 `전체`, `위생`, `세탁`, `주방`, `식품`, `육아`)
- 신뢰 안내: `trust.points[]` 의 `no`, `head`, `body`
- 알림 시간표: `schedule.slots[]` 의 `time`, `label`, `detail`
- 할인 치트시트: `cheatsheet.calendar[]`(when, name, platform, point), `cheatsheet.skip[]`(12월에 없는 대형 세일), `cheatsheet.checks[]`(결제 전 체크), `cheatsheet.members[]`(멤버십 본전 계산), `cheatsheet.foot`
- 가구별 쟁임량: `households.tabs[]` 의 `label`, `summary`, `notes[]`, `qty{}`(품목 id 별 한 달 구매량). 절약액은 화면에서 (정가 - 기준가) x 수량으로 계산하므로 `items[].regularPriceNum`(일반 상시가)만 고치면 표와 합계가 함께 바뀝니다
- 오늘의 딜: `deals.items[]` 의 `{ "channel": "토스", "time": "08:45", "name": "상품명", "price": "9,280원", "unit": "10매당 103원", "tag": "오늘끝딜", "url": "https://..." }`
  비어 있으면 `deals.emptyText` 안내가 대신 나옵니다.
- 기준일: `site.updated`

### 정가와 기준가를 함께 바꿀 때

`items[].regularPrice`(표시용)와 `regularPriceNum`, `refPrice`와 `refPriceNum`을 같이 고칩니다. 칫솔처럼 기준가표는 묶음 가격이고 쟁임 계산은 개당으로 해야 하는 품목은 `savingRefNum`, `savingRegularNum`을 따로 둡니다. 정가는 마트와 대형몰에서 쿠폰 없이 사는 상시가를 적습니다.

### 기준가를 바꿀 때

1. 배송비를 포함한 최종 결제가를 용량(ml, g), 매수, 롤수로 나눠 단위당 실단가를 냅니다.
2. 최근 3개월 실제 판매가와 핫딜가 중 자주 내려가던 하단선을 기준가로 잡습니다.
3. `examples[]` 에 근거가 되는 상품과 단가를 남깁니다. 근거가 없으면 기준가를 올리지 않습니다.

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

`index.html` 을 파일로 바로 열면(`file://`) 브라우저 보안 정책 때문에 `data.json` 을 읽지 못하고 SHA-256 기능도 막힐 수 있습니다. 반드시 http(s) 로 열어 확인하세요.

## 개인정보

이 보드는 공개 페이지입니다. 수익, 정산, 개인 일정 같은 비공개 정보는 넣지 않습니다.
