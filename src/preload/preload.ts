/**
 * Preload Script - Sicurezza Context Bridge
 * Espone API controllate al renderer process
 * NON esporre ipcRenderer direttamente!
 */

import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type ElectronAPI, type AppConfig } from '../types/types.js';

/**
 * API esposta al renderer process
 * Tutte le comunicazioni passano attraverso questa API controllata
 */
const electronAPI: ElectronAPI = {
  // ==========================================
  // SETTINGS
  // ==========================================
  
  /**
   * Ottiene le impostazioni salvate
   */
  getSettings: async (): Promise<AppConfig> => {
    return ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET);
  },

  /**
   * Salva le impostazioni
   */
  setSettings: async (config: Partial<AppConfig>): Promise<boolean> => {
    return ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, config);
  },

  // ==========================================
  // MONITOR
  // ==========================================
  
  /**
   * Avvia il monitoraggio del file log
   */
  startMonitoring: async (): Promise<boolean> => {
    return ipcRenderer.invoke(IPC_CHANNELS.MONITOR_START);
  },

  /**
   * Ferma il monitoraggio
   */
  stopMonitoring: async (): Promise<boolean> => {
    return ipcRenderer.invoke(IPC_CHANNELS.MONITOR_STOP);
  },

  /**
   * Ottiene lo stato del monitoraggio
   */
  getMonitorStatus: async (): Promise<boolean> => {
    return ipcRenderer.invoke(IPC_CHANNELS.MONITOR_STATUS);
  },

  // ==========================================
  // FILE DIALOG
  // ==========================================
  
  /**
   * Mostra il dialog per selezionare un file
   */
  showOpenDialog: async (): Promise<string | null> => {
    return ipcRenderer.invoke(IPC_CHANNELS.SHOW_OPEN_DIALOG);
  },

  // ==========================================
  // APP CONTROL
  // ==========================================
  
  /**
   * Minimizza l'app nella system tray
   */
  minimizeToTray: (): void => {
    ipcRenderer.send(IPC_CHANNELS.APP_MINIMIZE_TO_TRAY);
  },

  /**
   * Chiude completamente l'applicazione
   */
  quitApp: (): void => {
    ipcRenderer.send(IPC_CHANNELS.APP_QUIT);
  },

  // ==========================================
  // WINDOW CONTROLS
  // ==========================================
  
  /**
   * Minimizza la finestra
   */
  minimizeWindow: (): void => {
    ipcRenderer.send(IPC_CHANNELS.WINDOW_MINIMIZE);
  },

  /**
   * Massimizza/Ripristina la finestra
   */
  maximizeWindow: (): void => {
    ipcRenderer.send(IPC_CHANNELS.WINDOW_MAXIMIZE);
  },

  /**
   * Chiude la finestra
   */
  closeWindow: (): void => {
    ipcRenderer.send(IPC_CHANNELS.WINDOW_CLOSE);
  },

  // ==========================================
  // EVENT LISTENERS (One-way da Main a Renderer)
  // ==========================================
  
  /**
   * Registra callback per aggiornamenti log
   * @returns Funzione per rimuovere il listener
   */
  onLogUpdate: (callback: (line: string) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, line: string) => callback(line);
    ipcRenderer.on(IPC_CHANNELS.LOG_UPDATE, handler);
    
    // Ritorna funzione per cleanup
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.LOG_UPDATE, handler);
    };
  },

  /**
   * Registra callback per eventi giocatore
   * @returns Funzione per rimuovere il listener
   */
  onPlayerJoined: (callback: (username: string) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, username: string) => callback(username);
    ipcRenderer.on(IPC_CHANNELS.PLAYER_JOINED, handler);
    
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.PLAYER_JOINED, handler);
    };
  },

  /**
   * Registra callback per cambiamenti stato monitor
   * @returns Funzione per rimuovere il listener
   */
  onMonitorStatusChange: (callback: (isActive: boolean) => void): (() => void) => {
    const handler = (_: Electron.IpcRendererEvent, isActive: boolean) => callback(isActive);
    ipcRenderer.on(IPC_CHANNELS.MONITOR_STATUS, handler);
    
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.MONITOR_STATUS, handler);
    };
  },
};

// Espone l'API al window global del renderer
// Solo queste funzioni saranno accessibili da window.electronAPI
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Log per confermare inizializzazione
console.log('[Preload] Context bridge inizializzato con successo');