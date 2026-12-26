# 현장 지적 대응 (HTML / CSS / JS + Firestore)

설계 작업자용 모바일 UI. 빌드 도구와 서버 없이 `index.html`을 브라우저로 열면 실행됩니다. (인터넷 연결 필요)
다크 모드 미리보기: 주소 뒤에 `?theme=dark`.

## 폴더 구조
```
index.html
firestore.rules     Firestore 보안 규칙 (콘솔에 붙여넣기)
css/                tokens, base, components, screens
js/
  config.js         Firebase 연결값, 작업자 이름, 공종 목록
  db.js             Firestore 읽기·쓰기
  store.js          화면 상태, D-day, 필터·정렬, 상태 변경
  icons.js          24px 라인 아이콘
  components.js     공통 컴포넌트
  screens/          list, new, detail, report, done
  app.js            해시 라우터, 이벤트 처리
```

## 흐름
`#/list` → `#/new`(지적 등록) → `#/issue/:id` → `#/report/:id` → `#/done/:id`

## Firestore 저장 구조
| 경로 | 내용 |
|---|---|
| `issues/{FC-연도-번호}` | 지적 정보, `history`(처리 이력·코멘트), `draft`(임시저장), `report`(완료보고) |
| `issues/{id}/photos/{site-0, before, after}` | 사진 (긴 변 1000px JPEG로 압축) |
| `counters/issues-{연도}` | 지적 번호 발급 |

## 한계
- 로그인이 없습니다. 작업자 이름은 `js/config.js`의 `userName`을 씁니다.
- 도면 파일은 업로드하지 않고 이름·크기만 저장합니다.
- 종결·반려는 이 앱에 화면이 없습니다. 콘솔에서 `status`를 `종결`(+ `doneDate`: `YYYY-MM-DD`) 또는 `반려`로 바꾸면 반영됩니다.
- 지적 수정·삭제 화면은 없습니다. 콘솔에서 처리하세요.
- 검색, 알림, 더보기, 지적 외 하단 탭, 도면 열기는 안내 메시지만 표시합니다.
