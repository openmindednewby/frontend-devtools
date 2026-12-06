import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DRY_SKIP_ENV, findDryScript, runDryStep } from './dryStep';

const scratchDirs: string[] = [];

function scratch(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  scratchDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function estateWithScript(exitCode: number): { root: string; app: string } {
  const root = scratch('dry-step-');
  const scripts = join(root, 'personalServerNotes', 'scripts');
  const app = join(root, 'apps', 'demo');
  mkdirSync(scripts, { recursive: true });
  mkdirSync(app, { recursive: true });
  writeFileSync(join(scripts, 'check-duplication.mjs'), `process.exit(${exitCode});\n`);
  return { root, app };
}

describe('runDryStep', () => {
  it('finds the estate script above the app', () => {
    const { root, app } = estateWithScript(0);
    expect(findDryScript(app)).toBe(join(root, 'personalServerNotes', 'scripts', 'check-duplication.mjs'));
  });

  it('fails when the duplicate check finds a new copy', () => {
    const { root, app } = estateWithScript(1);
    expect(runDryStep(app, {})).toBe(false);
  });

  it('passes when the duplicate check passes', () => {
    const { root, app } = estateWithScript(0);
    expect(runDryStep(app, {})).toBe(true);
  });

  it('passes without running when switched off', () => {
    const { root, app } = estateWithScript(1);
    expect(runDryStep(app, { [DRY_SKIP_ENV]: '1' })).toBe(true);
  });

  it('warns and passes when the duplicate check could not run', () => {
    const { root, app } = estateWithScript(2);
    expect(runDryStep(app, {})).toBe(true);
  });

  it('warns and passes when the duplicate check times out', () => {
    const { root, app } = estateWithScript(1);
    writeFileSync(join(root, 'personalServerNotes', 'scripts', 'check-duplication.mjs'), 'setTimeout(() => process.exit(1), 20000);\n');
    expect(runDryStep(app, {}, 300)).toBe(true);
  });

  it('logs the switch-off to the estate skip log', () => {
    const { root, app } = estateWithScript(1);
    mkdirSync(join(root, '.claude', 'hooks'), { recursive: true });
    runDryStep(app, { [DRY_SKIP_ENV]: '1' });
    expect(readFileSync(join(root, '.claude', 'hooks', '.dry-skip.log'), 'utf8')).toContain(`${app}\t${DRY_SKIP_ENV}=1`);
  });

  it('passes outside the estate checkout', () => {
    const lone = scratch('dry-lone-');
    expect(findDryScript(lone)).toBeUndefined();
    expect(runDryStep(lone, {})).toBe(true);
  });
});
