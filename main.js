const { app, BrowserWindow } = require('electron');
const path = require('path');
const url = require('url');

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // Be cautious with this in production, but useful for quick setup
    },
  });

  // Load the Angular app
  const appUrl = url.format({
    pathname: path.join(__dirname, 'dist/bluetooth/index.html'),
    protocol: 'file:',
    slashes: true,
  });
  win.loadURL(appUrl);

  // Open the DevTools.
  win.webContents.openDevTools();

  win.on('closed', () => {
    win = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (win === null) {
    createWindow();
  }
});
