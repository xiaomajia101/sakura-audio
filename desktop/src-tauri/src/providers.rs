//! ★ Rust 侧 AI Provider Adapter（真实 API 接入点）★
//! =====================================================
//! 真实 API 统一从这里接入：走 Rust 的好处是没有 CORS 限制、
//! API Key 不进前端、可以做重试/限流/日志。
//!
//! 接入步骤（以 Runway 为例）：
//!   1. 在应用配置目录的 config.json 里填入 api_key
//!      （路径见 commands.rs，首次运行会自动生成模板）
//!   2. 在 Cargo.toml 启用 reqwest / tokio 依赖
//!   3. 实现下面 `runway` 模块中的函数（有注释示例）
//!   4. 把 config.json 的 active_providers.video 改为 "runway"
//!   5. 前端 providers.ts 的 activeProvider 改为按 config 路由到
//!      aiInvoke()（tauri.ts 已封装好）
//!
//! 统一约定（与前端 TS 接口一一对应）：
//!   kind = "text"  → op = "generate_copy" | "generate_script"
//!   kind = "image" → op = "generate_image" | "enhance_image"
//!   kind = "video" → op = "create_video_task" | "get_video_task"
//! payload / 返回值均为 JSON，结构见前端 src/lib/providers.ts 的类型定义。

use serde_json::Value;

pub fn dispatch(config: &Value, kind: &str, op: &str, payload: Value) -> Result<Value, String> {
    let provider_id = config
        .pointer(&format!("/active_providers/{kind}"))
        .and_then(|v| v.as_str())
        .unwrap_or("mock");

    match provider_id {
        // Mock 引擎在前端 TS 内实现（零延迟演示），不应路由到这里
        "mock" => Err("mock provider 由前端实现，请勿经 ai_invoke 调用".into()),
        "openai" => openai::handle(config, op, payload),
        "midjourney" => midjourney::handle(config, op, payload),
        "jimeng" => jimeng::handle(config, op, payload),
        "runway" => runway::handle(config, op, payload),
        "kling" => kling::handle(config, op, payload),
        "pika" => pika::handle(config, op, payload),
        other => Err(format!("未知 provider: {other}")),
    }
}

/// 取某 provider 的配置项（如 api_key）
fn cfg<'a>(config: &'a Value, provider: &str, key: &str) -> Option<&'a str> {
    config
        .pointer(&format!("/providers/{provider}/{key}"))
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty())
}

fn not_configured(name: &str) -> Result<Value, String> {
    Err(format!(
        "{name} 尚未接入：请在应用配置目录的 config.json 中填入 API Key，\
         并在 src-tauri/src/providers.rs 中完成对应实现（文件顶部有接入步骤）。"
    ))
}

/* ---------------- OpenAI：文案 / 脚本 / gpt-image 修图 ---------------- */

pub mod openai {
    use super::*;

    pub fn handle(config: &Value, op: &str, _payload: Value) -> Result<Value, String> {
        let Some(_api_key) = cfg(config, "openai", "api_key") else {
            return not_configured("OpenAI");
        };
        match op {
            // 示例（启用 reqwest 后）：
            // "generate_copy" => {
            //     let client = reqwest::blocking::Client::new();
            //     let resp: Value = client
            //         .post(format!("{base_url}/chat/completions"))
            //         .bearer_auth(_api_key)
            //         .json(&serde_json::json!({
            //             "model": model,
            //             "messages": [{ "role": "user", "content": build_copy_prompt(&_payload) }],
            //             "response_format": { "type": "json_object" }
            //         }))
            //         .send().map_err(|e| e.to_string())?
            //         .json().map_err(|e| e.to_string())?;
            //     // 解析为 CopyResult 结构（见前端 types.ts）后返回
            //     Ok(resp)
            // }
            "generate_copy" | "generate_script" | "generate_image" | "enhance_image" => {
                not_configured("OpenAI")
            }
            _ => Err(format!("OpenAI 不支持操作: {op}")),
        }
    }
}

/* ---------------- Midjourney（经代理 API）：分镜图片 ---------------- */

pub mod midjourney {
    use super::*;

    pub fn handle(config: &Value, op: &str, _payload: Value) -> Result<Value, String> {
        if cfg(config, "midjourney", "api_key").is_none() {
            return not_configured("Midjourney");
        }
        match op {
            "generate_image" => not_configured("Midjourney"),
            _ => Err(format!("Midjourney 不支持操作: {op}")),
        }
    }
}

/* ---------------- 即梦 Dreamina（火山引擎）：图片 / 图生视频 ---------------- */

pub mod jimeng {
    use super::*;

    pub fn handle(config: &Value, op: &str, _payload: Value) -> Result<Value, String> {
        if cfg(config, "jimeng", "access_key").is_none() {
            return not_configured("即梦 Dreamina");
        }
        match op {
            "generate_image" | "enhance_image" | "create_video_task" | "get_video_task" => {
                not_configured("即梦 Dreamina")
            }
            _ => Err(format!("即梦不支持操作: {op}")),
        }
    }
}

/* ---------------- Runway：Gen-4 图生视频 ---------------- */

pub mod runway {
    use super::*;

    pub fn handle(config: &Value, op: &str, _payload: Value) -> Result<Value, String> {
        if cfg(config, "runway", "api_key").is_none() {
            return not_configured("Runway");
        }
        match op {
            // create_video_task：POST /image_to_video（promptImage = 分镜首帧，promptText = videoPrompt）
            //   → 返回 { "taskId": "..." }
            // get_video_task：GET /tasks/{id}
            //   → 映射为 { "taskId", "status": pending|generating|done|failed, "progress", "url" }
            "create_video_task" | "get_video_task" => not_configured("Runway"),
            _ => Err(format!("Runway 不支持操作: {op}")),
        }
    }
}

/* ---------------- Kling 可灵：图生视频 ---------------- */

pub mod kling {
    use super::*;

    pub fn handle(config: &Value, op: &str, _payload: Value) -> Result<Value, String> {
        if cfg(config, "kling", "access_key").is_none() {
            return not_configured("Kling 可灵");
        }
        match op {
            "create_video_task" | "get_video_task" => not_configured("Kling 可灵"),
            _ => Err(format!("Kling 不支持操作: {op}")),
        }
    }
}

/* ---------------- Pika：图生视频 ---------------- */

pub mod pika {
    use super::*;

    pub fn handle(config: &Value, op: &str, _payload: Value) -> Result<Value, String> {
        if cfg(config, "pika", "api_key").is_none() {
            return not_configured("Pika");
        }
        match op {
            "create_video_task" | "get_video_task" => not_configured("Pika"),
            _ => Err(format!("Pika 不支持操作: {op}")),
        }
    }
}
