

/****************************************************
 * ODOO ENVIRONMENT INSPECTOR
 *
 * Odoo 18 compatible metadata inspection.
 *
 * OUTPUT:
 * 1. ODOO_MODELS
 * 2. ODOO_FIELDS
 * 3. ODOO_AUTOMATIONS
 * 4. ODOO_SERVER_ACTIONS
 * 5. ODOO_SCHEDULED_ACTIONS
 * 6. ODOO_INSPECTION_ERRORS
 *
 * Automatically creates a new Google Spreadsheet.
 *
 * Uses existing helpers:
 * - odooGetConnection_()
 * - odooSearchReadAll_()
 ****************************************************/


const ODOO_INSPECTOR_CONFIG = {
  FILE_NAME: "ODOO ENVIRONMENT INVENTORY",

  MODEL_SHEET: "ODOO_MODELS",
  FIELD_SHEET: "ODOO_FIELDS",
  AUTOMATION_SHEET: "ODOO_AUTOMATIONS",
  SERVER_ACTION_SHEET: "ODOO_SERVER_ACTIONS",
  CRON_SHEET: "ODOO_SCHEDULED_ACTIONS",
  ERROR_SHEET: "ODOO_INSPECTION_ERRORS"
};


/****************************************************
 * MAIN INSPECTION FUNCTION
 ****************************************************/

