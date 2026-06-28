import fs from 'node:fs';

function tagValues(xml, tag) {
  const out = [];
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  let m;
  while ((m = re.exec(xml))) out.push(decodeXml(m[1].trim()));
  return out;
}
function blocks(xml, tag) {
  const out = [];
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  let m;
  while ((m = re.exec(xml))) out.push(m[1]);
  return out;
}
function decodeXml(s) { return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); }

export function parseSitemap(xml) {
  const urlBlocks = blocks(xml, 'url');
  const sitemapBlocks = blocks(xml, 'sitemap');
  return {
    type: sitemapBlocks.length ? 'sitemapindex' : 'urlset',
    urls: urlBlocks.map(b => ({ loc: tagValues(b, 'loc')[0] || '', lastmod: tagValues(b, 'lastmod')[0] || '', changefreq: tagValues(b, 'changefreq')[0] || '', priority: tagValues(b, 'priority')[0] || '' })),
    sitemaps: sitemapBlocks.map(b => ({ loc: tagValues(b, 'loc')[0] || '', lastmod: tagValues(b, 'lastmod')[0] || '' }))
  };
}

export function auditSitemap(xml, options = {}) {
  const parsed = parseSitemap(xml);
  const findings = [];
  if (!/<urlset|<sitemapindex/i.test(xml)) findings.push(err('missing_root', 'No urlset or sitemapindex root detected.', 'Use a valid sitemap XML root.'));
  const entries = parsed.type === 'sitemapindex' ? parsed.sitemaps : parsed.urls;
  if (!entries.length) findings.push(err('empty_sitemap', 'No URLs found in sitemap.', 'Add at least one <url><loc>...</loc></url>.'));
  if (entries.length > 50000) findings.push(err('too_many_urls', 'Sitemap has more than 50,000 entries.', 'Split into multiple sitemap files.'));
  const locs = new Set();
  for (const [i, item] of entries.entries()) {
    const label = `${parsed.type === 'sitemapindex' ? 'sitemap' : 'url'} #${i + 1}`;
    if (!item.loc) findings.push(err('missing_loc', `${label} has no loc.`, 'Add a loc element.'));
    else {
      if (!/^https?:\/\//i.test(item.loc)) findings.push(warn('non_absolute_loc', `${label} loc is not an absolute URL: ${item.loc}`, 'Use absolute https:// URLs.'));
      if (/\s/.test(item.loc)) findings.push(warn('loc_contains_space', `${label} loc contains whitespace.`, 'Encode spaces as %20 or remove them.'));
      const key = item.loc.replace(/#.*$/, '');
      if (locs.has(key)) findings.push(warn('duplicate_loc', `Duplicate loc: ${key}`, 'Remove duplicate sitemap entries.'));
      locs.add(key);
    }
    if (item.lastmod && Number.isNaN(Date.parse(item.lastmod))) findings.push(warn('invalid_lastmod', `${label} has invalid lastmod: ${item.lastmod}`, 'Use YYYY-MM-DD or ISO 8601.'));
    if (item.priority) {
      const p = Number(item.priority);
      if (!Number.isFinite(p) || p < 0 || p > 1) findings.push(warn('invalid_priority', `${label} priority should be between 0.0 and 1.0.`, 'Use a number from 0.0 to 1.0.'));
    }
    if (item.changefreq && !['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].includes(item.changefreq)) findings.push(warn('invalid_changefreq', `${label} has invalid changefreq: ${item.changefreq}`, 'Use always/hourly/daily/weekly/monthly/yearly/never.'));
  }
  return { parsed, findings, summary: { errors: findings.filter(f => f.level === 'error').length, warnings: findings.filter(f => f.level === 'warning').length, entries: entries.length }, ok: findings.every(f => f.level !== 'error') };
}
function err(code, message, fix) { return { level: 'error', code, message, fix }; }
function warn(code, message, fix) { return { level: 'warning', code, message, fix }; }

export function formatReport(report, format = 'text') {
  if (format === 'json') return `${JSON.stringify(report, null, 2)}\n`;
  if (format === 'markdown') {
    const lines = ['# sitemap.xml Doctor Report', '', `Type: ${report.parsed.type}`, `Entries: ${report.summary.entries}`, `Summary: ${report.summary.errors} errors, ${report.summary.warnings} warnings`, ''];
    if (!report.findings.length) lines.push('✅ sitemap.xml looks healthy.');
    for (const f of report.findings) lines.push(`- **${f.level}** \`${f.code}\`: ${f.message} ${f.fix}`);
    return `${lines.join('\n')}\n`;
  }
  const lines = [`sitemap.xml Doctor: ${report.summary.errors} errors, ${report.summary.warnings} warnings`, `Type: ${report.parsed.type} · Entries: ${report.summary.entries}`];
  if (!report.findings.length) lines.push('✓ sitemap.xml looks healthy.');
  for (const f of report.findings) lines.push(`${f.level === 'error' ? '✖' : '~'} ${f.level} ${f.code} — ${f.message}\n  fix: ${f.fix}`);
  return `${lines.join('\n')}\n`;
}
export function readSitemap(file) { return fs.readFileSync(file, 'utf8'); }
