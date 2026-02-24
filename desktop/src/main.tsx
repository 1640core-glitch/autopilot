import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.tsx';
import { useSettingsStore } from './store/settings.ts';
import './index.css';

// Apply saved theme on load
const theme = useSettingsStore.getState().theme;
document.documentElement.classList.toggle('dark', theme === 'dark');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
