import { useState } from "react";
import { TomatoTimer } from "./components/TomatoTimer";
import { SettingsForm } from "./components/SettingsForm";
import { WorkEntry, QuickWorkEntry } from "./components/WorkEntry";
import { WorkHistory } from "./components/WorkHistory";
import { TitleBar } from "./components/TitleBar";
import { SettingsProvider, useSettings } from "./contexts/SettingsContext";
import { usePomodoro } from "./hooks/usePomodoro";
import "./App.css";

function PomodoroApp() {
  const { settings, updateSettings } = useSettings();
  const { 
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
    totalTime,
    sessionTypeLabel,
    sessionType,
    currentSession,
    workSession,
    showWorkEntry,
    setShowWorkEntry,
    recentTasks
  } = usePomodoro();
  
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const getCompletionMessage = () => {
    switch (sessionType) {
      case 'work':
        return `Work session complete! Time for a ${currentSession % 8 === 0 ? 'long' : 'short'} break! 🍅`;
      case 'shortBreak':
        return "Break's over! Ready for another work session? 💪";
      case 'longBreak':
        return "Long break finished! You've earned it! Time to get back to work! ⭐";
    }
  };

  const getSessionColor = () => {
    switch (sessionType) {
      case 'work':
        return '#d4392c';
      case 'shortBreak':
        return '#4a7c59';
      case 'longBreak':
        return '#2d5aa0';
      default:
        return '#d4392c';
    }
  };

  return (
    <>
      <TitleBar
        onShowSettings={() => setShowSettings(true)}
        onShowHistory={() => setShowHistory(true)}
      />
      
      <main className="container">
        <h1>Focus Timer</h1>
      
      <div className="session-info">
        <div className="session-type" style={{ color: getSessionColor() }}>
          {sessionTypeLabel}
        </div>
        <div className="session-counter">
          Session {currentSession}
        </div>
        {workSession && (
          <div className="current-work-info">
            <div className="work-title">{workSession.title}</div>
            {workSession.description && (
              <div className="work-description">{workSession.description}</div>
            )}
            {workSession.tags && workSession.tags.length > 0 && (
              <div className="work-tags">
                {workSession.tags.map((tag, index) => (
                  <span key={index} className="tag">{tag}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="timer-display">
        <TomatoTimer timeLeft={timeLeft} totalTime={totalTime} />
        
        <div className="time-text" style={{ color: getSessionColor() }}>
          {formatTime(timeLeft)}
        </div>
        
        {sessionType === 'work' && !workSession && !isRunning && (
          <QuickWorkEntry 
            onQuickStart={quickStart}
            recentTasks={recentTasks}
          />
        )}
        
        <div className="controls">
          {!isRunning ? (
            <button onClick={start} className="start-btn">
              Start
            </button>
          ) : (
            <button onClick={pause} className="pause-btn">
              Pause
            </button>
          )}
          <button onClick={reset} className="reset-btn">
            Reset
          </button>
        </div>
        
        {isCompleted && (
          <div className="completion-section">
            <div className="completion-message" style={{ color: getSessionColor() }}>
              {getCompletionMessage()}
            </div>
            <button onClick={nextSession} className="next-session-btn">
              Next Session
            </button>
          </div>
        )}
      </div>

      <WorkEntry
        sessionType={sessionType}
        duration={totalTime}
        onStart={startWithWork}
        onCancel={() => setShowWorkEntry(false)}
        isVisible={showWorkEntry}
      />

      <WorkHistory
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
      />

      <SettingsForm
        settings={settings}
        onSave={updateSettings}
        onClose={() => setShowSettings(false)}
        isOpen={showSettings}
      />
    </main>
    </>
  );
}

function App() {
  return (
    <SettingsProvider>
      <PomodoroApp />
    </SettingsProvider>
  );
}

export default App;
