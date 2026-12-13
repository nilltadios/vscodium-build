# VSCodium 1.150.0 build result

All recorded checks passed. Unofficial Linux x64 AppImage from VS Code 1.150.0 and VSCodium ca7f7b4, local version `1.150.00001`. The GUI screenshot was reviewed and recorded.

Artifact: [VSCodium-local-1.150.00001-x86_64.AppImage](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/dist/VSCodium-local-1.150.00001-x86_64.AppImage)

SHA-256: `125f08aa9970c57a06bbf86881f7b544fbcad1d1b506e963bc550bb1f02f1170`

Source commit: `c1c08d4bc39acf595a956a93846b9cd257d466af`. Provenance: [manifest](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/dist/VSCodium-local-1.150.00001-x86_64.AppImage.manifest.json).

| Check | Exit | Seconds | Evidence |
| --- | ---: | ---: | --- |
| editor-build | 0 | 292.356 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T205859044569414Z-editor-build.log) |
| telemetry-defaults | 0 | 0.270 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210351450468793Z-telemetry-defaults.log) |
| typecheck | 0 | 11.219 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210351745571331Z-typecheck.log) |
| electron-version-test | 0 | 0.528 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210402991152935Z-electron-version-test.log) |
| artifact-check | 0 | 0.520 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210403530508278Z-artifact-check.log) |
| appimage-package | 0 | 23.570 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210404062711999Z-appimage-package.log) |
| appimage-check | 0 | 0.496 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210427646574808Z-appimage-check.log) |
| manifest | 0 | 0.297 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210428153925981Z-manifest.log) |
| project-check | 0 | 2.792 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210428461901672Z-project-check.log) |
| gui-smoke | 0 | 41.037 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210431301837519Z-gui-smoke.log) |
| final-verification | 0 | 0.290 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210531165335864Z-final-verification.log) |
| all-test-cleanup | 0 | 1.385 | [log](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/logs/20261213T210531466469702Z-all-test-cleanup.log) |

GUI evidence: [screenshot](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/evidence/gui-20261213T210431308694156Z/screen.png), [runtime](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/evidence/gui-20261213T210431308694156Z/runtime.txt), [cleanup](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/evidence/gui-20261213T210431308694156Z/cleanup.txt), [visual review](/run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/evidence/gui-20261213T210431308694156Z/visual-review.json).

Port from 1.149.0: driven by scripts/port.sh (finalize-port-1.150.0.mjs for this release's conflict picks, port-rules.mjs for recurring resolutions), exported as patches/rebased/user/zzzz-port-1.150.0.patch. Summary from evidence/port/report.md:

- Rebase of 1.149.0's patches: 15 rejected hunk(s); replay of the 1.149.0 port patch: 40.
- port-rejects.mjs: 46 applied, 40 unresolved, 0 missing-file.
- Three-way merge: 13 file(s), 29 conflict(s).
- package.json hunks left to port-rules.mjs and the lock refresh: 3.
- Pruned provider modules: 7. Rules: 4 change(s).
- finalize-port-1.150.0.mjs: ok.
- Dependencies: /run/media/realcachy/fedora/home/nilllinux22/Documents/VSCodium-Build/versions/1.150.0/cache/port-deps/922aeea6bfe1e73e.
- Typecheck: exit 0, 0 error(s).

The build does not install the AppImage and leaves earlier version directories, settings and extensions unchanged; scripts/verify.sh checks the installed AppImage checksum and the home-root inventory.

Checks cover compilation, full source typechecking, static telemetry defaults and product metadata, known endpoint strings, CLI architecture/version, and normal GUI startup on this Fedora host. The complete upstream test suites, a packet-capture audit, other operating systems/architectures, and server targets were not run. Npm audit findings are kept in the dependency-install logs; there is no dependency security audit.

Reproduce and check with the commands in README.md. To undo, stop this version's build/test processes and move the version directory to Trash.
