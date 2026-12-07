/**
 * 도윤랩(edu.doyoonlab.xyz) 문의·요청 자동 접수 + Gmail 즉시 발송 Google Apps Script
 * [30초 설정 방법]
 * 1. 구글 시트(예: 도윤랩_문의접수) 생성 → 상단 [확장 프로그램] → [Apps Script]
 * 2. 아래 코드 전체 붙여넣기 후 저장 (Ctrl+S)
 * 3. 상단 [배포] → [새 배포] → 유형: 웹 앱
 *    - 다음 사용자 권한으로 실행: 나(본인 계정)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 * 4. 배포 후 생성된 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 복사해 전달해 주세요.
 */
var NOTIFY_EMAIL = "doyoon5575@gmail.com";

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var data = JSON.parse(raw);

    // 1) 구글 시트 자동 기록
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["접수시각", "분류", "보내는분", "제목", "내용", "회신이메일", "처리상태"]);
    }
    sheet.appendRow([
      new Date(),
      data.type || "",
      data.name || "방문자",
      data.title || "",
      data.body || "",
      data.email || "",
      "접수"
    ]);

    // 2) 운영자 Gmail로 즉시 메일 발송
    var subject = "[도윤랩 " + (data.type || "문의") + "] " + (data.title || "새 문의");
    var bodyText =
      "분류: " + (data.type || "-") + "\n" +
      "보내는 분: " + (data.name || "방문자") + "\n" +
      "회신 이메일: " + (data.email || "(미입력)") + "\n" +
      "────────────────────────\n" +
      (data.body || "") + "\n" +
      "────────────────────────\n" +
      "접수 시각: " + new Date().toLocaleString("ko-KR");

    var mailOpt = {};
    if (data.email && data.email.indexOf("@") > 0) {
      mailOpt.replyTo = data.email;
    }
    MailApp.sendEmail(NOTIFY_EMAIL, subject, bodyText, mailOpt);

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
