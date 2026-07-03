// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod providers;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::save_project,
            commands::load_last_project,
            commands::list_projects,
            commands::load_project,
            commands::export_project,
            commands::save_text_file,
            commands::get_config,
            commands::set_config,
            commands::ai_invoke,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
