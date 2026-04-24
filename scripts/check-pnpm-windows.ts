// check-pnpm-windows.ts
import { execFileSync, execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

type RegistryValueMap = Record<string, string>;

type Detection = {
  path: string;
  exists: boolean;
  kind: 'pnpm-home' | 'npm-global' | 'corepack-shim' | 'winget' | 'unknown';
  evidence: string[];
};

type Report = {
  platform: string;
  version: string | null;
  whereResults: string[];
  detections: Detection[];
  likelyInstallMethod: string[];
  registry: {
    userEnv: RegistryValueMap | null;
    machineEnv: RegistryValueMap | null;
    pnpmHomeUser: string | null;
    pnpmHomeMachine: string | null;
    userPathContainsPNPM_HOME: boolean | null;
    machinePathContainsPNPM_HOME: boolean | null;
  };
  npm: {
    executable: string | null;
    globalBin: string | null;
    globalRoot: string | null;
  };
  corepack: {
    version: string | null;
    executable: string | null;
  };
  candidates: Record<string, string>;
  notes: string[];
};

function safeExec(command: string): string | null {
  try {
    return execSync(command, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
  } catch {
    return null;
  }
}

function safeExecFile(file: string, args: string[]): string | null {
  try {
    return execFileSync(file, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
  } catch {
    return null;
  }
}

function exists(p?: string | null): boolean {
  return !!p && fs.existsSync(p);
}

function uniq<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

function normalize(p: string): string {
  return path.normalize(p).toLowerCase();
}

function isUnder(child: string, parent: string): boolean {
  const c = normalize(child);
  const p = normalize(parent);
  return c === p || c.startsWith(p + path.sep);
}

function splitLines(s: string | null): string[] {
  if (!s) return [];
  return s
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);
}

function getWhere(cmd: string): string[] {
  return uniq(splitLines(safeExec(`where.exe ${cmd}`)).filter(exists));
}

function parseRegQueryOutput(output: string | null): RegistryValueMap | null {
  if (!output) return null;

  const result: RegistryValueMap = {};
  const lines = splitLines(output);

  for (const line of lines) {
    if (/^HKEY_/i.test(line)) continue;

    const match = line.match(/^([^\s].*?)\s+REG_\w+\s+(.*)$/);
    if (!match) continue;

    const [, name, value] = match;
    result[name.trim()] = value.trim();
  }

  return Object.keys(result).length ? result : null;
}

function queryRegistry(key: string): RegistryValueMap | null {
  return parseRegQueryOutput(safeExec(`reg query "${key}"`));
}

function expandEnvVars(value: string): string {
  return value.replace(/%([^%]+)%/g, (_, name) => process.env[name] ?? `%${name}%`);
}

function containsPathEntry(pathValue: string | null | undefined, expected: string): boolean | null {
  if (!pathValue) return null;
  const expanded = expandEnvVars(pathValue);
  const entries = expanded
    .split(';')
    .map(x => x.trim())
    .filter(Boolean)
    .map(normalize);
  return entries.includes(normalize(expected));
}

function firstWhere(cmd: string): string | null {
  return getWhere(cmd)[0] ?? null;
}

function getNpmInfo() {
  const npmExecutable = firstWhere('npm');
  const globalBin = npmExecutable ? safeExecFile(npmExecutable, ['bin', '-g']) : null;
  const globalRoot = npmExecutable ? safeExecFile(npmExecutable, ['root', '-g']) : null;

  return {
    executable: npmExecutable,
    globalBin,
    globalRoot,
  };
}

function getCorepackInfo() {
  const corepackExecutable = firstWhere('corepack');
  const version = safeExec('corepack --version');
  return {
    executable: corepackExecutable,
    version,
  };
}

function getCandidates() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  return {
    PNPM_HOME_default: path.join(localAppData, 'pnpm'),
    NPM_global_bin_default: path.join(appData, 'npm'),
    Node_install_default: path.join(programFiles, 'nodejs'),
    Node_install_x86_default: path.join(programFilesX86, 'nodejs'),
    WinGet_packages_root: path.join(localAppData, 'Microsoft', 'WinGet', 'Packages'),
  };
}

function detectKind(
  pnpmPath: string,
  report: {
    candidates: Record<string, string>;
    npm: { globalBin: string | null };
    registry: { pnpmHomeUser: string | null; pnpmHomeMachine: string | null };
  }
): Detection {
  const evidence: string[] = [];

  const pnpmHome =
    report.registry.pnpmHomeUser ||
    report.registry.pnpmHomeMachine ||
    process.env.PNPM_HOME ||
    report.candidates.PNPM_HOME_default;

  if (pnpmHome && isUnder(pnpmPath, pnpmHome)) {
    evidence.push(`Resolved path is under PNPM_HOME: ${pnpmHome}`);
    return { path: pnpmPath, exists: true, kind: 'pnpm-home', evidence };
  }

  if (report.npm.globalBin && isUnder(pnpmPath, report.npm.globalBin)) {
    evidence.push(`Resolved path is under npm global bin: ${report.npm.globalBin}`);
    return { path: pnpmPath, exists: true, kind: 'npm-global', evidence };
  }

  if (isUnder(pnpmPath, report.candidates.Node_install_default)) {
    evidence.push(
      `Resolved path is under default Node.js install dir: ${report.candidates.Node_install_default}`
    );
    evidence.push('This often indicates a Corepack shim or Node-adjacent shim');
    return { path: pnpmPath, exists: true, kind: 'corepack-shim', evidence };
  }

  if (isUnder(pnpmPath, report.candidates.Node_install_x86_default)) {
    evidence.push(
      `Resolved path is under x86 Node.js install dir: ${report.candidates.Node_install_x86_default}`
    );
    evidence.push('This often indicates a Corepack shim or Node-adjacent shim');
    return { path: pnpmPath, exists: true, kind: 'corepack-shim', evidence };
  }

  if (isUnder(pnpmPath, report.candidates.WinGet_packages_root)) {
    evidence.push(
      `Resolved path is under WinGet packages root: ${report.candidates.WinGet_packages_root}`
    );
    return { path: pnpmPath, exists: true, kind: 'winget', evidence };
  }

  evidence.push('Path does not match the common pnpm/npm/Corepack/WinGet buckets');
  return { path: pnpmPath, exists: true, kind: 'unknown', evidence };
}

function humanMethod(kind: Detection['kind']): string {
  switch (kind) {
    case 'pnpm-home':
      return 'Likely pnpm standalone/setup install';
    case 'npm-global':
      return 'Likely installed globally with npm';
    case 'corepack-shim':
      return 'Likely exposed via Corepack or a Node.js-managed shim';
    case 'winget':
      return 'Likely installed via WinGet';
    default:
      return 'Installation method unclear';
  }
}

function findWingetMatches(root: string): string[] {
  if (!exists(root)) return [];
  try {
    return fs
      .readdirSync(root)
      .filter(name => name.toLowerCase().includes('pnpm'))
      .map(name => path.join(root, name));
  } catch {
    return [];
  }
}

function checkAdjacentFiles(baseDir: string, names: string[]): string[] {
  return names.map(n => path.join(baseDir, n)).filter(exists);
}

function buildReport(): Report {
  const userEnv = queryRegistry('HKCU\\Environment');
  const machineEnv = queryRegistry(
    'HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment'
  );

  const pnpmHomeUser = userEnv?.PNPM_HOME ?? null;
  const pnpmHomeMachine = machineEnv?.PNPM_HOME ?? null;

  const candidates = getCandidates();
  const version = safeExec('pnpm --version');
  const whereResults = getWhere('pnpm');
  const npm = getNpmInfo();
  const corepack = getCorepackInfo();

  const report: Report = {
    platform: process.platform,
    version,
    whereResults,
    detections: [],
    likelyInstallMethod: [],
    registry: {
      userEnv,
      machineEnv,
      pnpmHomeUser,
      pnpmHomeMachine,
      userPathContainsPNPM_HOME: containsPathEntry(
        userEnv?.Path,
        pnpmHomeUser || candidates.PNPM_HOME_default
      ),
      machinePathContainsPNPM_HOME: containsPathEntry(
        machineEnv?.Path,
        pnpmHomeMachine || candidates.PNPM_HOME_default
      ),
    },
    npm,
    corepack,
    candidates,
    notes: [],
  };

  report.detections = whereResults.map(p => detectKind(p, report));
  report.likelyInstallMethod = uniq(report.detections.map(d => humanMethod(d.kind)));

  if (corepack.version) {
    report.notes.push(`Corepack is installed: ${corepack.version}`);
  }

  if (!whereResults.length && version) {
    report.notes.push(
      'pnpm responds to --version but `where pnpm` returned nothing; shell alias/function/shim behavior may be involved.'
    );
  }

  if (pnpmHomeUser || pnpmHomeMachine || process.env.PNPM_HOME) {
    report.notes.push('PNPM_HOME is configured, which is typical for `pnpm setup` on Windows.');
  }

  if (npm.globalBin) {
    const npmBinHits = checkAdjacentFiles(npm.globalBin, ['pnpm.cmd', 'pnpm', 'pnpm.ps1']);
    if (npmBinHits.length) {
      report.notes.push(`Found pnpm launchers in npm global bin: ${npmBinHits.join(', ')}`);
    }
  }

  const nodeShimHits = uniq([
    ...checkAdjacentFiles(candidates.Node_install_default, [
      'pnpm.cmd',
      'pnpm',
      'corepack.cmd',
      'corepack',
    ]),
    ...checkAdjacentFiles(candidates.Node_install_x86_default, [
      'pnpm.cmd',
      'pnpm',
      'corepack.cmd',
      'corepack',
    ]),
  ]);

  if (nodeShimHits.length) {
    report.notes.push(`Found Node/Corepack-adjacent shims: ${nodeShimHits.join(', ')}`);
  }

  const wingetMatches = findWingetMatches(candidates.WinGet_packages_root);
  if (wingetMatches.length) {
    report.notes.push(
      `Found possible WinGet package directories mentioning pnpm: ${wingetMatches.join(', ')}`
    );
  }

  return report;
}

function printSection(title: string) {
  console.log(`\n=== ${title} ===`);
}

function printKeyValue(key: string, value: unknown) {
  if (Array.isArray(value)) {
    console.log(`${key}:`);
    if (!value.length) {
      console.log('  - <none>');
    } else {
      for (const item of value) console.log(`  - ${item}`);
    }
    return;
  }

  if (value && typeof value === 'object') {
    console.log(`${key}:`);
    for (const [k, v] of Object.entries(value)) {
      console.log(`  - ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
    }
    return;
  }

  console.log(`${key}: ${value ?? '<null>'}`);
}

function main() {
  if (process.platform !== 'win32') {
    console.error('This script is intended for Windows only.');
    process.exit(1);
  }

  const report = buildReport();

  printSection('Summary');
  console.log(`pnpm found: ${report.whereResults.length > 0 || !!report.version ? 'yes' : 'no'}`);
  console.log(`pnpm version: ${report.version ?? '<unknown>'}`);
  console.log(
    `likely install method: ${
      report.likelyInstallMethod.length ? report.likelyInstallMethod.join(' | ') : 'unknown'
    }`
  );

  printSection('Resolved command paths');
  if (!report.whereResults.length) {
    console.log('No pnpm executable was found via `where pnpm`.');
  } else {
    for (const d of report.detections) {
      console.log(`- ${d.path}`);
      console.log(`  kind: ${d.kind}`);
      for (const ev of d.evidence) console.log(`  evidence: ${ev}`);
    }
  }

  printSection('Registry');
  printKeyValue('HKCU PNPM_HOME', report.registry.pnpmHomeUser);
  printKeyValue('HKLM PNPM_HOME', report.registry.pnpmHomeMachine);
  printKeyValue('HKCU Path contains PNPM_HOME', report.registry.userPathContainsPNPM_HOME);
  printKeyValue('HKLM Path contains PNPM_HOME', report.registry.machinePathContainsPNPM_HOME);

  printSection('npm');
  printKeyValue('npm executable', report.npm.executable);
  printKeyValue('npm global bin', report.npm.globalBin);
  printKeyValue('npm global root', report.npm.globalRoot);

  printSection('Corepack');
  printKeyValue('corepack executable', report.corepack.executable);
  printKeyValue('corepack version', report.corepack.version);

  printSection('Common candidate locations');
  printKeyValue('candidates', report.candidates);

  printSection('Notes');
  if (!report.notes.length) {
    console.log('- <none>');
  } else {
    for (const note of report.notes) {
      console.log(`- ${note}`);
    }
  }

  printSection('Raw JSON');
  console.log(JSON.stringify(report, null, 2));
}

main();
