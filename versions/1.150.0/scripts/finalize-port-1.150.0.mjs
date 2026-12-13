// Version-specific resolutions for porting the VSCodium ca7f7b4 lineage (local 1.149.00001) to VS Code 1.150.0.
// "ours" is the 1.149.0 port; port-rules.mjs runs afterwards for the recurring parts (agent SDKs, forks,
// pnpm allowBuilds incl. the native-keymap fork, removed workspace packages, copilot SKU telemetry).
import fs from 'node:fs';
import path from 'node:path';
import { dropLines, edit, replace, replaceAll, resolve, root } from './port-lib.mjs';

// 1.150 adds a color variant of the modern icon theme; keep VSCodium's naming.
resolve('extensions/theme-modern-icons/package.nls.json', [
  (_, theirs) => replaceAll(replace(theirs, 'for Visual Studio Code', 'for VSCodium'), '"VS Code ', '"VSCodium ', 3),
]);

// Copilot platform packages, shims and the MicrosoftAuthClientCore.dll signing exception stay out (VSCodium removes
// the bundled Copilot runtime); only the ripgrep filter is still used.
resolve('build/gulpfile.reh.ts', ['ours', 'ours']);
// VSCodium's arch patches rebuild BUILD_TARGETS without opts; packageTask ignores its _opts anyway.
resolve('build/gulpfile.vscode.ts', ['ours', 'ours', 'ours']);

// native-keymap 3.5.0 allowBuilds entry: fork-allow-builds moves upstream's line to the @vscodium fork.
resolve('pnpm-workspace.yaml', ['theirs']);

// Phone-layout notification rows: 1.150 raised the touch target to a fixed 56 px. Keep it, while the custom-font
// patch keeps scaling the compact and default rows with the font size.
resolve('src/vs/sessions/browser/workbench.ts', ['theirs']);
edit('src/vs/sessions/browser/workbench.ts', s => replace(s,
  'isPhoneLayout.read(reader) ? FONT.sidebarSize44 : FONT.sidebarSize34',
  'isPhoneLayout.read(reader) ? PHONE_NOTIFICATION_ROW_HEIGHT : FONT.sidebarSize34'));
// 1.150's phone notification test imports, minus DEFAULT_NOTIFICATION_ROW_HEIGHT (the custom-font test uses
// FONT.sidebarSize42 instead), plus the FONT import.
resolve('src/vs/sessions/test/browser/workbench.test.ts', [
  (ours, theirs) => replace(theirs, 'import { DEFAULT_NOTIFICATION_ROW_HEIGHT, onDidChangeNotificationRowHeight',
    'import { onDidChangeNotificationRowHeight') + ours.split('\n').filter(l => l.includes("base/common/font.js")).join('\n') + '\n',
]);

// Custom-font import plus 1.150's structural-diff imports.
resolve('src/vs/workbench/contrib/scm/browser/scmHistoryViewPane.ts', [(ours, theirs) => ours + theirs]);

// Agent host server: the Claude/Codex SDK env vars stay out (VSCodium removes those agents); 1.150's restart exit
// code and the WebSocket server are used.
resolve('src/vs/platform/agentHost/node/agentHostServerMain.ts', [
  // The WebSocket server import is already outside the conflict.
  (_, theirs) => theirs.split('\n').filter(l => !l.includes("from '../common/agentService.js'") && !l.includes('webSocketTransport.js')).join('\n'),
]);

// PR title/description and branch-name generation through the Copilot utility model stay removed (VSCodium).
resolve('src/vs/platform/agentHost/node/agentHostPullRequestOperationHandler.ts', ['ours', 'ours']);
resolve('src/vs/platform/agentHost/node/shared/agentBranchNameGenerator.ts', ['ours', 'ours', 'ours']);
resolve('src/vs/platform/agentHost/node/agentHostSessionTitleController.ts', ['ours']);
// The utility model service stays a stub.
resolve('src/vs/platform/agentHost/node/agentHostUtilityModelService.ts', ['ours', 'ours', 'ours', 'ours']);

// Agent-host telemetry: 1.150 moved toTelemetryToolId (now with source kinds) and the MCP proxy redaction into
// agentHostToolTelemetryId.ts, which replaces the local copy the 1.149 port defined. The restricted-event helper
// _sendRestrictedChatEvent is kept because the toolCallDetails path (merged cleanly) uses it; the Copilot SKU
// context stays empty, and the restricted per-message, router and skill events and turnHung stay empty, as before.
resolve('src/vs/platform/agentHost/node/agentHostTelemetryReporter.ts', [
  ours => ours.split('\n').filter(l => l.includes('agentHostProviderTiming.js')).join('\n') + '\n' +
    "import { redactMcpRoutingProxyToolName, toTelemetryToolId } from './agentHostToolTelemetryId.js';\n",
  (ours, theirs) => theirs.slice(0, theirs.indexOf('\tprivate _copilotTelemetryContext(')) + ours,
  'ours',
  'ours',
  'ours',
  'ours',
  'ours',
  'ours',
]);

