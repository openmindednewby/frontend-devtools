import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const DRY_DIR = join('personalServerNotes', 'scripts');
const DRY_SCRIPT = join(DRY_DIR, 'check-duplication.mjs');
const SKIP_LOG = join('.claude', 'hooks', '.dry-skip.log');
const COULD_NOT_RUN = 2;

export const DRY_SKIP_ENV = 'ESLINT_BASELINE_NO_DRY';
export const DRY_TIMEOUT_MS = 900_000;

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

/** Runs the duplicate check for the app at cwd; true when it passes, could not run, is switched off or is absent. */
export function runDryStep(cwd: string, env: NodeJS.ProcessEnv = process.env, timeoutMs = DRY_TIMEOUT_MS): boolean {
  const script = findDryScript(cwd);
  if (env[DRY_SKIP_ENV] === '1') {
    logSkip(script, cwd);
    process.stdout.write(`duplicate check: skipped (${DRY_SKIP_ENV}=1)\n`);
    return true;
  }
  if (script === undefined) {
    process.stdout.write(`duplicate check: skipped, no ${DRY_SCRIPT} above ${cwd}\n`);
    return true;
  }
  const run = spawnSync(process.execPath, [script, '--target-of', cwd], { cwd, stdio: 'inherit', timeout: timeoutMs });
  if (run.status === COULD_NOT_RUN || run.status === null) {
    process.stderr.write(`duplicate check: WARNING could not run (${run.status ?? `timed out after ${timeoutMs} ms`}); passing\n`);
    return true;
  }
  return run.status === 0;
}

function logSkip(script: string | undefined, cwd: string): void {
  if (script === undefined) {
    return;
  }
  const log = join(dirname(dirname(dirname(script))), SKIP_LOG);
  try {
    appendFileSync(log, `${new Date().toISOString()}\t${cwd}\t${DRY_SKIP_ENV}=1\n`);
  } catch (error) {
    process.stderr.write(`duplicate check: WARNING skip not logged to ${log}: ${String(error)}\n`);
  }
}
