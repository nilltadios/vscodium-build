// Resolutions that recur on every port, applied after finalize-port-<version>.mjs. Each rule is idempotent:
// it changes nothing when the tree already conforms, so the per-version finalize only has to pick conflict
// sides and handle what is new in that release. Exit 1 if a rule cannot run (e.g. unparsable package.json).
import fs from 'node:fs';
import path from 'node:path';
import { project, root, update } from './port-lib.mjs';

let changed = 0;
const rule = (name, file, fn) => { if (update(name, file, fn)) changed++; };

// 53-ext-copilot-remove-it: bundled agent SDKs are dropped by name (their versions change every release,
// so the patch's version-pinned hunks are rejected). Seen in 1.141.0, 1.141.2, 1.142.0.
const sdk = /^(@github\/copilot|@anthropic-ai\/|@openai\/codex)/;
for (const file of ['package.json', 'remote/package.json']) {
  rule('remove-agent-sdks', file, s => {
    const pkg = JSON.parse(s);
    let dirty = 'copilotRuntimeVersion' in pkg;
    for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const name of Object.keys(pkg[group] ?? {})) {
        if (sdk.test(name)) { delete pkg[group][name]; dirty = true; }
      }
    }
    delete pkg.copilotRuntimeVersion;
    return dirty ? JSON.stringify(pkg, null, 2) + '\n' : s;
  });
}

// 21-policy-use-custom-lib: keep VSCodium's policy-watcher fork when upstream bumps @vscode/policy-watcher
// (1.142.0). The fork version comes from VSCodium's own patch: the rebased copy in patches/rebased loses that
// line exactly when the package.json hunk is rejected, which is when this rule is needed.
const policyPatch = path.join(project, 'sources/vscodium/patches/21-policy-use-custom-lib.patch');
const policyFork = fs.existsSync(policyPatch)
  ? /^\+\s*"@vscodium\/policy-watcher": "([^"]+)"/m.exec(fs.readFileSync(policyPatch, 'utf8'))?.[1] : undefined;
if (!policyFork) {
  console.error(`policy-watcher-fork: no "@vscodium/policy-watcher" version in ${policyPatch}; update this rule.`);
  process.exitCode = 1;
} else {
  rule('policy-watcher-fork', 'package.json', s => s
    .replace(/^(\s*)"@vscode\/policy-watcher": "[^"]*"(,?)$/m, `$1"@vscodium/policy-watcher": "${policyFork}"$2`)
    .replace(/^(\s*)"@vscode\/policy-watcher@[^"]*": true(,?)$/m, `$1"@vscodium/policy-watcher@${policyFork}": true$2`));
  // The fork's watcher factory takes the vendor name first; new upstream tests use the 3-argument shape
  // (1.141.2: two tests, 1.142.0: one).
  rule('policy-watcher-vendor-arg', 'src/vs/platform/policy/test/node/nativeManagedSettingsService.test.ts', s =>
    s.replaceAll(', undefined, (_name, policies, callback) => {', ', undefined, (_vendorName, _name, policies, callback) => {')
      // 1.143.1: typed factory locals, (_productName, policies, callback) => ...
      .replace(/: NativePolicyWatcherFactory = \((?!_vendorName)(\w+), (\w+), (\w+)\) =>/g, ': NativePolicyWatcherFactory = (_vendorName, $1, $2, $3) =>'));
}

// 20-keymap-use-custom-lib: keep VSCodium's native-keymap fork when upstream bumps native-keymap (1.149.0:
// ^3.3.5 -> ^3.4.0 rejects the package.json hunk). Version from VSCodium's own patch, as for policy-watcher; the
// allowBuilds entry then follows through fork-allow-builds below.
const keymapPatch = path.join(project, 'sources/vscodium/patches/20-keymap-use-custom-lib.patch');
const keymapFork = fs.existsSync(keymapPatch)
  ? /^\+\s*"@vscodium\/native-keymap": "([^"]+)"/m.exec(fs.readFileSync(keymapPatch, 'utf8'))?.[1] : undefined;
if (!keymapFork) {
  console.error(`native-keymap-fork: no "@vscodium/native-keymap" version in ${keymapPatch}; update this rule.`);
  process.exitCode = 1;
} else {
  rule('native-keymap-fork', 'package.json', s =>
    s.replace(/^(\s*)"native-keymap": "[^"]*"(,?)$/m, `$1"@vscodium/native-keymap": "${keymapFork}"$2`));
}

// 00-vsce-use-custom-lib: keep VSCodium's vsce fork when upstream bumps @vscode/vsce in build/package.json
// (1.147.0 bumped 3.6.1 -> 4.1.1, rejecting the hunk).
const vscePatch = path.join(project, 'sources/vscodium/patches/00-vsce-use-custom-lib.patch');
const vsceFork = fs.existsSync(vscePatch)
  ? /^\+\s*"@vscodium\/vsce": "([^"]+)"/m.exec(fs.readFileSync(vscePatch, 'utf8'))?.[1] : undefined;
