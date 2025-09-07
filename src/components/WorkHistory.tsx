import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { WorkSession } from './WorkEntry';

interface WorkHistoryProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WorkHistory({ isOpen, onClose }: WorkHistoryProps) {
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'work' | 'break'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen]);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const loadedSessions = await invoke<WorkSession[]>('load_work_sessions');
      // Sort by start time, most recent first
      const sortedSessions = loadedSessions.sort(
        (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      );
      setSessions(sortedSessions);
    } catch (error) {
      console.error('Failed to load sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter(session => {
    const matchesFilter = filter === 'all' || 
      (filter === 'work' && session.sessionType === 'work') ||
      (filter === 'break' && (session.sessionType === 'shortBreak' || session.sessionType === 'longBreak'));
    
    const matchesSearch = searchQuery === '' || 
      session.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (session.description && session.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (session.tags && session.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));

    return matchesFilter && matchesSearch;
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays === 1) {
      return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m`;
  };

  const getSessionTypeLabel = (type: string) => {
    switch (type) {
      case 'work': return 'Work';
      case 'shortBreak': return 'Short Break';
      case 'longBreak': return 'Long Break';
      default: return type;
    }
  };

  const getSessionTypeColor = (type: string) => {
    switch (type) {
      case 'work': return '#d4392c';
      case 'shortBreak': return '#4a7c59';
      case 'longBreak': return '#2d5aa0';
      default: return '#666';
    }
  };

  const getStats = () => {
    const workSessions = sessions.filter(s => s.sessionType === 'work');
    const completedWork = workSessions.filter(s => s.completed);
    const totalWorkTime = completedWork.reduce((sum, s) => sum + s.duration, 0);
    
    return {
      totalSessions: sessions.length,
      workSessions: workSessions.length,
      completedWork: completedWork.length,
      totalWorkHours: Math.round((totalWorkTime / 3600) * 10) / 10,
    };
  };

  if (!isOpen) return null;

  const stats = getStats();

  return (
    <div className="history-overlay">
      <div className="history-modal">
        <div className="history-header">
          <h2>Work History</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="history-stats">
          <div className="stat-item">
            <div className="stat-value">{stats.totalSessions}</div>
            <div className="stat-label">Total Sessions</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.completedWork}</div>
            <div className="stat-label">Completed Work</div>
          </div>
          <div className="stat-item">
            <div className="stat-value">{stats.totalWorkHours}h</div>
            <div className="stat-label">Total Focus Time</div>
          </div>
        </div>

        <div className="history-controls">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Search sessions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All
            </button>
            <button
              className={`filter-btn ${filter === 'work' ? 'active' : ''}`}
              onClick={() => setFilter('work')}
            >
              Work
            </button>
            <button
              className={`filter-btn ${filter === 'break' ? 'active' : ''}`}
              onClick={() => setFilter('break')}
            >
              Breaks
            </button>
          </div>
        </div>

        <div className="history-content">
          {loading ? (
            <div className="loading">Loading sessions...</div>
          ) : filteredSessions.length === 0 ? (
            <div className="empty-state">
              {searchQuery || filter !== 'all' 
                ? "No sessions match your criteria" 
                : "No work sessions recorded yet"}
            </div>
          ) : (
            <div className="sessions-list">
              {filteredSessions.map((session) => (
                <div key={session.id} className="session-item">
                  <div className="session-header">
                    <div className="session-title">{session.title}</div>
                    <div className="session-meta">
                      <span 
                        className="session-type"
                        style={{ color: getSessionTypeColor(session.sessionType) }}
                      >
                        {getSessionTypeLabel(session.sessionType)}
                      </span>
                      <span className="session-duration">
                        {formatDuration(session.duration)}
                      </span>
                      <span className={`session-status ${session.completed ? 'completed' : 'incomplete'}`}>
                        {session.completed ? '✓' : '○'}
                      </span>
                    </div>
                  </div>
                  
                  {session.description && (
                    <div className="session-description">{session.description}</div>
                  )}
                  
                  {session.tags && session.tags.length > 0 && (
                    <div className="session-tags">
                      {session.tags.map((tag, index) => (
                        <span key={index} className="tag">{tag}</span>
                      ))}
                    </div>
                  )}
                  
                  <div className="session-time">
                    {formatDate(session.startTime)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}