function inspectOdooEnvironment() {

  console.log("==================================");
  console.log("STARTING ODOO INSPECTION");
  console.log("==================================");

  const connection = odooGetConnection_();

  // Create a new spreadsheet automatically.
  const spreadsheet = SpreadsheetApp.create(
    ODOO_INSPECTOR_CONFIG.FILE_NAME +
    " - " +
    Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      "yyyy-MM-dd HH-mm"
    )
  );

  const errors = [];

  /****************************************
   * 1. CUSTOM MODELS
   ****************************************/

  const models = inspectorRunSafely_(
    "CUSTOM MODELS",
    errors,
    function() {

      return odooSearchReadAll_(
        connection,
        "ir.model",
        [
          ["state", "=", "manual"]
        ],
        [
          "id",
          "model",
          "name",
          "info",
          "state"
        ],
        "model asc"
      );

    }
  );

  /****************************************
   * 2. CUSTOM FIELDS
   ****************************************/

  const fields = inspectorRunSafely_(
    "CUSTOM FIELDS",
    errors,
    function() {

      return odooSearchReadAll_(
        connection,
        "ir.model.fields",
        [
          ["state", "=", "manual"]
        ],
        [
          "id",
          "model",
          "name",
          "field_description",
          "ttype",
          "relation",
          "relation_field",
          "required",
          "readonly",
          "store",
          "index",
          "state",
          "selection",
          "related",
          "help",
          "compute",
          "depends"
        ],
        "model asc, name asc"
      );

    }
  );


  /****************************************
   * 3. WRITE MODEL INVENTORY
   ****************************************/

  inspectorWriteTab_(
    spreadsheet,
    ODOO_INSPECTOR_CONFIG.MODEL_SHEET,
    [
      "MODEL ID",
      "TECHNICAL MODEL NAME",
      "MODEL LABEL",
      "DESCRIPTION / INFO",
      "STATE"
    ],
    models.map(function(record) {

      return [
        record.id,
        record.model,
        record.name,
        record.info,
        record.state
      ];

    })
  );


  /****************************************
   * 4. WRITE FIELD INVENTORY
   ****************************************/

  inspectorWriteTab_(
    spreadsheet,
    ODOO_INSPECTOR_CONFIG.FIELD_SHEET,
    [
      "FIELD ID",
      "MODEL",
      "TECHNICAL FIELD NAME",
      "FIELD LABEL",
      "FIELD TYPE",
      "RELATED MODEL",
      "RELATION FIELD",
      "REQUIRED",
      "READONLY",
      "STORED",
      "INDEXED",
      "STATE",
      "SELECTION OPTIONS",
      "RELATED DEFINITION",
      "HELP DESCRIPTION",
      "COMPUTE DEFINITION",
      "DEPENDENCIES"
    ],
    fields.map(function(record) {

      return [
        record.id,
        record.model,
        record.name,
        record.field_description,
        record.ttype,
        record.relation,
        record.relation_field,
        inspectorYesNo_(record.required),
        inspectorYesNo_(record.readonly),
        inspectorYesNo_(record.store),
        inspectorYesNo_(record.index),
        record.state,
        inspectorStringify_(record.selection),
        inspectorStringify_(record.related),
        record.help,
        inspectorStringify_(record.compute),
        inspectorStringify_(record.depends)
      ];

    })
  );


  /****************************************
   * 5. CHECK AUTOMATION MODELS
   ****************************************/

  const automationModels = [
    "base.automation",
    "ir.actions.server",
    "ir.cron"
  ];

  const availableModels = inspectorRunSafely_(
    "AUTOMATION MODEL CHECK",
    errors,
    function() {

      return odooSearchReadAll_(
        connection,
        "ir.model",
        [
          ["model", "in", automationModels]
        ],
        ["model", "name"],
        "model asc"
      );

    }
  );

  const availableModelNames = availableModels.map(
    function(record) {
      return record.model;
    }
  );


  /****************************************
   * 6. AUTOMATED ACTION RULES
   ****************************************/

  const automationCandidates = [
    "name",
    "active",
    "model_id",
    "trigger",
    "trigger_field_ids",
    "filter_domain",
    "filter_pre_domain",
    "trg_field_ref",
    "trg_selection_field_id",
    "on_change_field_ids",
    "action_server_ids",
    "webhook_url",
    "webhook_field_ids",
    "webhook_uuid",
    "last_run",
    "create_date",
    "write_date",
    "create_uid",
    "write_uid"
  ];

  const automations = inspectorReadDynamicModel_(
    connection,
    "base.automation",
    automationCandidates,
    availableModelNames,
    errors
  );


  /****************************************
   * 7. SERVER ACTIONS
   ****************************************/

  const serverActionCandidates = [
    "name",
    "active",
    "model_id",
    "state",
    "usage",
    "code",
    "sequence",
    "crud_model_id",
    "link_field_id",
    "update_field_id",
    "update_path",
    "value",
    "evaluation_type",
    "webhook_url",
    "webhook_method",
    "webhook_type",
    "webhook_field_ids",
    "groups_id",
    "create_date",
    "write_date",
    "create_uid",
    "write_uid"
  ];

  const serverActions = inspectorReadDynamicModel_(
    connection,
    "ir.actions.server",
    serverActionCandidates,
    availableModelNames,
    errors
  );


  /****************************************
   * 8. SCHEDULED ACTIONS / CRON
   ****************************************/

  const cronCandidates = [
    "name",
    "active",
    "model_id",
    "state",
    "code",
    "interval_number",
    "interval_type",
    "numbercall",
    "doall",
    "nextcall",
    "priority",
    "user_id",
    "create_date",
    "write_date",
    "create_uid",
    "write_uid"
  ];

  const cronActions = inspectorReadDynamicModel_(
    connection,
    "ir.cron",
    cronCandidates,
    availableModelNames,
    errors
  );


  /****************************************
   * 9. WRITE AUTOMATION INVENTORIES
   ****************************************/

  inspectorWriteDynamicTab_(
    spreadsheet,
    ODOO_INSPECTOR_CONFIG.AUTOMATION_SHEET,
    automations
  );

  inspectorWriteDynamicTab_(
    spreadsheet,
    ODOO_INSPECTOR_CONFIG.SERVER_ACTION_SHEET,
    serverActions
  );

  inspectorWriteDynamicTab_(
    spreadsheet,
    ODOO_INSPECTOR_CONFIG.CRON_SHEET,
    cronActions
  );


  /****************************************
   * 10. WRITE ERRORS
   ****************************************/

  inspectorWriteTab_(
    spreadsheet,
    ODOO_INSPECTOR_CONFIG.ERROR_SHEET,
    [
      "INSPECTION SECTION",
      "ERROR MESSAGE"
    ],
    errors.map(function(error) {
      return [
        error.section,
        error.message
      ];
    })
  );


  /****************************************
   * 11. FINAL OUTPUT
   ****************************************/

  const spreadsheetUrl = spreadsheet.getUrl();

  console.log("==================================");
  console.log("ODOO INSPECTION COMPLETED");
  console.log("==================================");

  console.log("Custom models: " + models.length);
  console.log("Custom fields: " + fields.length);
  console.log("Automation rules: " + automations.length);
  console.log("Server actions: " + serverActions.length);
  console.log("Scheduled actions: " + cronActions.length);
  console.log("Inspection errors: " + errors.length);

  console.log("GOOGLE SPREADSHEET LINK:");
  console.log(spreadsheetUrl);

  return {
    success: true,
    modelCount: models.length,
    fieldCount: fields.length,
    automationCount: automations.length,
    serverActionCount: serverActions.length,
    cronCount: cronActions.length,
    errorCount: errors.length,
    spreadsheetUrl: spreadsheetUrl
  };

}


