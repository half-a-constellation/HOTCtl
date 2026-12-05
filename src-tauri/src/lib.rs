// SPDX-License-Identifier: AGPL-3.0-or-later
mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            commands::hotcli::hotcli,
            commands::image::read_image,
            commands::install::installs,
            commands::install::set_install,
            commands::install::current_install
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
