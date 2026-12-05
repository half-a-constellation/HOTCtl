#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail
ROOT="$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)"
VERSION="$(sed -n 's/^  "version": *"\([^"]*\)".*/\1/p' "$ROOT/src-tauri/tauri.conf.json")"
TARGET="$ROOT/src-tauri/target"
WIN_TARGET="x86_64-pc-windows-msvc"
OUT="$ROOT/release"

cd "$ROOT"
pnpm install --frozen-lockfile
pnpm tauri build --bundles appimage
if command -v cargo-xwin >/dev/null && rustup target list --installed 2>/dev/null | grep -qx "$WIN_TARGET"; then
  pnpm tauri build --runner cargo-xwin --target "$WIN_TARGET" --no-bundle
else
  echo "Skipping the Windows build (needs cargo-xwin and: rustup target add $WIN_TARGET)" >&2
fi

mkdir -p "$OUT"
rm -f "$OUT"/HOTCtl_v"$VERSION"[._]*
for f in "$TARGET"/release/bundle/appimage/*.AppImage; do
  if [[ -f "$f" ]]; then cp "$f" "$OUT/HOTCtl_v$VERSION.AppImage"; fi
done
cp "$TARGET/release/hotctl" "$OUT/HOTCtl_v${VERSION}_linux"
if [[ -f "$TARGET/$WIN_TARGET/release/hotctl.exe" ]]; then
  cp "$TARGET/$WIN_TARGET/release/hotctl.exe" "$OUT/HOTCtl_v$VERSION.exe"
fi
cp "$ROOT/LICENSE" "$ROOT/COPYRIGHT" "$OUT/"

echo "HOTCtl $VERSION:"
ls -lh "$OUT"/HOTCtl_v"$VERSION"[._]* "$OUT/LICENSE" "$OUT/COPYRIGHT"
