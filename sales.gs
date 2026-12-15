

/****************************************************
 * SHARED REMARKS DASHBOARD
 *
 * Roles:
 * Sales       - sees own assigned invoices only
 * Controller  - sees all active invoices
 * Accounting  - sees all active invoices
 * Operations  - sees all active invoices
 * Logistics   - sees all active invoices
 *
 * Uses existing Odoo Delivery Records and Audit Logs.
 ****************************************************/

const SALES_CONFIG = {
  MODEL: "x_delivery_records",
  AUDIT_MODEL: "x_delivery_audit_logs",

  AUDIT_ACTION: "UPDATE",

  ROLES: {
    SALES: {
      roles: ["SALES", "SALES REP", "SALES REPRESENTATIVE"],
      displayName: "Sales Representative",
      auditRole: "Sales",
      remarkField: "x_studio_sales_representative_remarks",
      timeField: "x_studio_sales_update_time",
      auditFieldLabel: "Sales Representative Remarks",
      ownInvoicesOnly: true
    },

    CONTROLLER: {
      roles: ["CONTROLLER"],
      displayName: "Controller",
      auditRole: "Controller",
      remarkField: "x_studio_inventory_controller_remarks_1",
      timeField: "x_studio_ic_1_update_time",
      auditFieldLabel: "Inventory Controller Remarks",
      ownInvoicesOnly: false
    },

    ACCOUNTING: {
      roles: ["ACCOUNTING"],
      displayName: "Accounting",
      auditRole: "Accounting",
      remarkField: "x_studio_accounting_remarks",
      timeField: "x_studio_accounting_update_time",
      auditFieldLabel: "Accounting Remarks",
      ownInvoicesOnly: false
    },

    OPERATIONS: {
      roles: ["OPERATIONS"],
      displayName: "Operations",
      auditRole: "Operations",
      remarkField: "x_studio_operations_remarks",
      timeField: "x_studio_operations_update_time",
      auditFieldLabel: "Operations Remarks",
      ownInvoicesOnly: false
    },

    LOGISTICS: {
      roles: ["LOGISTICS"],
      displayName: "Logistics",
      auditRole: "Logistics",
      remarkField: "x_studio_logistics_remarks",
      timeField: "x_studio_logisticks_update_time",
      auditFieldLabel: "Logistics Remarks",
      ownInvoicesOnly: false
    }
  }
};


/****************************************************
 * GENERAL HELPERS
 ****************************************************/

function salesNormalizeName_(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}


function salesNormalizeRole_(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}


function salesGetRoleConfig_(role) {
  const normalizedRole = salesNormalizeRole_(role);

  const roleKeys = Object.keys(SALES_CONFIG.ROLES);

  for (let i = 0; i < roleKeys.length; i++) {
    const config = SALES_CONFIG.ROLES[roleKeys[i]];

    if (config.roles.includes(normalizedRole)) {
      return config;
    }
  }

  return null;
}


/****************************************************
 * USER VALIDATION
 ****************************************************/

function salesValidateUser_(token) {
  const user = getSessionUser(token);

  if (!user) {
    throw new Error(
      "Your session has expired. Please log in again."
    );
  }

  const roleConfig = salesGetRoleConfig_(user.role);

  if (!roleConfig) {
    throw new Error(
      "You are not authorized to access the Remarks Dashboard."
    );
  }

  const fullName = String(user.fullName || "").trim();

  if (!fullName) {
    throw new Error(
      "Your account needs a FULL NAME. Contact your administrator."
    );
  }

  return {
    user: user,
    fullName: fullName,
    role: roleConfig.auditRole,
    roleConfig: roleConfig
  };
}


/****************************************************
 * GET SHARED DASHBOARD DATA
 ****************************************************/

