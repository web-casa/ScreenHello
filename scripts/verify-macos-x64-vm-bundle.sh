#!/usr/bin/env bash
set -euo pipefail

# Zero-dependency macOS x86-64 DMG / App verification helper for PVE macOS 14 VMs.
# Compatible with macOS default Bash 3.2; requires only standard macOS system tools.

TARGET_PATH="/Applications/ScreenHello.app"
EXPECTED_VERSION=""
ALLOW_UNSIGNED=0
OUT_FILE=""
FORCE_OUT=0

EXPECTED_BUNDLE_ID="com.webcasa.screenhello"
EXPECTED_EXECUTABLE="screenhello-desktop"
EXPECTED_MIN_SYSTEM_VERSION="11.0"
EXPECTED_ARCH="x86_64"

usage() {
  cat <<'EOF'
Usage: verify-macos-x64-vm-bundle.sh [OPTIONS]

Verify a ScreenHello macOS x86-64 (.dmg or .app) bundle inside a macOS Intel host/VM.

Options:
  --target <path>             Path to .dmg or .app bundle (default: /Applications/ScreenHello.app)
  --expected-version <ver>    Expected CFBundleShortVersionString (optional, e.g. 1.1.2)
  --allow-unsigned            Allow unsigned/unnotarized test builds (for local --no-sign DMGs)
  --out <path>                Write sanitized JSON verification report to <path>
  --force                     Allow overwriting an existing regular file at --out
  -h, --help                  Show this help
EOF
}

die() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 2
}

json_escape() {
  local value="${1-}"
  value="${value//\\/\\\\}"
  value="${value//\"/\\\"}"
  value="${value//$'\n'/\\n}"
  value="${value//$'\r'/\\r}"
  value="${value//$'\t'/\\t}"
  printf '%s' "$value"
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --target)
      [ "$#" -ge 2 ] || die "--target requires a path argument."
      TARGET_PATH="$2"
      shift 2
      ;;
    --expected-version)
      [ "$#" -ge 2 ] || die "--expected-version requires a version string."
      EXPECTED_VERSION="$2"
      shift 2
      ;;
    --allow-unsigned)
      ALLOW_UNSIGNED=1
      shift
      ;;
    --out)
      [ "$#" -ge 2 ] || die "--out requires an output file path."
      OUT_FILE="$2"
      shift 2
      ;;
    --force)
      FORCE_OUT=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      die "Unknown option: $1 (use --help for usage)."
      ;;
  esac
done

HOST_OS="$(uname -s)"
[ "$HOST_OS" = "Darwin" ] || die "This script must run on macOS (detected OS: $HOST_OS)."

HOST_ARCH="$(uname -m)"
ROSETTA_TRANSLATED="$(sysctl -n sysctl.proc_translated 2>/dev/null || printf '0')"
MACOS_VERSION="$(sw_vers -productVersion)"
MACOS_BUILD="$(sw_vers -buildVersion)"
CPU_BRAND="$(sysctl -n machdep.cpu.brand_string 2>/dev/null || printf 'unknown')"

MACOS_MAJOR="${MACOS_VERSION%%.*}"
case "$MACOS_MAJOR" in
  ''|*[!0-9]*)
    die "Unexpected macOS version string: $MACOS_VERSION"
    ;;
esac

if [ "$MACOS_MAJOR" -lt 11 ]; then
  die "macOS $MACOS_VERSION is below minimumSystemVersion $EXPECTED_MIN_SYSTEM_VERSION."
fi

if [ "$HOST_ARCH" != "$EXPECTED_ARCH" ]; then
  die "Expected native x86_64 host/VM, got uname -m=$HOST_ARCH."
fi

if [ "$ROSETTA_TRANSLATED" = "1" ]; then
  printf 'WARNING: sysctl.proc_translated=1 (running under Rosetta 2, not native x86_64 hardware/VM).\n' >&2
fi

if [ ! -e "$TARGET_PATH" ]; then
  die "Target path does not exist: $TARGET_PATH"
fi

if [ -n "$OUT_FILE" ]; then
  if [ -L "$OUT_FILE" ]; then
    die "Refusing to write report to a symlink path: $OUT_FILE"
  fi
  if [ -e "$OUT_FILE" ] && [ "$FORCE_OUT" -ne 1 ]; then
    die "Output report already exists: $OUT_FILE (pass --force to overwrite)."
  fi
fi

