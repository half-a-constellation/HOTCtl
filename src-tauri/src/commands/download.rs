// SPDX-License-Identifier: AGPL-3.0-or-later
use super::{install, scripts};
use serde::Serialize;
use std::fs;
use std::io::{Cursor, ErrorKind, Read};
use std::path::Path;
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const MOD_RELEASES: &str = "https://github.com/half-a-constellation/HOTServer/releases/download";
const MAPPING: &str =
    "https://raw.githubusercontent.com/half-a-constellation/HOTServer/main/mapping.json";
const LATEST_HOTCTL: &str =
    "https://api.github.com/repos/half-a-constellation/HOTCtl/releases/latest";
const AGENT: &str = "HOTCtl";
const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);
const READ_TIMEOUT: Duration = Duration::from_secs(30);
const PROGRESS: &str = "install-progress";
const CHUNK: usize = 16 * 1024;
const OFFLINE: &str = "Couldn't reach GitHub. Check your internet";
const BROKEN: &str = "The HOTServer download is broken. Try again";
const MANAGED: &str = "HOTServer is installed by your mod manager. Update it there";
const NO_VERSION: &str = "This HOTCtl doesn't know which HOTServer to install";

static MAPPED: OnceLock<Option<String>> = OnceLock::new();

#[derive(Clone, Serialize)]
struct Progress {
    stage: &'static str,
    done: u64,
    total: u64,
}

fn request(url: &str) -> ureq::Request {
    ureq::AgentBuilder::new()
        .timeout_connect(CONNECT_TIMEOUT)
        .timeout_read(READ_TIMEOUT)
        .build()
        .get(url)
        .set("User-Agent", AGENT)
}

fn emit(app: &AppHandle, stage: &'static str, done: u64, total: u64) {
    let _ = app.emit(PROGRESS, Progress { stage, done, total });
}

fn download(app: &AppHandle, version: &str) -> Result<Vec<u8>, String> {
    let url = format!("{MOD_RELEASES}/v{version}/HOTServer_v{version}.zip");
    let response = request(&url).call().map_err(|e| match e {
        ureq::Error::Status(404, _) => format!("HOTServer {version} isn't on GitHub yet"),
        _ => OFFLINE.to_string(),
    })?;
    let total = response
        .header("Content-Length")
        .and_then(|value| value.parse().ok())
        .unwrap_or(0);
    let mut reader = response.into_reader();
    let mut bytes = Vec::new();
    let mut chunk = vec![0; CHUNK];
    emit(app, "download", 0, total);
    loop {
        let read = reader.read(&mut chunk).map_err(|_| OFFLINE.to_string())?;
        if read == 0 {
            break;
        }
        bytes.extend_from_slice(&chunk[..read]);
        emit(app, "download", bytes.len() as u64, total);
    }
    Ok(bytes)
}

fn replace(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let name = path
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let failed = |_: std::io::Error| format!("Couldn't write {name}. Close On-Together and try again");
    match fs::remove_file(path) {
        Err(e) if e.kind() != ErrorKind::NotFound => return Err(failed(e)),
        _ => {}
    }
    fs::write(path, bytes).map_err(failed)
}

fn extract(bytes: Vec<u8>, target: &Path) -> Result<(), String> {
    let mut archive = zip::ZipArchive::new(Cursor::new(bytes)).map_err(|_| BROKEN.to_string())?;
    fs::create_dir_all(target).map_err(|e| e.to_string())?;
    for index in 0..archive.len() {
        let mut entry = archive.by_index(index).map_err(|_| BROKEN.to_string())?;
        let Some(name) = entry.enclosed_name() else { continue };
        let Ok(rest) = name.strip_prefix(install::OWN_FOLDER) else { continue };
        if entry.is_dir() || rest.as_os_str().is_empty() {
            continue;
        }
        let mut data = Vec::new();
        entry.read_to_end(&mut data).map_err(|_| BROKEN.to_string())?;
        let path = target.join(rest);
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        replace(&path, &data)?;
    }
    Ok(())
}

fn numbers(version: &str) -> Vec<u32> {
    version
        .split('.')
        .map(|part| part.parse().unwrap_or(0))
        .collect()
}

fn is_version(text: &str) -> bool {
    let parts: Vec<&str> = text.split('.').collect();
    parts.len() == 3
        && parts
            .iter()
            .all(|part| !part.is_empty() && part.chars().all(|c| c.is_ascii_digit()))
}

fn mapped() -> Option<String> {
    let text = request(MAPPING).call().ok()?.into_string().ok()?;
    let json: serde_json::Value = serde_json::from_str(&text).ok()?;
    let version = json.get(env!("CARGO_PKG_VERSION"))?.as_str()?;
    is_version(version).then(|| version.to_string())
}

pub fn wanted() -> Option<String> {
    MAPPED
        .get_or_init(mapped)
        .clone()
        .or_else(|| scripts::built_for().map(String::from))
}

#[tauri::command(async)]
pub fn install_mod(app: AppHandle, path: String) -> Result<install::Install, String> {
    let bepinex = install::checked(&path)?;
    if install::managed_copy(&bepinex) {
        return Err(MANAGED.into());
    }
    let version = wanted().ok_or(NO_VERSION)?;
    let bytes = download(&app, &version)?;
    emit(&app, "install", 0, 0);
    let target = bepinex.join("plugins").join(install::OWN_FOLDER);
    extract(bytes, &target)?;
    if !target.join(install::DLL).is_file() {
        return Err(BROKEN.into());
    }
    Ok(install::describe(&bepinex))
}

#[tauri::command(async)]
pub fn mod_version() -> Option<String> {
    wanted()
}

#[tauri::command(async)]
pub fn newer_hotctl() -> Option<String> {
    let text = request(LATEST_HOTCTL).call().ok()?.into_string().ok()?;
    let json: serde_json::Value = serde_json::from_str(&text).ok()?;
    let latest = json.get("tag_name")?.as_str()?.trim_start_matches('v').to_string();
    (numbers(&latest) > numbers(env!("CARGO_PKG_VERSION"))).then_some(latest)
}