function getSalesDashboardData(token) {
  const access = salesValidateUser_(token);
  const connection = odooGetConnection_();

  const remarkField = access.roleConfig.remarkField;
  const timeField = access.roleConfig.timeField;

  const records = odooSearchReadAll_(
    connection,
    SALES_CONFIG.MODEL,
    [["x_active", "=", true]],
    [
      "id",
      "x_name",
      "x_studio_invoice_number",
      "x_studio_sales_order_number",
      "x_studio_customer_name",
      "x_studio_sales_representative",
      "x_studio_delivery_date",
      "x_studio_area",
      "x_studio_truck",
      "x_studio_driver",
      "x_studio_helper_1",
      "x_studio_trip_id",
      "x_studio_status",
      remarkField,
      timeField
    ],
    "id desc"
  );

  let visibleRecords = records;

  // Sales Representatives can only see their own invoices.
  // Department roles can see all active invoices.
  if (access.roleConfig.ownInvoicesOnly) {
    const targetName = salesNormalizeName_(access.fullName);

    visibleRecords = records.filter(function(record) {
      const representative = odooGetRelationName_(
        record.x_studio_sales_representative
      );

      return (
        salesNormalizeName_(representative) === targetName
      );
    });
  }

  const mappedRecords = visibleRecords.map(function(record) {
    return {
      id: record.id,

      invoiceNumber:
        record.x_studio_invoice_number ||
        record.x_name ||
        "",

      salesOrderNumber:
        record.x_studio_sales_order_number || "",

      customerName:
        record.x_studio_customer_name || "",

      salesRepresentative:
        odooGetRelationName_(
          record.x_studio_sales_representative
        ),

      deliveryDate:
        record.x_studio_delivery_date || "",

      area:
        record.x_studio_area || "",

      truck:
        odooGetRelationName_(record.x_studio_truck),

      driver:
        odooGetRelationName_(record.x_studio_driver),

      tripId:
        record.x_studio_trip_id || "",

      status:
        record.x_studio_status || "",

      latestRemark:
        record[remarkField] || "",

      latestRemarkTime:
        record[timeField] || ""
    };
  });

  return {
    success: true,
    fullName: access.fullName,
    role: access.role,
    displayRole: access.roleConfig.displayName,
    ownInvoicesOnly: access.roleConfig.ownInvoicesOnly,
    totalCount: mappedRecords.length,
    records: mappedRecords
  };
}


/****************************************************
 * GET AND VALIDATE DELIVERY RECORD
 ****************************************************/

function salesGetRecordForRemark_(connection, recordId, access) {
  const config = access.roleConfig;

  const records = odooSearchReadAll_(
    connection,
    SALES_CONFIG.MODEL,
    [["id", "=", recordId]],
    [
      "id",
      "x_name",
      "x_studio_invoice_number",
      "x_studio_sales_representative",
      config.remarkField,
      config.timeField
    ],
    "id desc"
  );

  if (!records.length) {
    throw new Error(
      "The Delivery Record could not be found."
    );
  }

  const record = records[0];

  // Only Sales Representatives have an invoice ownership restriction.
  if (config.ownInvoicesOnly) {
    const representative = odooGetRelationName_(
      record.x_studio_sales_representative
    );

    if (
      salesNormalizeName_(representative) !==
      salesNormalizeName_(access.fullName)
    ) {
      throw new Error(
        "You are not authorized to update this invoice."
      );
    }
  }

  return record;
}


/****************************************************
 * ADD NEW REMARK
 *
 * Each submission:
 * 1. Updates only the logged-in role's remark field.
 * 2. Updates that role's timestamp.
 * 3. Creates a separate Odoo audit log.
 * 4. Rolls back the Delivery Record if audit creation fails.
 ****************************************************/

