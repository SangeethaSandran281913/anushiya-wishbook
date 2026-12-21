// Paste into: your Google Sheet > Extensions > Apps Script
// Then Deploy > New deployment > Web app (Execute as: Me, Access: Anyone)
const SECRET = "change-this-to-something-long-and-random"; // same as SYNC_SECRET in Vercel

const clean = (v) => {
  v = String(v == null ? "" : v);
  return /^[=+\-@]/.test(v) ? "'" + v : v; // stops spreadsheet formulas
};

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) return ContentService.createTextOutput("denied");
    const ss = SpreadsheetApp.getActive();

    const sh = ss.getSheetByName("Wishes") || ss.insertSheet("Wishes");
    sh.clear();
    sh.appendRow(["#", "Wish", "Link", "Notes", "Added", "Updated"]);
    sh.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#f6cdd6");
    (data.wishes || []).slice(0, 300).forEach((w, i) =>
      sh.appendRow([i + 1, clean(w.name), clean(w.link), clean(w.notes), clean(w.created), clean(w.updated)])
    );
    sh.setFrozenRows(1);

    const log = ss.getSheetByName("Log") || ss.insertSheet("Log");
    log.appendRow([new Date(), clean(data.change)]);
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error");
  }
}