if (!vsceFork) {
  console.error(`vsce-fork: no "@vscodium/vsce" version in ${vscePatch}; update this rule.`);
  process.exitCode = 1;
} else {
  rule('vsce-fork', 'build/package.json', s =>
    s.replace(/^(\s*)"@vscode\/vsce": "[^"]*"(,?)$/m, `$1"@vscodium/vsce": "${vsceFork}"$2`));
  // The fork still depends on keytar, whose install script pnpm's strictDepBuilds refuses unless allowBuilds lists
  // it. 1.149.0 dropped `keytar@7.9.0: true` from build/pnpm-workspace.yaml along with upstream's keytar-free vsce.
  // Rules run before the lock refresh, so upstream's lock has no keytar: take the version from the previous
  // finished tree's lock (the fork is unchanged since; update.sh needs that tree anyway).
  const port = JSON.parse(fs.readFileSync(path.join(project, 'port.json'), 'utf8'));
  const prevPath = path.join(path.resolve(project, port.from_dir ?? `../${port.from}`), 'work/latest-path.txt');
  const prevLock = fs.existsSync(prevPath) ? path.join(fs.readFileSync(prevPath, 'utf8').trim(), 'vscode/build/pnpm-lock.yaml') : '';
  const keytar = [path.join(root, 'build/pnpm-lock.yaml'), prevLock].filter(f => f && fs.existsSync(f))
    .map(f => /^ {2}keytar@([^:(\s]+):$/m.exec(fs.readFileSync(f, 'utf8'))?.[1]).find(Boolean);
  if (!keytar) {
    console.error('vsce-fork-keytar-build: no keytar in build/pnpm-lock.yaml here or in the previous tree; if the fork still needs it, the build fails with ERR_PNPM_IGNORED_BUILDS.');
  } else {
    rule('vsce-fork-keytar-build', 'build/pnpm-workspace.yaml', s =>
      /^\s+'?keytar@/m.test(s) ? s : s.replace(/^allowBuilds:\n/m, `allowBuilds:\n  keytar@${keytar}: true\n`));
  }
}

// 52/53-ext-copilot-remove-it delete src/vs/platform/agentHost/node/copilot/; esbuild entry points that upstream
// adds there (1.149.0: extensionHost/agentHostExtensionBootstrap and agentHostExtensionApi) break the bundle with
// "Could not resolve". Drop only entries under that directory whose module is gone.
rule('copilot-entry-points', 'build/next/index.ts', s => s.split('\n').filter(l => {
  const m = /^\s*'(vs\/platform\/agentHost\/node\/copilot\/[^']+)',$/.exec(l);
  return !m || fs.existsSync(path.join(root, 'src', `${m[1]}.ts`));
}).join('\n'));

// 22-osproxy-use-custom-lib: macOS universal-app globs name the forked proxy resolver (1.141.2, 1.142.0).
rule('os-proxy-resolver-fork', 'build/darwin/create-universal-app.ts', s =>
  s.replaceAll('@vscode/os-proxy-resolver-darwin-', '@vscodium/os-proxy-resolver-darwin-'));

// VS Code 1.146 (pnpm): install-script approvals moved to pnpm-workspace.yaml `allowBuilds`, keyed by exact
// name@version, and strictDepBuilds fails the install for an unlisted package. VSCodium's patches swap deps
// to @vscodium/* forks in package.json only, so move the upstream entry to the fork VSCodium pins.
for (const dir of ['', 'build', 'remote', 'extensions']) {
  const pkgFile = path.join(root, dir, 'package.json');
  if (!fs.existsSync(path.join(root, dir, 'pnpm-workspace.yaml')) || !fs.existsSync(pkgFile)) continue;
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  const forks = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies })
    .filter(([name]) => name.startsWith('@vscodium/'))
    .map(([name, spec]) => [name.slice('@vscodium/'.length), name, spec.replace(/^[\^~]/, '')]);
  rule('fork-allow-builds', path.join(dir, 'pnpm-workspace.yaml'), s => {
    for (const [base, fork, version] of forks) {
      s = s.replace(new RegExp(`^(\\s+)'?(?:@vscode/)?${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}@[^:']+'?: (true|false)$`, 'm'),
        `$1'${fork}@${version}': $2`);
    }
    return s;
  });
}

