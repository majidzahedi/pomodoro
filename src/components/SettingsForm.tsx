import React, { useState } from 'react';
import { PomodoroSettings } from '../contexts/SettingsContext';

interface SettingsFormProps {
  settings: PomodoroSettings;
  onSave: (settings: PomodoroSettings) => void;
  onClose: () => void;
  isOpen: boolean;
}

export function SettingsForm({ settings, onSave, onClose, isOpen }: SettingsFormProps) {
  const [formData, setFormData] = useState<PomodoroSettings>(settings);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const handleReset = () => {
    const defaultSettings: PomodoroSettings = {
      workDuration: 25,
      shortBreakDuration: 5,
      longBreakDuration: 15,
      sessionsUntilLongBreak: 4,
      autoStartBreaks: false,
      autoStartWork: false,
    };
    setFormData(defaultSettings);
  };

  const updateField = (field: keyof PomodoroSettings, value: number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="settings-overlay">
      <div className="settings-modal">
        <div className="settings-header">
          <h2>Pomodoro Settings</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-section">
            <h3>Timer Durations (minutes)</h3>
            
            <div className="form-group">
              <label htmlFor="workDuration">Work Sessions</label>
              <input
                id="workDuration"
                type="number"
                min="1"
                max="60"
                value={formData.workDuration}
                onChange={(e) => updateField('workDuration', parseInt(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="shortBreak">Short Break</label>
              <input
                id="shortBreak"
                type="number"
                min="1"
                max="30"
                value={formData.shortBreakDuration}
                onChange={(e) => updateField('shortBreakDuration', parseInt(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="longBreak">Long Break</label>
              <input
                id="longBreak"
                type="number"
                min="1"
                max="60"
                value={formData.longBreakDuration}
                onChange={(e) => updateField('longBreakDuration', parseInt(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="sessions">Sessions Until Long Break</label>
              <input
                id="sessions"
                type="number"
                min="2"
                max="10"
                value={formData.sessionsUntilLongBreak}
                onChange={(e) => updateField('sessionsUntilLongBreak', parseInt(e.target.value))}
              />
            </div>
          </div>

          <div className="form-section">
            <h3>Auto-Start Options</h3>
            
            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.autoStartBreaks}
                  onChange={(e) => updateField('autoStartBreaks', e.target.checked)}
                />
                Auto-start break sessions
              </label>
            </div>

            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={formData.autoStartWork}
                  onChange={(e) => updateField('autoStartWork', e.target.checked)}
                />
                Auto-start work sessions
              </label>
            </div>
          </div>

          <div className="form-section">
            <h3>Presets</h3>
            <div className="preset-buttons">
              <button
                type="button"
                onClick={() => setFormData({
                  workDuration: 25,
                  shortBreakDuration: 5,
                  longBreakDuration: 15,
                  sessionsUntilLongBreak: 4,
                  autoStartBreaks: false,
                  autoStartWork: false,
                })}
                className="preset-btn"
              >
                Classic (25/5/15)
              </button>
              
              <button
                type="button"
                onClick={() => setFormData({
                  workDuration: 50,
                  shortBreakDuration: 10,
                  longBreakDuration: 30,
                  sessionsUntilLongBreak: 3,
                  autoStartBreaks: false,
                  autoStartWork: false,
                })}
                className="preset-btn"
              >
                Extended (50/10/30)
              </button>
              
              <button
                type="button"
                onClick={() => setFormData({
                  workDuration: 15,
                  shortBreakDuration: 3,
                  longBreakDuration: 10,
                  sessionsUntilLongBreak: 6,
                  autoStartBreaks: true,
                  autoStartWork: false,
                })}
                className="preset-btn"
              >
                Quick (15/3/10)
              </button>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={handleReset} className="reset-btn">
              Reset to Default
            </button>
            <div className="action-buttons">
              <button type="button" onClick={onClose} className="cancel-btn">
                Cancel
              </button>
              <button type="submit" className="save-btn">
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}