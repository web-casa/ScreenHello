use serde::Deserialize;
use std::sync::Mutex;
use tauri::{PhysicalPosition, PhysicalSize, Theme, WebviewWindow};

const DEFAULT_MIN_INNER_WIDTH: u32 = 960;
const DEFAULT_MIN_INNER_HEIGHT: u32 = 640;
const DESKTOP_THREE_COLUMN_MIN_WIDTH: u32 = 1024;
const WORK_AREA_MARGIN: u32 = 16;

#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub(crate) enum DesktopTheme {
    Dark,
    Light,
}

impl DesktopTheme {
    fn to_tauri_theme(self) -> Theme {
        match self {
            Self::Dark => Theme::Dark,
            Self::Light => Theme::Light,
        }
    }
}

#[derive(Default)]
struct ThemeSyncTracker {
    epoch: String,
    sequence: u64,
}

#[derive(Default)]
pub(crate) struct DesktopThemeState {
    tracker: Mutex<ThemeSyncTracker>,
}

impl DesktopThemeState {
    fn accept_sequence(&self, epoch: &str, sequence: u64) -> Result<bool, String> {
        let trimmed = epoch.trim();
        if trimmed.is_empty() || trimmed.len() > 64 {
            return Err("desktop-theme-epoch-invalid".to_owned());
        }
        if sequence == 0 {
            return Err("desktop-theme-sequence-invalid".to_owned());
        }
        let mut tracker = self
            .tracker
            .lock()
            .map_err(|_| "desktop-theme-state-unavailable".to_owned())?;
        if tracker.epoch != trimmed {
            tracker.epoch = trimmed.to_owned();
            tracker.sequence = sequence;
            return Ok(true);
        }
        if sequence <= tracker.sequence {
            return Ok(false);
        }
        tracker.sequence = sequence;
        Ok(true)
    }
}

#[tauri::command]
pub(crate) fn desktop_set_theme(
    window: WebviewWindow,
    state: tauri::State<'_, DesktopThemeState>,
    theme: DesktopTheme,
    epoch: String,
    sequence: u64,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("desktop-theme-unauthorized".to_owned());
    }
    if !state.accept_sequence(&epoch, sequence)? {
        return Ok(());
    }
    window
        .set_theme(Some(theme.to_tauri_theme()))
        .map_err(|_| "desktop-theme-apply-failed".to_owned())
}

#[cfg(any(target_os = "linux", test))]
pub(crate) fn should_disable_linux_gpu_compositing(has_drm_render_node: bool) -> bool {
    !has_drm_render_node
}

#[cfg(target_os = "linux")]
fn has_drm_render_node() -> bool {
    let Ok(entries) = std::fs::read_dir("/dev/dri") else {
        return false;
    };
    entries
        .flatten()
        .any(|entry| entry.file_name().to_string_lossy().starts_with("renderD"))
}

/// Mitigates blank/black first-frame rendering in WebKitGTK when Linux runs
/// without a DRI3/DRM hardware render node (e.g., standard VGA VMs, remote
/// desktops, or software X11 sessions). Explicit user overrides are preserved.
pub fn configure_linux_webview_env() {
    #[cfg(target_os = "linux")]
    {
        if !should_disable_linux_gpu_compositing(has_drm_render_node()) {
            return;
        }
        if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
            // SAFETY: Called once at the very start of main() before any
            // threads are spawned or GTK/WebKit is initialized.
            unsafe {
                std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
            }
        }
        if std::env::var_os("WEBKIT_DISABLE_COMPOSITING_MODE").is_none() {
            // SAFETY: Same single-threaded pre-init guarantee as above.
            unsafe {
                std::env::set_var("WEBKIT_DISABLE_COMPOSITING_MODE", "1");
            }
        }
    }
}

#[cfg(test)]
pub(crate) fn clamped_window_layout(
    current_inner: (u32, u32),
    outer_chrome: (u32, u32),
    work_area_origin: (i32, i32),
    work_area_size: (u32, u32),
) -> Option<((u32, u32), (i32, i32))> {
    clamped_window_layout_scaled(
        current_inner,
        outer_chrome,
        work_area_origin,
        work_area_size,
        1.0,
    )
}

