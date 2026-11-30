
const { app, BrowserWindow, shell, ipcMain } = require("electron");
const fs = require("fs");
const path = require("path");

const WEBSITE_URL = "https://shambhupatil526-design.github.io/management-system/";

const SUPABASE_URL = "https://vmmabixqtnmeijyhhqmu.supabase.co";
const SUPABASE_KEY = "sb_publishable_MgGuckOn578rxz5BfryCZA_R1At9k2A";

// CHROME PRINT HANDLER
ipcMain.handle("kadam-open-chrome-print", async (event, html) => {
  if (typeof html !== "string" || !html.trim()) {
    throw new Error("Print report is empty.");
  }

  const filePath = path.join(
    app.getPath("temp"),
    `kadam-print-${Date.now()}.html`
  );

  fs.writeFileSync(filePath, html, "utf8");

  const error = await shell.openPath(filePath);

  if (error) {
    throw new Error(error);
  }

  return true;
});

// WINDOWS PRINT TOOLS
function installWindowsPrintTools(win) {
  win.webContents.executeJavaScript(`
    (() => {
      if (window.__kadamChromePrintInstalled) return;
      window.__kadamChromePrintInstalled = true;

      const originalOpen = window.open.bind(window);

      window.open = function(url, target, features) {
        if (url === "" || url === "about:blank" || url == null) {
          let reportHTML = "";

          return {
            document: {
              write(content) {
                reportHTML += String(content);
              },
              close() {
                if (!window.kadamPrint) {
                  alert("Print service not available. Please restart the app.");
                  return;
                }

                window.kadamPrint.open(reportHTML).catch(error => {
                  alert("Print Error: " + error.message);
                });
              }
            },
            focus() {},
            close() {},
            print() {}
          };
        }

        return originalOpen(url, target, features);
      };
    })();
  `).catch(() => {});
}

function installWindowsAccountTools(win) {
  win.webContents.executeJavaScript(`
    (() => {
      if (window.__kadamWindowsToolsInstalled) return;
      window.__kadamWindowsToolsInstalled = true;

      document.addEventListener("click", async (event) => {
        const usernameButton = event.target.closest("#changeUsernameBtn");
        const passwordButton = event.target.closest("#changePasswordBtn");

        if (!usernameButton && !passwordButton) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        const roleData = JSON.parse(localStorage.getItem("printflowLoginSession") || "null");
        const role = roleData?.role;
        if (!role) return;

        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:#0009;z-index:999999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Arial";

        overlay.innerHTML = \`
          <div style="background:white;padding:28px;border-radius:14px;width:100%;max-width:390px;box-shadow:0 15px 50px #0004">
            <h2 id="kadamTitle" style="margin:0 0 20px;color:#172b4d"></h2>
            <div id="kadamFields"></div>
            <p id="kadamMessage" style="font-size:13px;color:#d33"></p>
            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px">
              <button id="kadamCancel" style="padding:10px 18px;border:1px solid #ccc;background:white;border-radius:7px;cursor:pointer">Cancel</button>
              <button id="kadamSave" style="padding:10px 18px;border:0;background:#172b4d;color:white;border-radius:7px;cursor:pointer">Save</button>
            </div>
          </div>\`;

        document.body.appendChild(overlay);

        const fields = overlay.querySelector("#kadamFields");
        const title = overlay.querySelector("#kadamTitle");
        const message = overlay.querySelector("#kadamMessage");
        const save = overlay.querySelector("#kadamSave");

        const addInput = (placeholder, type = "text") => {
          const input = document.createElement("input");
          input.type = type;
          input.placeholder = placeholder;
          input.autocomplete = "off";
          input.style.cssText = "width:100%;box-sizing:border-box;padding:12px;margin:7px 0;border:1px solid #ccd3df;border-radius:7px;font-size:15px";
          fields.appendChild(input);
          return input;
        };

        overlay.querySelector("#kadamCancel").onclick = () => overlay.remove();

        if (usernameButton) {
          title.textContent = "Change Username";

          let usernames = {};
          try {
            usernames = JSON.parse(localStorage.getItem("printflowUsernames") || "{}");
          } catch {}

          const username = addInput("New username");
          username.value = usernames[role] || role;

          save.onclick = () => {
            const value = username.value.trim();
            if (value.length < 3) {
              message.textContent = "Username must contain at least 3 characters.";
              return;
            }

            usernames[role] = value;
            localStorage.setItem("printflowUsernames", JSON.stringify(usernames));

            const session = JSON.parse(localStorage.getItem("printflowLoginSession") || "null");
            if (session) {
              session.username = value;
              localStorage.setItem("printflowLoginSession", JSON.stringify(session));
            }

            overlay.remove();
            alert("Username changed successfully. Use your new username next time you log in.");
          };
        }

        if (passwordButton) {
          title.textContent = "Change Password";

          const password = addInput("New password", "password");
          const confirm = addInput("Confirm new password", "password");

          save.onclick = async () => {
            if (password.value.length < 6) {
              message.textContent = "Password must contain at least 6 characters.";
              return;
            }

            if (password.value !== confirm.value) {
              message.textContent = "Passwords do not match.";
              return;
            }

            save.disabled = true;
            save.textContent = "Please wait...";

            try {
              let accessToken = null;

              for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (!key || !key.endsWith("-auth-token")) continue;

                try {
                  const data = JSON.parse(localStorage.getItem(key));
                  if (data?.access_token) {
                    accessToken = data.access_token;
                    break;
                  }
                } catch {}
              }

              if (!accessToken) throw new Error("Login session not found. Please log in again.");

              const response = await fetch("${SUPABASE_URL}/auth/v1/user", {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  "apikey": "${SUPABASE_KEY}",
                  "Authorization": "Bearer " + accessToken
                },
                body: JSON.stringify({ password: password.value })
              });

              const result = await response.json();
              if (!response.ok) throw new Error(result.message || result.msg || "Password update failed.");

              overlay.remove();
              alert("Password changed successfully.");
            } catch (error) {
              message.textContent = error.message;
              save.disabled = false;
              save.textContent = "Save";
            }
          };
        }
      }, true);
    })();
  `).catch(() => {});
}

