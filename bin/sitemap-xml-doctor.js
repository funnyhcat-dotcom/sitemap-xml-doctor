#!/usr/bin/env node
import { readSitemap, auditSitemap, formatReport } from '../src/index.js';

function help() {
  return `sitemap-xml-doctor\n\nAudit sitemap.xml files for common SEO and indexing issues.\n\nUsage:\n  sitemap-xml-doctor <sitemap.xml> [options]\n  sitemap-doctor <sitemap.xml> [options]\n\nOptions:\n  --format <text|json|markdown> Output format (default: text)\n  --fail-on <none|warn|error>   Exit non-zero for warnings/errors (default: none)\n  -h, --help                    Show help\n\nExamples:\n  sitemap-xml-doctor public/sitemap.xml\n  sitemap-xml-doctor sitemap.xml --fail-on warn\n  sitemap-xml-doctor sitemap.xml --format markdown > SITEMAP_AUDIT.md\n`;
}
const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help') || !args.length) { process.stdout.write(help()); process.exit(0); }
let file = null, format = 'text', failOn = 'none';
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--format') format = args[++i] || format;
  else if (a === '--fail-on') failOn = args[++i] || failOn;
  else if (!a.startsWith('-') && !file) file = a;
  else { console.error(`Unknown option: ${a}`); process.exit(2); }
}
if (!['text', 'json', 'markdown'].includes(format)) { console.error('Invalid --format'); process.exit(2); }
if (!['none', 'warn', 'error'].includes(failOn)) { console.error('Invalid --fail-on'); process.exit(2); }
try {
  const report = auditSitemap(readSitemap(file));
  process.stdout.write(formatReport(report, format));
  if (failOn === 'error' && report.summary.errors) process.exit(1);
  if (failOn === 'warn' && (report.summary.errors || report.summary.warnings)) process.exit(1);
} catch (err) {
  console.error(`sitemap-xml-doctor: ${err.message}`);
  process.exit(1);
}
