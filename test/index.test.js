import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSitemap, auditSitemap, formatReport } from '../src/index.js';

test('parses urlset', () => {
  const parsed = parseSitemap('<urlset><url><loc>https://x.test/</loc><lastmod>2026-01-01</lastmod></url></urlset>');
  assert.equal(parsed.type, 'urlset');
  assert.equal(parsed.urls[0].loc, 'https://x.test/');
});

test('good sitemap has no findings', () => {
  const report = auditSitemap('<urlset><url><loc>https://x.test/</loc><lastmod>2026-01-01</lastmod><priority>0.5</priority><changefreq>daily</changefreq></url></urlset>');
  assert.equal(report.summary.errors, 0);
  assert.equal(report.summary.warnings, 0);
});

test('bad sitemap reports common issues', () => {
  const report = auditSitemap('<urlset><url><loc>/x</loc><lastmod>bad</lastmod><priority>2</priority><changefreq>sometimes</changefreq></url><url><loc>/x</loc></url></urlset>');
  assert.ok(report.findings.some(f => f.code === 'non_absolute_loc'));
  assert.ok(report.findings.some(f => f.code === 'invalid_lastmod'));
  assert.ok(report.findings.some(f => f.code === 'invalid_priority'));
  assert.ok(report.findings.some(f => f.code === 'invalid_changefreq'));
  assert.ok(report.findings.some(f => f.code === 'duplicate_loc'));
});

test('formats text json markdown', () => {
  const report = auditSitemap('<urlset><url><loc>https://x.test/</loc></url></urlset>');
  assert.match(formatReport(report, 'text'), /sitemap.xml Doctor/);
  assert.match(formatReport(report, 'markdown'), /Doctor Report/);
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
});