function installWindowsEditTools(win) {
  win.webContents.executeJavaScript(`
    (() => {
      if (window.__kadamEditToolsInstalled) return;
      window.__kadamEditToolsInstalled = true;

      const makeInput = (label, value, type) => {
        const wrap = document.createElement("label");
        wrap.style.cssText = "display:block;font-size:13px;font-weight:600;color:#344563;margin:10px 0";

        const text = document.createElement("div");
        text.textContent = label;
        text.style.marginBottom = "5px";

        const input = document.createElement("input");
        input.type = type || "text";
        input.value = value == null ? "" : String(value);
        input.style.cssText = "width:100%;box-sizing:border-box;padding:10px;border:1px solid #ccd3df;border-radius:7px;font-size:14px";

        wrap.appendChild(text);
        wrap.appendChild(input);
        return { wrap, input };
      };

      document.addEventListener("click", (event) => {
        const button = event.target.closest("[data-edit-record]");
        if (!button || window.__kadamEditReplay) return;

        const session = JSON.parse(localStorage.getItem("printflowLoginSession") || "null");
        if (session?.role !== "admin") return;

        event.preventDefault();
        event.stopImmediatePropagation();

        let key = button.dataset.recordKey;
        if (key === "jobs") key = "printflowJobWorks";
        if (key === "orders") key = "printflowOrders";

        const recordId = button.dataset.editRecord;
        let records;

        try {
          records = JSON.parse(localStorage.getItem(key) || "[]");
        } catch {
          alert("Record data could not be read.");
          return;
        }

        const index = records.findIndex(item =>
          String(item.orderId || item.jobWorkId) === String(recordId)
        );

        if (index < 0) {
          alert("Record not found in this Windows app.");
          return;
        }

        const record = records[index];
        const banners = record.banners || record.items || [];
        const isJob = key === "printflowJobWorks";

        const overlay = document.createElement("div");
        overlay.style.cssText = "position:fixed;inset:0;background:#0009;z-index:999999;display:flex;align-items:center;justify-content:center;padding:18px;font-family:Arial";

        const panel = document.createElement("div");
        panel.style.cssText = "background:#fff;width:100%;max-width:650px;max-height:90vh;overflow:auto;padding:24px;border-radius:13px;box-shadow:0 15px 50px #0005";

        const heading = document.createElement("h2");
        heading.textContent = isJob ? "Edit Job Work" : "Edit Banner Order";
        heading.style.cssText = "margin:0 0 16px;color:#172b4d";
        panel.appendChild(heading);

        const fields = [];
        const add = (label, value, type) => {
          const field = makeInput(label, value, type);
          panel.appendChild(field.wrap);
          fields.push(field.input);
        };

        add("Customer Name", record.customerName || record.customer || "");
        add("Mobile Number", record.mobile || record.mobileNumber || "");
        add("Date", record.date || "", "text");
        add("File / Design Name", record.fileName || record.designName || "");

        banners.forEach((banner, i) => {
          const section = document.createElement("h3");
          section.textContent = "Banner " + (i + 1);
          section.style.cssText = "margin:20px 0 8px;color:#172b4d;border-bottom:1px solid #ddd;padding-bottom:7px";
          panel.appendChild(section);

          add("Media Type", banner.mediaType || banner.material || banner.type || "Regular");
          add("Width (ft)", banner.width || "");
          add("Height (ft)", banner.height || "");
          add("Quantity", banner.quantity || "");
          add("Rate", banner.rate || "");

          if (!isJob) add("Pasting Amount", banner.pastingAmount || banner.pastingRate || "0");
        });

        const message = document.createElement("p");
        message.style.cssText = "color:#c33;font-size:13px";
        panel.appendChild(message);

        const actions = document.createElement("div");
        actions.style.cssText = "display:flex;justify-content:flex-end;gap:10px;margin-top:20px";

        const cancel = document.createElement("button");
        cancel.textContent = "Cancel";
        cancel.style.cssText = "padding:11px 18px;border:1px solid #ccc;background:white;border-radius:7px;cursor:pointer";

        const save = document.createElement("button");
        save.textContent = "Save Changes";
        save.style.cssText = "padding:11px 18px;border:0;background:#172b4d;color:white;border-radius:7px;cursor:pointer";

        actions.append(cancel, save);
        panel.appendChild(actions);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        cancel.onclick = () => overlay.remove();

        save.onclick = () => {
          const values = fields.map(input => input.value);
          if (values.some(value => value.trim() === "")) {
            message.textContent = "Please fill all fields.";
            return;
          }

          const originalPrompt = window.prompt;
          let promptIndex = 0;

          window.prompt = () => values[promptIndex++] ?? "";

          window.__kadamEditReplay = true;
          button.dataset.recordKey = key;

          try {
            button.dispatchEvent(new MouseEvent("click", {
              bubbles: true,
              cancelable: true,
              view: window
            }));
          } finally {
            window.prompt = originalPrompt;
            window.__kadamEditReplay = false;
          }

          overlay.remove();
        };
      }, true);
    })();
  `).catch(() => {});
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 650,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#f3f6fc",
    title: "KADAM DIGITAL | Shop Management",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.once("ready-to-show", () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === "about:blank" || url === "") {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          width: 1000,
          height: 800
        }
      };
    }

    if (url.startsWith("https://") || url.startsWith("http://")) {
      shell.openExternal(url);
    }

    return { action: "deny" };
  });

  win.webContents.on("did-finish-load", () => {
    installWindowsAccountTools(win);
    installWindowsEditTools(win);
    installWindowsPrintTools(win);

    win.webContents.executeJavaScript(`
      (() => {
        const password = document.getElementById("loginPassword");
        if (!password || document.getElementById("windowsPasswordEye")) return;

        const wrapper = document.createElement("div");
        wrapper.style.position = "relative";
        wrapper.style.width = "100%";

        password.parentNode.insertBefore(wrapper, password);
        wrapper.appendChild(password);
        password.style.paddingRight = "48px";

        const eye = document.createElement("button");
        eye.id = "windowsPasswordEye";
        eye.type = "button";
        eye.innerHTML = "&#128065;";
        eye.title = "Show password";
        eye.style.cssText = "position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:transparent;cursor:pointer;font-size:21px;padding:5px;color:#344563;";

        eye.addEventListener("click", () => {
          const show = password.type === "password";
          password.type = show ? "text" : "password";
          eye.title = show ? "Hide password" : "Show password";
        });

        wrapper.appendChild(eye);
      })();
    `).catch(() => {});
  });

  win.webContents.on("did-create-window", (child) => {
    child.setMenuBarVisibility(false);
  });

  win.loadURL(WEBSITE_URL);
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