// Agent-host OTel service: removed with the Copilot SDK (its module imports @github/copilot-sdk), so a finalize can
// pick upstream's side and this strips what refers to it (hand-written in 1.142.0 and 1.143.1). Anything it does
// not cover still fails the typecheck. Lines are dropped only when they mention the service itself.
if (!fs.existsSync(path.join(root, 'src/vs/platform/agentHost/common/otel/agentHostOTelService.ts'))) {
  const dropOtelLines = s => s.split('\n').filter(l => !/import .*agentHostOTelService\.js'|@IAgentHostOTelService |^\s*NullAgentHostOTelService,$/.test(l)).join('\n');
  // Remove `this._otelService?.emitTurnTiming({ ... });` statements by brace matching.
  const dropCalls = (s, start) => {
    for (let a; (a = s.indexOf(start)) >= 0;) {
      let i = a + start.length - 1, depth = 0;
      for (; i < s.length; i++) { if (s[i] === '{' || s[i] === '(') depth++; else if (s[i] === '}' || s[i] === ')') { depth--; if (depth === 0 && s.startsWith(');', i)) break; } }
      if (i >= s.length) throw new Error(`unbalanced ${start}`);
      const lineStart = s.lastIndexOf('\n', a) + 1;
      s = s.slice(0, lineStart) + s.slice(s.indexOf('\n', i) + 1);
    }
    return s;
  };
  // Imports from the OTel helper modules are dropped only when nothing else in the file uses their names.
  const dropUnusedImports = (s, ...modules) => s.split('\n').filter(l => {
    const m = /^import \{([^}]*)\} from '[^']*\/(?:[^/']+)\.js';$/.exec(l);
    if (!m || !modules.some(mod => l.includes(`/${mod}.js'`))) return true;
    const names = m[1].split(',').map(n => n.trim().replace(/^type /, '').split(' as ').pop()).filter(Boolean);
    return names.some(n => s.split(n).length - 1 > 1);
  }).join('\n');
  rule('agent-host-otel', 'src/vs/platform/agentHost/node/protocolServerHandler.ts', s =>
    dropUnusedImports(dropOtelLines(s).replaceAll('this._otelService?.diagnosticsEnabled', 'false'), 'agentHostTiming', 'chatUserInteraction'));
  rule('agent-host-otel', 'src/vs/platform/agentHost/node/agentService.ts', dropOtelLines);
  rule('agent-host-otel', 'src/vs/platform/agentHost/node/agentHostTelemetryReporter.ts', s =>
    dropCalls(dropOtelLines(s), 'this._otelService?.emitTurnTiming(').replace(/this\._otelService\??\.enabled/g, 'false'));
  // Tests: drop the tests that exercise the OTel bridge, then the service argument everywhere else.
  rule('agent-host-otel', 'src/vs/platform/agentHost/test/node/protocolServerHandler.test.ts', s => {
    let lines = s.split('\n');
    for (let hit; (hit = lines.findIndex(l => l.includes('...NullAgentHostOTelService'))) >= 0;) {
      let a = hit; while (a >= 0 && !/^\t+test\(/.test(lines[a])) a--;
      if (a < 0) throw new Error('OTel test without an enclosing test(');
      const end = lines.indexOf(lines[a].match(/^\t+/)[0] + '});', a);
      lines.splice(a, end - a + 1 + (lines[end + 1] === '' ? 1 : 0));
    }
    s = dropOtelLines(lines.join('\n')).replaceAll(' NullAgentHostOTelService,', '');
    return s.split('\n').filter(l => !/^import \{ type IAgentHostFirstResponseDiagnostic \} from/.test(l)).join('\n');
  });
}

// VS Code 1.147+: extensions/* (including extensions/copilot and extensions/copilot/chat-lib) are members of
// the root pnpm workspace. Drop workspace members VSCodium removed (e.g. 52-ext-copilot-remove-it.json) from
// pnpm-workspace.yaml and build/npm/dirs.ts so lockfile refresh and frozen installs do not look for deleted dirs.
rule('prune-workspace-packages', 'pnpm-workspace.yaml', s =>
  s.replace(/^(packages:\n)((?:  - .+\n)+)/m, (_, head, body) =>
    head + body.split('\n').filter(l => {
      const m = /^  - (.+)$/.exec(l);
      return !m || fs.existsSync(path.join(root, m[1]));
    }).join('\n')));
rule('prune-workspace-dirs', 'build/npm/dirs.ts', s =>
  s.replace(/^(export const (?:workspaceMembers|layoutRoots) = \[\n)([\s\S]*?)^(\];)/gm, (_, head, body, tail) =>
    head + body.split('\n').filter(l => {
      const m = /^\t'([^']+)',$/.exec(l);
      return !m || fs.existsSync(path.join(root, m[1]));
    }).join('\n') + tail));

// Copilot SKU telemetry helper is removed with agentHost/node/copilot/ (52-ext-copilot-remove-it.json);
// new telemetry events added upstream keep spreading it (1.145.2, 1.146.0, 1.147.0).
if (!fs.existsSync(path.join(root, 'src/vs/platform/agentHost/node/copilot/copilotSkuTelemetry.ts'))) {
  rule('copilot-sku-telemetry', 'src/vs/platform/agentHost/node/agentHostTelemetryReporter.ts', s =>
    s.replace(/^\t*\.\.\.toCopilotTelemetryData\([^)]*\),\n/gm, '')
      // 1.148: `toCopilotTelemetryData(ctx) ?? fallback` keeps the fallback.
      .replace(/toCopilotTelemetryData\([^)]*\) \?\? /g, ''));
}

// Session comparison metadata is only read by the removed provider agents, so taking upstream's agentService.ts
// import list leaves it unused (1.143.1, 1.144.0). Dropped only while the import is its sole mention.
rule('unused-session-comparison-import', 'src/vs/platform/agentHost/node/agentService.ts', s =>
  s.split('readSessionComparisonMetadata').length === 2 ? s.replace(' readSessionComparisonMetadata,', '') : s);

console.log(`Rules changed ${changed} file(s).`);
