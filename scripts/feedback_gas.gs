/**
 * 도윤랩(edu.doyoonlab.xyz) 요청·피드백 자동 저장용 Google Apps Script
 * [3분 설정 방법]
 * 1. 구글 시트(예: 도윤랩_요청게시판) 생성 → 상단 [확장 프로그램] → [Apps Script]
 * 2. 아래 코드 전체 붙여넣기 후 저장
 * 3. [배포] → [새 배포] → 유형: 웹 앱 / 액세스 권한: 모든 사용자 → 배포 후 웹 앱 URL 복사
 * 4. index.html 상단의 const FEEDBACK_ENDPOINT = "여기에_URL"; 에 붙여넣으면 끝!
 */
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["접수시각", "분류", "제목", "내용", "회신이메일", "처리상태"]);
    }
    var data = JSON.parse(e.postData.contents);
    sheet.appendRow([
      new Date(),
      data.type || "",
      data.title || "",
      data.body || "",
      data.email || "",
      "접수"
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
