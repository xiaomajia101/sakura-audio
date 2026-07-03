//! Tauri 命令层：项目持久化、导出、配置读写。
//!
//! 数据位置（跨平台，由 Tauri path resolver 决定）：
//!   - 项目文件：{app_data_dir}/projects/{id}.json + last.json（最近项目指针）
//!   - 配置文件：{app_config_dir}/config.json（★ API Key 填这里 ★）

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

use crate::providers;

type CmdResult<T> = Result<T, String>;

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

/* ---------------- 路径工具 ---------------- */

fn projects_dir(app: &AppHandle) -> CmdResult<PathBuf> {
    let dir = app.path().app_data_dir().map_err(err)?.join("projects");
    fs::create_dir_all(&dir).map_err(err)?;
    Ok(dir)
}

fn config_path(app: &AppHandle) -> CmdResult<PathBuf> {
    let dir = app.path().app_config_dir().map_err(err)?;
    fs::create_dir_all(&dir).map_err(err)?;
    Ok(dir.join("config.json"))
}

/// 拒绝路径穿越：导出文件的相对路径只允许普通片段
fn safe_relative(path: &str) -> CmdResult<PathBuf> {
    let p = Path::new(path);
    if p.is_absolute()
        || p.components()
            .any(|c| !matches!(c, std::path::Component::Normal(_)))
    {
        return Err(format!("非法文件路径: {path}"));
    }
    Ok(p.to_path_buf())
}

/* ---------------- 项目持久化 ---------------- */

#[tauri::command]
pub fn save_project(app: AppHandle, project: serde_json::Value) -> CmdResult<()> {
    let id = project
        .get("id")
        .and_then(|v| v.as_str())
        .unwrap_or("untitled")
        .to_string();
    let dir = projects_dir(&app)?;
    let content = serde_json::to_string(&project).map_err(err)?;
    fs::write(dir.join(format!("{id}.json")), &content).map_err(err)?;
    // last.json 指向最近保存的项目
    fs::write(dir.join("last.json"), &content).map_err(err)?;
    Ok(())
}

#[tauri::command]
pub fn load_last_project(app: AppHandle) -> CmdResult<Option<serde_json::Value>> {
    let path = projects_dir(&app)?.join("last.json");
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(path).map_err(err)?;
    Ok(serde_json::from_str(&content).ok())
}

#[derive(Serialize)]
pub struct ProjectSummary {
    pub id: String,
    pub product_name: String,
    pub generated_at: String,
}

#[tauri::command]
pub fn list_projects(app: AppHandle) -> CmdResult<Vec<ProjectSummary>> {
    let dir = projects_dir(&app)?;
    let mut out = Vec::new();
    for entry in fs::read_dir(dir).map_err(err)?.flatten() {
        let path = entry.path();
        let name = path.file_stem().and_then(|s| s.to_str()).unwrap_or("");
        if name == "last" || path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        if let Ok(content) = fs::read_to_string(&path) {
            if let Ok(v) = serde_json::from_str::<serde_json::Value>(&content) {
                out.push(ProjectSummary {
                    id: name.to_string(),
                    product_name: v
                        .pointer("/brief/productName")
                        .and_then(|s| s.as_str())
                        .unwrap_or("未命名")
                        .to_string(),
                    generated_at: v
                        .get("generatedAt")
                        .and_then(|s| s.as_str())
                        .unwrap_or_default()
                        .to_string(),
                });
            }
        }
    }
    out.sort_by(|a, b| b.generated_at.cmp(&a.generated_at));
    Ok(out)
}

#[tauri::command]
pub fn load_project(app: AppHandle, id: String) -> CmdResult<serde_json::Value> {
    let file = safe_relative(&format!("{id}.json"))?;
    let content = fs::read_to_string(projects_dir(&app)?.join(file)).map_err(err)?;
    serde_json::from_str(&content).map_err(err)
}

/* ---------------- 导出 ---------------- */

#[derive(Deserialize)]
pub struct ExportFile {
    /// 相对路径，如 "script.md"、"images/scene-01.svg"
    pub path: String,
    /// "text" 直接写入；"base64" 解码后写入（图片）
    pub kind: String,
    pub content: String,
}

/// 把方案包写入用户选择的目录（前端经 dialog 选目录后调用）
#[tauri::command]
pub fn export_project(dir: String, folder_name: String, files: Vec<ExportFile>) -> CmdResult<String> {
    use base64::Engine;
    let folder = safe_relative(&folder_name)?;
    let out_dir = Path::new(&dir).join(folder);

    for f in &files {
        let rel = safe_relative(&f.path)?;
        let target = out_dir.join(rel);
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(err)?;
        }
        match f.kind.as_str() {
            "base64" => {
                let bytes = base64::engine::general_purpose::STANDARD
                    .decode(&f.content)
                    .map_err(err)?;
                fs::write(&target, bytes).map_err(err)?;
            }
            _ => fs::write(&target, &f.content).map_err(err)?,
        }
    }
    Ok(out_dir.to_string_lossy().into_owned())
}

/// 导出单个文本文件（另存为对话框选好路径后调用）
#[tauri::command]
pub fn save_text_file(path: String, content: String) -> CmdResult<()> {
    if let Some(parent) = Path::new(&path).parent() {
        fs::create_dir_all(parent).map_err(err)?;
    }
    fs::write(&path, content).map_err(err)
}

/* ---------------- 配置（★ API Key 入口 ★） ---------------- */

/// 默认配置模板：接入真实 API 时，把对应服务的 api_key 填入
/// {app_config_dir}/config.json，并把 active_providers 切到对应 provider id。
fn default_config() -> serde_json::Value {
    serde_json::json!({
        "active_providers": { "text": "mock", "image": "mock", "video": "mock" },
        "providers": {
            "openai":     { "api_key": "", "base_url": "https://api.openai.com/v1", "model": "gpt-4o" },
            "midjourney": { "api_key": "", "base_url": "" },
            "jimeng":     { "access_key": "", "secret_key": "" },
            "runway":     { "api_key": "", "base_url": "https://api.dev.runwayml.com/v1" },
            "kling":      { "access_key": "", "secret_key": "" },
            "pika":       { "api_key": "" }
        }
    })
}

#[tauri::command]
pub fn get_config(app: AppHandle) -> CmdResult<serde_json::Value> {
    let path = config_path(&app)?;
    if !path.exists() {
        // 首次运行落一份模板，方便用户直接编辑
        let cfg = default_config();
        fs::write(&path, serde_json::to_string_pretty(&cfg).map_err(err)?).map_err(err)?;
        return Ok(cfg);
    }
    let content = fs::read_to_string(path).map_err(err)?;
    serde_json::from_str(&content).map_err(err)
}

#[tauri::command]
pub fn set_config(app: AppHandle, config: serde_json::Value) -> CmdResult<()> {
    let path = config_path(&app)?;
    fs::write(path, serde_json::to_string_pretty(&config).map_err(err)?).map_err(err)
}

/* ---------------- AI Provider 调用入口（预留） ---------------- */

/// 前端统一经此命令调用真实 AI API（mock 阶段前端不会调用）。
/// 路由逻辑见 providers.rs。
#[tauri::command]
pub fn ai_invoke(
    app: AppHandle,
    kind: String,
    op: String,
    payload: serde_json::Value,
) -> CmdResult<serde_json::Value> {
    let config = get_config(app)?;
    providers::dispatch(&config, &kind, &op, payload)
}
