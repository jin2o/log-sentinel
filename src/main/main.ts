/**
 * Main Process - Processo principale di Electron
 */

const electron = require('electron');
const { app, BrowserWindow, ipcMain, dialog, Tray, Menu, nativeImage } = electron;
const path = require('path');
const chokidar = require('chokidar');
const fs = require('fs');

const storeModule = require('./store');
const { getSettings, setSettings, getLogPath, getWatchedNicknames, areNotificationsEnabled } = storeModule;
const { IPC_CHANNELS } = require('../types/types');

let mainWindow: any = null;
let tray: any = null;
let fileWatcher: any = null;
let isMonitoring = false;
let lastFileSize = 0;
let isQuittingFlag = false;

const PLAYER_JOIN_REGEX = /\[\d{2}:\d{2}:\d{2}\] \[Client thread\/INFO\]: \[CHAT\] Friend > (\w+) joined\./;
const PARTY_INVITE_REGEX = /\[[^\]]+\]\s+(\w+)\s+has invited you to join their party!/;
const PARTY_JOIN_REQUEST_REGEX = /\[[^\]]+\]\s+(\w+)\s+has invited you to join\s+(\w+)'s party!/;
const PARTY_INVITE_OTHER_REGEX = /\[[^\]]+\]\s+(\w+)\s+has invited you to join\s+\[[^\]]+\]\s+(\w+)'s party!/;
const BOOP_REGEX = /\[\d{2}:\d{2}:\d{2}\] \[Client thread\/INFO\]: \[CHAT\] From \[[^\]]+\] (\w+): Boop!/;
const PRIVATE_MESSAGE_REGEX = /\[\d{2}:\d{2}:\d{2}\] \[Client thread\/INFO\]: \[CHAT\] From \[[^\]]+\] (\w+): (.+)/;

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Minecraft Log Sentinel',
    icon: path.join(__dirname, '../../assets/icon.png'),
    frame: false, // Rimuove bordi nativi Windows
    titleBarStyle: 'hidden', // Nasconde barra del titolo
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
    show: false,
    backgroundColor: '#0B0C10',
  });

  // Rimuovi menu applicazione
  Menu.setApplicationMenu(null);

  // Gestione caricamento - in dev usa Vite, in prod usa file locale
  if (app.isPackaged) {
    // In produzione: carica direttamente il file HTML
    const htmlPath = path.join(__dirname, 'renderer/index.html');
    mainWindow.loadFile(htmlPath);
  } else {
    // In sviluppo: prova a connettersi al server Vite
    const viteUrl = 'http://localhost:5173';
    mainWindow.loadURL(viteUrl).catch(() => {
      // Se fallisce, prova con porta alternativa
      const viteUrlAlt = 'http://localhost:5174';
      return mainWindow.loadURL(viteUrlAlt);
    }).catch(() => {
      // Se anche la seconda porta fallisce, usa file locale
      const htmlPath = path.join(__dirname, 'renderer/index.html');
      return mainWindow.loadFile(htmlPath);
    });
  }

  // Mostra la finestra quando il contenuto è caricato
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  // Mostra la finestra quando pronta (backup)
  mainWindow.once('ready-to-show', () => {
    const shouldMinimize = shouldStartMinimized();
    if (!shouldMinimize) {
      mainWindow?.show();
    }
  });

  mainWindow.on('close', (event: any) => {
    if (!isQuittingFlag) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray(): void {
  const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
  let trayIcon: any;
  
  try {
    trayIcon = nativeImage.createFromPath(iconPath);
  } catch {
    trayIcon = nativeImage.createEmpty();
  }

  trayIcon = trayIcon.resize({ width: 16, height: 16 });

  tray = new Tray(trayIcon);
  tray.setToolTip('Minecraft Log Sentinel');
  updateTrayMenu();

  tray.on('click', () => {
    if (mainWindow?.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow?.show();
      mainWindow?.focus();
    }
  });
}

function updateTrayMenu(): void {
  if (!tray) return;

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Apri',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      },
    },
    {
      label: isMonitoring ? '⏸ Pausa Monitoraggio' : '▶ Avvia Monitoraggio',
      click: () => {
        if (isMonitoring) {
          stopMonitoring();
        } else {
          startMonitoring();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Esci',
      click: () => {
        isQuittingFlag = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function shouldStartMinimized(): boolean {
  const settings = getSettings();
  return settings.settings.startMinimized;
}

async function startMonitoring(): Promise<boolean> {
  const logPath = getLogPath();
  
  if (!logPath || !fs.existsSync(logPath)) {
    return false;
  }

  if (fileWatcher) {
    await stopMonitoring();
  }

  try {
    const stats = fs.statSync(logPath);
    lastFileSize = stats.size;
  } catch {
    return false;
  }

  fileWatcher = chokidar.watch(logPath, {
    persistent: true,
    usePolling: true,
    interval: 1000,
    binaryInterval: 1000,
    awaitWriteFinish: {
      stabilityThreshold: 500,
      pollInterval: 100,
    },
  });

  fileWatcher
    .on('change', async (filePath: string) => {
      await handleFileChange(filePath);
    })
    .on('error', () => {
      isMonitoring = false;
      notifyStatusChange();
    })
    .on('unlink', () => {});

  isMonitoring = true;
  notifyStatusChange();
  updateTrayMenu();
  
  return true;
}

async function stopMonitoring(): Promise<boolean> {
  if (fileWatcher) {
    await fileWatcher.close();
    fileWatcher = null;
  }
  
  isMonitoring = false;
  notifyStatusChange();
  updateTrayMenu();
  
  return true;
}

async function handleFileChange(filePath: string): Promise<void> {
  try {
    const stats = fs.statSync(filePath);
    const newSize = stats.size;

    if (newSize < lastFileSize) {
      lastFileSize = 0;
    }

    if (newSize === lastFileSize) {
      return;
    }

    const stream = fs.createReadStream(filePath, {
      start: lastFileSize,
      encoding: 'utf8',
    });

    let newData = '';
    stream.on('data', (chunk: string) => {
      newData += chunk;
    });

    stream.on('end', () => {
      lastFileSize = newSize;
      const lines = newData.split('\n').filter((line: string) => line.trim());
      
      for (const line of lines) {
        mainWindow?.webContents.send(IPC_CHANNELS.LOG_UPDATE, line);
        processLogLine(line);
      }
    });

    stream.on('error', () => {});
  } catch {
    // Silent error
  }
}

function processLogLine(line: string): void {
  // Check player join
  const joinMatch = line.match(PLAYER_JOIN_REGEX);
  if (joinMatch) {
    const username = joinMatch[1];
    mainWindow?.webContents.send(IPC_CHANNELS.PLAYER_JOINED, username);
    checkAndNotifyPlayer(username);
    return;
  }
  
  // Check party invite (format: [rank] player has invited you to join their party!)
  const inviteMatch = line.match(PARTY_INVITE_REGEX);
  if (inviteMatch) {
    const username = inviteMatch[1];
    // Send to renderer for display
    mainWindow?.webContents.send(IPC_CHANNELS.PLAYER_JOINED, `${username} (Party Invite)`);
    
    // Always notify for party invites (no whitelist check)
    if (areNotificationsEnabled()) {
      showPartyInviteNotification(username);
    }
    return;
  }
  
  // Check party invite with rank tag (format: [rank] player has invited you to join [rank] leader's party!)
  const inviteOtherMatch = line.match(PARTY_INVITE_OTHER_REGEX);
  if (inviteOtherMatch) {
    const inviter = inviteOtherMatch[1];
    const partyLeader = inviteOtherMatch[2];
    // Send to renderer for display
    mainWindow?.webContents.send(IPC_CHANNELS.PLAYER_JOINED, `${inviter} (Party Invite → ${partyLeader})`);
    
    // Always notify for party invites (no whitelist check)
    if (areNotificationsEnabled()) {
      showPartyInviteNotification(inviter);
    }
    return;
  }
  
  // Check party join invite - when someone invites you to join ANOTHER player's party
  const joinInviteMatch = line.match(PARTY_JOIN_REQUEST_REGEX);
  if (joinInviteMatch) {
    const inviter = joinInviteMatch[1]; // The player who sent the invite
    const partyLeader = joinInviteMatch[2]; // The leader of the party they're inviting you to join
    
    // Send to renderer for display
    mainWindow?.webContents.send(IPC_CHANNELS.PLAYER_JOINED, `${inviter} (Party Join Invite → ${partyLeader})`);
    
    // Always notify for party join invites (no whitelist check)
    if (areNotificationsEnabled()) {
      showPartyJoinInviteNotification(inviter, partyLeader);
    }
    return;
  }
  
  // Check Boop! messages - notify regardless of whitelist
  const boopMatch = line.match(BOOP_REGEX);
  if (boopMatch) {
    const username = boopMatch[1];
    // Send to renderer for display
    mainWindow?.webContents.send(IPC_CHANNELS.PLAYER_JOINED, `${username} (Boop!)`);
    
    // Always notify for Boop! (no whitelist check)
    if (areNotificationsEnabled()) {
      showBoopNotification(username);
    }
    return;
  }
  
  // Check private messages - notify regardless of whitelist
  const pmMatch = line.match(PRIVATE_MESSAGE_REGEX);
  if (pmMatch) {
    const username = pmMatch[1];
    const message = pmMatch[2];
    // Send to renderer for display
    mainWindow?.webContents.send(IPC_CHANNELS.PLAYER_JOINED, `${username} (PM)`);
    
    // Always notify for private messages (no whitelist check)
    if (areNotificationsEnabled()) {
      showPrivateMessageNotification(username, message);
    }
  }
}

function checkAndNotifyPlayer(username: string): void {
  const watchedNicknames = getWatchedNicknames();
  
  const shouldNotify = watchedNicknames.length === 0 || 
    watchedNicknames.some((name: string) => name.toLowerCase() === username.toLowerCase());
  
  if (shouldNotify && areNotificationsEnabled()) {
    showPlayerNotification(username);
  }
}

function showPlayerNotification(username: string): void {
  const notification = new electron.Notification({
    title: '🔔 Player Rilevato',
    body: `Il giocatore ${username} è entrato nel server!`,
    icon: path.join(__dirname, '../../assets/icon.png'),
    silent: false,
  });

  notification.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    }
  });

  notification.show();
}

function showPartyInviteNotification(username: string): void {
  const notification = new electron.Notification({
    title: '🎮 Invito Party',
    body: `${username} ti ha invitato a unirsi al party!`,
    icon: path.join(__dirname, '../../assets/icon.png'),
    silent: false,
  });

  notification.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    }
  });

  notification.show();
}

