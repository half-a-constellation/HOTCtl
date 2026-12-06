// SPDX-License-Identifier: AGPL-3.0-or-later
use super::scripts;
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

pub const OWN_FOLDER: &str = "HOTServer";
pub const DLL: &str = "HOTServer.dll";
const UNKNOWN: &str = "HOTServer mod could not be found. Pick the game folder in settings";
const MISSING: &str = "HOTServer mod could not be found";
const UNREADABLE: &str = "unknown";
const SETUP: &str = "SETUP ";
const VERSION_INFO: u32 = 0xFEEF_04BD;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Install {
    path: String,
    label: String,
    hot_server: Option<String>,
    managed: bool,
}

fn env_path(key: &str) -> Option<PathBuf> {
    std::env::var_os(key).filter(|v| !v.is_empty()).map(PathBuf::from)
}

fn nested(base: &Path, parts: &[&str]) -> PathBuf {
    parts.iter().fold(base.to_path_buf(), |path, part| path.join(part))
}

#[cfg(not(windows))]
fn steam_roots() -> Vec<PathBuf> {
    let home = env_path("HOME").unwrap_or_default();
    let data = env_path("XDG_DATA_HOME").unwrap_or_else(|| home.join(".local/share"));
    vec![
        data.join("Steam"),
        home.join(".local/share/Steam"),
        home.join(".steam/steam"),
        home.join(".steam/root"),
        home.join(".steam/debian-installation"),
        home.join(".var/app/com.valvesoftware.Steam/.local/share/Steam"),
        home.join("snap/steam/common/.local/share/Steam"),
    ]
}

#[cfg(windows)]
fn steam_roots() -> Vec<PathBuf> {
    use winreg::RegKey;
    use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
    let read = |hive, key: &str, value: &str| {
        RegKey::predef(hive)
            .open_subkey(key)
            .and_then(|k| k.get_value::<String, _>(value))
            .ok()
            .map(PathBuf::from)
    };
    read(HKEY_CURRENT_USER, r"Software\Valve\Steam", "SteamPath")
        .into_iter()
        .chain(read(HKEY_LOCAL_MACHINE, r"SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath"))
        .chain(env_path("ProgramFiles(x86)").map(|p| p.join("Steam")))
        .collect()
}

#[cfg(not(windows))]
fn mod_roots() -> Vec<PathBuf> {
    let home = env_path("HOME").unwrap_or_default();
    let config = env_path("XDG_CONFIG_HOME").unwrap_or_else(|| home.join(".config"));
    let data = env_path("XDG_DATA_HOME").unwrap_or_else(|| home.join(".local/share"));
    vec![
        config.join("r2modmanPlus-local"),
        home.join(".config/r2modmanPlus-local"),
        home.join(".var/app/com.github.ebkr.r2modmanPlus/config/r2modmanPlus-local"),
        data.join("com.kesomannen.gale"),
        home.join(".local/share/com.kesomannen.gale"),
        home.join(".var/app/com.kesomannen.gale/data/com.kesomannen.gale"),
    ]
}

#[cfg(windows)]
fn mod_roots() -> Vec<PathBuf> {
    let appdata = env_path("APPDATA");
    let local = env_path("LOCALAPPDATA");
    [
        appdata.as_ref().map(|p| p.join("r2modmanPlus-local")),
        appdata.as_ref().map(|p| p.join("com.kesomannen.gale")),
        local.as_ref().map(|p| p.join("com.kesomannen.gale")),
        appdata.as_ref().map(|p| nested(p, &["Thunderstore Mod Manager", "DataFolder"])),
    ]
    .into_iter()
    .flatten()
    .collect()
}

fn steam_libraries() -> Vec<PathBuf> {
    let mut libraries = Vec::new();
    for root in steam_roots() {
        let vdf = fs::read_to_string(nested(&root, &["steamapps", "libraryfolders.vdf"]));
        libraries.push(root);
        let Ok(vdf) = vdf else { continue };
        for line in vdf.lines() {
            let Some(rest) = line.trim().strip_prefix("\"path\"") else { continue };
            let value = rest.trim().trim_matches('"');
            if !value.is_empty() {
                libraries.push(PathBuf::from(value.replace("\\\\", "\\")));
            }
        }
    }
    libraries
}

fn walk(dir: &Path, depth: usize, hit: &dyn Fn(&Path, bool) -> bool, out: &mut Vec<PathBuf>) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        let path = entry.path();
        let is_dir = entry.file_type().map(|t| t.is_dir()).unwrap_or(false);
        if hit(&path, is_dir) {
            out.push(path);
        } else if is_dir && depth > 0 {
            walk(&path, depth - 1, hit, out);
        }
    }
}

fn name_is(path: &Path, name: &str) -> bool {
    path.file_name()
        .is_some_and(|n| n.to_string_lossy().eq_ignore_ascii_case(name))
}

fn profile_name(path: &Path) -> Option<String> {
    let profile = path.parent()?;
    let profiles = profile.parent()?;
    let game = profiles.parent()?;
    let for_game = game.to_string_lossy().to_lowercase().contains("together");
    if !name_is(path, "BepInEx") || !name_is(profiles, "profiles") || !for_game {
        return None;
    }
    Some(profile.file_name()?.to_string_lossy().into_owned())
}

fn is_steam_game(path: &Path) -> bool {
    path.parent()
        .is_some_and(|p| p.join("OnTogether.exe").is_file())
}

fn is_bepinex(path: &Path) -> bool {
    path.join("plugins").is_dir()
        && ["BepInEx.dll", "BepInEx.Preloader.dll", "BepInEx.Core.dll"]
            .iter()
            .any(|dll| path.join("core").join(dll).is_file())
}

