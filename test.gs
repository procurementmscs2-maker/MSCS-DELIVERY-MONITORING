
/**
 * TEMPORARY ODOO SCHEMA DIAGNOSTIC
 * Checks whether the new Odoo models and fields
 * match the existing Delivery Monitoring System code.
 * READ-ONLY: Does not create, update, or delete records.
 */
function inspectOdooSchema() {
  const connection = odooGetConnection_();

  const expected = {
    x_delivery_records: {
      x_name: "char",
      x_active: "boolean",
      x_studio_invoice_number: "char",
      x_studio_sales_order_number: "char",
      x_studio_customer_name: "char",
      x_studio_sales_representative: null,
      x_studio_delivery_date: "date",
      x_studio_area: "char",
      x_studio_driver: null,
      x_studio_drivers: "many2many",
      x_studio_helper_1: "many2many",
      x_studio_truck: "char",
      x_studio_truck_1: "many2one",
      x_studio_trip_id: "char",
      x_studio_delivery_type: "selection",
      x_studio_status: "selection",
      x_studio_delivery_remarks: "text",
      x_studio_return_to_area_today: "boolean",
      x_studio_stage_id: "many2one",
      x_studio_status_timestamp: "datetime",
      x_studio_departed: "datetime",
      x_studio_in_transit: "datetime",
      x_studio_arrived: "datetime"
    },

    x_delivery_helpers: {
      x_name: "char",
      x_studio_helper_name: "char",
      x_active: "boolean"
    },

    x_delivery_drivers: {
      x_name: "char"
    },

    x_delivery_trucks: {
      x_name: "char"
    },

    x_delivery_photos: {
      x_name: "char",
      x_studio_photo_name: "char",
      x_studio_delivery_record: "many2one",
      x_studio_delivery_image: "binary"
    },

    x_delivery_audit_logs: {
      x_name: "char",
      x_studio_action: "selection",
      x_studio_change_justification: "text",
      x_studio_deliver_monitoring_timestamp: "datetime",
      x_studio_delivery_record: "many2one",
      x_studio_field: "char",
      x_studio_invoice_number: "char",
      x_studio_old_value: "text",
      x_studio_new_value: "text",
      x_studio_transaction_id: "char",
      x_studio_user: "char",
      x_studio_user_role: "selection"
    }
  };

  const report = [];

  Object.keys(expected).forEach(function(model) {
    Logger.log("================================");
    Logger.log("MODEL: " + model);

    try {
      const actual = odooExecuteKw_(
        connection,
        model,
        "fields_get",
        [],
        {
          attributes: [
            "string",
            "type",
            "relation",
            "required",
            "selection"
          ]
        }
      );

      const modelReport = {
        model: model,
        exists: true,
        missing: [],
        mismatched: [],
        correct: []
      };

      Object.keys(expected[model]).forEach(function(field) {
        const expectedType = expected[model][field];
        const actualField = actual[field];

        if (!actualField) {
          modelReport.missing.push(field);
          Logger.log("MISSING: " + field);
          return;
        }

        const actualType = actualField.type;

        if (expectedType && expectedType !== actualType) {
          modelReport.mismatched.push({
            field: field,
            expected: expectedType,
            actual: actualType,
            label: actualField.string,
            relation: actualField.relation || ""
          });

          Logger.log(
            "TYPE MISMATCH: " + field +
            " | Expected: " + expectedType +
            " | Actual: " + actualType
          );
        } else {
          modelReport.correct.push({
            field: field,
            type: actualType,
            label: actualField.string,
            relation: actualField.relation || ""
          });

          Logger.log(
            "FOUND: " + field +
            " | Type: " + actualType +
            " | Label: " + actualField.string +
            (actualField.relation
              ? " | Related Model: " + actualField.relation
              : "")
          );
        }
      });

      report.push(modelReport);

    } catch (error) {
      report.push({
        model: model,
        exists: false,
        error: error.message
      });

      Logger.log("MODEL ERROR: " + error.message);
    }
  });

  Logger.log("================================");
  Logger.log("COMPLETE ODOO SCHEMA REPORT");
  Logger.log(JSON.stringify(report, null, 2));

  return report;
}



/**
 * TEST: Read invoices from Odoo.
 * READ-ONLY: Does not create, update, or delete anything.
 */
