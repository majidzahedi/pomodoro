use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use uuid::Uuid;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, State, WebviewWindow, Emitter,
};
use tokio::time::{sleep, Duration};
use notify_rust::Notification;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkSession {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub session_type: String, // "work", "shortBreak", "longBreak"
    pub duration: u32, // in seconds
    pub start_time: DateTime<Utc>,
    pub end_time: Option<DateTime<Utc>>,
    pub completed: bool,
    pub tags: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PomodoroSettings {
    pub work_duration: u32,
    pub short_break_duration: u32,
    pub long_break_duration: u32,
    pub sessions_until_long_break: u32,
    pub auto_start_breaks: bool,
    pub auto_start_work: bool,
}

impl Default for PomodoroSettings {
    fn default() -> Self {
        Self {
            work_duration: 25,
            short_break_duration: 5,
            long_break_duration: 15,
            sessions_until_long_break: 4,
            auto_start_breaks: false,
            auto_start_work: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimerState {
    pub is_running: bool,
    pub time_left: u32,
    pub session_type: String,
    pub current_session: Option<WorkSession>,
    pub total_time: u32,
}

impl Default for TimerState {
    fn default() -> Self {
        Self {
            is_running: false,
            time_left: 25 * 60,
            session_type: "work".to_string(),
            current_session: None,
            total_time: 25 * 60,
        }
    }
}

pub type SharedTimerState = Arc<Mutex<TimerState>>;

fn get_app_data_dir() -> Result<PathBuf, String> {
    dirs::data_dir()
        .map(|dir| dir.join("pomodoro-timer"))
        .ok_or_else(|| "Failed to get data directory".to_string())
}

async fn ensure_data_dir() -> Result<PathBuf, String> {
    let data_dir = get_app_data_dir()?;
    if !data_dir.exists() {
        tokio::fs::create_dir_all(&data_dir)
            .await
            .map_err(|e| format!("Failed to create data directory: {}", e))?;
    }
    Ok(data_dir)
}

#[tauri::command]
async fn save_work_session(session: WorkSession) -> Result<(), String> {
    let data_dir = ensure_data_dir().await?;
    let sessions_file = data_dir.join("work_sessions.json");
    
    let mut sessions: Vec<WorkSession> = if sessions_file.exists() {
        let content = tokio::fs::read_to_string(&sessions_file)
            .await
            .map_err(|e| format!("Failed to read sessions file: {}", e))?;
        serde_json::from_str(&content)
            .map_err(|e| format!("Failed to parse sessions: {}", e))?
    } else {
        Vec::new()
    };
    
    // Update existing session or add new one
    if let Some(existing_session) = sessions.iter_mut().find(|s| s.id == session.id) {
        *existing_session = session;
    } else {
        sessions.push(session);
    }
    
    let content = serde_json::to_string_pretty(&sessions)
        .map_err(|e| format!("Failed to serialize sessions: {}", e))?;
    
    tokio::fs::write(&sessions_file, content)
        .await
        .map_err(|e| format!("Failed to write sessions file: {}", e))?;
    
    Ok(())
}

#[tauri::command]
async fn load_work_sessions() -> Result<Vec<WorkSession>, String> {
    let data_dir = get_app_data_dir()?;
    let sessions_file = data_dir.join("work_sessions.json");
    
    if !sessions_file.exists() {
        return Ok(Vec::new());
    }
    
    let content = tokio::fs::read_to_string(&sessions_file)
        .await
        .map_err(|e| format!("Failed to read sessions file: {}", e))?;
    
    let sessions: Vec<WorkSession> = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse sessions: {}", e))?;
    
    Ok(sessions)
}

#[tauri::command]
async fn save_settings(settings: PomodoroSettings) -> Result<(), String> {
    let data_dir = ensure_data_dir().await?;
    let settings_file = data_dir.join("settings.json");
    
    let content = serde_json::to_string_pretty(&settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;
    
    tokio::fs::write(&settings_file, content)
        .await
        .map_err(|e| format!("Failed to write settings file: {}", e))?;
    
    Ok(())
}

#[tauri::command]
async fn load_settings() -> Result<PomodoroSettings, String> {
    let data_dir = get_app_data_dir()?;
    let settings_file = data_dir.join("settings.json");
    
    if !settings_file.exists() {
        return Ok(PomodoroSettings::default());
    }
    
    let content = tokio::fs::read_to_string(&settings_file)
        .await
        .map_err(|e| format!("Failed to read settings file: {}", e))?;
    
    let settings: PomodoroSettings = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse settings: {}", e))?;
    
    Ok(settings)
}

#[tauri::command]
fn create_work_session(
    title: String,
    description: Option<String>,
    session_type: String,
    duration: u32,
    tags: Option<Vec<String>>,
) -> WorkSession {
    WorkSession {
        id: Uuid::new_v4().to_string(),
        title,
        description,
        session_type,
        duration,
        start_time: Utc::now(),
        end_time: None,
        completed: false,
        tags,
    }
}

#[tauri::command]
async fn complete_work_session(session_id: String, completed: bool) -> Result<(), String> {
    let data_dir = get_app_data_dir()?;
    let sessions_file = data_dir.join("work_sessions.json");
    
    if !sessions_file.exists() {
        return Err("No sessions file found".to_string());
    }
    
    let content = tokio::fs::read_to_string(&sessions_file)
        .await
        .map_err(|e| format!("Failed to read sessions file: {}", e))?;
    
    let mut sessions: Vec<WorkSession> = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse sessions: {}", e))?;
    
    if let Some(session) = sessions.iter_mut().find(|s| s.id == session_id) {
        session.completed = completed;
        if completed {
            session.end_time = Some(Utc::now());
        }
    } else {
        return Err("Session not found".to_string());
    }
    
    let content = serde_json::to_string_pretty(&sessions)
        .map_err(|e| format!("Failed to serialize sessions: {}", e))?;
    
    tokio::fs::write(&sessions_file, content)
        .await
        .map_err(|e| format!("Failed to write sessions file: {}", e))?;
    
    Ok(())
}

#[tauri::command]
async fn get_recent_tasks(limit: usize) -> Result<Vec<String>, String> {
    let sessions = load_work_sessions().await?;
    
    let mut recent_titles: Vec<String> = sessions
        .iter()
        .filter(|s| s.session_type == "work")
        .map(|s| s.title.clone())
        .collect();
    
    recent_titles.sort();
    recent_titles.dedup();
    recent_titles.reverse(); // Most recent first
    recent_titles.truncate(limit);
    
    Ok(recent_titles)
}

#[tauri::command]
async fn send_notification(title: String, body: String) -> Result<(), String> {
    Notification::new()
        .summary(&title)
        .body(&body)
        .icon("dialog-information")
        .timeout(5000)
        .show()
        .map_err(|e| format!("Failed to show notification: {}", e))?;
    
    Ok(())
}

#[tauri::command]
async fn start_background_timer(
    state: State<'_, SharedTimerState>,
    window: WebviewWindow,
    duration: u32,
    session_type: String,
    session_title: Option<String>,
) -> Result<(), String> {
    let timer_state = state.inner().clone();
    
    // Update timer state
    {
        let mut state_guard = timer_state.lock().unwrap();
        state_guard.is_running = true;
        state_guard.time_left = duration;
        state_guard.session_type = session_type.clone();
        state_guard.total_time = duration;
    }
    
    // Start background timer
    let timer_state_clone = timer_state.clone();
    let session_type_clone = session_type.clone();
    let session_title_clone = session_title.clone();
    let window_clone = window.clone();
    
    tokio::spawn(async move {
        let mut remaining = duration;
        
        while remaining > 0 {
            sleep(Duration::from_secs(1)).await;
            remaining -= 1;
            
            // Update state
            {
                let mut state_guard = timer_state_clone.lock().unwrap();
                state_guard.time_left = remaining;
            }
            
            // Emit timer update to frontend
            let _ = window_clone.emit("timer-tick", remaining);
        }
        
        // Timer finished
        {
            let mut state_guard = timer_state_clone.lock().unwrap();
            state_guard.is_running = false;
            state_guard.time_left = 0;
        }
        
        // Send notification
        let (title, body) = match session_type_clone.as_str() {
            "work" => {
                let task_name = session_title_clone.unwrap_or_else(|| "Work session".to_string());
                (
                    "🍅 Work Session Complete!".to_string(),
                    format!("Great job on '{}'! Time for a break.", task_name),
                )
            }
            "shortBreak" => (
                "☕ Break Over!".to_string(),
                "Ready to get back to work? Let's stay focused!".to_string(),
            ),
            "longBreak" => (
                "🎉 Long Break Finished!".to_string(),
                "You've earned this break! Ready for the next session?".to_string(),
            ),
            _ => (
                "⏰ Session Complete".to_string(),
                "Time's up!".to_string(),
            ),
        };
        
        let _ = Notification::new()
            .summary(&title)
            .body(&body)
            .icon("dialog-information")
            .timeout(8000)
            .show();
            
        // Emit completion event to frontend
        let _ = window_clone.emit("timer-complete", session_type_clone);
    });
    
    Ok(())
}

#[tauri::command]
async fn pause_background_timer(state: State<'_, SharedTimerState>) -> Result<(), String> {
    let mut state_guard = state.lock().unwrap();
    state_guard.is_running = false;
    Ok(())
}

#[tauri::command]
async fn get_timer_state(state: State<'_, SharedTimerState>) -> Result<TimerState, String> {
    let state_guard = state.lock().unwrap();
    Ok(state_guard.clone())
}

fn create_tray_menu(app: &tauri::AppHandle) -> Result<Menu<tauri::Wry>, tauri::Error> {
    let show = MenuItem::with_id(app, "show", "Show Pomodoro Timer", true, None::<&str>)?;
    let start_work = MenuItem::with_id(app, "start_work", "Start Work Session", true, None::<&str>)?;
    let start_break = MenuItem::with_id(app, "start_break", "Start Break", true, None::<&str>)?;
    let pause = MenuItem::with_id(app, "pause", "Pause Timer", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    
    Menu::with_items(app, &[&show, &start_work, &start_break, &pause, &quit])
}

fn handle_tray_event(app: &tauri::AppHandle, event: &TrayIconEvent) {
    match event {
        TrayIconEvent::Click {
            button: MouseButton::Left,
            button_state: MouseButtonState::Up,
            ..
        } => {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }
        // Note: In Tauri v2, menu events are handled differently
        // Menu item clicks are handled through the menu system, not tray events
        _ => {}
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let timer_state: SharedTimerState = Arc::new(Mutex::new(TimerState::default()));
    
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .manage(timer_state)
        .invoke_handler(tauri::generate_handler![
            save_work_session,
            load_work_sessions,
            save_settings,
            load_settings,
            create_work_session,
            complete_work_session,
            get_recent_tasks,
            send_notification,
            start_background_timer,
            pause_background_timer,
            get_timer_state
        ])
        .setup(|app| {
            // Create system tray
            let tray_menu = create_tray_menu(app.handle())?;
            let _tray = TrayIconBuilder::with_id("pomodoro-tray")
                .menu(&tray_menu)
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("Pomodoro Timer")
                .on_tray_icon_event(|tray, event| {
                    handle_tray_event(tray.app_handle(), &event);
                })
                .build(app)?;

            // Hide window on close, don't quit
            let window = app.get_webview_window("main").unwrap();
            let window_clone = window.clone();
            window.on_window_event(move |event| {
                if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                    window_clone.hide().unwrap();
                    api.prevent_close();
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
