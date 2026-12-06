import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DRY_SKIP_ENV, findDryScript, runDryStep } from './dryStep';

function estateWithScript(exitCode: number): { root: string; app: string } {
  const root = mkdtempSync(join(tmpdir(), 'dry-step-'));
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
    rmSync(root, { recursive: true, force: true });
  });

  it('fails when the duplicate check finds a new copy', () => {
    const { root, app } = estateWithScript(1);
    expect(runDryStep(app, {})).toBe(false);
    rmSync(root, { recursive: true, force: true });
  });

  it('passes when the duplicate check passes', () => {
    const { root, app } = estateWithScript(0);
    expect(runDryStep(app, {})).toBe(true);
    rmSync(root, { recursive: true, force: true });
  });

  it('passes without running when switched off', () => {
    const { root, app } = estateWithScript(1);
    expect(runDryStep(app, { [DRY_SKIP_ENV]: '1' })).toBe(true);
    rmSync(root, { recursive: true, force: true });
  });

  it('passes outside the estate checkout', () => {
    const lone = mkdtempSync(join(tmpdir(), 'dry-lone-'));
    expect(findDryScript(lone)).toBeUndefined();
    expect(runDryStep(lone, {})).toBe(true);
    rmSync(lone, { recursive: true, force: true });
  });
});
