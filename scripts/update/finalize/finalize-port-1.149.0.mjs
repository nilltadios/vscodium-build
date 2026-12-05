// Version-specific resolutions for porting the VSCodium ca7f7b4 lineage (local 1.148.00001) to VS Code 1.149.0.
// "ours" is the 1.148.0 port; port-rules.mjs runs afterwards for the recurring parts (agent SDKs, forks,
// pnpm allowBuilds incl. the native-keymap fork, removed workspace packages, copilot SKU telemetry).
import fs from 'node:fs';
import path from 'node:path';
import { edit, replace, replaceAll, resolve, root } from './port-lib.mjs';

const both = (ours, theirs) => ours + theirs;

// 1.149 counts crashes in the last hour instead of restarts; keep VSCodium as the place to file issues.
resolve('extensions/typescript-language-features/src/typescriptServiceClient.ts', ['theirs']);
edit('extensions/typescript-language-features/src/typescriptServiceClient.ts', s =>
  replaceAll(s, 'filing an issue against VS Code.', 'filing an issue against VSCodium.'));

// 1.149 removed mapClaudeModels/mapClaudeTools (ours only renamed VS Code in a comment).
resolve('src/vs/workbench/contrib/chat/common/promptSyntax/languageProviders/promptValidator.ts', ['theirs']);

// 1.149's filled split-button rules, then the custom-font block, which stays last so it overrides.
resolve('src/vs/base/browser/ui/actionbar/actionbar.css', [(ours, theirs) => theirs + ours]);

// Custom-font patch sets --monaco-font instead of font-family; keep 1.149's SimSun digit-full-stop face.
resolve('src/vs/workbench/browser/media/style.css', [
  (_, theirs) => replaceAll(theirs, '{ font-family: ', '{ --monaco-font: ', 10),
]);

// Custom-font imports plus 1.149's split-button width helpers.
resolve('src/vs/workbench/browser/parts/auxiliarybar/auxiliaryBarPart.ts', [both]);

// Node 24.22.3 checksums; keep VSCodium's riscv64 build line.
resolve('build/checksums/nodejs.txt', [
  (ours, theirs) => {
    const riscv = ours.split('\n').find(l => l.includes('linux-riscv64'));
    return replace(theirs, '172e320db179ce416fc012b96b9917dacfb442beb081de57c4deaed7b5a24644  win-arm64/node.exe\n',
      `${riscv}\n172e320db179ce416fc012b96b9917dacfb442beb081de57c4deaed7b5a24644  win-arm64/node.exe\n`);
  },
]);

// native-keymap allowBuilds entry: fork-allow-builds moves upstream's line to the @vscodium fork.
resolve('pnpm-workspace.yaml', ['theirs']);

// VSCodium's extensions workbench service exposes configurationService to its subclass.
resolve('src/vs/workbench/contrib/extensions/browser/extensionsWorkbenchService.ts', ['ours']);

// 1.149 dropped ModelSelection from this import.
resolve('src/vs/platform/agentHost/node/agentService.ts', ['theirs']);

// Update services: VSCodium's latest.json check keeps buildUpdateFeedUrl(quality, options); 1.149's commit-based
// getUpdateFeedUrl does not apply. 1.149's error event fields stay in the classification.
resolve('src/vs/platform/update/electron-main/abstractUpdateService.ts', [
  (_, theirs) => replace(theirs, 'how often VS Code updates', 'how often VSCodium updates'),
  'ours',
  'ours',
]);
resolve('src/vs/platform/update/electron-main/updateService.win32.ts', ['ours', 'ours']);
resolve('src/vs/platform/update/electron-main/updateService.darwin.ts', ['ours', 'ours', 'ours', 'ours']);
// The metered branch reuses the feed URL computed above, as in the 1.148 port.
edit('src/vs/platform/update/electron-main/updateService.darwin.ts', s => replace(s,
  '\t\t\tconst url = this.getUpdateFeedUrl(this.quality, pendingCommit ?? this.productService.commit!, { background, internalOrg });\n' +
  '\t\t\tif (!url) {\n\t\t\t\tthis.setState(State.Idle(UpdateType.Archive));\n\t\t\t\treturn;\n\t\t\t}\n', ''));

// Agent-host telemetry stays stubbed (VSCodium): keep ours' import and the empty turnHung. 1.149's tool-id
// redaction is used by methods outside the conflicts; its prefix constant lives in node/copilot/, which VSCodium
// deletes, so define it here with upstream's value.
resolve('src/vs/platform/agentHost/node/agentHostTelemetryReporter.ts', [
  ours => ours + "\nconst MCP_ROUTING_PROXY_NAME_PREFIX = 'mcp_route_';\n\n" +
    'function toTelemetryToolId(toolId: string): string {\n' +
    '\treturn toolId.startsWith(MCP_ROUTING_PROXY_NAME_PREFIX) ? `${MCP_ROUTING_PROXY_NAME_PREFIX}redacted` : toolId;\n}\n',
  'ours',
]);

// New 1.149 test of the startup page with the onboarding service, which VSCodium removes (81-ui-disable-onboarding
// deletes contrib/welcomeOnboarding and its use in startupPage.ts). Tests are not shipped.
fs.rmSync(path.join(root, 'src/vs/workbench/contrib/welcomeGettingStarted/test/browser/startupPage.test.ts'));

// PR title/description generation is removed (VSCodium), so 1.149's branch-change computation, which only feeds
// it, goes too; 1.149 renamed effectiveBaseBranch to recordedBaseBranch and added defaultHeadOwner.
resolve('src/vs/platform/agentHost/node/agentHostPullRequestOperationHandler.ts', [
  'ours',
  'ours',
  (_, theirs) => replace(replace(theirs, 'sessionUri, sourceUri, ownerUri', 'sessionUri, ownerUri'), ', baseBranchName, diffBaseBranch, authToken', ', baseBranchName, authToken'),
  'ours',
  'ours',
]);
