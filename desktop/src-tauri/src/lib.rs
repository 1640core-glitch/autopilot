mod worker;

use worker::{WorkerManager, WorkerStatus};
use std::sync::Arc;
use tokio::sync::Mutex;
use tauri::State;

struct AppState {
    worker_manager: Arc<Mutex<WorkerManager>>,
}

#[tauri::command]
async fn start_worker(
    state: State<'_, AppState>,
    worker_path: String,
    api_url: String,
    api_user: String,
    api_pass: String,
) -> Result<String, String> {
    let mut manager = state.worker_manager.lock().await;
    manager
        .start(worker_path, api_url, api_user, api_pass)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn stop_worker(state: State<'_, AppState>) -> Result<(), String> {
    let mut manager = state.worker_manager.lock().await;
    manager.stop().await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_worker_status(state: State<'_, AppState>) -> Result<WorkerStatus, String> {
    let manager = state.worker_manager.lock().await;
    Ok(manager.status())
}

#[tauri::command]
async fn get_worker_logs(state: State<'_, AppState>, limit: usize) -> Result<Vec<String>, String> {
    let manager = state.worker_manager.lock().await;
    Ok(manager.get_logs(limit))
}

#[tauri::command]
async fn pick_directory() -> Result<Option<String>, String> {
    Ok(None)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let worker_manager = Arc::new(Mutex::new(WorkerManager::new()));

    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .manage(AppState { worker_manager })
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            start_worker,
            stop_worker,
            get_worker_status,
            get_worker_logs,
            pick_directory,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
