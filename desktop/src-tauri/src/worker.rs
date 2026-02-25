use serde::Serialize;
use std::collections::VecDeque;
use std::path::Path;
use tokio::process::{Child, Command};

const MAX_LOG_LINES: usize = 1000;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkerStatus {
    pub running: bool,
    pub pid: Option<u32>,
    pub started_at: Option<String>,
    pub issues_processed: u32,
}

pub struct WorkerManager {
    process: Option<Child>,
    status: WorkerStatus,
    logs: VecDeque<String>,
}

impl WorkerManager {
    pub fn new() -> Self {
        Self {
            process: None,
            status: WorkerStatus {
                running: false,
                pid: None,
                started_at: None,
                issues_processed: 0,
            },
            logs: VecDeque::with_capacity(MAX_LOG_LINES),
        }
    }

    pub async fn start(
        &mut self,
        worker_path: String,
        api_url: String,
        api_user: String,
        api_pass: String,
    ) -> Result<String, Box<dyn std::error::Error>> {
        if self.status.running {
            return Err("Worker is already running".into());
        }

        let worker_dir = Path::new(&worker_path)
            .parent()
            .ok_or("Cannot resolve parent directory of worker_path")?;

        let child = if cfg!(target_os = "windows") {
            let venv_python = worker_dir.join("venv").join("Scripts").join("python.exe");
            Command::new(venv_python)
                .arg(&worker_path)
                .env("ISSUES_API_URL", &api_url)
                .env("ISSUES_API_USER", &api_user)
                .env("ISSUES_API_PASS", &api_pass)
                .stdout(std::process::Stdio::piped())
                .stderr(std::process::Stdio::piped())
                .spawn()?
        } else {
            let worker_sh = worker_dir.join("worker.sh");
            Command::new(worker_sh)
                .env("ISSUES_API_URL", &api_url)
                .env("ISSUES_API_USER", &api_user)
                .env("ISSUES_API_PASS", &api_pass)
                .stdout(std::process::Stdio::piped())
                .stderr(std::process::Stdio::piped())
                .spawn()?
        };

        let pid = child.id();
        self.process = Some(child);
        self.status.running = true;
        self.status.pid = pid;
        self.status.started_at = Some(chrono_now());
        self.status.issues_processed = 0;

        self.add_log(format!("Worker started (PID: {:?})", pid));

        Ok(format!("Worker started with PID {:?}", pid))
    }

    pub async fn stop(&mut self) -> Result<(), Box<dyn std::error::Error>> {
        if let Some(ref mut child) = self.process {
            child.kill().await?;
            self.add_log("Worker stopped".to_string());
        }
        self.process = None;
        self.status.running = false;
        self.status.pid = None;
        Ok(())
    }

    pub fn status(&self) -> WorkerStatus {
        self.status.clone()
    }

    pub fn get_logs(&self, limit: usize) -> Vec<String> {
        let len = self.logs.len();
        let start = if len > limit { len - limit } else { 0 };
        self.logs.iter().skip(start).cloned().collect()
    }

    fn add_log(&mut self, msg: String) {
        if self.logs.len() >= MAX_LOG_LINES {
            self.logs.pop_front();
        }
        self.logs.push_back(format!("[{}] {}", chrono_now(), msg));
    }
}

fn chrono_now() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    // Simple UTC timestamp
    format!("{}", now)
}
