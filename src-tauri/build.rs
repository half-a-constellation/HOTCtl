fn main() {
    println!("cargo:rerun-if-changed=../../scripts");
    tauri_build::build()
}
