#!/usr/bin/env bash
# Free the disk space that finished version workspaces keep, without losing anything a later update needs.
# Usage, from anywhere:
#   bash scripts/update/clean-workspaces.sh            dry run: list what would go and how big it is
#   bash scripts/update/clean-workspaces.sh --apply    move it to Trash (gio trash), log every entry
#   bash scripts/update/clean-workspaces.sh --purge LOG
#                                                      permanently delete exactly the Trash entries LOG lists
#                                                      (and nothing else in Trash); frees the space
# What goes, for every versions/<v>:
#   work/                 patched trees, AppImage staging, GUI-smoke profiles (restore-tree.sh versions/<v> recreates
#                         the newest one before the next update.sh run)
#   cache/* except tools/ pnpm store, port-deps, XDG caches, ccache (all re-downloaded or rebuilt by the next build);
#                         cache/tools keeps the pinned appimagetool and AppImage runtime, whose "continuous" upstream
#                         download changes digest
#   dist/                 of every version except the newest, unless it holds the AppImage installed at
#                         ~/AppImages/vscodium.appimage (releases are also on GitHub, built by CI)
#   podman images         localhost/vscodium-build tags other than the newest workspace's, docker.io/library/node
#                         base images whose digest the newest Containerfile no longer pins, and dangling images
#                         (only removed with --apply; rebuilt from the Containerfile when needed)
# Kept: sources/, patches/, evidence/, logs/, scripts/, config and lock files, the newest dist/.
# Only git-ignored paths are touched. --apply refuses unless the newest workspace's AppImage matches its .sha256.
# Trash does not free space: --apply prints the --purge command for the log it wrote.
# Undo --apply: gio trash --restore trash:///<name> for each name in the log (or restore from the file manager).
set -euo pipefail
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
cd "$repo"
mode=dry
case ${1:-} in
  '') ;;
  --apply) mode=apply ;;
  --purge) mode=purge; log=$(realpath "${2:?--purge needs the log written by --apply}") ;;
  *) printf 'Usage: clean-workspaces.sh [--apply | --purge LOG]\n' >&2; exit 2 ;;
esac
trash=${XDG_DATA_HOME:-$HOME/.local/share}/Trash
avail() { df -B1 --output=avail "$repo" | tail -1 | tr -d ' '; }
gib() { awk -v b="$1" 'BEGIN { printf "%.2f GiB", b / 1073741824 }'; }

