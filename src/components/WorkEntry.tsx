import React, { useState } from 'react';

export interface WorkSession {
  id: string;
  title: string;
  description?: string;
  sessionType: 'work' | 'shortBreak' | 'longBreak';
  duration: number; // in seconds
  startTime: string;
  endTime: string;
  completed: boolean;
  tags?: string[];
}

interface WorkEntryProps {
  sessionType: 'work' | 'shortBreak' | 'longBreak';
  duration: number;
  onStart: (workData: { title: string; description?: string; tags?: string[] }) => void;
  onCancel: () => void;
  isVisible: boolean;
}

export function WorkEntry({ sessionType, duration, onStart, onCancel, isVisible }: WorkEntryProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  if (!isVisible || sessionType !== 'work') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tagArray = tags
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    onStart({
      title: title.trim(),
      description: description.trim() || undefined,
      tags: tagArray.length > 0 ? tagArray : undefined
    });

    // Reset form
    setTitle('');
    setDescription('');
    setTags('');
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  };

  return (
    <div className="work-entry-overlay">
      <div className="work-entry-modal">
        <div className="work-entry-header">
          <h3>What will you work on?</h3>
          <div className="session-duration">
            {formatDuration(duration)} work session
          </div>
        </div>

        <form onSubmit={handleSubmit} className="work-entry-form">
          <div className="form-group">
            <label htmlFor="work-title">Task Title *</label>
            <input
              id="work-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Fix login bug, Write documentation..."
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="work-description">Description (optional)</label>
            <textarea
              id="work-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add more details about what you'll be working on..."
              rows={3}
            />
          </div>

          <div className="form-group">
            <label htmlFor="work-tags">Tags (optional)</label>
            <input
              id="work-tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="coding, design, planning (comma separated)"
            />
          </div>

          <div className="work-entry-actions">
            <button type="button" onClick={onCancel} className="cancel-btn">
              Cancel
            </button>
            <button type="submit" className="start-work-btn" disabled={!title.trim()}>
              Start Session
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface QuickWorkEntryProps {
  onQuickStart: (title: string) => void;
  recentTasks: string[];
}

export function QuickWorkEntry({ onQuickStart, recentTasks }: QuickWorkEntryProps) {
  const [quickTitle, setQuickTitle] = useState('');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickTitle.trim()) {
      onQuickStart(quickTitle.trim());
      setQuickTitle('');
    }
  };

  return (
    <div className="quick-work-entry">
      <form onSubmit={handleQuickSubmit} className="quick-form">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick task (press Enter to start)"
          className="quick-input"
        />
      </form>
      
      {recentTasks.length > 0 && (
        <div className="recent-tasks">
          <div className="recent-tasks-label">Recent:</div>
          <div className="recent-tasks-list">
            {recentTasks.slice(0, 3).map((task, index) => (
              <button
                key={index}
                onClick={() => onQuickStart(task)}
                className="recent-task-btn"
                title={task}
              >
                {task.length > 20 ? `${task.substring(0, 20)}...` : task}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}