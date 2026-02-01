/**
 * Definizioni dei tipi per Minecraft Log Sentinel
 * Centralizza tutte le interfacce per TypeScript
 */

// Configurazione dell'applicazione
export interface AppConfig {
  logPath: string;
  watchedNicknames: string[];
  settings: {
    notificationsEnabled: boolean;
    startMinimized: boolean;
  };
}

// Configurazione di default
export const defaultConfig: AppConfig = {
  logPath: '',
  watchedNicknames: [],
  settings: {
    notificationsEnabled: true,
    startMinimized: false,
  },
};

// Canali IPC disponibili
export const IPC_CHANNELS = {
  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  
  // Monitor
  MONITOR_START: 'monitor:start',
  MONITOR_STOP: 'monitor:stop',
  MONITOR_STATUS: 'monitor:status',
  
  // Log updates
  LOG_UPDATE: 'log:update',
  
  // Player events
  PLAYER_JOINED: 'player:joined',
  
  // File dialog
  SHOW_OPEN_DIALOG: 'dialog:showOpen',
  
  // App control
  APP_MINIMIZE_TO_TRAY: 'app:minimizeToTray',
  APP_QUIT: 'app:quit',
  
  // Window controls
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
} as const;

// Tipo per i canali IPC
type IPCChannelsType = typeof IPC_CHANNELS;
export type IPCChannel = IPCChannelsType[keyof IPCChannelsType];

// Interfaccia per le API esposte al renderer via contextBridge
export interface ElectronAPI {
  // Settings
  getSettings: () => Promise<AppConfig>;
  setSettings: (config: Partial<AppConfig>) => Promise<boolean>;
  
  // Monitor
  startMonitoring: () => Promise<boolean>;
  stopMonitoring: () => Promise<boolean>;
  getMonitorStatus: () => Promise<boolean>;
  
  // File dialog
  showOpenDialog: () => Promise<string | null>;
  
  // App control
  minimizeToTray: () => void;
  quitApp: () => void;
  
  // Window controls
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  
  // Event listeners
  onLogUpdate: (callback: (line: string) => void) => () => void;
  onPlayerJoined: (callback: (username: string) => void) => () => void;
  onMonitorStatusChange: (callback: (isActive: boolean) => void) => () => void;
}

// Dichiarazione globale per TypeScript
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

// Tipo per gli eventi del player
export interface PlayerEvent {
  username: string;
  timestamp: number;
  type: 'joined' | 'left';
}