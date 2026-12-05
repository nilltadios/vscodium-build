# VSCodium 1.149.0 build result

All recorded checks passed. Unofficial Linux x64 AppImage from VS Code 1.149.0 and VSCodium ca7f7b4, local version `1.149.00001`. The GUI screenshot was reviewed and recorded.

Artifact: [VSCodium-local-1.149.00001-x86_64.AppImage](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/dist/VSCodium-local-1.149.00001-x86_64.AppImage)

SHA-256: `ff135308f9f2e021ede63e65ad118787fdbabb50c19c46e5a3b12349669f5859`

Source commit: `fd90a6deb021003d28f232fd2199a70348aa3d28`. Provenance: [manifest](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/dist/VSCodium-local-1.149.00001-x86_64.AppImage.manifest.json).

| Check | Exit | Seconds | Evidence |
| --- | ---: | ---: | --- |
| editor-build | 0 | 256.222 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T055605336252772Z-editor-build.log) |
| telemetry-defaults | 0 | 0.523 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060021584486279Z-telemetry-defaults.log) |
| typecheck | 0 | 20.407 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060022147941042Z-typecheck.log) |
| electron-version-test | 0 | 7.739 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060042579221727Z-electron-version-test.log) |
| artifact-check | 0 | 0.596 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060050332413425Z-artifact-check.log) |
| appimage-package | 0 | 23.149 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060050944827767Z-appimage-package.log) |
| appimage-check | 0 | 0.514 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060114114209510Z-appimage-check.log) |
| manifest | 0 | 0.375 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060114645413078Z-manifest.log) |
| project-check | 0 | 6.699 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060115039136937Z-project-check.log) |
| gui-smoke | 0 | 43.715 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060121907215725Z-gui-smoke.log) |
| final-verification | 0 | 0.409 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060225537456283Z-final-verification.log) |
| all-test-cleanup | 0 | 1.915 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/logs/20261205T060225962313851Z-all-test-cleanup.log) |

GUI evidence: [screenshot](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/evidence/gui-20261205T060121919183818Z/screen.png), [runtime](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/evidence/gui-20261205T060121919183818Z/runtime.txt), [cleanup](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/evidence/gui-20261205T060121919183818Z/cleanup.txt), [visual review](/home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/evidence/gui-20261205T060121919183818Z/visual-review.json).

Port from 1.148.0: driven by scripts/port.sh (finalize-port-1.149.0.mjs for this release's conflict picks, port-rules.mjs for recurring resolutions), exported as patches/rebased/user/zzzz-port-1.149.0.patch. Summary from evidence/port/report.md:

- Rebase of 1.148.0's patches: 27 rejected hunk(s); replay of the 1.148.0 port patch: 28.
- port-rejects.mjs: 46 applied, 28 unresolved, 0 missing-file.
- Three-way merge: 14 file(s), 25 conflict(s).
- package.json hunks left to port-rules.mjs and the lock refresh: 4.
- Pruned provider modules: 10. Rules: 7 change(s).
- finalize-port-1.149.0.mjs: ok.
- Dependencies: /home/nilllinux22/Documents/VSCodium-Build/versions/1.149.0/cache/port-deps/01e9aed5f37638d3.
- Typecheck: exit 0, 0 error(s).

The build does not install the AppImage and leaves earlier version directories, settings and extensions unchanged; scripts/verify.sh checks the installed AppImage checksum and the home-root inventory.

Checks cover compilation, full source typechecking, static telemetry defaults and product metadata, known endpoint strings, CLI architecture/version, and normal GUI startup on this Fedora host. The complete upstream test suites, a packet-capture audit, other operating systems/architectures, and server targets were not run. Npm audit findings are kept in the dependency-install logs; there is no dependency security audit.

Reproduce and check with the commands in README.md. To undo, stop this version's build/test processes and move the version directory to Trash.
