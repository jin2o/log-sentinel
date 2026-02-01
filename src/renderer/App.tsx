import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Activity, 
  Settings, 
  FileText, 
  Users, 
  Trash2, 
  Plus, 
  FolderOpen,
  Play,
  Square,
  Bell,
  BellOff,
  Minimize2,
  Terminal,
  UserPlus,
  Clock,
  Shield,
  Zap,
  MoreVertical,
  ChevronRight,
  Search,
  Filter,
  Minus,
  Maximize2,
  X
} from 'lucide-react';
import type { AppConfig } from '../types/types.js';

interface LogLine {
  id: number;
  text: string;
  timestamp: number;
}

interface PlayerEvent {
  username: string;
  timestamp: number;
}

const App: React.FC = () => {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [logPath, setLogPath] = useState('');
  const [newNickname, setNewNickname] = useState('');
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [startMinimized, setStartMinimized] = useState(false);
  const [logLines, setLogLines] = useState<LogLine[]>([]);
  const [playerEvents, setPlayerEvents] = useState<PlayerEvent[]>([]);
  const [activeTab, setActiveTab] = useState<'console' | 'players'>('console');
  const [searchQuery, setSearchQuery] = useState('');
  
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const logIdCounter = useRef(0);

  useEffect(() => { loadSettings(); }, []);
  
  useEffect(() => {
    if (activeTab === 'console') {
      consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logLines, activeTab]);
  
  useEffect(() => {
    const cleanupLog = window.electronAPI.onLogUpdate((line: string) => addLogLine(line));
    const cleanupPlayer = window.electronAPI.onPlayerJoined((username: string) => addPlayerEvent(username));
    const cleanupStatus = window.electronAPI.onMonitorStatusChange((active: boolean) => setIsMonitoring(active));
    
    return () => { cleanupLog(); cleanupPlayer(); cleanupStatus(); };
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await window.electronAPI.getSettings();
      setConfig(settings);
      setLogPath(settings.logPath);
      setNotificationsEnabled(settings.settings.notificationsEnabled);
      setStartMinimized(settings.settings.startMinimized);
      const status = await window.electronAPI.getMonitorStatus();
      setIsMonitoring(status);
    } catch (error) {
      console.error('Errore caricamento:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const saveSettings = async (partialConfig: Partial<AppConfig>) => {
    try {
      const success = await window.electronAPI.setSettings(partialConfig);
      if (success) {
        const updated = await window.electronAPI.getSettings();
        setConfig(updated);
      }
      return success;
    } catch (error) {
      console.error('Errore salvataggio:', error);
      return false;
    }
  };
  
  const handleSelectFile = async () => {
    const path = await window.electronAPI.showOpenDialog();
    if (path) {
      setLogPath(path);
      await saveSettings({ logPath: path });
    }
  };
  
  const handleAddNickname = async () => {
    if (!newNickname.trim()) return;
    const current = config?.watchedNicknames || [];
    if (current.includes(newNickname.trim())) {
      setNewNickname('');
      return;
    }
    await saveSettings({ watchedNicknames: [...current, newNickname.trim()] });
    setNewNickname('');
  };
  
  const handleRemoveNickname = async (nickname: string) => {
    const current = config?.watchedNicknames || [];
    await saveSettings({ watchedNicknames: current.filter(n => n !== nickname) });
  };
  
  const toggleMonitoring = async () => {
    if (isMonitoring) {
      await window.electronAPI.stopMonitoring();
    } else {
      const success = await window.electronAPI.startMonitoring();
      if (!success) alert('Errore: Verifica che il percorso del file log sia valido');
    }
  };
  
  const toggleNotifications = async () => {
    const newValue = !notificationsEnabled;
    setNotificationsEnabled(newValue);
    await saveSettings({ 
      settings: { 
        notificationsEnabled: newValue,
        startMinimized: config?.settings.startMinimized ?? false
      } 
    });
  };
  
  const toggleStartMinimized = async () => {
    const newValue = !startMinimized;
    setStartMinimized(newValue);
    await saveSettings({ 
      settings: { 
        notificationsEnabled: config?.settings.notificationsEnabled ?? true,
        startMinimized: newValue
      } 
    });
  };
  
  const addLogLine = useCallback((text: string) => {
    setLogLines(prev => [...prev, { id: logIdCounter.current++, text, timestamp: Date.now() }].slice(-500));
  }, []);
  
  const addPlayerEvent = useCallback((username: string) => {
    setPlayerEvents(prev => [{ username, timestamp: Date.now() }, ...prev].slice(0, 100));
  }, []);
  
  const clearLogs = () => setLogLines([]);
  const minimizeToTray = () => window.electronAPI.minimizeToTray();
  
  const filteredLogs = logLines.filter(line => 
    line.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatTime = (timestamp: number) => 
    new Date(timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-900">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"/>
          <p className="text-text-secondary">Caricamento...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-surface-900 text-text-primary overflow-hidden">
      {/* HEADER */}
      <header className="h-14 glass-panel border-b border-surface-600/30 flex items-center justify-between px-5 shrink-0 app-drag">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center">
            <Activity className="w-5 h-5 text-primary" />
          </div>
          <span className="font-semibold text-lg text-text-primary">Log Sentinel</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 px-4 py-2 glass-card rounded-xl">
            <div className={`status-dot ${isMonitoring ? 'status-active' : 'status-inactive'}`} />
            <span className="text-sm text-text-secondary">
              {isMonitoring ? 'Monitoraggio attivo' : 'Inattivo'}
            </span>
          </div>
          
          <button onClick={toggleMonitoring} className={`btn ${isMonitoring ? 'btn-danger' : 'btn-primary'}`}>
            {isMonitoring ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isMonitoring ? 'Stop' : 'Start'}
          </button>
          
          {/* Window Controls */}
          <div className="flex items-center gap-1 ml-2 pl-2 border-l border-surface-600">
            <button 
              onClick={() => window.electronAPI.minimizeWindow()} 
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-700 text-text-secondary hover:text-text-primary transition-colors"
              title="Minimizza"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button 
              onClick={() => window.electronAPI.maximizeWindow()} 
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface-700 text-text-secondary hover:text-text-primary transition-colors"
              title="Massimizza"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button 
              onClick={() => window.electronAPI.closeWindow()} 
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-danger/20 text-text-secondary hover:text-danger transition-colors"
              title="Chiudi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex overflow-hidden p-4 gap-4">
        {/* SIDEBAR */}
        <aside className="w-80 flex flex-col gap-4">
          {/* File Config */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <h2 className="font-semibold">File Log</h2>
            </div>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={logPath}
                readOnly
                placeholder="Seleziona file..."
                className="input flex-1 text-sm py-2.5"
              />
              <button onClick={handleSelectFile} className="btn btn-secondary p-2.5" title="Sfoglia">
                <FolderOpen className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Nicknames */}
          <div className="glass-card rounded-2xl p-5 flex-1 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1">
                <h2 className="font-semibold">Player Monitorati</h2>
                <p className="text-xs text-text-muted">Vuoto = tutti</p>
              </div>
            </div>
            
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddNickname()}
                placeholder="Aggiungi nickname..."
                className="input flex-1 text-sm py-2"
              />
              <button 
                onClick={handleAddNickname} 
                disabled={!newNickname.trim()}
                className="btn btn-primary p-2"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {config?.watchedNicknames.length === 0 && (
                <p className="text-xs text-text-muted text-center py-4 italic">
                  Nessun filtro - monitora tutti
                </p>
              )}
              {config?.watchedNicknames.map((nickname) => (
                <div key={nickname} className="flex items-center justify-between px-3 py-2.5 bg-surface-800/50 rounded-xl border border-surface-600/30 group">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-xs text-primary font-medium">{nickname[0].toUpperCase()}</span>
                    </div>
                    <span className="text-sm">{nickname}</span>
                  </div>
                  <button 
                    onClick={() => handleRemoveNickname(nickname)}
                    className="opacity-0 group-hover:opacity-100 text-danger hover:text-danger/80 transition-all p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Settings */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-surface-700 flex items-center justify-center">
                <Settings className="w-4 h-4 text-text-secondary" />
              </div>
              <h2 className="font-semibold">Impostazioni</h2>
            </div>
            
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-3">
                {notificationsEnabled ? 
                  <Bell className="w-4 h-4 text-success" /> : 
                  <BellOff className="w-4 h-4 text-text-muted" />
                }
                <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
                  Notifiche
                </span>
              </div>
              <button
                onClick={toggleNotifications}
                className={`relative w-11 h-6 rounded-full transition-colors ${notificationsEnabled ? 'bg-success' : 'bg-surface-600'}`}
              >
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${notificationsEnabled ? 'translate-x-5' : ''}`} />
              </button>
            </label>
            
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-3">
                <Minimize2 className="w-4 h-4 text-text-muted" />
                <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
                  Avvia minimizzato
                </span>
              </div>
              <button
                onClick={toggleStartMinimized}
                className={`relative w-11 h-6 rounded-full transition-colors ${startMinimized ? 'bg-primary' : 'bg-surface-600'}`}
              >
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${startMinimized ? 'translate-x-5' : ''}`} />
              </button>
            </label>
          </div>
        </aside>

        {/* MAIN AREA */}
        <main className="flex-1 flex flex-col glass-card rounded-2xl overflow-hidden">
          {/* Tabs */}
          <div className="flex items-center justify-between px-4 pt-4 pb-0">
            <div className="flex gap-1">
              <button
                onClick={() => setActiveTab('console')}
                className={`flex items-center gap-2 px-4 py-3 rounded-t-xl text-sm font-medium transition-all ${
                  activeTab === 'console'
                    ? 'bg-surface-700/50 text-primary border-t-2 border-primary'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <Terminal className="w-4 h-4" />
                Console
                <span className="ml-2 px-2 py-0.5 bg-surface-600 rounded-md text-xs">
                  {logLines.length}
                </span>
              </button>
              <button
                onClick={() => setActiveTab('players')}
                className={`flex items-center gap-2 px-4 py-3 rounded-t-xl text-sm font-medium transition-all ${
                  activeTab === 'players'
                    ? 'bg-surface-700/50 text-primary border-t-2 border-primary'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Eventi
                <span className="ml-2 px-2 py-0.5 bg-surface-600 rounded-md text-xs">
                  {playerEvents.length}
                </span>
              </button>
            </div>
            
            {activeTab === 'console' && (
              <div className="flex items-center gap-3 ml-8">
                <div className="flex items-center gap-2 bg-surface-800 border border-surface-600 rounded-xl px-3 py-2 focus-within:border-primary transition-colors">
                  <Search className="w-4 h-4 text-text-muted shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cerca..."
                    className="bg-transparent border-none outline-none text-sm text-text-primary placeholder-text-muted w-32 focus:w-40 transition-all"
                  />
                </div>
                <button onClick={clearLogs} className="btn btn-secondary p-2" title="Pulisci">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          
          {/* Content */}
          <div className="flex-1 overflow-hidden p-4">
            {activeTab === 'console' ? (
              <div className="h-full bg-surface-800/30 rounded-xl border border-surface-600/20 overflow-hidden flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 terminal">
                  {filteredLogs.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-text-muted">
                      <div className="text-center">
                        <Terminal className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>Nessun log da visualizzare</p>
                      </div>
                    </div>
                  ) : (
                    filteredLogs.map((line) => (
                      <div key={line.id} className="terminal-line text-text-secondary">
                        <span className="text-text-muted text-xs mr-3">{formatTime(line.timestamp)}</span>
                        <span className={line.text.includes('joined') ? 'text-success' : ''}>
                          {line.text}
                        </span>
                      </div>
                    ))
                  )}
                  <div ref={consoleEndRef} />
                </div>
                
                <div className="px-4 py-3 bg-surface-800/50 border-t border-surface-600/20 flex items-center justify-between text-xs text-text-muted">
                  <div className="flex items-center gap-4">
                    <span>Righe: {filteredLogs.length}/{logLines.length}</span>
                    <span className="flex items-center gap-1.5">
                      <Activity className={`w-3 h-3 ${isMonitoring ? 'text-success' : 'text-danger'}`} />
                      {isMonitoring ? 'Live' : 'Offline'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                    Console attiva
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full overflow-y-auto space-y-3">
                {playerEvents.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-text-muted">
                    <div className="text-center">
                      <UserPlus className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p>Nessun evento registrato</p>
                    </div>
                  </div>
                ) : (
                  playerEvents.map((event, index) => (
                    <div
                      key={`${event.username}-${event.timestamp}-${index}`}
                      className="flex items-center gap-4 p-4 bg-surface-800/30 rounded-xl border border-surface-600/20 animate-fade-in"
                    >
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-success/20 to-success/5 flex items-center justify-center border border-success/20">
                        <UserPlus className="w-6 h-6 text-success" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-success">{event.username}</span>
                          <span className="badge badge-success">JOINED</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-text-muted">
                          <Clock className="w-3 h-3" />
                          {formatTime(event.timestamp)}
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-text-muted" />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;