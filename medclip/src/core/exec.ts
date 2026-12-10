import { spawnSync } from 'node:child_process';

export interface RunResult { code: number; stdout: string; stderr: string }

export function run(cmd: string, args: string[], opts: { allowFail?: boolean; cwd?: string } = {}): RunResult {
  const p = spawnSync(cmd, args, { encoding: 'utf8', cwd: opts.cwd, maxBuffer: 1024 * 1024 * 256 });
  const res = { code: p.status ?? -1, stdout: p.stdout ?? '', stderr: p.stderr ?? '' };
  if (p.error) throw new Error(`${cmd} failed to start: ${p.error.message}`);
  if (res.code !== 0 && !opts.allowFail) throw new Error(`${cmd} ${args.join(' ')} exited ${res.code}\n${res.stderr.slice(-2000)}`);
  return res;
}

// On Windows `python3` is usually the Microsoft Store stub, so use `python` there.
export const python = () => process.env.MEDCLIP_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
