#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    screenhello_desktop_lib::configure_linux_webview_env();
    screenhello_desktop_lib::run();
}
