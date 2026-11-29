# 도윤랩 (`edu.doyoonlab.xyz`) 운영 및 앱 추가 가이드

## 1. 새 앱 추가 방법 (10초 컷)
새 웹앱(예: `d04/index.html` 또는 `lab/new-app/index.html`)을 추가할 때 HTML을 수정할 필요 없이 **`data/apps.json`** 맨 위에 객체 1개만 추가합니다.

```json
{
  "id": "d04",
  "code": "D04",
  "title": "나의 운동 성향 찾기",
  "category": "literacy",
  "categoryLabel": "움직임·신체이해력",
  "featured": false,
  "topPick": false,
  "badge": "NEW",
  "status": "live",
  "date": "2026-12-01",
  "updated": "2026-12-01",
  "url": "d04/",
  "icon": "card",
  "problem": "누구의 어떤 불편을 해결하는지 1줄 설명",
  "summary": "2줄 이내 요약 설명",
  "features": ["핵심 기능 1", "핵심 기능 2", "핵심 기능 3"],
  "changelog": ["2026-12-01: 최초 공개"],
  "researchId": "r03",
  "researchNote": "이 앱의 이론적·교육적 근거 1줄",
  "tags": ["운동성향", "피지컬리터러시", "자가점검"]
}
```

### 범용 6대 카테고리 코드 (`category`)
| 코드 | 화면 표시명 | 용도 |
| --- | --- | --- |
| `class` | 수업·활동 | 수업 도입, 퀴즈, 게임, 연습 (`D01`, `D02` 등) |
| `ops` | 행사·운영 | 행사 안내, 팀 나누기, 대진표, 문서 정리 (`D03` 등) |
| `inclusive` | 함께하는 활동 | 통합 활동, 규칙 변형, 협동 점수판 (`LAB-02` 등) |
| `support` | 맞춤형·시각 지원 | 시각 타이머, 일과표, 선택판, 행동·감정 지원 (`LAB-01` 등) |
| `literacy` | 움직임·신체이해력 | 학생 신체이해력, 자기점검, 가상 실험 (`D04`, `D06` 등) |
| `senior` | 시니어·건강 | 시니어 마이크로 운동, 인지·건강 퀴즈 (`LAB-03` 등) |

추가 후 `python scripts/sync_catalog.py`를 실행하면 오프라인 미리보기용 `data/catalog.js`까지 자동 동기화됩니다.

---

## 2. `edu.doyoonlab.xyz` 도메인 연결 방법 (Vercel DNS — 1분 컷)
`doyoonlab.xyz` 네임서버가 **Vercel DNS (`ns1.vercel-dns.com`)**로 확인되었습니다.

1. **Vercel 대시보드** → `Domains` → `doyoonlab.xyz` → `DNS Records` → `Add`
   - **Type**: `CNAME`
   - **Name**: `edu`
   - **Value**: `doyoon5575.github.io`
2. **GitHub** `doyoon5575/vibe-apps` → `Settings` → `Pages` → `Custom domain`에 `edu.doyoonlab.xyz` 입력 후 `Save` (잠시 후 `Enforce HTTPS` 체크)
3. 완료! 기존 본진(`https://doyoonlab.xyz`)은 그대로 유지되면서 `https://edu.doyoonlab.xyz`로 도윤랩 교육 허브가 열립니다.

---

## 3. 요청 게시판 구글 시트 자동 연동 (선택)
- 현재 상태에서도 사이트 하단 요청 폼은 **이메일 전송 + 원클릭 복사 + 본진 문의 링크**로 즉시 작동합니다.
- 구글 시트에 자동 적재하고 싶으면 `scripts/feedback_gas.gs`를 구글 시트 Apps Script로 웹앱 배포한 뒤, `index.html`의 `FEEDBACK_ENDPOINT`에 URL 1줄만 붙여넣으면 됩니다.
