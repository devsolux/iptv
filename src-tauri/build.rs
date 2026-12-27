#[path = "build/changelog.rs"]
mod changelog;

use std::{env, fs, path::Path};

/// Bundles the notes of the version that is being built, for the About dialog. Tauri's own build
/// code below runs this script again after a change of the configuration, which has the version.
fn bundle_release_notes() {
    println!("cargo:rerun-if-changed=../CHANGELOG.md");
    let configuration = || fs::read_to_string("tauri.conf.json").ok();
    let release = env::var("TAURI_CONFIG")
        .ok()
        .and_then(|config| changelog::product_version(&config))
        .or_else(|| changelog::product_version(&configuration()?))
        .ok_or_else(|| "The configuration has no version".to_owned())
        .and_then(|version| {
            let file = fs::read_to_string("../CHANGELOG.md").map_err(|error| error.to_string())?;
            changelog::select(&file, &version)
        })
        .inspect_err(|reason| println!("cargo:warning=About shows no release notes: {reason}"))
        .ok();
    let directory = env::var("OUT_DIR").expect("Cargo sets OUT_DIR");
    let payload = serde_json::to_vec(&release).expect("Release notes are plain data");
    fs::write(Path::new(&directory).join("release-notes.json"), payload)
        .expect("Cannot write the release notes");
}
fn main() {
    bundle_release_notes();
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "app_status",
            "release_notes",
            "exit_app",
            "system_languages",
            "get_language",
            "set_language",
            "set_menu_labels",
            "query_countries",
            "iptv_org_catalog",
            "locate_channel",
            "list_jobs",
            "list_sources",
            "save_source",
            "remove_source",
            "refresh_source",
            "job_status",
            "cancel_job",
            "query_channels",
            "query_groups",
            "query_guide",
            "set_favorite",
            "set_epg_mapping",
            "open_playback",
            "play_native",
            "close_playback",
        ]),
    ))
    .expect("Tauri build configuration is invalid");
}
