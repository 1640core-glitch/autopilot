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
    Ok(manager.status().await)
}

#[tauri::command]
async fn get_worker_logs(state: State<'_, AppState>, limit: usize) -> Result<Vec<String>, String> {
    let manager = state.worker_manager.lock().await;
    Ok(manager.get_logs(limit).await)
}

#[tauri::command]
async fn claude_chat(messages: String, system_prompt: String, api_key: String) -> Result<String, String> {
    if api_key.is_empty() {
        return Err("Anthropic API Key が設定されていません。Settings で設定してください。".to_string());
    }

    let parsed_messages: serde_json::Value = serde_json::from_str(&messages)
        .map_err(|e| format!("Failed to parse messages JSON: {}", e))?;

    let body = serde_json::json!({
        "model": "claude-sonnet-4-20250514",
        "max_tokens": 4096,
        "system": system_prompt,
        "messages": parsed_messages
    });

    let client = reqwest::Client::new();
    let response = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", &api_key)
        .header("anthropic-version", "2023-06-01")
        .header("content-type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("HTTP request failed: {}", e))?;

    let status = response.status();
    let resp_text = response
        .text()
        .await
        .map_err(|e| format!("Failed to read response body: {}", e))?;

    if !status.is_success() {
        return Err(format!("Anthropic API error ({}): {}", status, resp_text));
    }

    let resp: serde_json::Value = serde_json::from_str(&resp_text)
        .map_err(|e| format!("Failed to parse response JSON: {}", e))?;

    resp["content"][0]["text"]
        .as_str()
        .map(|s| s.to_string())
        .ok_or_else(|| format!("Unexpected response structure: {}", resp_text))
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
            claude_chat,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
