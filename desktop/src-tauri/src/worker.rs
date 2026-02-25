use serde::Serialize;
use std::collections::VecDeque;
use std::path::Path;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::{Child, Command};
use tokio::sync::Mutex;
use tokio::task::JoinHandle;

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
    logs: Arc<Mutex<VecDeque<String>>>,
    reader_handles: Vec<JoinHandle<()>>,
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
            logs: Arc::new(Mutex::new(VecDeque::with_capacity(MAX_LOG_LINES))),
            reader_handles: Vec::new(),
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

        let mut child = if cfg!(target_os = "windows") {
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

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();

        self.process = Some(child);
        self.status.running = true;
        self.status.pid = pid;
        self.status.started_at = Some(chrono_now());
        self.status.issues_processed = 0;

        add_log_entry(&self.logs, format!("Worker started (PID: {:?})", pid)).await;

        if let Some(stdout) = stdout {
            let logs = Arc::clone(&self.logs);
            let handle = tokio::spawn(async move {
                let reader = BufReader::new(stdout);
                let mut lines = reader.lines();
                while let Ok(Some(line)) = lines.next_line().await {
                    add_log_entry(&logs, format!("[stdout] {}", line)).await;
                }
            });
            self.reader_handles.push(handle);
        }

        if let Some(stderr) = stderr {
            let logs = Arc::clone(&self.logs);
            let handle = tokio::spawn(async move {
                let reader = BufReader::new(stderr);
                let mut lines = reader.lines();
                while let Ok(Some(line)) = lines.next_line().await {
                    add_log_entry(&logs, format!("[stderr] {}", line)).await;
                }
            });
            self.reader_handles.push(handle);
        }

        Ok(format!("Worker started with PID {:?}", pid))
    }

    pub async fn stop(&mut self) -> Result<(), Box<dyn std::error::Error>> {
        for handle in self.reader_handles.drain(..) {
            handle.abort();
        }
        if let Some(ref mut child) = self.process {
            child.kill().await?;
            add_log_entry(&self.logs, "Worker stopped".to_string()).await;
        }
        self.process = None;
        self.status.running = false;
        self.status.pid = None;
        Ok(())
    }

    pub fn status(&self) -> WorkerStatus {
        self.status.clone()
    }

    pub async fn get_logs(&self, limit: usize) -> Vec<String> {
        let logs = self.logs.lock().await;
        let len = logs.len();
        let start = if len > limit { len - limit } else { 0 };
        logs.iter().skip(start).cloned().collect()
    }
}

async fn add_log_entry(logs: &Arc<Mutex<VecDeque<String>>>, msg: String) {
    let mut logs = logs.lock().await;
    if logs.len() >= MAX_LOG_LINES {
        logs.pop_front();
    }
    logs.push_back(format!("[{}] {}", chrono_now(), msg));
}

fn chrono_now() -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    format!("{}", now)
}