pub(crate) fn clamped_window_layout_scaled(
    current_inner: (u32, u32),
    outer_chrome: (u32, u32),
    work_area_origin: (i32, i32),
    work_area_size: (u32, u32),
    scale_factor: f64,
) -> Option<((u32, u32), (i32, i32))> {
    if work_area_size.0 == 0 || work_area_size.1 == 0 {
        return None;
    }
    let avail_w = work_area_size.0.saturating_sub(outer_chrome.0);
    let avail_h = work_area_size.1.saturating_sub(outer_chrome.1);
    let effective_scale = if scale_factor.is_finite() && scale_factor > 0.0 {
        scale_factor
    } else {
        1.0
    };
    let three_col_min_w = ((DESKTOP_THREE_COLUMN_MIN_WIDTH as f64) * effective_scale).ceil() as u32;
    let max_inner_w = if work_area_size.0 >= three_col_min_w {
        avail_w
            .saturating_sub(WORK_AREA_MARGIN)
            .max(three_col_min_w)
    } else {
        avail_w.saturating_sub(WORK_AREA_MARGIN)
    };
    let max_inner_h = avail_h.saturating_sub(WORK_AREA_MARGIN);
    if max_inner_w == 0 || max_inner_h == 0 {
        return None;
    }
    if current_inner.0 <= max_inner_w && current_inner.1 <= max_inner_h {
        return None;
    }
    let min_w = DEFAULT_MIN_INNER_WIDTH.min(max_inner_w);
    let min_h = DEFAULT_MIN_INNER_HEIGHT.min(max_inner_h);
    let next_inner_w = current_inner.0.min(max_inner_w).max(min_w);
    let next_inner_h = current_inner.1.min(max_inner_h).max(min_h);
    let next_outer_w = next_inner_w.saturating_add(outer_chrome.0);
    let next_outer_h = next_inner_h.saturating_add(outer_chrome.1);
    let offset_x = (work_area_size.0 as i64 - next_outer_w as i64) / 2;
    let offset_y = (work_area_size.1.saturating_sub(next_outer_h) / 2) as i64;
    let pos_x = (work_area_origin.0 as i64 + offset_x) as i32;
    let pos_y = (work_area_origin.1 as i64 + offset_y) as i32;
    Some(((next_inner_w, next_inner_h), (pos_x, pos_y)))
}

pub(crate) fn fit_main_window_to_work_area(window: &WebviewWindow) {
    let Ok(Some(monitor)) = window.current_monitor() else {
        return;
    };
    let Ok(inner) = window.inner_size() else {
        return;
    };
    let Ok(outer) = window.outer_size() else {
        return;
    };
    let work_area = monitor.work_area();
    let chrome = (
        outer.width.saturating_sub(inner.width),
        outer.height.saturating_sub(inner.height),
    );
    if let Some(((width, height), (x, y))) = clamped_window_layout_scaled(
        (inner.width, inner.height),
        chrome,
        (work_area.position.x, work_area.position.y),
        (work_area.size.width, work_area.size.height),
        monitor.scale_factor(),
    ) {
        let _ = window.set_size(PhysicalSize::new(width, height));
        let _ = window.set_position(PhysicalPosition::new(x, y));
    }
}

#[cfg(test)]
mod tests {
    use super::{
        clamped_window_layout, clamped_window_layout_scaled, should_disable_linux_gpu_compositing,
        DesktopTheme, DesktopThemeState,
    };

