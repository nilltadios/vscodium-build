#!/usr/bin/env bash
# Opens only an isolated, temporary test instance for 35 seconds.
# KDE Plasma: kscreen-doctor and the kde-desktop-app-testing helpers place the window on MONITOR and capture
# that monitor. Elsewhere (COSMIC, GNOME): lcu (linux-computer-use) lists the monitors, moves the new test
# window to MONITOR and captures that window's own surface without raising or focusing it.
set -euo pipefail
project=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
monitor=${1:?Provide the monitor (kscreen-doctor -o, or lcu capture screens)}
appimage=$(cat "$project/evidence/latest-appimage.txt")
stamp=$(date -u +%Y%m%dT%H%M%S%NZ)
testdir="$project/work/gui-$stamp"
helpers=${KDE_TEST_HELPERS:-$HOME/.codex/skills/kde-desktop-app-testing/scripts}
lcu=${LCU:-$(command -v lcu || ls -d "$HOME"/.claude/plugins/cache/linux-computer-use/*/*/lcu 2>/dev/null | tail -n 1 || true)}
if command -v kscreen-doctor >/dev/null && [[ -f $helpers/on-screen.sh ]]; then
  desktop=kde
elif [[ -n $lcu && -x $lcu ]]; then
  desktop=lcu
else
  printf 'Neither kscreen-doctor with %s nor lcu (set LCU=/path/to/lcu) is available.\n' "$helpers" >&2
  exit 2
fi
mkdir -p "$testdir" "$project/evidence/gui-$stamp"
evidence="$project/evidence/gui-$stamp"
cleanup() {
  # Close only the mounted main process carrying this test's exact profile.
  for proc in /proc/[0-9]*; do
    if ! rg -a -q -F -- "$testdir/profile" "$proc/cmdline" 2>/dev/null; then continue; fi
    exe=$(readlink "$proc/exe" 2>/dev/null) || continue
    [[ "$exe" == /tmp/.mount_*/usr/share/codium/codium ]] || continue
    # The CLI uses the same Electron executable. Let it wait for the editor
    # child and exit normally so AppRun keeps the FUSE mount until then.
    if rg -a -q -F -- '/resources/app/out/cli.js' "$proc/cmdline"; then continue; fi
    if ! rg -a -q -- '--type=' "$proc/cmdline"; then
      printf '%s\n' "${exe%%/usr/share/codium/codium}" >> "$evidence/test-mounts.txt"
      printf 'Closing isolated test main PID=%s\n' "${proc##*/}" >> "$evidence/cleanup.txt"
      kill -TERM "${proc##*/}" 2>/dev/null || true
    fi
  done
}
trap cleanup EXIT
if [[ $desktop == kde ]]; then
  kscreen-doctor -j > "$evidence/monitors.json"
  wrap=(bash "$helpers/on-screen.sh" "$monitor" codium --)
else
  "$lcu" capture screens > "$evidence/monitors.json"
  jq -e --arg m "$monitor" 'any(.[]; .name == $m)' "$evidence/monitors.json" >/dev/null ||
    { printf 'No monitor named %s; see %s capture screens\n' "$monitor" "$lcu" >&2; exit 2; }
  "$lcu" window list | jq -r '.[] | select(.app_id == "codium") | .id' > "$evidence/codium-windows-before.txt"
  wrap=()
fi
printf '%s\n' "$testdir" > "$evidence/profile-path.txt"
printf '%s\n' "$appimage" > "$evidence/appimage-path.txt"
sha256sum "$appimage" > "$evidence/appimage.sha256"
printf 'Opening isolated VSCodium on %s for 35 seconds.\n' "$monitor"
test_start=$SECONDS
timeout --signal=TERM --kill-after=5s 45s \
  "${wrap[@]}" env XDG_DATA_HOME="$testdir/data" XDG_CACHE_HOME="$testdir/cache" \
  XDG_STATE_HOME="$testdir/state" VSCODE_APPSTATE="$testdir/state" \
  "$appimage" --new-window \
  --user-data-dir "$testdir/profile" --extensions-dir "$testdir/extensions" \
  --shared-data-dir "$testdir/shared" --agent-plugins-dir "$testdir/agent-plugins" \
  --agents-user-data-dir "$testdir/agents" --agents-extensions-dir "$testdir/agent-extensions" \
  --disable-extensions --password-store=basic --skip-welcome --skip-release-notes \
  "$project/README.md" > "$evidence/launch.log" 2>&1 &
test_pid=$!
# Poll for the mounted main process and renderer for up to 30 s (a single sample at 15 s failed the first
# attempt of the 1.140.0 and 1.141.2 runs with main=0 renderer=0 on a slow first mount).
until bash "$project/scripts/check-gui-runtime.sh" "$testdir/profile" > "$evidence/runtime.txt"; do
  if (( SECONDS - test_start >= 30 )); then
    printf 'Runtime check still failing after %s s.\n' "$((SECONDS - test_start))" >> "$evidence/runtime.txt"
    exit 1
  fi
  sleep 1
done
printf 'Main process and renderer seen after %s s.\n' "$((SECONDS - test_start))" >> "$evidence/runtime.txt"
# Give the window time to paint before the capture (the previous fixed capture point was 15 s), then re-check.
if (( SECONDS - test_start < 15 )); then sleep $((15 - (SECONDS - test_start))); fi
bash "$project/scripts/check-gui-runtime.sh" "$testdir/profile" >> "$evidence/runtime.txt"
if [[ $desktop == kde ]]; then
  bash "$helpers/capture-screen.sh" "$monitor" "$evidence/screen.png"
else
  # The test window is the codium window that was not there before the launch.
  window=$("$lcu" window list | jq -r '.[] | select(.app_id == "codium") | .id' |
    rg -v -x -F -f "$evidence/codium-windows-before.txt" || true)
  [[ $(printf '%s' "$window" | rg -c .) == 1 ]] ||
    { printf 'Expected one new codium window, found: %s\n' "${window:-none}" >> "$evidence/runtime.txt"; exit 1; }
  "$lcu" window info "id:$window" > "$evidence/window.json"
  "$lcu" window move-to "id:$window" "$monitor" >> "$evidence/window.json" || true
  sleep 1
  "$lcu" capture shot "$evidence/screen.png" --window "id:$window" --own > "$evidence/capture.json"
fi
delay=$((35 - (SECONDS - test_start)))
if [[ "$delay" -gt 0 ]]; then sleep "$delay"; fi
cleanup
set +e
wait "$test_pid"
status=$?
set -e
printf '%s\n' "$status" > "$evidence/launch-exit.txt"
[[ "$status" == 124 || "$status" == 0 ]]
sleep 2
remaining=0
for proc in /proc/[0-9]*; do
  if rg -a -q -F -- "$testdir/profile" "$proc/cmdline" 2>/dev/null; then
    remaining=$((remaining + 1))
  fi
done
printf 'Remaining isolated profile processes: %s\n' "$remaining" >> "$evidence/cleanup.txt"
[[ "$remaining" == 0 ]]
if [[ -f "$evidence/test-mounts.txt" ]]; then
  while IFS= read -r mount; do
    if mountpoint -q "$mount"; then
      printf 'FAIL: test mount remains: %s\n' "$mount" >> "$evidence/cleanup.txt"
      exit 1
    fi
  done < "$evidence/test-mounts.txt"
  printf 'PASS: isolated test mounts removed.\n' >> "$evidence/cleanup.txt"
fi
printf '%s\n' "$evidence" > "$project/evidence/latest-gui.txt"
printf 'Capture saved: %s/screen.png\nInspect the image and profile logs before claiming a GUI pass.\n' "$evidence"
