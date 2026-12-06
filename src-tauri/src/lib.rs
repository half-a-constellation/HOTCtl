// SPDX-License-Identifier: AGPL-3.0-or-later
mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let _ = commands::scripts::ensure(app.handle());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::download::install_mod,
            commands::download::mod_version,
            commands::download::newer_hotctl,
            commands::hotcli::hotcli,
            commands::image::read_image,
            commands::install::installs,
            commands::install::set_install,
            commands::install::current_install,
            commands::install::current_mod
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