MOUNTPOINT=""
cleanup() {
  if [ -n "$MOUNTPOINT" ] && [ -d "$MOUNTPOINT" ]; then
    hdiutil detach "$MOUNTPOINT" >/dev/null 2>&1 || hdiutil detach -force "$MOUNTPOINT" >/dev/null 2>&1 || true
    rmdir "$MOUNTPOINT" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

TARGET_KIND="app"
DMG_SHA256=""
DMG_STAPLED="skipped"
DMG_SPCTL="skipped"
APP_PATH="$TARGET_PATH"

if [ -f "$TARGET_PATH" ]; then
  case "$TARGET_PATH" in
    *.dmg|*.DMG) ;;
    *) die "Expected a .dmg file or .app bundle: $TARGET_PATH" ;;
  esac
  TARGET_KIND="dmg"
  DMG_SHA256="$(shasum -a 256 "$TARGET_PATH" | awk '{print $1}')"

  if [ "$ALLOW_UNSIGNED" -eq 0 ]; then
    if ! xcrun stapler validate "$TARGET_PATH" >/dev/null; then
      die "DMG notarization staple validation failed: $TARGET_PATH"
    fi
    DMG_STAPLED="validated"
    if ! spctl --assess --type open --context context:primary-signature --verbose=2 "$TARGET_PATH" >/dev/null 2>&1; then
      die "DMG Gatekeeper assessment failed: $TARGET_PATH"
    fi
    DMG_SPCTL="accepted"
  fi

  MOUNTPOINT="$(mktemp -d "${TMPDIR:-/tmp}/screenhello-vm-dmg.XXXXXX")"
  hdiutil attach -nobrowse -readonly -mountpoint "$MOUNTPOINT" "$TARGET_PATH" >/dev/null

  APP_COUNT=0
  FOUND_APP=""
  for candidate in "$MOUNTPOINT"/*.app; do
    if [ -d "$candidate" ] && [ ! -L "$candidate" ]; then
      APP_COUNT=$((APP_COUNT + 1))
      FOUND_APP="$candidate"
    fi
  done
  [ "$APP_COUNT" -eq 1 ] || die "Expected exactly 1 .app bundle in DMG, found $APP_COUNT."
  [ "$(basename "$FOUND_APP")" = "ScreenHello.app" ] || die "Unexpected app bundle name: $(basename "$FOUND_APP")"
  APP_PATH="$FOUND_APP"
elif [ ! -d "$TARGET_PATH" ]; then
  die "Target is neither a .dmg file nor an .app directory: $TARGET_PATH"
fi

INFO_PLIST="$APP_PATH/Contents/Info.plist"
[ -f "$INFO_PLIST" ] || die "Missing Info.plist in app bundle."

BUNDLE_ID="$(plutil -extract CFBundleIdentifier raw -o - "$INFO_PLIST")"
BUNDLE_VERSION="$(plutil -extract CFBundleShortVersionString raw -o - "$INFO_PLIST")"
BUNDLE_EXECUTABLE="$(plutil -extract CFBundleExecutable raw -o - "$INFO_PLIST")"
MIN_SYSTEM_VERSION="$(plutil -extract LSMinimumSystemVersion raw -o - "$INFO_PLIST" 2>/dev/null || printf '')"

[ "$BUNDLE_ID" = "$EXPECTED_BUNDLE_ID" ] || die "CFBundleIdentifier mismatch: expected $EXPECTED_BUNDLE_ID, got $BUNDLE_ID"
[ "$BUNDLE_EXECUTABLE" = "$EXPECTED_EXECUTABLE" ] || die "CFBundleExecutable mismatch: expected $EXPECTED_EXECUTABLE, got $BUNDLE_EXECUTABLE"
[ "$MIN_SYSTEM_VERSION" = "$EXPECTED_MIN_SYSTEM_VERSION" ] || die "LSMinimumSystemVersion mismatch: expected $EXPECTED_MIN_SYSTEM_VERSION, got ${MIN_SYSTEM_VERSION:-<missing>}"

if [ -n "$EXPECTED_VERSION" ] && [ "$BUNDLE_VERSION" != "$EXPECTED_VERSION" ]; then
  die "CFBundleShortVersionString mismatch: expected $EXPECTED_VERSION, got $BUNDLE_VERSION"
fi

MAIN_BINARY="$APP_PATH/Contents/MacOS/$BUNDLE_EXECUTABLE"
[ -f "$MAIN_BINARY" ] || die "Missing main executable: $MAIN_BINARY"

MAIN_ARCHS="$(lipo -archs "$MAIN_BINARY")"
case " $MAIN_ARCHS " in
  *" $EXPECTED_ARCH "*) ;;
  *) die "Main binary lacks $EXPECTED_ARCH architecture (found: $MAIN_ARCHS)." ;;
esac

MACHO_COUNT=0
while IFS= read -r -d '' candidate; do
  if file -b "$candidate" | grep -q 'Mach-O'; then
    candidate_archs="$(lipo -archs "$candidate")"
    case " $candidate_archs " in
      *" $EXPECTED_ARCH "*) ;;
      *) die "Mach-O payload lacks $EXPECTED_ARCH: $(basename "$candidate") ($candidate_archs)" ;;
    esac
    MACHO_COUNT=$((MACHO_COUNT + 1))
  fi
done < <(find "$APP_PATH" -type f -print0)

[ "$MACHO_COUNT" -ge 1 ] || die "No Mach-O binaries found inside app bundle."

CODESIGN_STATUS="skipped"
DEVELOPER_ID_AUTHORITY="none"
APP_STAPLED="skipped"
APP_SPCTL="skipped"

if [ "$ALLOW_UNSIGNED" -eq 0 ]; then
  if ! codesign --verify --deep --strict --verbose=2 "$APP_PATH" >/dev/null 2>&1; then
    die "App bundle codesign verification failed."
  fi
  CODESIGN_STATUS="verified"
  SIGN_INFO="$(codesign -dv --verbose=4 "$APP_PATH" 2>&1)"
  DEVELOPER_ID_AUTHORITY="$(printf '%s\n' "$SIGN_INFO" | sed -n 's/^Authority=\(Developer ID Application:.*\)$/\1/p' | head -n 1)"
  [ -n "$DEVELOPER_ID_AUTHORITY" ] || die "App is not signed with a Developer ID Application certificate (use --allow-unsigned for unsigned test builds)."
  if ! xcrun stapler validate "$APP_PATH" >/dev/null; then
    die "App bundle notarization staple validation failed."
  fi
  APP_STAPLED="validated"
  if ! spctl --assess --type execute --verbose=2 "$APP_PATH" >/dev/null 2>&1; then
    die "App bundle Gatekeeper execute assessment failed."
  fi
  APP_SPCTL="accepted"
else
  if codesign --verify --deep --strict "$APP_PATH" >/dev/null 2>&1; then
    CODESIGN_STATUS="signed-unassessed"
  else
    CODESIGN_STATUS="unsigned"
  fi
fi

REPORT_JSON="$(printf '{\n  "schemaVersion": 1,\n  "status": "passed",\n  "host": {\n    "os": "macos",\n    "version": "%s",\n    "build": "%s",\n    "arch": "%s",\n    "rosettaTranslated": %s,\n    "cpu": "%s"\n  },\n  "target": {\n    "kind": "%s",\n    "bundleIdentifier": "%s",\n    "version": "%s",\n    "executable": "%s",\n    "minimumSystemVersion": "%s",\n    "mainArchitectures": "%s",\n    "machoFileCount": %s,\n    "dmgSha256": "%s"\n  },\n  "trust": {\n    "allowUnsigned": %s,\n    "codesign": "%s",\n    "authority": "%s",\n    "appStapled": "%s",\n    "appGatekeeper": "%s",\n    "dmgStapled": "%s",\n    "dmgGatekeeper": "%s"\n  }\n}\n' \
  "$(json_escape "$MACOS_VERSION")" \
  "$(json_escape "$MACOS_BUILD")" \
  "$(json_escape "$HOST_ARCH")" \
  "$( [ "$ROSETTA_TRANSLATED" = "1" ] && printf 'true' || printf 'false' )" \
  "$(json_escape "$CPU_BRAND")" \
  "$(json_escape "$TARGET_KIND")" \
  "$(json_escape "$BUNDLE_ID")" \
  "$(json_escape "$BUNDLE_VERSION")" \
  "$(json_escape "$BUNDLE_EXECUTABLE")" \
  "$(json_escape "$MIN_SYSTEM_VERSION")" \
  "$(json_escape "$MAIN_ARCHS")" \
  "$MACHO_COUNT" \
  "$(json_escape "$DMG_SHA256")" \
  "$( [ "$ALLOW_UNSIGNED" -eq 1 ] && printf 'true' || printf 'false' )" \
  "$(json_escape "$CODESIGN_STATUS")" \
  "$(json_escape "$DEVELOPER_ID_AUTHORITY")" \
  "$(json_escape "$APP_STAPLED")" \
  "$(json_escape "$APP_SPCTL")" \
  "$(json_escape "$DMG_STAPLED")" \
  "$(json_escape "$DMG_SPCTL")")"

printf '%s' "$REPORT_JSON"

if [ -n "$OUT_FILE" ]; then
  mkdir -p "$(dirname "$OUT_FILE")"
  TMP_OUT="${OUT_FILE}.tmp.$$"
  printf '%s' "$REPORT_JSON" > "$TMP_OUT"
  mv -f "$TMP_OUT" "$OUT_FILE"
fi
