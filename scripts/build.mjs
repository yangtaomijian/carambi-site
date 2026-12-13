import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { checkSource } from './boundary.mjs';

assert.equal(process.argv.length, 2, 'This build accepts no input overrides');
checkSource();
execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { stdio: 'inherit' });
await import('./check.mjs');