fn find_dlls(bepinex: &Path) -> Vec<PathBuf> {
    let mut found = Vec::new();
    walk(&bepinex.join("plugins"), 3, &|path, is_dir| !is_dir && name_is(path, DLL), &mut found);
    found
}

fn require_dll(bepinex: &Path) -> Result<(), String> {
    if find_dlls(bepinex).is_empty() {
        Err(MISSING.into())
    } else {
        Ok(())
    }
}

fn is_managed(dll: &Path) -> bool {
    !dll.parent().is_some_and(|folder| name_is(folder, OWN_FOLDER))
}

pub fn managed_copy(bepinex: &Path) -> bool {
    find_dlls(bepinex).iter().any(|dll| is_managed(dll))
}

fn file_version(dll: &Path) -> Option<String> {
    let bytes = fs::read(dll).ok()?;
    let at = bytes
        .windows(4)
        .position(|w| w == VERSION_INFO.to_le_bytes())?;
    let word = |offset: usize| {
        bytes
            .get(at + offset..at + offset + 4)
            .and_then(|b| b.try_into().ok())
            .map(u32::from_le_bytes)
    };
    let (high, low) = (word(8)?, word(12)?);
    Some(format!("{}.{}.{}", high >> 16, high & 0xFFFF, low >> 16))
}

fn clean(path: &Path) -> PathBuf {
    let real = fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
    #[cfg(windows)]
    {
        let text = real.to_string_lossy();
        if let Some(plain) = text.strip_prefix(r"\\?\") {
            if !plain.starts_with("UNC\\") {
                return PathBuf::from(plain);
            }
        }
    }
    real
}

fn label(path: &Path) -> String {
    let text = path.to_string_lossy().to_lowercase();
    match profile_name(path) {
        None if text.contains("steamapps") => "Steam".into(),
        None => "Game folder".into(),
        Some(name) if text.contains("r2modman") => format!("r2modman · {name}"),
        Some(name) if text.contains("gale") => format!("Gale · {name}"),
        Some(name) => format!("Thunderstore · {name}"),
    }
}

pub fn describe(path: &Path) -> Install {
    let dll = find_dlls(path).into_iter().next();
    Install {
        path: path.display().to_string(),
        label: label(path),
        hot_server: dll
            .as_deref()
            .map(|dll| file_version(dll).unwrap_or_else(|| UNREADABLE.into())),
        managed: dll.as_deref().is_some_and(is_managed),
    }
}

fn normalize(input: &str) -> PathBuf {
    let text = input.trim().trim_matches('"');
    let mut path = match text.strip_prefix('~') {
        Some(rest) if cfg!(not(windows)) && (rest.is_empty() || rest.starts_with('/')) => {
            env_path("HOME")
                .unwrap_or_default()
                .join(rest.trim_start_matches('/'))
        }
        _ => PathBuf::from(text),
    };
    if !is_bepinex(&path) && is_bepinex(&path.join("BepInEx")) {
        path = path.join("BepInEx");
    }
    clean(&path)
}

pub fn checked(input: &str) -> Result<PathBuf, String> {
    let path = normalize(input);
    if !is_bepinex(&path) {
        return Err("The folder is not a BepInEx folder".into());
    }
    if !is_steam_game(&path) && profile_name(&path).is_none() {
        return Err("This isn't On-Together's BepInEx".into());
    }
    Ok(path)
}

fn paths_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    Ok(dir.join("hotserver.paths"))
}

fn saved(app: &AppHandle) -> Option<PathBuf> {
    let text = fs::read_to_string(paths_file(app).ok()?).ok()?;
    text.lines()
        .find_map(|line| line.strip_prefix("BEPINEX="))
        .map(|path| PathBuf::from(path.trim_end()))
}

pub fn script(app: &AppHandle) -> Result<PathBuf, String> {
    saved(app)
        .ok_or_else(|| UNKNOWN.to_string())
        .and_then(|bepinex| require_dll(&bepinex))
        .map_err(|e| format!("{SETUP}{e}"))?;
    let script = scripts::dir(app)?.join(scripts::SCRIPT);
    if !script.is_file() {
        scripts::ensure(app)?;
    }
    Ok(script)
}

#[tauri::command(async)]
pub fn installs() -> Vec<Install> {
    let mut candidates: Vec<PathBuf> = steam_libraries()
        .iter()
        .map(|lib| nested(lib, &["steamapps", "common", "On-Together", "On-Together", "BepInEx"]))
        .filter(|path| is_steam_game(path))
        .collect();
    for root in mod_roots() {
        walk(&root, 4, &|path, is_dir| is_dir && profile_name(path).is_some(), &mut candidates);
    }

    let mut found: Vec<Install> = Vec::new();
    for path in candidates.iter().filter(|path| is_bepinex(path)).map(|path| clean(path)) {
        let text = path.display().to_string();
        if found.iter().all(|install| install.path != text) {
            found.push(describe(&path));
        }
    }
    found.sort_by_key(|install| install.hot_server.is_none());
    found
}

#[tauri::command(async)]
pub fn set_install(app: AppHandle, path: String) -> Result<Install, String> {
    let install = describe(&checked(&path)?);
    let file = paths_file(&app)?;
    if let Some(dir) = file.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    fs::write(&file, format!("BEPINEX={}\n", install.path)).map_err(|e| e.to_string())?;
    Ok(install)
}

#[tauri::command]
pub fn current_install(app: AppHandle) -> Option<String> {
    saved(&app).map(|path| path.display().to_string())
}

#[tauri::command(async)]
pub fn current_mod(app: AppHandle) -> Option<Install> {
    saved(&app).map(|bepinex| describe(&bepinex))
}
