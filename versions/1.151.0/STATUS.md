# VSCodium 1.151.0 build result

All recorded checks passed. Unofficial Linux x64 AppImage from VS Code 1.151.0 and VSCodium ca7f7b4, local version `1.151.00001`. The GUI screenshot was reviewed and recorded.

Artifact: [VSCodium-local-1.151.00001-x86_64.AppImage](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/dist/VSCodium-local-1.151.00001-x86_64.AppImage)

SHA-256: `4860566ac8cfa18896b887ae82ad9991b0da40aaf6b0738316ba11dcd4f00ba6`

Source commit: `b0a88f1ae0e77a6c2f8c67a67ff4f514ab307a97`. Provenance: [manifest](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/dist/VSCodium-local-1.151.00001-x86_64.AppImage.manifest.json).

| Check | Exit | Seconds | Evidence |
| --- | ---: | ---: | --- |
| editor-build | 0 | 334.971 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T054551222447436Z-editor-build.log) |
| telemetry-defaults | 0 | 0.386 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055126214284856Z-telemetry-defaults.log) |
| typecheck | 0 | 14.220 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055126635160124Z-typecheck.log) |
| electron-version-test | 0 | 2.520 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055140878155944Z-electron-version-test.log) |
| artifact-check | 0 | 0.456 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055143415092715Z-artifact-check.log) |
| appimage-package | 0 | 23.257 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055143887485114Z-appimage-package.log) |
| appimage-check | 0 | 0.496 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055207162696466Z-appimage-check.log) |
| manifest | 0 | 0.411 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055207674639214Z-manifest.log) |
| project-check | 0 | 5.722 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055208104871237Z-project-check.log) |
| gui-smoke | 0 | 43.811 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055213955773947Z-gui-smoke.log) |
| final-verification | 0 | 0.510 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055350467749889Z-final-verification.log) |
| all-test-cleanup | 0 | 2.026 | [log](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/logs/20261218T055350996814054Z-all-test-cleanup.log) |

GUI evidence: [screenshot](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/evidence/gui-20261218T055213966627906Z/screen.png), [runtime](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/evidence/gui-20261218T055213966627906Z/runtime.txt), [cleanup](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/evidence/gui-20261218T055213966627906Z/cleanup.txt), [visual review](/home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/evidence/gui-20261218T055213966627906Z/visual-review.json).

Port from 1.150.0: driven by scripts/port.sh (finalize-port-1.151.0.mjs for this release's conflict picks, port-rules.mjs for recurring resolutions), exported as patches/rebased/user/zzzz-port-1.151.0.patch. Summary from evidence/port/report.md:

- Rebase of 1.150.0's patches: 10 rejected hunk(s); replay of the 1.150.0 port patch: 18.
- port-rejects.mjs: 32 applied, 10 unresolved, 0 missing-file.
- Three-way merge: 6 file(s), 7 conflict(s).
- package.json hunks left to port-rules.mjs and the lock refresh: 3.
- Pruned provider modules: 17. Rules: 2 change(s).
- finalize-port-1.151.0.mjs: ok.
- Dependencies: /home/nilllinux22/Documents/VSCodium-Build/versions/1.151.0/cache/port-deps/e4a5ad615d37a590.
- Typecheck: exit 0, 0 error(s).

The build does not install the AppImage and leaves earlier version directories, settings and extensions unchanged; scripts/verify.sh checks the installed AppImage checksum and the home-root inventory.

Checks cover compilation, full source typechecking, static telemetry defaults and product metadata, known endpoint strings, CLI architecture/version, and normal GUI startup on this Fedora host. The complete upstream test suites, a packet-capture audit, other operating systems/architectures, and server targets were not run. Npm audit findings are kept in the dependency-install logs; there is no dependency security audit.

Reproduce and check with the commands in README.md. To undo, stop this version's build/test processes and move the version directory to Trash.