if [[ $mode == purge ]]; then
  before=$(avail)
  n=0
  while IFS=$'\t' read -r name orig _size; do
    [[ $name == trash-name ]] && continue
    [[ -n $name && $name != */* && $name != . && $name != .. ]] || { printf 'Bad entry %q in %s\n' "$name" "$log" >&2; exit 2; }
    info=$trash/info/$name.trashinfo
    if [[ ! -e $trash/files/$name ]]; then printf 'gone already: %s\n' "$name"; continue; fi
    # Delete only an entry whose .trashinfo still names the original path this script trashed.
    rg -qxF "Path=$orig" "$info" || { printf 'Skip %s: its trashinfo does not name %s\n' "$name" "$orig" >&2; continue; }
    rm -rf --one-file-system -- "${trash:?}/files/$name"
    rm -f -- "$info"
    printf 'deleted: %s (%s)\n' "$name" "$orig"
    n=$((n + 1))
  done < "$log"
  after=$(avail)
  printf 'Purged %d entries. Free space: %s -> %s (+%s).\n' "$n" "$(gib "$before")" "$(gib "$after")" "$(gib $((after - before)))"
  exit 0
fi

mapfile -t workspaces < <(find versions -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -V)
newest=
for w in "${workspaces[@]}"; do compgen -G "versions/$w/dist/*.AppImage" >/dev/null && newest=$w; done
[[ -n $newest ]] || { printf 'No workspace has a built AppImage.\n' >&2; exit 2; }
installed=
[[ -f $HOME/AppImages/vscodium.appimage ]] && installed=$(sha256sum "$HOME/AppImages/vscodium.appimage" | cut -d' ' -f1)

targets=()
for w in "${workspaces[@]}"; do
  d=versions/$w
  [[ -d $d/work ]] && targets+=("$d/work")
  if [[ -d $d/cache ]]; then
    for c in "$d"/cache/* "$d"/cache/.[!.]*; do
      [[ -e $c && $(basename "$c") != tools ]] && targets+=("$c")
    done
  fi
  if [[ $w != "$newest" ]] && compgen -G "$d/dist/*.AppImage" >/dev/null; then
    keep=0
    for s in "$d"/dist/*.AppImage.sha256; do
      [[ -f $s && -n $installed && $(cut -d' ' -f1 "$s") == "$installed" ]] && keep=1
    done
    if ((keep)); then printf 'keep %s/dist: holds the installed AppImage\n' "$d"; else targets+=("$d/dist"); fi
  fi
done

total=0
for t in "${targets[@]}"; do
  git check-ignore -q "$t" || { printf 'Refusing %s: not git-ignored.\n' "$t" >&2; exit 2; }
  size=$(du -sb "$t" | cut -f1); total=$((total + size))
  printf '%10s  %s\n' "$(numfmt --to=iec "$size")" "$t"
done
printf 'Newest workspace kept as the next update base: versions/%s (its dist/ stays).\n' "$newest"
printf 'Listed: %s (du; reflinked trees share extents, so the space freed can be less).\n' "$(gib "$total")"

image_keep=
if [[ -f versions/$newest/scripts/image-tag.sh ]]; then
  image_keep=$(cd "versions/$newest" && bash scripts/image-tag.sh 2>/dev/null) || image_keep=
fi
mapfile -t images < <(podman images --format '{{.Repository}}:{{.Tag}}' 2>/dev/null | rg '^localhost/vscodium-build:' | rg -vxF "${image_keep:-none}" || true)
mapfile -t dangling < <(podman images -q --filter dangling=true 2>/dev/null || true)
base_digest=$(sed -n 's/^ARG BASE_IMAGE=[^@]*@\(sha256:[0-9a-f]*\).*/\1/p' "versions/$newest/Containerfile" 2>/dev/null)
bases=()
if [[ -n $base_digest ]]; then
  while read -r id img_repo digest; do
    [[ $img_repo == docker.io/library/node && $digest != "$base_digest" ]] && bases+=("$id")
  done < <(podman images --digests --format '{{.ID}} {{.Repository}} {{.Digest}}' 2>/dev/null | sort -u)
fi
((${#images[@]})) && printf 'podman image to remove: %s\n' "${images[@]}"
((${#dangling[@]})) && printf 'dangling podman image to remove: %s\n' "${dangling[@]}"
((${#bases[@]})) && printf 'superseded node base image to remove: %s\n' "${bases[@]}"
[[ -n $image_keep ]] && printf 'podman image kept: %s\n' "$image_keep"

[[ $mode == dry ]] && { printf 'Dry run; rerun with --apply to move these to Trash.\n'; exit 0; }

sha=$(ls versions/"$newest"/dist/*.AppImage.sha256)
(cd "versions/$newest/dist" && sha256sum -c --quiet "$(basename "$sha")") || { printf 'Newest AppImage fails its checksum; not cleaning.\n' >&2; exit 2; }

before=$(avail)
log=
if ((${#targets[@]})); then
  mkdir -p logs
  log=logs/cleanup-$(date +%Y%m%dT%H%M%S).tsv
  printf 'trash-name\toriginal-path\tbytes\n' > "$log"
fi
for t in "${targets[@]}"; do
  abs=$(realpath "$t"); size=$(du -sb "$abs" | cut -f1)
  gio trash -- "$abs"
  # Find the Trash entry gio just made for this path (names collide: work, work.2, ...).
  name=$(rg -lxF "Path=$abs" "$trash"/info/*.trashinfo | xargs -r ls -t | head -1 | xargs -r basename -s .trashinfo)
  [[ -n $name ]] || { printf 'Trashed %s but cannot find its Trash entry.\n' "$abs" >&2; exit 2; }
  printf '%s\t%s\t%s\n' "$name" "$abs" "$size" >> "$log"
done
for i in "${images[@]}"; do podman rmi "$i" >/dev/null && printf 'removed image %s\n' "$i"; done
for i in "${bases[@]}"; do podman rmi "$i" >/dev/null && printf 'removed base image %s\n' "$i"; done
if ((${#dangling[@]})); then podman image prune -f >/dev/null && printf 'pruned dangling images\n'; fi
after=$(avail)
printf 'Free space: %s -> %s (podman images; Trash still holds what was moved there).\n' "$(gib "$before")" "$(gib "$after")"
if [[ -n $log ]]; then
  printf 'Moved %d paths to Trash, logged in %s.\n' "${#targets[@]}" "$log"
  printf 'To free the space: bash scripts/update/clean-workspaces.sh --purge %s\n' "$log"
fi
printf 'Before the next update: bash scripts/update/restore-tree.sh versions/%s\n' "$newest"
