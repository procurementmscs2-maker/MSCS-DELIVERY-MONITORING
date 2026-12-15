


/****************************************************
 * AUTHENTICATION
 ****************************************************/

/**
 * Login using username and password
 */
function login(username, password) {
  try {
    username = String(username || "").trim().toLowerCase();
    password = String(password || "");

    if (!username || !password) {
      return {
        success: false,
        message: "Please enter your username and password."
      };
    }

    const sheet = getUserSheet_();
    const data = sheet.getDataRange().getValues();

    if (data.length < CONFIG.FIRST_DATA_ROW) {
      return {
        success: false,
        message: "No user accounts found."
      };
    }

    const headers = data[CONFIG.HEADER_ROW - 1].map(
      h => String(h).trim().toUpperCase()
    );

    const col = {};
    headers.forEach((header, index) => {
      col[header] = index;
    });

    const required = [
      "USER ID", "FULL NAME", "USERNAME",
      "EMAIL", "ROLE", "STATUS", "PASSWORD"
    ];

    for (const field of required) {
      if (col[field] === undefined) {
        throw new Error("Missing user database column: " + field);
      }
    }

    const matches = [];

    for (let i = CONFIG.FIRST_DATA_ROW - 1;
         i < data.length; i++) {

      const row = data[i];

      if (
        String(row[col.USERNAME] || "").trim().toLowerCase()
        === username
      ) {
        matches.push({
          row: row,
          rowNumber: i + 1
        });
      }
    }

    if (matches.length !== 1) {
      return {
        success: false,
        message: "Invalid username or password."
      };
    }

    const record = matches[0];
    const user = record.row;

    const status = String(user[col.STATUS] || "")
      .trim().toUpperCase();

    if (status !== "ACTIVE") {
      return {
        success: false,
        message: "Your account is inactive. Contact your administrator."
      };
    }

    const storedPassword = String(
      user[col.PASSWORD] || ""
    );

    if (!verifyPassword_(password, storedPassword)) {
      return {
        success: false,
        message: "Invalid username or password."
      };
    }

    // Automatically upgrade a legacy plain-text password.
    if (!storedPassword.includes(":")) {
      const newHash = createPasswordHash_(password);

      sheet.getRange(
        record.rowNumber,
        col.PASSWORD + 1
      ).setValue(newHash);
    }

    const token = Utilities.getUuid();

    const safeUser = {
      userId: String(user[col["USER ID"]]),
      fullName: String(user[col["FULL NAME"]]),
      username: String(user[col.USERNAME]),
      email: String(user[col.EMAIL] || ""),
      role: String(user[col.ROLE] || "")
    };

    CacheService.getScriptCache().put(
      "session_" + token,
      JSON.stringify(safeUser),
      CONFIG.SESSION_TIMEOUT
    );

    return {
      success: true,
      token: token,
      user: safeUser
    };

  } catch (error) {
    console.error("Login error:", error);

    return {
      success: false,
      message: "Unable to process login. Please try again."
    };
  }
}

/**
 * Verify salted SHA-256 password hash.
 * Legacy plain-text passwords are supported
 * temporarily for automatic migration.
 */
function verifyPassword_(password, stored) {
  if (!stored) return false;

  if (!stored.includes(":")) {
    return password === stored;
  }

  const parts = stored.split(":");

  if (parts.length !== 2) return false;

  const salt = parts[0];
  const expectedHash = parts[1];

  return createHash_(salt + password) === expectedHash;
}

/**
 * Create salted password hash
 */
function createPasswordHash_(password) {
  const salt = Utilities.getUuid().replace(/-/g, "");
  return salt + ":" + createHash_(salt + password);
}

function createHash_(value) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    value,
    Utilities.Charset.UTF_8
  );

  return bytes.map(function(b) {
    return ("0" + ((b + 256) % 256).toString(16)).slice(-2);
  }).join("");
}

/**
 * Verify active session
 */
function getSessionUser(token) {
  if (!token) return null;

  const cached = CacheService.getScriptCache().get(
    "session_" + token
  );

  if (!cached) return null;

  return JSON.parse(cached);
}

/**
 * Logout
 */
function logout(token) {
  if (token) {
    CacheService.getScriptCache().remove(
      "session_" + token
    );
  }

  return { success: true };
}
