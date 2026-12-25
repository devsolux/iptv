use std::collections::HashMap;
use tauri::{
    AppHandle, Runtime,
    menu::{Menu, MenuItemKind},
};

/// Replaces the menu bar by Tauri's default one with translated labels. A label without a
/// translation stays English.
pub fn translate<R: Runtime>(
    app: &AppHandle<R>,
    labels: &HashMap<String, String>,
) -> tauri::Result<()> {
    let menu = Menu::default(app)?;
    let mut items = menu.items()?;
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
            _ => {}
        }
    }
    app.set_menu(menu)?;
    Ok(())
}
/// Labels carry an `&` before the letter that Windows underlines.
fn label<'a>(labels: &'a HashMap<String, String>, text: &str) -> Option<&'a String> {
    labels.get(&text.replace('&', ""))
}
