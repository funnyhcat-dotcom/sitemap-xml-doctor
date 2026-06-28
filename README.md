# sitemap-xml-doctor

Audit `sitemap.xml` files for common SEO and indexing issues.

Use it before launching a site, changing generated sitemap code, or debugging why URLs are not being indexed.

## Quick start

```bash
npx sitemap-xml-doctor public/sitemap.xml
```

```bash
# fail CI on warnings or errors
npx sitemap-xml-doctor sitemap.xml --fail-on warn

# generate a Markdown audit
npx sitemap-xml-doctor sitemap.xml --format markdown > SITEMAP_AUDIT.md
```

## Checks

- missing `urlset` / `sitemapindex` root
- empty sitemap
- more than 50,000 entries
- missing `loc`
- relative or non-absolute URLs
- duplicate `loc` entries
- whitespace in URLs
- invalid `lastmod`
- invalid `priority`
- invalid `changefreq`

## License

MIT