function addSalesRemark(token, recordId, remark) {
  const access = salesValidateUser_(token);

  recordId = Number(recordId);
  remark = String(remark || "").trim();

  if (!Number.isInteger(recordId) || recordId <= 0) {
    throw new Error("Invalid Delivery Record ID.");
  }

  if (!remark) {
    throw new Error(
      "Please enter a remark before submitting."
    );
  }

  if (remark.length > 2000) {
    throw new Error(
      "Remark must not exceed 2,000 characters."
    );
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(15000)) {
    throw new Error(
      "Another update is being processed. Please try again."
    );
  }

  try {
    const connection = odooGetConnection_();
    const config = access.roleConfig;

    const record = salesGetRecordForRemark_(
      connection,
      recordId,
      access
    );

    const invoiceNumber =
      record.x_studio_invoice_number ||
      record.x_name ||
      String(recordId);

    const oldRemark =
      record[config.remarkField] || "";

    const oldTimestamp =
      record[config.timeField] || false;

    const timestamp = odooGetAuditTimestamp_();
    const transactionId = Utilities.getUuid();

    // Update only the logged-in role's fields.
    const updateValues = {};

    updateValues[config.remarkField] = remark;
    updateValues[config.timeField] = timestamp;

    const writeResult = odooExecuteKw_(
      connection,
      SALES_CONFIG.MODEL,
      "write",
      [[recordId], updateValues]
    );

    if (writeResult !== true) {
      throw new Error(
        "Odoo could not save the new remark."
      );
    }

    // Create a separate audit entry.
    const auditRow = {
      x_name:
        invoiceNumber + " - " + config.auditFieldLabel,

      x_studio_action:
        SALES_CONFIG.AUDIT_ACTION,

      x_studio_change_justification:
        remark,

      x_studio_deliver_monitoring_timestamp:
        timestamp,

      x_studio_delivery_record:
        recordId,

      x_studio_field:
        config.auditFieldLabel,

      x_studio_invoice_number:
        invoiceNumber,

      x_studio_old_value:
        oldRemark,

      x_studio_new_value:
        remark,

      x_studio_transaction_id:
        transactionId,

      x_studio_user:
        access.fullName || access.user.username,

      x_studio_user_role:
        config.auditRole
    };

    try {
      odooCreateAuditLogs_(
        connection,
        [auditRow]
      );

    } catch (auditError) {
      // Restore only the fields changed by this submission.
      const rollbackValues = {};

      rollbackValues[config.remarkField] =
        oldRemark || false;

      rollbackValues[config.timeField] =
        oldTimestamp;

      try {
        odooExecuteKw_(
          connection,
          SALES_CONFIG.MODEL,
          "write",
          [[recordId], rollbackValues]
        );

      } catch (rollbackError) {
        console.error(
          "REMARK ROLLBACK FAILED: " +
          rollbackError.message
        );

        throw new Error(
          "Audit creation failed AND rollback failed. " +
          "Please inspect the Delivery Record immediately. " +
          "Audit error: " + auditError.message +
          ". Rollback error: " + rollbackError.message
        );
      }

      throw new Error(
        "The remark could not be recorded in the audit log. " +
        "The update was rolled back. Details: " +
        auditError.message
      );
    }

    return {
      success: true,
      message: "New remark saved successfully.",
      remark: remark,
      timestamp: timestamp
    };

  } finally {
    lock.releaseLock();
  }
}


/****************************************************
 * GET REMARK HISTORY
 *
 * Returns only the logged-in role's remark history.
 ****************************************************/

function getSalesRemarkHistory(token, recordId) {
  const access = salesValidateUser_(token);

  recordId = Number(recordId);

  if (!Number.isInteger(recordId) || recordId <= 0) {
    throw new Error("Invalid Delivery Record ID.");
  }

  const connection = odooGetConnection_();
  const config = access.roleConfig;

  // Verify that the record exists and, for Sales,
  // that it belongs to the logged-in representative.
  const record = salesGetRecordForRemark_(
    connection,
    recordId,
    access
  );

  const invoiceNumber =
    record.x_studio_invoice_number ||
    record.x_name ||
    "";

  // Retrieve only this role's audit entries.
  const logs = odooSearchReadAll_(
    connection,
    SALES_CONFIG.AUDIT_MODEL,
    [
      ["x_studio_delivery_record", "=", recordId],
      ["x_studio_field", "=", config.auditFieldLabel]
    ],
    [
      "id",
      "x_name",
      "x_studio_action",
      "x_studio_change_justification",
      "x_studio_deliver_monitoring_timestamp",
      "x_studio_delivery_record",
      "x_studio_field",
      "x_studio_invoice_number",
      "x_studio_new_value",
      "x_studio_old_value",
      "x_studio_transaction_id",
      "x_studio_user",
      "x_studio_user_role"
    ],
    "x_studio_deliver_monitoring_timestamp desc, id desc"
  );

  return {
    success: true,

    recordId: recordId,

    invoiceNumber: invoiceNumber,

    role: config.auditRole,

    totalCount: logs.length,

    history: logs.map(function(log) {
      return {
        id: log.id,

        remark:
          log.x_studio_new_value || "",

        previousRemark:
          log.x_studio_old_value || "",

        timestamp:
          log.x_studio_deliver_monitoring_timestamp || "",

        user:
          log.x_studio_user || "",

        role:
          log.x_studio_user_role || "",

        action:
          log.x_studio_action || ""
      };
    })
  };
}
