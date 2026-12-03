const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');

// Звук стартует без ожидания клика
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Только один экземпляр игры (иначе два окна делят одни сохранения)
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 800,
    minHeight: 450,
    show: false,                       // без чёрной вспышки при запуске
    backgroundColor: '#000000',
    title: 'Кошмарный лабиринт 3D',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => win.show());

  // Страница игры хранится внутри приложения; внешние ссылки не открываем
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });

  // Защита от чёрного экрана: если страница не загрузилась / процесс упал — перезагрузить
  win.webContents.on('did-fail-load', (e, code, desc) => {
    if (code === -3) return;
    dialog.showErrorBox('Кошмарный лабиринт 3D', 'Не удалось загрузить игру: ' + desc);
  });
  win.webContents.on('render-process-gone', () => { if (win && !win.isDestroyed()) win.reload(); });

  win.loadFile(path.join(__dirname, 'index.html'));

  // F11 — полный экран
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  win.on('closed', () => { win = null; });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