function testInvoiceSync() {
  const connection = odooGetConnection_();
  const model = "account.move";
  const fieldName = "x_studio_delivery_type";

  Logger.log("===== INVOICE SYNC TEST =====");

  // 1. Check whether the Delivery Type field exists.
  const fieldInfo = odooExecuteKw_(
    connection,
    model,
    "fields_get",
    [[fieldName]],
    {
      attributes: ["string", "type", "selection"]
    }
  );

  if (!fieldInfo[fieldName]) {
    Logger.log("ERROR: Delivery Type field not found!");
    return;
  }

  Logger.log("FIELD FOUND: " + fieldName);
  Logger.log("FIELD TYPE: " + fieldInfo[fieldName].type);
  Logger.log(
    "SELECTION OPTIONS: " +
    JSON.stringify(fieldInfo[fieldName].selection)
  );

  // 2. Find customer invoices with a Delivery Type value.
  const domain = [
    ["move_type", "=", "out_invoice"],
    [fieldName, "!=", false]
  ];

  const invoices = odooExecuteKw_(
    connection,
    model,
    "search_read",
    [domain],
    {
      fields: [
        "id",
        "name",
        "partner_id",
        "invoice_date",
        "state",
        fieldName
      ],
      limit: 50,
      order: "id desc"
    }
  );

  Logger.log("INVOICES FOUND: " + invoices.length);
  Logger.log(JSON.stringify(invoices, null, 2));

  Logger.log("===== TEST COMPLETE =====");

  return invoices;
}



function checkInvoiceRelationship() {
  const connection = odooGetConnection_();

  const fields = odooExecuteKw_(
    connection,
    "x_delivery_records",
    "fields_get",
    [["x_studio_account_move_id"]],
    {
      attributes: ["string", "type", "relation"]
    }
  );

  Logger.log(
    JSON.stringify(fields.x_studio_account_move_id || "FIELD NOT FOUND", null, 2)
  );
}


function inspectDeliveryRecordsFields() {
  const connection = odooGetConnection_();
  const model = 'x_delivery_records';

  const fields = odooExecuteKw_(
    connection,
    model,
    'fields_get',
    [],
    {
      attributes: [
        'string',
        'type',
        'relation',
        'required',
        'selection'
      ]
    }
  );

  const result = Object.entries(fields).map(([name, info]) => ({
    technicalName: name,
    label: info.string,
    type: info.type,
    relation: info.relation || '',
    required: info.required,
    selection: info.selection || []
  }));

  Logger.log(JSON.stringify(result, null, 2));
}


function inspectDeliveryRecordsImportantFields() {
  const connection = odooGetConnection_();

  const fields = odooExecuteKw_(
    connection,
    'x_delivery_records',
    'fields_get',
    [],
    {
      attributes: [
        'string',
        'type',
        'relation',
        'required',
        'selection'
      ]
    }
  );

  const importantFields = [
    'x_name',
    'x_active',
    'x_studio_account_move_id',
    'x_studio_invoice_number',
    'x_studio_sales_order_number',
    'x_studio_customer_name',
    'x_studio_sales_representative',
    'x_studio_date',
    'x_studio_delivery_date',
    'x_studio_delivery_type',
    'x_studio_status',
    'x_studio_area',
    'x_studio_driver',
    'x_studio_truck',
    'x_studio_trip_id'
  ];

  const result = importantFields.map(name => {
    const field = fields[name];

    return {
      technicalName: name,
      exists: !!field,
      label: field?.string || '',
      type: field?.type || '',
      relation: field?.relation || '',
      required: field?.required || false,
      selection: field?.selection || []
    };
  });

  Logger.log(JSON.stringify(result, null, 2));
}



function inspectInvoiceFieldsForDelivery() {
  const connection = odooGetConnection_();

  const fields = odooExecuteKw_(
    connection,
    'account.move',
    'fields_get',
    [],
    {
      attributes: [
        'string',
        'type',
        'relation',
        'required',
        'selection'
      ]
    }
  );

  const keywords = [
    'delivery',
    'invoice',
    'sales',
    'origin',
    'partner',
    'date'
  ];

  const result = Object.entries(fields)
    .filter(([name, info]) =>
      keywords.some(keyword =>
        name.toLowerCase().includes(keyword) ||
        (info.string || '').toLowerCase().includes(keyword)
      )
    )
    .map(([name, info]) => ({
      technicalName: name,
      label: info.string,
      type: info.type,
      relation: info.relation || '',
      required: info.required,
      selection: info.selection || []
    }));

  Logger.log(JSON.stringify(result, null, 2));
}



function inspectExactInvoiceFields() {
  const connection = odooGetConnection_();

  const names = [
    'name',
    'partner_id',
    'invoice_origin',
    'invoice_user_id',
    'delivery_date',
    'x_studio_delivery_type',
    'move_type',
    'state'
  ];

  const fields = odooExecuteKw_(
    connection,
    'account.move',
    'fields_get',
    [names],
    {
      attributes: [
        'string',
        'type',
        'relation',
        'required',
        'selection'
      ]
    }
  );

  Logger.log(JSON.stringify(fields, null, 2));
}
