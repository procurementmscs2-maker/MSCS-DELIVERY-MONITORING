

/****************************************************
 * DELIVERY MONITORING SYSTEM
 * MAIN BACKEND
 ****************************************************/

const CONFIG = {
  APP_NAME: "Delivery Monitoring System",
  USER_SPREADSHEET_ID: "1WIde7EAkjeRO2c_cVCbuQcKEcZvmyyMspK_5i8Q7508",
  USER_SHEET_NAME: "users",
  HEADER_ROW: 1,
  FIRST_DATA_ROW: 2,
  SESSION_TIMEOUT: 21600
};

/**
 * Website entry point
 */
function doGet() {
  return HtmlService
    .createTemplateFromFile("Login")
    .evaluate()
    .setTitle(CONFIG.APP_NAME)
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

/**
 * Include HTML files and process nested templates
 */
function include(filename) {
  return HtmlService
    .createTemplateFromFile(filename)
    .evaluate()
    .getContent();
}

/**
 * Get user database sheet
 */
function getUserSheet_() {
  const ss = SpreadsheetApp.openById(
    CONFIG.USER_SPREADSHEET_ID
  );

  const sheet = ss.getSheetByName(CONFIG.USER_SHEET_NAME);

  if (!sheet) {
    throw new Error("User database tab not found.");
  }

  return sheet;
}
