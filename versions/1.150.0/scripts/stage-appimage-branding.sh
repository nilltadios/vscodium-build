#!/usr/bin/env bash
set -euo pipefail
project=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
appdir=${1:?Provide the AppDir}
version=${2:?Provide the packaged application version}
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$version" == "$(jq -r .release_version "$project/config.json")" ]]
mkdir -p "$appdir"
sed "s/@VERSION@/$version/g" "$project/scripts/vscodium-local.desktop" > "$appdir/vscodium-local.desktop"
cp "$project/assets/branding/logo.png" "$appdir/vscodium.png"
ln -sfn vscodium.png "$appdir/.DirIcon"
cmp "$project/assets/branding/logo.png" "$appdir/vscodium.png"
[[ "$(readlink "$appdir/.DirIcon")" == vscodium.png ]]
rg -qx "X-AppImage-Version=$version" "$appdir/vscodium-local.desktop"
rg -qx 'Comment=Code editor' "$appdir/vscodium-local.desktop"
# Wayland shells (COSMIC, GNOME) match a window to its desktop entry by app_id,
# which Electron takes from package.json "desktopName" ("codium.desktop" -> "codium").
# Gear Lever and similar tools rename the entry, so StartupWMClass must carry it.
rg -qx 'StartupWMClass=codium' "$appdir/vscodium-local.desktop"
pkg="$appdir/usr/share/codium/resources/app/package.json"
if [[ -f $pkg ]]; then
  [[ "StartupWMClass=$(jq -r '.desktopName | sub("\\.desktop$"; "")' "$pkg")" == "$(rg -x 'StartupWMClass=.*' "$appdir/vscodium-local.desktop")" ]]
fi
if command -v desktop-file-validate >/dev/null; then
  desktop-file-validate "$appdir/vscodium-local.desktop"
fi
