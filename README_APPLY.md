# 도윤랩 품질 보완 패키지 (2026-11-29)

진단 리포트에서 승인된 12개 항목을 반영하는 배포 패키지입니다.
**CNAME / d01 / d02 / d03 / data(apps.json 등)는 일절 수정하지 않습니다.**

## 1. 포함 파일 (저장소 루트에 그대로 복사)

| 파일 | 용도 |
|---|---|
| `favicon.ico` `favicon.svg` `apple-touch-icon.png` | 파비콘 (P1) |
| `og-cover.png` | SNS·메신저 공유 미리보기 이미지 1200x630 (P1) |
| `sitemap.xml` `robots.txt` | 검색엔진 수집 (P2) |
| `404.html` | 브랜드 404 페이지 (P3) |
| `scripts/apply_quality_patch.py` | index.html·about.html 자동 패치 (P1~P3) |

## 2. 적용 순서

```bash
# 1) 이 패키지의 파일을 저장소 루트에 복사 (scripts/ 폴더 포함)
# 2) 패치 실행 (저장소 루트에서)
python scripts/apply_quality_patch.py
# 3) 로컬 확인 후 배포
git add -A
git commit -m "quality: favicon, OG image, sitemap, a11y(modal focus/skip link/설정 저장), 404"
git push origin main
```

패치 스크립트는 앵커 문자열이 정확히 일치할 때만 수정하며,
하나라도 어긋나면 **아무 파일도 변경하지 않고 중단**합니다 (안전 설계).
재실행해도 이미 적용된 상태면 자동으로 중단되므로 중복 적용 걱정이 없습니다.

## 3. 패치 내용 요약 (index.html 8건 · about.html 4건)

**index.html**
1. 파비콘 3종 + canonical + og:image + 트위터 카드 + jsdelivr preconnect + JSON-LD(WebSite+ItemList 18앱)
2. skip-link CSS 추가
3. 본문 바로가기 링크 추가 (키보드 사용자)
4. 앱 카드(추천 3종·전체 그리드) role="button" + Space 키 + aria-label
5. 모달 열릴 때 닫기 버튼으로 포커스 이동
6. 모달 닫을 때 원래 위치로 포커스 복귀
7. 모달 내 Tab 포커스 트랩 (Escape 유지)
8. 큰 글씨·고대비 설정 localStorage 저장·복원

**about.html**
1. OG 전체 세트 + 트위터 카드 + canonical + 파비콘 + preconnect
2. skip-link CSS
3. 본문 바로가기 링크
4. main 영역 id 부여

## 4. 배포 전 확인 체크리스트

- [ ] `python scripts/apply_quality_patch.py` 실행 시 "모든 패치 적용 완료!" 출력
- [ ] 브라우저에서 index.html: 검색 / 카테고리 필터 / 앱 카드 클릭·Enter·Space / 모달 Tab·Esc / 큰글씨·고대비 새로고침 후 유지
- [ ] 탭 아이콘(파비콘) 표시 확인
- [ ] 배포 후 https://edu.doyoonlab.xyz/sitemap.xml , /404 로 존재하지 않는 주소 접속 확인
- [ ] 카카오톡 공유 미리보기: https://developers.kakao.com/tool/debugger/sharing 에서 캐시 초기화 후 확인

## 5. 프라이버시 원칙 준수

- 추가된 localStorage 사용은 '큰 글씨·고대비 UI 설정' 2개 키뿐이며, 개인정보가 아니고 외부 전송이 없습니다.
- 외부 요청 추가 없음 (기존 Pretendard CDN에 preconnect 힌트만 추가).
