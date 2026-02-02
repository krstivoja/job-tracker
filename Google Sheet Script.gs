// ====================================================================
// Google Apps Script - Copy this to your Google Sheet's Apps Script
// ====================================================================
// Instructions:
// 1. Create a new Google Sheet (name it e.g. "JobTracker")
// 2. Go to Extensions → Apps Script
// 3. Paste this entire code
// 4. Change SECRET to a long random string
// 5. Deploy → New deployment → Web app
// 6. Execute as: Me
// 7. Who has access: Anyone with the link
// 8. Copy the Web App URL and paste it in popup.js and service_worker.js
// ====================================================================

const SHEET_NAME = "JobTracker";
const SECRET = "CHANGE_ME_TO_LONG_RANDOM_STRING";

// Utility: JSON response
function json(obj, statusCode) {
  // Apps Script doesn't allow custom HTTP status easily in ContentService; return JSON anyway.
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getProvidedKey_(e, bodyData) {
  const headerKey =
    (e && e.headers && (e.headers["x-api-key"] || e.headers["X-Api-Key"])) || null;
  const queryKey = (e && e.parameter && e.parameter.key) ? e.parameter.key : null;
  const bodyKey = (bodyData && bodyData.key) ? bodyData.key : null;
  return headerKey || queryKey || bodyKey;
}

function assertAuth_(e, bodyData) {
  const key = getProvidedKey_(e, bodyData);
  if (key !== SECRET) throw new Error("Unauthorized");
}

const STATUS_OPTIONS = ["Applied", "Rejected", "Ghosted", "Failed interview"];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);

  // Create header if empty
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Date","Company","Role","URL","Notes","Status"]);
    // Auto-apply filter to header row
    sheet.getRange(1, 1, 1, 6).createFilter();
    // Freeze header row
    sheet.setFrozenRows(1);
    // Add data validation (dropdown) to Status column for 1000 rows
    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(STATUS_OPTIONS, true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(2, 6, 1000, 1).setDataValidation(statusRule);
  }
  return sheet;
}

// GET: sync cache
function doGet(e) {
  try {
    assertAuth_(e, null);
    const sheet = getSheet_();
    const values = sheet.getDataRange().getValues();
    const rows = values.slice(1);

    const items = rows
      .filter(r => r[3]) // URL exists
      .map(r => ({
        date: r[0],
        company: r[1],
        role: r[2],
        url: String(r[3]),
        notes: r[4],
        status: r[5] || "Applied"
      }));

    return json({ ok: true, items });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

// POST: append new row
function doPost(e) {
  try {
    const data = JSON.parse((e.postData && e.postData.contents) || "{}");
    assertAuth_(e, data);

    const date = data.date || new Date().toISOString();
    const company = data.company || "";
    const role = data.role || "";
    const url = data.url || "";
    const notes = data.notes || "";
    const status = data.status || "Applied";

    if (!company || !role || !url) {
      throw new Error("Missing required fields: company, role, url");
    }

    const sheet = getSheet_();
    sheet.appendRow([date, company, role, url, notes, status]);

    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}
