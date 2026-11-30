
const { app, BrowserWindow, shell } = require("electron");

const WEBSITE_URL = "https://shambhupatil526-design.github.io/management-system/";
const APP_ORIGIN = new URL(WEBSITE_URL).origin;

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

  win.once("ready-to-show", () => {
    win.show();
  });

  // PRINT POPUP + EXTERNAL LINKS
  win.webContents.setWindowOpenHandler(({ url }) => {

    // Allow blank popup used by printReport()
    if (url === "about:blank") {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
          }
        }
      };
    }

    // Allow popups only from the same website origin
    try {
      const popupOrigin = new URL(url).origin;

      if (popupOrigin === APP_ORIGIN) {
        return {
          action: "allow",
          overrideBrowserWindowOptions: {
            autoHideMenuBar: true,
            webPreferences: {
              contextIsolation: true,
              nodeIntegration: false,
              sandbox: true
            }
          }
        };
      }
    } catch (error) {
      // Invalid URL: block it
    }

    // Open other external HTTP/HTTPS links in browser
    if (url.startsWith("https://") || url.startsWith("http://")) {
      shell.openExternal(url);
    }

    return { action: "deny" };
  });

  win.loadURL(WEBSITE_URL);
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
