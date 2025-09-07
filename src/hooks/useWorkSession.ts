import { useState, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { WorkSession } from '../components/WorkEntry';

export function useWorkSession() {
  const [currentSession, setCurrentSession] = useState<WorkSession | null>(null);
  const [recentTasks, setRecentTasks] = useState<string[]>([]);

  const createSession = useCallback(async (
    title: string,
    description: string | undefined,
    sessionType: 'work' | 'shortBreak' | 'longBreak',
    duration: number,
    tags?: string[]
  ): Promise<WorkSession> => {
    try {
      const session = await invoke<WorkSession>('create_work_session', {
        title,
        description: description || null,
        sessionType,
        duration,
        tags: tags || null,
      });
      
      setCurrentSession(session);
      await invoke('save_work_session', { session });
      
      return session;
    } catch (error) {
      console.error('Failed to create work session:', error);
      throw error;
    }
  }, []);

  const completeSession = useCallback(async (sessionId: string, completed: boolean = true) => {
    try {
      await invoke('complete_work_session', { sessionId, completed });
      
      if (currentSession && currentSession.id === sessionId) {
        setCurrentSession(prev => prev ? { ...prev, completed } : null);
      }
    } catch (error) {
      console.error('Failed to complete work session:', error);
      throw error;
    }
  }, [currentSession]);

  const loadRecentTasks = useCallback(async (limit: number = 10) => {
    try {
      const tasks = await invoke<string[]>('get_recent_tasks', { limit });
      setRecentTasks(tasks);
      return tasks;
    } catch (error) {
      console.error('Failed to load recent tasks:', error);
      return [];
    }
  }, []);

  const clearCurrentSession = useCallback(() => {
    setCurrentSession(null);
  }, []);

  return {
    currentSession,
    recentTasks,
    createSession,
    completeSession,
    loadRecentTasks,
    clearCurrentSession,
  };
}