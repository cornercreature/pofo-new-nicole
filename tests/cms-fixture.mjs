import { mkdtemp, mkdir, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
const root = await mkdtemp(join(tmpdir(), 'portfolio-cms-browser-'));
await mkdir(join(root, 'content'));
await copyFile(new URL('../content/published.json', import.meta.url), join(root, 'content/published.json'));
const child = spawn(process.execPath, ['cms/server.mjs', '--no-open'], { stdio: 'inherit', env: { ...process.env, CMS_PORT: '5175', CMS_CONTENT_ROOT: root } });
let stopping = false;
async function stop() { if (stopping) return; stopping = true; child.kill('SIGTERM'); }
process.on('SIGINT', stop); process.on('SIGTERM', stop);
child.on('exit', async (code) => { await rm(root, { recursive: true, force: true }); process.exit(code || 0); });
