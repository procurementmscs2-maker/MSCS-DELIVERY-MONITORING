
/****************************************************
 * INSPECT ODOO DELIVERY MODEL
 ****************************************************/

function inspectDeliveryModel() {
  const connection = odooGetConnection_();

  const fields = odooExecuteKw_(
    connection,
    "x_delivery",
    "fields_get",
    [],
    {
      attributes: [
        "string",
        "type",
        "relation",
        "required",
        "readonly",
        "selection"
      ]
    }
  );

  Logger.log("======================================");
  Logger.log("ODOO DELIVERY MODEL INSPECTION");
  Logger.log("Model: x_delivery");
  Logger.log("======================================");

  Object.keys(fields).sort().forEach(function(fieldName) {
    const field = fields[fieldName];

    Logger.log(
      fieldName +
      " | Label: " + field.string +
      " | Type: " + field.type +
      " | Relation: " + (field.relation || "-") +
      " | Required: " + field.required +
      " | Readonly: " + field.readonly
    );

    if (field.selection) {
      Logger.log(
        "   Selection: " + JSON.stringify(field.selection)
      );
    }
  });

  Logger.log("======================================");
  Logger.log("TOTAL FIELDS: " + Object.keys(fields).length);
  Logger.log("======================================");

  return fields;
}





/****************************************************
 * FIND DELIVERY-RELATED ODOO MODELS
 ****************************************************/

function findDeliveryModels() {
  const connection = odooGetConnection_();

  const models = odooExecuteKw_(
    connection,
    "ir.model",
    "search_read",
    [[
      ["model", "ilike", "delivery"]
    ]],
    {
      fields: [
        "name",
        "model",
        "state"
      ],
      order: "model asc"
    }
  );

  Logger.log("==================================");
  Logger.log("DELIVERY-RELATED ODOO MODELS");
  Logger.log("==================================");

  models.forEach(function(item) {
    Logger.log(
      "Name: " + item.name +
      " | Technical Model: " + item.model +
      " | State: " + item.state
    );
  });

  Logger.log("TOTAL MODELS: " + models.length);

  return models;
}



/****************************************************
 * INSPECT DELIVERY RECORDS FIELDS
 ****************************************************/

function inspectDeliveryRecords() {
  const connection = odooGetConnection_();

  const fields = odooExecuteKw_(
    connection,
    "x_delivery_records",
    "fields_get",
    [],
    {
      attributes: [
        "string",
        "type",
        "relation",
        "required",
        "readonly",
        "selection"
      ]
    }
  );

  Logger.log("======================================");
  Logger.log("DELIVERY RECORDS MODEL");
  Logger.log("Technical Model: x_delivery_records");
  Logger.log("======================================");

  Object.keys(fields).sort().forEach(function(fieldName) {
    const field = fields[fieldName];

    Logger.log(
      fieldName +
      " | Label: " + field.string +
      " | Type: " + field.type +
      " | Relation: " + (field.relation || "-") +
      " | Required: " + field.required +
      " | Readonly: " + field.readonly
    );

    if (field.selection) {
      Logger.log(
        "   Selection: " + JSON.stringify(field.selection)
      );
    }
  });

  Logger.log("--------------------------------------");
  Logger.log("TOTAL FIELDS: " + Object.keys(fields).length);
  Logger.log("======================================");

  return fields;
}



function testReadDeliveryRecords() {
  const connection = odooGetConnection_();

  const records = odooExecuteKw_(
    connection,
    "x_delivery_records",
    "search_read",
    [[]],
    {
      fields: [
        "id",
        "x_name",
        "x_studio_invoice_number",
        "x_studio_sales_order_number",
        "x_studio_customer_name",
        "x_studio_date",
        "x_studio_delivery_date",
        "x_studio_driver",
        "x_studio_helper",
        "x_studio_helper_1",
        "x_studio_status",
        "x_studio_stage_id"
      ],
      limit: 5,
      order: "id desc"
    }
  );

  Logger.log(JSON.stringify(records, null, 2));

  return records;
}

function inspectDeliveryHelpers() {
  const connection = odooGetConnection_();

  const fields = odooExecuteKw_(
    connection,
    "x_delivery_helpers",
    "fields_get",
    [[]],
    {
      attributes: [
        "string",
        "type",
        "relation",
        "required",
        "readonly"
      ]
    }
  );

  Logger.log(JSON.stringify(fields, null, 2));

  return fields;
}

function testReadDeliveryHelpers() {
  const connection = odooGetConnection_();

  const helpers = odooExecuteKw_(
    connection,
    "x_delivery_helpers",
    "search_read",
    [[]],
    {
      fields: [
        "id",
        "x_name",
        "x_studio_helper_name",
        "x_studio_contact_number",
        "x_active"
      ],
      limit: 50,
      order: "id asc"
    }
  );

  Logger.log(JSON.stringify(helpers, null, 2));

  return helpers;
}



/****************************************************
 * AUDIT LOG MODEL INSPECTION
 ****************************************************/

/**
 * Inspect the existing Odoo Delivery Audit Logs fields.
 * This function only reads field definitions.
 * It does not create or modify any Odoo records.
 */
function inspectDeliveryAuditLogFields() {

  const connection = odooGetConnection_();

  const fields = odooSearchReadAll_(
    connection,
    "ir.model.fields",
    [["model", "=", "x_delivery_audit_logs"]],
    [
      "name",
      "field_description",
      "ttype",
      "relation",
      "required"
    ],
    "name asc"
  );

  Logger.log("======================================");
  Logger.log("DELIVERY AUDIT LOG FIELDS");
  Logger.log("======================================");
  Logger.log(JSON.stringify(fields, null, 2));
  Logger.log("======================================");

  return fields;
}


function inspectAuditLogSelectionOptions() {

  const connection = odooGetConnection_();

  const fields = odooSearchReadAll_(
    connection,
    "ir.model.fields",
    [[
      "model", "=", "x_delivery_audit_logs"
    ]],
    [
      "name",
      "field_description",
      "ttype",
      "selection"
    ],
    "name asc"
  );

  const selectedFields = fields.filter(function(field) {
    return (
      field.name === "x_studio_action" ||
      field.name === "x_studio_user_role"
    );
  });

  Logger.log(
    "===== AUDIT LOG SELECTION OPTIONS ====="
  );

  Logger.log(
    JSON.stringify(selectedFields, null, 2)
  );

  return selectedFields;
}


function inspectDeliveryEditableFields() {

  const connection = odooGetConnection_();

  const fieldNames = [
    "x_studio_area",
    "x_studio_truck",
    "x_studio_driver",
    "x_studio_helper_1",
    "x_studio_delivery_date",
    "x_studio_status"
  ];

  const fields = odooSearchReadAll_(
    connection,
    "ir.model.fields",
    [
      ["model", "=", "x_delivery_records"],
      ["name", "in", fieldNames]
    ],
    [
      "name",
      "field_description",
      "ttype",
      "relation",
      "required",
      "readonly",
      "selection"
    ],
    "name asc"
  );

  Logger.log("===== DELIVERY EDITABLE FIELDS =====");
  Logger.log(JSON.stringify(fields, null, 2));

  return fields;
}




