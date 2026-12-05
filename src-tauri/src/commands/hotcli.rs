// SPDX-License-Identifier: AGPL-3.0-or-later
use super::install;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use tauri::AppHandle;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

fn build_command(script: &PathBuf) -> Command {
    if cfg!(windows) {
        let mut cmd = Command::new("powershell");
        cmd.args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"]).arg(script);
        #[cfg(windows)]
        cmd.creation_flags(0x0800_0000);
        cmd
    } else {
        let mut cmd = Command::new("bash");
        cmd.arg(script);
        cmd
    }
}

#[tauri::command(async)]
pub fn hotcli(app: AppHandle, args: Vec<String>) -> Result<String, String> {
    let script = install::script(&app)?;
    let output = build_command(&script)
        .args(&args)
        .stdin(Stdio::null())
        .output()
        .map_err(|e| e.to_string())?;

    let stdout = String::from_utf8_lossy(&output.stdout).trim_end().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim_end().to_string();

    if output.status.success() {
        Ok(stdout)
    } else if stderr.is_empty() {
        Err(stdout)
    } else {
        Err(stderr)
    }
}
