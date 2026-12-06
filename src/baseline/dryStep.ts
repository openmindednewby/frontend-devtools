import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const DRY_SCRIPT = join('personalServerNotes', 'scripts', 'check-duplication.mjs');

export const DRY_SKIP_ENV = 'ESLINT_BASELINE_NO_DRY';

/** Finds the estate duplicate check (COPY-ONCE-1) in cwd or a parent; undefined outside the estate checkout. */
export function findDryScript(cwd: string): string | undefined {
  let dir = cwd;
  while (!existsSync(join(dir, DRY_SCRIPT))) {
    const parent = dirname(dir);
    if (parent === dir) {
      return undefined;
    }
    dir = parent;
  }
  return join(dir, DRY_SCRIPT);
}

/** Runs the duplicate check for the app at cwd; true when it passes, is switched off or is not present here. */
export function runDryStep(cwd: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env[DRY_SKIP_ENV] === '1') {
    process.stdout.write(`duplicate check: skipped (${DRY_SKIP_ENV}=1)\n`);
    return true;
  }
  const script = findDryScript(cwd);
  if (script === undefined) {
    process.stdout.write(`duplicate check: skipped, no ${DRY_SCRIPT} above ${cwd}\n`);
    return true;
  }
  const run = spawnSync(process.execPath, [script, '--target-of', cwd], { cwd, stdio: 'inherit' });
  return run.status === 0;
}
