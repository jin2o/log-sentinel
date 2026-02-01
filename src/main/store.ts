/**
 * Configurazione dello Store per la persistenza dei dati
 * Utilizza electron-store per salvare configurazioni
 */

import Store from 'electron-store';
import { AppConfig, defaultConfig } from '../types/types.js';

// Schema di validazione per electron-store
const schema = {
  logPath: {
    type: 'string' as const,
    default: '',
  },
  watchedNicknames: {
    type: 'array' as const,
    default: [],
    items: {
      type: 'string' as const,
    },
  },
  settings: {
    type: 'object' as const,
    default: {
      notificationsEnabled: true,
      startMinimized: false,
    },
    properties: {
      notificationsEnabled: {
        type: 'boolean' as const,
        default: true,
      },
      startMinimized: {
        type: 'boolean' as const,
        default: false,
      },
    },
  },
};

// Creazione dell'istanza dello store
const store = new Store<AppConfig>({
  schema,
  defaults: defaultConfig,
  name: 'minecraft-log-sentinel-config',
});

/**
 * Ottiene tutte le impostazioni
 */
export function getSettings(): AppConfig {
  return {
    logPath: store.get('logPath'),
    watchedNicknames: store.get('watchedNicknames'),
    settings: store.get('settings'),
  };
}

/**
 * Aggiorna le impostazioni
 * @param config - Configurazione parziale da aggiornare
 */
export function setSettings(config: Partial<AppConfig>): boolean {
  try {
    if (config.logPath !== undefined) {
      store.set('logPath', config.logPath);
    }
    if (config.watchedNicknames !== undefined) {
      store.set('watchedNicknames', config.watchedNicknames);
    }
    if (config.settings !== undefined) {
      const currentSettings = store.get('settings');
      store.set('settings', { ...currentSettings, ...config.settings });
    }
    return true;
  } catch (error) {
    console.error('Errore durante il salvataggio delle impostazioni:', error);
    return false;
  }
}

/**
 * Ottiene il percorso del file log
 */
export function getLogPath(): string {
  return store.get('logPath');
}

/**
 * Imposta il percorso del file log
 */
export function setLogPath(path: string): void {
  store.set('logPath', path);
}

/**
 * Ottiene la lista dei nickname da monitorare
 */
export function getWatchedNicknames(): string[] {
  return store.get('watchedNicknames');
}

/**
 * Aggiunge un nickname alla lista
 */
export function addWatchedNickname(nickname: string): boolean {
  const nicknames = getWatchedNicknames();
  if (!nicknames.includes(nickname)) {
    nicknames.push(nickname);
    store.set('watchedNicknames', nicknames);
    return true;
  }
  return false;
}

/**
 * Rimuove un nickname dalla lista
 */
export function removeWatchedNickname(nickname: string): boolean {
  const nicknames = getWatchedNicknames();
  const index = nicknames.indexOf(nickname);
  if (index > -1) {
    nicknames.splice(index, 1);
    store.set('watchedNicknames', nicknames);
    return true;
  }
  return false;
}

/**
 * Verifica se le notifiche sono abilitate
 */
export function areNotificationsEnabled(): boolean {
  return store.get('settings').notificationsEnabled;
}

/**
 * Verifica se l'app deve avviarsi minimizzata
 */
export function shouldStartMinimized(): boolean {
  return store.get('settings').startMinimized;
}

export default store;