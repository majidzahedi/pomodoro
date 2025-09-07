import { useState, useEffect, useCallback } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useWorkSession } from './useWorkSession';
import { useBackgroundTimer } from './useBackgroundTimer';

export function usePomodoro() {
  const { 
    getCurrentDuration, 
    getSessionType, 
    incrementSession, 
    resetSession,
    settings,
    currentSession
  } = useSettings();
  
  const {
    currentSession: workSession,
    createSession,
    completeSession,
    loadRecentTasks,
    clearCurrentSession,
    recentTasks
  } = useWorkSession();
  
  const {
    startBackgroundTimer,
    pauseBackgroundTimer,
    sendNotification
  } = useBackgroundTimer(
    (timeLeft) => {
      // Update local time state when background timer ticks
      setTimeLeft(timeLeft);
    },
    (sessionType) => {
      // Handle timer completion
      setIsCompleted(true);
      setIsRunning(false);
      if (workSession) {
        completeSession(workSession.id, true).catch(console.error);
      }
    },
    (action) => {
      // Handle tray actions
      switch (action) {
        case 'pause':
          pause();
          break;
        case 'start-work':
          if (sessionType === 'work') {
            start();
          }
          break;
        case 'start-break':
          if (sessionType !== 'work') {
            start();
          }
          break;
      }
    }
  );
  
  const currentDurationMinutes = getCurrentDuration();
  const currentDurationSeconds = currentDurationMinutes * 60;
  
  const [timeLeft, setTimeLeft] = useState(currentDurationSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showWorkEntry, setShowWorkEntry] = useState(false);

  const sessionType = getSessionType();

  useEffect(() => {
    setTimeLeft(currentDurationSeconds);
    setIsCompleted(false);
  }, [currentDurationSeconds, currentSession]);

  const start = useCallback(async () => {
    if (sessionType === 'work' && !workSession) {
      setShowWorkEntry(true);
      return;
    }
    
    setIsRunning(true);
    setIsCompleted(false);
    
    // Start background timer
    const sessionTitle = workSession?.title;
    await startBackgroundTimer(currentDurationSeconds, sessionType, sessionTitle);
  }, [sessionType, workSession, currentDurationSeconds, startBackgroundTimer]);

  const startWithWork = useCallback(async (workData: { title: string; description?: string; tags?: string[] }) => {
    try {
      await createSession(
        workData.title,
        workData.description,
        sessionType,
        currentDurationSeconds,
        workData.tags
      );
      setShowWorkEntry(false);
      setIsRunning(true);
      setIsCompleted(false);
      
      // Start background timer with work title
      await startBackgroundTimer(currentDurationSeconds, sessionType, workData.title);
    } catch (error) {
      console.error('Failed to start work session:', error);
    }
  }, [sessionType, currentDurationSeconds, createSession, startBackgroundTimer]);

  const quickStart = useCallback(async (title: string) => {
    try {
      await createSession(
        title,
        undefined,
        sessionType,
        currentDurationSeconds
      );
      setIsRunning(true);
      setIsCompleted(false);
      
      // Start background timer with quick title
      await startBackgroundTimer(currentDurationSeconds, sessionType, title);
    } catch (error) {
      console.error('Failed to quick start:', error);
    }
  }, [sessionType, currentDurationSeconds, createSession, startBackgroundTimer]);

  const pause = useCallback(async () => {
    setIsRunning(false);
    await pauseBackgroundTimer();
  }, [pauseBackgroundTimer]);

  const reset = useCallback(async () => {
    resetSession();
    setTimeLeft(currentDurationSeconds);
    setIsRunning(false);
    setIsCompleted(false);
    clearCurrentSession();
    await pauseBackgroundTimer();
  }, [currentDurationSeconds, resetSession, clearCurrentSession, pauseBackgroundTimer]);

  const nextSession = useCallback(async () => {
    // Complete current work session if it exists
    if (workSession) {
      try {
        await completeSession(workSession.id, true);
      } catch (error) {
        console.error('Failed to complete session:', error);
      }
    }
    
    incrementSession();
    clearCurrentSession();
    setIsCompleted(false);
    setIsRunning(false);
    
    const newSessionType = getSessionType();
    const shouldAutoStart = newSessionType === 'work' 
      ? settings.autoStartWork 
      : settings.autoStartBreaks;
    
    if (shouldAutoStart && newSessionType !== 'work') {
      setTimeout(() => setIsRunning(true), 1000);
    }
  }, [workSession, completeSession, incrementSession, clearCurrentSession, getSessionType, settings]);

  // Note: Timer logic is now handled by Rust background timer
  // The useBackgroundTimer hook handles all timer updates

  useEffect(() => {
    loadRecentTasks(5);
  }, [loadRecentTasks]);

  const formatTime = useCallback((seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }, []);

  const getSessionTypeLabel = () => {
    switch (sessionType) {
      case 'work':
        return 'Work Session';
      case 'shortBreak':
        return 'Short Break';
      case 'longBreak':
        return 'Long Break';
    }
  };

  return {
    timeLeft,
    isRunning,
    isCompleted,
    start,
    startWithWork,
    quickStart,
    pause,
    reset,
    nextSession,
    formatTime,
    totalTime: currentDurationSeconds,
    sessionType,
    sessionTypeLabel: getSessionTypeLabel(),
    currentSession,
    workSession,
    showWorkEntry,
    setShowWorkEntry,
    recentTasks
  };
}