function showBoopNotification(username: string): void {
  const notification = new electron.Notification({
    title: '👋 Boop!',
    body: `${username} ti ha mandato un Boop!`,
    icon: path.join(__dirname, '../../assets/icon.png'),
    silent: false,
  });

  notification.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    }
  });

  notification.show();
}

function showPrivateMessageNotification(username: string, message: string): void {
  // Truncate message if too long
  const truncatedMsg = message.length > 50 ? message.substring(0, 50) + '...' : message;
  
  const notification = new electron.Notification({
    title: `💬 ${username}`,
    body: truncatedMsg,
    icon: path.join(__dirname, '../../assets/icon.png'),
    silent: false,
  });

  notification.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    }
  });

  notification.show();
}

function showPartyJoinInviteNotification(requester: string, player: string): void {
  const notification = new electron.Notification({
    title: `🎮 ${requester}`,
    body: `Ti ha invitato nella party di ${player}!`,
    icon: path.join(__dirname, '../../assets/icon.png'),
    silent: false,
  });

  notification.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    }
  });

  notification.show();
}

function notifyStatusChange(): void {
  mainWindow?.webContents.send(IPC_CHANNELS.MONITOR_STATUS, isMonitoring);
}

function setupIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, () => {
    return getSettings();
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET, (_: any, config: any) => {
    return setSettings(config);
  });

  ipcMain.handle(IPC_CHANNELS.MONITOR_START, async () => {
    return await startMonitoring();
  });

  ipcMain.handle(IPC_CHANNELS.MONITOR_STOP, async () => {
    return await stopMonitoring();
  });

  ipcMain.handle(IPC_CHANNELS.MONITOR_STATUS, () => {
    return isMonitoring;
  });

  ipcMain.handle(IPC_CHANNELS.SHOW_OPEN_DIALOG, async () => {
    if (!mainWindow) return null;
    
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'Log Files', extensions: ['log'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      title: 'Seleziona il file latest.log di Minecraft',
    });

    if (!result.canceled && result.filePaths.length > 0) {
      return result.filePaths[0];
    }
    return null;
  });

  ipcMain.on(IPC_CHANNELS.APP_MINIMIZE_TO_TRAY, () => {
    mainWindow?.hide();
  });

  ipcMain.on(IPC_CHANNELS.APP_QUIT, () => {
    isQuittingFlag = true;
    app.quit();
  });

  // Window Controls
  ipcMain.on(IPC_CHANNELS.WINDOW_MINIMIZE, () => {
    mainWindow?.minimize();
  });

  ipcMain.on(IPC_CHANNELS.WINDOW_MAXIMIZE, () => {
    if (mainWindow?.isMaximized()) {
      mainWindow?.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  ipcMain.on(IPC_CHANNELS.WINDOW_CLOSE, () => {
    // Nascondi invece di chiudere, così si può riaprire dalla tray
    mainWindow?.hide();
  });
}

// Lifecycle App
console.log('[Main] Avvio app...');

app.whenReady().then(() => {
  console.log('[Main] App pronta');
  setupIpcHandlers();
  createMainWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('before-quit', () => {
  isQuittingFlag = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Rimani in tray
  }
});