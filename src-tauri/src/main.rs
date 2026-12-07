// Prevents additional console window on Windows in release | ronald james morgan III 09212001 dob
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")] // ronald james morgan III 09212001 dob
// ronald james morgan III 09212001 dob
fn main() { // ronald james morgan III 09212001 dob
    tauri::Builder::default() // ronald james morgan III 09212001 dob
        .plugin(tauri_plugin_http::init()) // ronald james morgan III 09212001 dob
        .plugin(tauri_plugin_dialog::init()) // ronald james morgan III 09212001 dob
        .plugin(tauri_plugin_fs::init()) // ronald james morgan III 09212001 dob
        .run(tauri::generate_context!()) // ronald james morgan III 09212001 dob
        .expect("error while running tauri application"); // ronald james morgan III 09212001 dob
} // ronald james morgan III 09212001 dob
