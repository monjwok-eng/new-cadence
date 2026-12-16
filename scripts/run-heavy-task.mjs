import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const task = process.argv[2];
const tasks = {
  build: {
    entry: 'next/dist/bin/next',
    args: ['build'],
    heapLimitMb: 2048,
  },
  lint: {
    entry: 'eslint/bin/eslint.js',
    args: ['.'],
    heapLimitMb: 1024,
  },
};

if (!(task in tasks)) {
  throw new Error(`Unknown heavy task: ${task}`);
}

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lockId = createHash('sha256').update(projectRoot).digest('hex').slice(0, 16);
const lockPath = path.join(tmpdir(), `new-cadence-heavy-task-${lockId}`);
const pidPath = path.join(lockPath, 'pid');
let locked = false;
let waitingLogged = false;

while (!locked) {
  try {
    await mkdir(lockPath);
    await writeFile(pidPath, String(process.pid));
    locked = true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;

    try {
      const ownerPid = Number(await readFile(pidPath, 'utf8'));
      if (Number.isInteger(ownerPid) && ownerPid > 0) {
        try {
          process.kill(ownerPid, 0);
        } catch (ownerError) {
          if (ownerError.code === 'ESRCH') {
            await rm(lockPath, { recursive: true, force: true });
            continue;
          }
        }
      }
    } catch (ownerError) {
      if (ownerError.code !== 'ENOENT') throw ownerError;
    }

    if (!waitingLogged) {
      console.log('Waiting for another build or lint task to finish...');
      waitingLogged = true;
    }
    await delay(1000);
  }
}

const { entry, args, heapLimitMb } = tasks[task];
const nodeOptions = [
  process.env.NODE_OPTIONS,
  `--max-old-space-size=${heapLimitMb}`,
]
  .filter(Boolean)
  .join(' ');
const child = spawn(
  process.execPath,
  [path.join(projectRoot, 'node_modules', entry), ...args],
  {
    cwd: projectRoot,
    env: { ...process.env, NODE_OPTIONS: nodeOptions },
    stdio: 'inherit',
  }
);

try {
  const exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (signal) {
        console.error(`${task} was terminated by ${signal}.`);
        resolve(1);
      } else {
        resolve(code ?? 1);
      }
    });
  });
  process.exitCode = exitCode;
} finally {
  await rm(lockPath, { recursive: true, force: true });
}
