import { useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

interface BackgroundTimerHook {
  startBackgroundTimer: (duration: number, sessionType: string, sessionTitle?: string) => Promise<void>;
  pauseBackgroundTimer: () => Promise<void>;
  sendNotification: (title: string, body: string) => Promise<void>;
}

export function useBackgroundTimer(
  onTimerTick?: (timeLeft: number) => void,
  onTimerComplete?: (sessionType: string) => void,
  onTrayAction?: (action: string) => void
): BackgroundTimerHook {

  useEffect(() => {
    // Listen for timer tick events from Rust
    const unlistenTick = listen<number>('timer-tick', (event) => {
      if (onTimerTick) {
        onTimerTick(event.payload);
      }
    });

    // Listen for timer completion events from Rust
    const unlistenComplete = listen<string>('timer-complete', (event) => {
      if (onTimerComplete) {
        onTimerComplete(event.payload);
      }
    });

    // Listen for tray events
    const unlistenTrayPause = listen('tray-pause', () => {
      if (onTrayAction) {
        onTrayAction('pause');
      }
    });

    const unlistenTrayStartWork = listen('tray-start-work', () => {
      if (onTrayAction) {
        onTrayAction('start-work');
      }
    });

    const unlistenTrayStartBreak = listen('tray-start-break', () => {
      if (onTrayAction) {
        onTrayAction('start-break');
      }
    });

    return () => {
      // Cleanup event listeners
      unlistenTick.then(fn => fn());
      unlistenComplete.then(fn => fn());
      unlistenTrayPause.then(fn => fn());
      unlistenTrayStartWork.then(fn => fn());
      unlistenTrayStartBreak.then(fn => fn());
    };
  }, [onTimerTick, onTimerComplete, onTrayAction]);

  const startBackgroundTimer = useCallback(async (
    duration: number, 
    sessionType: string, 
    sessionTitle?: string
  ) => {
    try {
      await invoke('start_background_timer', {
        duration,
        sessionType,
        sessionTitle,
      });
    } catch (error) {
      console.error('Failed to start background timer:', error);
    }
  }, []);

  const pauseBackgroundTimer = useCallback(async () => {
    try {
      await invoke('pause_background_timer');
    } catch (error) {
      console.error('Failed to pause background timer:', error);
    }
  }, []);

  const sendNotification = useCallback(async (title: string, body: string) => {
    try {
      await invoke('send_notification', { title, body });
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  }, []);

  return {
    startBackgroundTimer,
    pauseBackgroundTimer,
    sendNotification,
  };
}