/****************************************************
 * READ MODEL USING AVAILABLE METADATA FIELDS
 ****************************************************/

function inspectorReadDynamicModel_(
  connection,
  modelName,
  candidateFields,
  availableModels,
  errors
) {

  if (availableModels.indexOf(modelName) === -1) {

    errors.push({
      section: modelName,
      message: "Model is not installed or is not visible."
    });

    return [];
  }

  try {

    const metadata = odooSearchReadAll_(
      connection,
      "ir.model.fields",
      [
        ["model", "=", modelName]
      ],
      [
        "name"
      ],
      "name asc"
    );

    const availableFields = metadata.map(
      function(field) {
        return field.name;
      }
    );

    const selectedFields = candidateFields.filter(
      function(fieldName) {
        return availableFields.indexOf(fieldName) !== -1;
      }
    );

    const records = odooSearchReadAll_(
      connection,
      modelName,
      [],
      selectedFields,
      "id asc"
    );

    return records;

  } catch (error) {

    errors.push({
      section: modelName,
      message: String(error.message || error)
    });

    console.log(
      "Unable to inspect " + modelName +
      ": " + error
    );

    return [];

  }

}


/****************************************************
 * SAFE EXECUTION
 ****************************************************/

function inspectorRunSafely_(
  section,
  errors,
  callback
) {

  try {

    return callback() || [];

  } catch (error) {

    errors.push({
      section: section,
      message: String(error.message || error)
    });

    console.log(
      "Inspection error - " +
      section +
      ": " +
      error
    );

    return [];

  }

}


/****************************************************
 * WRITE STANDARD TAB
 ****************************************************/

function inspectorWriteTab_(
  spreadsheet,
  sheetName,
  headers,
  rows
) {

  let sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {

    if (spreadsheet.getSheets().length === 1 &&
        spreadsheet.getSheets()[0].getLastRow() === 0) {

      sheet = spreadsheet.getSheets()[0];
      sheet.setName(sheetName);

    } else {

      sheet = spreadsheet.insertSheet(sheetName);

    }

  }

  sheet.clearContents();

  const allRows = [headers].concat(
    rows.map(function(row) {
      return row.map(inspectorCellValue_);
    })
  );

  sheet.getRange(
    1,
    1,
    allRows.length,
    headers.length
  ).setValues(allRows);

  inspectorFormatSheet_(sheet, headers.length);

}


/****************************************************
 * WRITE DYNAMIC TAB
 ****************************************************/

function inspectorWriteDynamicTab_(
  spreadsheet,
  sheetName,
  records
) {

  const headers = ["ODOO RECORD ID"];

  records.forEach(function(record) {

    Object.keys(record).forEach(function(key) {

      if (headers.indexOf(key) === -1) {
        headers.push(key);
      }

    });

  });

  const rows = records.map(function(record) {

    return headers.map(function(header) {

      if (header === "ODOO RECORD ID") {
        return record.id || "";
      }

      return inspectorCellValue_(record[header]);

    });

  });

  inspectorWriteTab_(
    spreadsheet,
    sheetName,
    headers,
    rows
  );

}


/****************************************************
 * FORMAT SHEET
 ****************************************************/

function inspectorFormatSheet_(
  sheet,
  columnCount
) {

  sheet.setFrozenRows(1);

  sheet.getRange(
    1,
    1,
    1,
    columnCount
  )
    .setFontWeight("bold")
    .setBackground("#26364a")
    .setFontColor("#ffffff");

  sheet.autoResizeColumns(1, columnCount);

  sheet.getDataRange().setVerticalAlignment("top");

}


/****************************************************
 * CONVERT VALUES FOR GOOGLE SHEETS
 ****************************************************/

function inspectorCellValue_(value) {

  if (
    value === null ||
    value === undefined ||
    value === false
  ) {
    return value === false ? "FALSE" : "";
  }

  if (Array.isArray(value) || typeof value === "object") {
    return inspectorStringify_(value);
  }

  return value;

}


/****************************************************
 * YES / NO
 ****************************************************/

function inspectorYesNo_(value) {

  return value === true ? "YES" : "NO";

}


/****************************************************
 * SAFE STRINGIFY
 ****************************************************/

function inspectorStringify_(value) {

  if (
    value === null ||
    value === undefined ||
    value === false
  ) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  try {

    return JSON.stringify(value);

  } catch (error) {

    return String(value);

  }

}
