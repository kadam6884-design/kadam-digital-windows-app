
const { app, BrowserWindow, shell, dialog } = require("electron");
const fs = require("fs/promises");
const path = require("path");

const WEBSITE_URL = "https://shambhupatil526-design.github.io/management-system/";

const SUPABASE_URL = "https://vmmabixqtnmeijyhhqmu.supabase.co";
const SUPABASE_KEY = "sb_publishable_MgGuckOn578rxz5BfryCZA_R1At9k2A";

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

    let printing = false;

    const installPrintHandler = () => {
      child.webContents.executeJavaScript(`
        (() => {
          if (window.__kadamPrintInstalled) return;
          window.__kadamPrintInstalled = true;
          window.print = () => {
            document.title = "__KADAM_PRINT_REQUEST__";
          };
        })();
      `).catch(() => {});
    };

    child.webContents.on("dom-ready", installPrintHandler);
    child.webContents.on("did-finish-load", installPrintHandler);

    child.webContents.on("page-title-updated", async (event, title) => {
      if (title !== "__KADAM_PRINT_REQUEST__" || printing) return;

      event.preventDefault();
      printing = true;

      try {
        const pdf = await child.webContents.printToPDF({
          printBackground: true,
          preferCSSPageSize: true
        });

        const filePath = path.join(
          app.getPath("temp"),
          "KADAM-DIGITAL-Print-Preview.pdf"
        );

        await fs.writeFile(filePath, pdf);
        await shell.openPath(filePath);
      } catch (error) {
        dialog.showErrorBox("Print Preview Error", error.message);
      } finally {
        printing = false;
      }
    });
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
