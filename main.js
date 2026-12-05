const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");

// =========================================
// KADAM DIGITAL SHOP MANAGEMENT
// =========================================

const WEBSITE_URL = "https://shambhupatil526-design.github.io/management-system/";

const SUPABASE_URL = "https://vmmabixqtnmeijyhhqmu.supabase.co";

const SUPABASE_KEY = "sb_publishable_MgGuckOn578rxz5BfryCZA_R1At9k2A";

// =========================================
// PRINT WINDOW
// =========================================

ipcMain.handle("kadam-open-chrome-print", async (event, html) => {
  try {
    const filePath = path.join(app.getPath("temp"), "kadam-print.html");

    fs.writeFileSync(filePath, html, "utf8");

    await shell.openPath(filePath);

    return true;
  } catch (error) {
    console.error("Print Error:", error);
    return false;
  }
});

// =========================================
// CREATE WINDOW
// =========================================

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,

    autoHideMenuBar: true,

    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.loadURL(WEBSITE_URL);

  win.webContents.on("did-finish-load", () => {
    installWindowsPrintTools(win);
    installWindowsAccountTools(win);
    installWindowsEditTools(win);
  });

  return win;
}

// =========================================
// WINDOWS PRINT TOOLS
// =========================================

function installWindowsPrintTools(win) {
  win.webContents.executeJavaScript(`
    (() => {
      if (window.__kadamPrintInstalled) return;
      window.__kadamPrintInstalled = true;

      const originalOpen = window.open;

      window.open = function(url, name, features) {
        const popup = originalOpen.call(window, url, name, features);

        if (popup) {
          const originalPrint = popup.print;

          popup.print = function() {
            try {
              originalPrint.call(popup);
            } catch(e) {
              console.log(e);
            }
          };
        }

        return popup;
      };

      document.addEventListener("click", function(e) {
        const button = e.target.closest(
          'button[onclick*="print"], button[onclick*="Print"], .print-btn, [data-print]'
        );

        if (!button) return;

        setTimeout(() => {
          window.print();
        }, 500);
      }, true);
    })();
  `).catch(console.error);
}

// =========================================
// WINDOWS ACCOUNT TOOLS
// =========================================

function installWindowsAccountTools(win) {
  win.webContents.executeJavaScript(`
    (() => {
      if (window.__kadamAccountInstalled) return;
      window.__kadamAccountInstalled = true;

      function addPasswordEye() {
        document.querySelectorAll('input[type="password"]').forEach(input => {
          if (input.dataset.eyeAdded) return;

          input.dataset.eyeAdded = "1";

          const eye = document.createElement("button");
          eye.type = "button";
          eye.textContent = "👁";
          eye.title = "Show password";

          eye.style.cssText = [
            "position:absolute",
            "right:10px",
            "top:50%",
            "transform:translateY(-50%)",
            "border:0",
            "background:transparent",
            "cursor:pointer",
            "font-size:18px",
            "z-index:10"
          ].join(";");

          const parent = input.parentElement;

          if (parent) {
            if (getComputedStyle(parent).position === "static") {
              parent.style.position = "relative";
            }

            parent.appendChild(eye);

            eye.addEventListener("click", () => {
              const show = input.type === "password";
              input.type = show ? "text" : "password";
              eye.textContent = show ? "🙈" : "👁";
            });
          }
        });
      }

      addPasswordEye();

      new MutationObserver(addPasswordEye).observe(document.body, {
        childList: true,
        subtree: true
      });
    })();
  `).catch(console.error);
}

// =========================================
// WINDOWS EDIT TOOLS
// =========================================

function installWindowsEditTools(win) {
  win.webContents.executeJavaScript(`
    (() => {
      if (window.__kadamEditInstalled) return;
      window.__kadamEditInstalled = true;

      function getRecord(id, key) {
        try {
          const records = JSON.parse(localStorage.getItem(key) || "[]");
          return records.find(x =>
            String(x.orderId || x.jobWorkId || x.id) === String(id)
          );
        } catch(e) {
          return null;
        }
      }

      function editRecord(record, key) {
        if (!record) return;

        const updated = {...record};

        const fields = [
          ["Customer Name", "customer"],
          ["Mobile Number", "mobile"],
          ["File / Design Name", "file"],
          ["Total Amount", "total"],
          ["Received Amount", "received"],
          ["Discount", "discount"]
        ];

        for (const [label, field] of fields) {
          const current =
            field === "file"
              ? (record.file || record.fileName || record.designName || "")
              : (record[field] ?? "");

          const value = prompt(label, current);

          if (value === null) return;

          if (["total", "received", "discount"].includes(field)) {
            updated[field] = Number(value) || 0;
          } else {
            updated[field] = value;
          }
        }

        updated.balance = Math.max(
          0,
          Number(updated.total || 0) -
          Number(updated.received || 0) -
          Number(updated.discount || 0)
        );

        localStorage.setItem(
          key,
          JSON.stringify(
            JSON.parse(localStorage.getItem(key) || "[]").map(x =>
              String(x.orderId || x.jobWorkId || x.id) ===
              String(record.orderId || record.jobWorkId || record.id)
                ? updated
                : x
            )
          )
        );

        alert("Record updated. Please refresh the page.");
      }

      document.addEventListener("click", function(e) {
        const button = e.target.closest("[data-edit-record]");
        if (!button) return;

        const id = button.getAttribute("data-edit-record");

        const orders = getRecord(id, "printflowOrders");

        if (orders) {
          e.preventDefault();
          e.stopImmediatePropagation();
          editRecord(orders, "printflowOrders");
          return;
        }

        const jobs = getRecord(id, "printflowJobWorks");

        if (jobs) {
          e.preventDefault();
          e.stopImmediatePropagation();
          editRecord(jobs, "printflowJobWorks");
        }
      }, true);
    })();
  `).catch(console.error);
}

// =========================================
// APP READY
// =========================================

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// =========================================
// CLOSE APP
// =========================================

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
