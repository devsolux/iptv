use std::collections::HashMap;
use tauri::{
    AppHandle, Emitter, Manager, Runtime,
    menu::{Menu, MenuEvent, MenuItem, MenuItemKind},
};

const ABOUT: &str = "about";

/// Tauri's default menu bar with translated labels. A label without a translation stays English.
/// The panel that macOS opens for About cannot show release notes, so an item for the dialog of the
/// interface takes its place.
pub fn build<R: Runtime>(
    app: &AppHandle<R>,
    labels: &HashMap<String, String>,
) -> tauri::Result<Menu<R>> {
    let menu = Menu::default(app)?;
    let mut items = menu.items()?;
    if let Some(MenuItemKind::Submenu(application)) = items.first() {
        let about = application.items()?.into_iter().position(|item| {
            matches!(item, MenuItemKind::Predefined(item)
                if item.text().is_ok_and(|text| text.starts_with("About")))
        });
        if let Some(position) = about {
            let text = format!("About {}", app.package_info().name);
            let item = MenuItem::with_id(app, ABOUT, text, true, None::<&str>)?;
            application.remove_at(position)?;
            application.insert(&item, position)?;
        }
    }
    while let Some(item) = items.pop() {
        match item {
            MenuItemKind::Submenu(submenu) => {
                if let Some(label) = label(labels, &submenu.text()?) {
                    submenu.set_text(label)?;
                }
                items.extend(submenu.items()?);
            }
            MenuItemKind::Predefined(item) => {
                if let Some(label) = label(labels, &item.text()?) {
                    item.set_text(label)?;
                }
            }
            MenuItemKind::MenuItem(item) => {
                if let Some(label) = label(labels, &item.text()?) {
                    item.set_text(label)?;
                }
            }
            _ => {}
        }
    }
    Ok(menu)
}
/// Labels carry an `&` before the letter that Windows underlines.
fn label<'a>(labels: &'a HashMap<String, String>, text: &str) -> Option<&'a String> {
    labels.get(&text.replace('&', ""))
}
/// The interface opens the dialog, or keeps the one that is open.
pub fn clicked<R: Runtime>(app: &AppHandle<R>, event: MenuEvent) {
    if event.id() != ABOUT {
        return;
    }
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
    let _ = app.emit("open-about", ());
}
