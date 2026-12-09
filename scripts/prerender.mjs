import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, getRouteMeta, render } from '../dist-server/entry-server.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const template = await readFile(path.join(distDir, 'index.html'), 'utf8');
const SITE = 'https://marufhtuhin.dev';

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function replaceMeta(html, selectorPattern, value) {
  const pattern = new RegExp(`(<meta[^>]+${selectorPattern}[^>]+content=")[^"]*(")`, 'i');
  if (!pattern.test(html)) throw new Error(`Missing meta tag matching ${selectorPattern}`);
  return html.replace(pattern, `$1${escapeHtml(value)}$2`);
}

function projectJsonLd(meta) {
  const project = meta.project;
  const url = `${SITE}${meta.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        '@id': `${url}#project`,
        name: project.title,
        description: meta.description,
        url,
        image: meta.image,
        applicationCategory: project.category ?? 'WebApplication',
        author: {
          '@type': 'Person',
          name: 'Md. Maruf Hasan Tuhin',
          url: `${SITE}/`,
        },
        codeRepository: project.repo,
        sameAs: [project.live, project.repo].filter(Boolean),
        keywords: project.stack.join(', '),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Projects', item: `${SITE}/#projects` },
          { '@type': 'ListItem', position: 3, name: project.title, item: url },
        ],
      },
    ],
  };
}

function applyMeta(html, meta) {
  const canonical = meta.path === '/' ? `${SITE}/` : `${SITE}${meta.path}`;
  let out = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  out = replaceMeta(out, 'name="description"', meta.description);
  out = replaceMeta(out, 'property="og:type"', meta.type);
  out = replaceMeta(out, 'property="og:url"', canonical);
  out = replaceMeta(out, 'property="og:title"', meta.title);
  out = replaceMeta(out, 'property="og:description"', meta.description);
  out = replaceMeta(out, 'property="og:image"', meta.image);
  out = replaceMeta(out, 'name="twitter:url"', canonical);
  out = replaceMeta(out, 'name="twitter:title"', meta.title);
  out = replaceMeta(out, 'name="twitter:description"', meta.description);
  out = replaceMeta(out, 'name="twitter:image"', meta.image);
  out = out.replace(
    /(<link[^>]+rel="canonical"[^>]+href=")[^"]*(")/i,
    `$1${canonical}$2`,
  );

  if (meta.project) {
    const jsonLd = JSON.stringify(projectJsonLd(meta), null, 2).replaceAll('</script', '<\\/script');
    out = out.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">\n${jsonLd}\n    </script>`,
    );
  }
  return out;
}

for (const route of ROUTES) {
  const meta = getRouteMeta(route);
  const appHtml = render(route);
  if (!template.includes('<div id="root"></div>')) {
    throw new Error('dist/index.html is missing the empty #root mount point');
  }
  const html = applyMeta(template, meta).replace(
    '<div id="root"></div>',
    `<div id="root">${appHtml}</div>`,
  );
  const outputPath =
    route === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.slice(1), 'index.html');
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html);
  console.log(`prerendered ${route} -> ${path.relative(rootDir, outputPath)}`);
}
