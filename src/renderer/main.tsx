/**
 * Entry point del Renderer Process (React)
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.js';
import './index.css';

// Verifica che l'API sia disponibile
if (!window.electronAPI) {
  console.error('electronAPI non disponibile! Controlla il preload script.');
}

// Renderizza l'applicazione React
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);