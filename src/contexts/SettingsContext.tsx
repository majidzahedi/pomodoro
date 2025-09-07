import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface PomodoroSettings {
  workDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  sessionsUntilLongBreak: number;
  autoStartBreaks: boolean;
  autoStartWork: boolean;
}

interface SettingsContextType {
  settings: PomodoroSettings;
  updateSettings: (newSettings: PomodoroSettings) => void;
  currentSession: number;
  incrementSession: () => void;
  resetSession: () => void;
  getCurrentDuration: () => number;
  getSessionType: () => 'work' | 'shortBreak' | 'longBreak';
}

const defaultSettings: PomodoroSettings = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsUntilLongBreak: 4,
  autoStartBreaks: false,
  autoStartWork: false,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

interface SettingsProviderProps {
  children: ReactNode;
}

export function SettingsProvider({ children }: SettingsProviderProps) {
  const [settings, setSettings] = useState<PomodoroSettings>(defaultSettings);
  const [currentSession, setCurrentSession] = useState(1);

  useEffect(() => {
    const savedSettings = localStorage.getItem('pomodoroSettings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(parsed);
      } catch (error) {
        console.error('Failed to parse saved settings:', error);
      }
    }

    const savedSession = localStorage.getItem('pomodoroSession');
    if (savedSession) {
      setCurrentSession(parseInt(savedSession, 10) || 1);
    }
  }, []);

  const updateSettings = (newSettings: PomodoroSettings) => {
    setSettings(newSettings);
    localStorage.setItem('pomodoroSettings', JSON.stringify(newSettings));
  };

  const incrementSession = () => {
    const newSession = currentSession + 1;
    setCurrentSession(newSession);
    localStorage.setItem('pomodoroSession', newSession.toString());
  };

  const resetSession = () => {
    setCurrentSession(1);
    localStorage.setItem('pomodoroSession', '1');
  };

  const getSessionType = (): 'work' | 'shortBreak' | 'longBreak' => {
    if (currentSession % 2 === 1) {
      return 'work';
    }
    
    const breakNumber = Math.floor(currentSession / 2);
    if (breakNumber % settings.sessionsUntilLongBreak === 0) {
      return 'longBreak';
    }
    
    return 'shortBreak';
  };

  const getCurrentDuration = (): number => {
    const sessionType = getSessionType();
    switch (sessionType) {
      case 'work':
        return settings.workDuration;
      case 'shortBreak':
        return settings.shortBreakDuration;
      case 'longBreak':
        return settings.longBreakDuration;
      default:
        return settings.workDuration;
    }
  };

  const value: SettingsContextType = {
    settings,
    updateSettings,
    currentSession,
    incrementSession,
    resetSession,
    getCurrentDuration,
    getSessionType,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}