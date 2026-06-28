import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('CLI emits valid JSON', () => {
  const r = spawnSync(process.execPath, ['bin/sitemap-xml-doctor.js', 'examples/bad.xml', '--format', 'json'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(JSON.parse(r.stdout).summary.warnings >= 1);
});

test('CLI fails on warnings when requested', () => {
  const r = spawnSync(process.execPath, ['bin/sitemap-xml-doctor.js', 'examples/bad.xml', '--fail-on', 'warn'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
});