// 1.150's free helpers after the utility model class serve only the removed routes.
edit('src/vs/platform/agentHost/node/agentHostUtilityModelService.ts', s => {
  const start = s.indexOf('\nfunction isModelSourceSelection(');
  if (start < 0) throw new Error('isModelSourceSelection not found');
  const tail = s.slice(start);
  const end = tail.indexOf('\n}\n', tail.indexOf('\nfunction toBridgeModel(')) + 3;
  if (end < 3) throw new Error('toBridgeModel not found');
  return s.slice(0, start) + tail.slice(end);
});

// New in 1.150: the Copilot utility model service, built on the Copilot API service VSCodium deletes. Nothing uses
// it once branch-name and PR-text generation are gone.
fs.rmSync(path.join(root, 'src/vs/platform/agentHost/node/shared/copilotUtilityModelService.ts'));
edit('src/vs/platform/agentHost/node/agentHostServices.ts', s => dropLines(s,
  "from './shared/copilotUtilityModelService.js';",
  'readonly copilotUtilityModelService?: ICopilotUtilityModelService;',
  'services.set(ICopilotUtilityModelService,'));

// New in 1.150: telemetry-safe tool ids, read from the Claude, Codex and Copilot providers that VSCodium deletes.
// Keep the host's own server tools and VS Code's client tools; any other name is hashed, as upstream does for
// names it does not define. The MCP routing proxy prefix is upstream's value (copilotMcpToolRoutingCache.ts).
edit('src/vs/platform/agentHost/node/agentHostToolTelemetryId.ts', s => {
  s = dropLines(s, "from './claude/claudeServerToolMcpServer.js';", "from './claude/claudeToolDisplay.js';",
    "from './codex/codexToolNames.js';", "from './copilot/copilotBuiltinToolAllowlist.js';",
    "from './copilot/copilotComputerUseActivationTool.js';", "from './copilot/copilotExtensionTools.js';",
    "from './copilot/copilotMcpToolRoutingCache.js';", "from './copilot/copilotModelRouterTools.js';");
  s = replace(s, "import { SERVER_TOOL_NAMES } from './shared/serverToolGroups.js';\n",
    "import { SERVER_TOOL_NAMES } from './shared/serverToolGroups.js';\n\nconst MCP_ROUTING_PROXY_NAME_PREFIX = 'mcp_route_';\n");
  return replace(s, `const telemetrySafeToolNames: ReadonlySet<string> = new Set([
\t...COPILOT_ENABLED_BUILTIN_TOOL_NAMES,
\tPROGRAMMATIC_TOOL_CALLING_TOOL_NAME,
\tCopilotExtensionsReloadToolName,
\tCopilotExtensionsManageToolName,
\tCOMPUTER_USE_ACTIVATION_TOOL_NAME,
\tCheckModelRouterToolName,
\t...CLAUDE_BUILTIN_TOOL_NAMES,
\t...CODEX_TOOL_NAMES,
\t...SERVER_TOOL_NAMES,
\t...serverToolAllowList(SERVER_TOOL_NAMES),
]);`, `const telemetrySafeToolNames: ReadonlySet<string> = new Set([
\t...SERVER_TOOL_NAMES,
]);`);
});

// native-keymap 3.5.0 added getKeyboardLayouts (all layouts, for Wayland); VSCodium's @vscodium/native-keymap fork
// (20-keymap-use-custom-lib) does not have it. Use it only when present, else read the current layout as 1.149 did.
edit('src/vs/platform/keyboardLayout/electron-main/keyboardLayoutMainService.ts', s => replace(s,
  '\t\tconst keyboardLayouts = this._readAllLayouts ? nativeKeymapMod.getKeyboardLayouts() : [];\n',
  '\t\tconst getKeyboardLayouts = (nativeKeymapMod as unknown as { getKeyboardLayouts?: () => { info: nativeKeymap.IKeyboardLayoutInfo; mapping: nativeKeymap.IKeyboardMapping }[] }).getKeyboardLayouts;\n' +
  '\t\tconst keyboardLayouts = this._readAllLayouts && getKeyboardLayouts ? getKeyboardLayouts.call(nativeKeymapMod) : [];\n'));
