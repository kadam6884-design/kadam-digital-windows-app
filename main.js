
const { app, BrowserWindow, shell } = require("electron");

const WEBSITE_URL = "https://shambhupatil526-design.github.io/management-system/";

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
