import React, { useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';

interface TitleBarProps {
  onShowSettings: () => void;
  onShowHistory: () => void;
}

export function TitleBar({ onShowSettings, onShowHistory }: TitleBarProps) {
  const [isMaximized, setIsMaximized] = useState(false);

  const handleMinimize = async () => {
    const appWindow = getCurrentWindow();
    await appWindow.minimize();
  };

  const handleMaximize = async () => {
    const appWindow = getCurrentWindow();
    if (isMaximized) {
      await appWindow.unmaximize();
    } else {
      await appWindow.maximize();
    }
    setIsMaximized(!isMaximized);
  };

  const handleClose = async () => {
    const appWindow = getCurrentWindow();
    await appWindow.hide(); // Hide instead of close to keep app running in tray
  };

  return (
    <div className="titlebar" data-tauri-drag-region>
      <div className="titlebar-left">
        <div className="titlebar-title">
          🍅 Pomodoro Timer
        </div>
      </div>
      
      <div className="titlebar-center" data-tauri-drag-region>
        <div className="titlebar-buttons">
          <button onClick={onShowHistory} className="titlebar-action-btn" title="History">
            📊
          </button>
          <button onClick={onShowSettings} className="titlebar-action-btn" title="Settings">
            ⚙️
          </button>
        </div>
      </div>
      
      <div className="titlebar-right">
        <div className="window-controls">
          <button
            className="window-control-btn minimize"
            onClick={handleMinimize}
            title="Minimize"
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <rect x="2" y="5" width="8" height="2" fill="currentColor" />
            </svg>
          </button>
          
          <button
            className="window-control-btn maximize"
            onClick={handleMaximize}
            title={isMaximized ? "Restore" : "Maximize"}
          >
            {isMaximized ? (
              <svg width="12" height="12" viewBox="0 0 12 12">
                <rect x="2" y="2" width="6" height="6" stroke="currentColor" strokeWidth="1" fill="none" />
                <rect x="4" y="4" width="6" height="6" stroke="currentColor" strokeWidth="1" fill="none" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12">
                <rect x="2" y="2" width="8" height="8" stroke="currentColor" strokeWidth="1" fill="none" />
              </svg>
            )}
          </button>
          
          <button
            className="window-control-btn close"
            onClick={handleClose}
            title="Close"
          >
            <svg width="12" height="12" viewBox="0 0 12 12">
              <path
                d="M2 2 L10 10 M10 2 L2 10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}