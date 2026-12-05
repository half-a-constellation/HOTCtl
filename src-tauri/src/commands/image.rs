// SPDX-License-Identifier: AGPL-3.0-or-later
use base64::{Engine, engine::general_purpose::STANDARD};
use std::path::Path;

#[tauri::command(async)]
pub fn read_image(path: String) -> Result<String, String> {
    let path = Path::new(&path);
    if path.extension().and_then(|e| e.to_str()) != Some("png") {
        return Err("Not a PNG".into());
    }
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    Ok(format!("data:image/png;base64,{}", STANDARD.encode(bytes)))
}
