/** Starts a finished program like a person does and asks it to end. */
import { spawn } from 'node:child_process';
import { basename } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fail } from './release.mjs';

const seconds = (value) => sleep(value * 1000);

/** The program has to run for a while and to end cleanly after `quit(pid)`. */
export async function startAndQuit(program, quit, env = {}) {
  const child = spawn(program, [], { stdio: 'inherit', env: { ...process.env, ...env } });
  const ended = new Promise((done) => {
    child.once('error', (error) => done(error.message));
    child.once('exit', (code, signal) => done(signal ?? code));
  });
  const running = Symbol('running');
  const within = (value) => Promise.race([ended, seconds(value).then(() => running)]);
  const early = await within(Number(process.env.START_SECONDS || 10));
  if (early !== running) fail(`${basename(program)} ended right after its start: ${early}`);
  quit(child.pid);
  const result = await within(20);
  if (result === running) {
    child.kill('SIGKILL');
    fail(`${basename(program)} does not end when it is asked to`);
  }
  if (result !== 0) fail(`${basename(program)} did not end cleanly: ${result}`);
  console.log(`${basename(program)} started and ended cleanly`);
}
