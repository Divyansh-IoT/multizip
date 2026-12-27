#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod database;
use tauri::Manager;

#[tauri::command]
fn history_count(app: tauri::AppHandle) -> Result<i64, database::Failure> {
    let dir = app.path().app_local_data_dir().map_err(|_| database::Failure::Storage)?;
    std::fs::create_dir_all(&dir).map_err(|_| database::Failure::Storage)?;
    database::count(&dir.join("history.sqlite3"))
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![history_count])
        .run(tauri::generate_context!())
        .expect("MultiZIP could not start");
}