    #[test]
    fn preserves_three_column_desktop_breakpoint_on_1024px_displays() {
        // Headless macOS VMs (e.g. 1024x768) have 1024px horizontal work area and
        // 0px horizontal window chrome; clamping must not shave 16px down to 1008px
        // and collapse the lg (>=1024px) desktop rails into compact drawers.
        let layout = clamped_window_layout((1280, 800), (0, 28), (0, 25), (1024, 709))
            .expect("1280x800 window should clamp to 1024px work area");
        let ((w, h), (x, y)) = layout;
        assert_eq!(w, 1024);
        assert!(h + 28 <= 709);
        assert_eq!(x, 0);
        assert!(y >= 25);

        // Same guarantee on Windows 1024x768 displays where DWM adds 16px invisible
        // resize borders (outer_chrome.0 == 16): client width stays 1024px centered at x = -8.
        let win_1024 = clamped_window_layout((1280, 800), (16, 39), (0, 0), (1024, 720))
            .expect("Windows 1024x768 display should keep 1024px client width");
        assert_eq!(win_1024.0 .0, 1024);
        assert_eq!(win_1024.1 .0, -8);

        // Same guarantee at 150% DPI (1536 physical == 1024 logical CSS pixels).
        let hidpi = clamped_window_layout_scaled((1920, 1200), (0, 42), (0, 0), (1536, 816), 1.5)
            .expect("HiDPI 1024-logical-px display should clamp without dropping below 1536px");
        assert_eq!(hidpi.0 .0, 1536);
    }

    #[test]
    fn clamps_default_window_inside_1280x800_windows_taskbar_work_area() {
        // Win11 1280x800 display with 48px taskbar leaves 1280x752 work area;
        // 1280x800 inner + 16x39 window chrome would overflow bottom taskbar.
        let layout = clamped_window_layout((1280, 800), (16, 39), (0, 0), (1280, 752))
            .expect("window should clamp to fit work area");
        let ((w, h), (x, y)) = layout;
        assert!(w + 16 <= 1280);
        assert!(h + 39 <= 752);
        assert!(x >= 0 && y >= 0);
    }

    #[test]
    fn clamps_window_for_150_percent_dpi_1080p_laptop_work_area() {
        // 1920x1080 at 150% DPI has ~1280x672 logical work area (physical 1920x1008).
        let layout = clamped_window_layout((1280, 800), (16, 40), (0, 0), (1280, 672))
            .expect("window should clamp on 1280x672 work area");
        let ((w, h), (_x, y)) = layout;
        assert!(w + 16 <= 1280);
        assert!(h + 40 <= 672);
        assert!(y >= 0);
    }

    #[test]
    fn leaves_window_untouched_when_monitor_work_area_is_spacious() {
        let layout = clamped_window_layout((1280, 800), (16, 39), (0, 0), (1920, 1032));
        assert!(layout.is_none());
    }

    #[test]
    fn preserves_nonzero_work_area_origin_for_top_panels_or_secondary_displays() {
        let layout = clamped_window_layout((1280, 800), (8, 32), (1920, 32), (1280, 740))
            .expect("should clamp on offset display");
        let ((w, h), (x, y)) = layout;
        assert!(w + 8 <= 1280);
        assert!(h + 32 <= 740);
        assert!(x >= 1920);
        assert!(y >= 32);
    }

    #[test]
    fn theme_sync_rejects_stale_sequences_and_accepts_new_epochs() {
        let state = DesktopThemeState::default();
        assert_eq!(state.accept_sequence("epoch-a", 1), Ok(true));
        assert_eq!(state.accept_sequence("epoch-a", 1), Ok(false));
        assert_eq!(state.accept_sequence("epoch-a", 2), Ok(true));
        assert_eq!(state.accept_sequence("epoch-b", 1), Ok(true));
        assert!(state.accept_sequence("", 1).is_err());
        assert!(state.accept_sequence("epoch-b", 0).is_err());
        assert_eq!(DesktopTheme::Dark.to_tauri_theme(), tauri::Theme::Dark);
        assert_eq!(DesktopTheme::Light.to_tauri_theme(), tauri::Theme::Light);
    }

    #[test]
    fn disables_linux_gpu_compositing_only_when_drm_render_node_is_absent() {
        assert!(should_disable_linux_gpu_compositing(false));
        assert!(!should_disable_linux_gpu_compositing(true));
    }
}
