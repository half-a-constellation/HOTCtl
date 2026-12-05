// SPDX-License-Identifier: AGPL-3.0-or-later
use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

pub const SCRIPT: &str = if cfg!(windows) { "hotcli.ps1" } else { "hotcli" };
const BUILT_FOR: &str = "# Built for HOTServer ";
const FILES: [(&str, &str); 4] = [
    ("hotcli", include_str!("../../../scripts/hotcli")),
    ("hotcli.ps1", include_str!("../../../scripts/hotcli.ps1")),
    ("hotwatch", include_str!("../../../scripts/hotwatch")),
    ("hotwatch.ps1", include_str!("../../../scripts/hotwatch.ps1")),
];

pub fn dir(app: &AppHandle) -> Result<PathBuf, String> {
    let config = app.path().app_config_dir().map_err(|e| e.to_string())?;
    Ok(config.join("scripts"))
}

fn up_to_date(dir: &Path) -> bool {
    FILES
        .iter()
        .all(|(name, text)| fs::read(dir.join(name)).is_ok_and(|disk| disk == text.as_bytes()))
}

fn write(path: &Path, text: &str) -> Result<(), String> {
    fs::write(path, text).map_err(|e| e.to_string())?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o755)).map_err(|e| e.to_string())?;
    }
    Ok(())
}

pub fn ensure(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = dir(app)?;
    if up_to_date(&dir) {
        return Ok(dir);
    }
    match fs::remove_dir_all(&dir) {
        Err(e) if e.kind() != ErrorKind::NotFound => return Err(e.to_string()),
        _ => {}
    }
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    for (name, text) in FILES {
        write(&dir.join(name), text)?;
    }
    Ok(dir)
}

pub fn built_for() -> Option<&'static str> {
    FILES
        .iter()
        .find(|(name, _)| *name == SCRIPT)?
        .1
        .lines()
        .find_map(|line| line.strip_prefix(BUILT_FOR))
        .map(str::trim)
}
