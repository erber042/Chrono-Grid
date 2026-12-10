import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const docsDir = path.join(rootDir, 'docs');
const publicDir = path.join(rootDir, 'public');

const distHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  throw new Error('dist/index.html nicht gefunden. Bitte zuerst "npm run build" ausführen.');
}

let html = fs.readFileSync(distHtmlPath, 'utf8');

// 1. Mark single-file runtime mode so the uploaded GitHub Pages file hides the upload helper button
if (!html.includes('name="chrono-grid-mode"')) {
  html = html.replace(
    /<head>/i,
    '<head>\n    <meta name="chrono-grid-mode" content="singlefile" />'
  );
}

// 2. Inline all local CSS stylesheets referenced by <link rel="stylesheet" href="...">
const stylesheetRegex = /<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi;
html = html.replace(stylesheetRegex, (tag) => {
  const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
  if (!hrefMatch) return tag;
  const href = hrefMatch[1];
  if (/^https?:\/\//i.test(href) || href.startsWith('//')) {
    return tag;
  }
  const relPath = href.replace(/^\.?\//, '');
  const assetPath = path.join(distDir, relPath);
  if (!fs.existsSync(assetPath)) {
    throw new Error(`CSS-Asset nicht gefunden: ${assetPath}`);
  }
  const css = fs.readFileSync(assetPath, 'utf8').replace(/<\/style/gi, '<\\/style');
  return `<style>\n${css}\n</style>`;
});

// 3. Remove local modulepreload links (all code is inlined)
html = html.replace(/<link\b[^>]*\brel=["']modulepreload["'][^>]*>\s*/gi, '');

// 4. Inline all local <script type="module" src="..."> tags safely
// IMPORTANT: Use a callback function so "$&" / "$1" inside minified JS are never interpreted!
const scriptRegex = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*><\/script>/gi;
html = html.replace(scriptRegex, (tag, src) => {
  if (/^https?:\/\//i.test(src) || src.startsWith('//')) {
    return tag;
  }
  const relPath = src.replace(/^\.?\//, '');
  const assetPath = path.join(distDir, relPath);
  if (!fs.existsSync(assetPath)) {
    throw new Error(`JS-Asset nicht gefunden: ${assetPath}`);
  }
  const js = fs.readFileSync(assetPath, 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">\n${js}\n</script>`;
});

// 5. Sanity check: ensure no relative ./assets/ links remain
if (/["']\.?\/assets\//.test(html)) {
  throw new Error('Warnung: Es wurden nicht eingebettete ./assets/-Referenzen gefunden.');
}

// 6. Write outputs:
//    a) docs/index.html + docs/.nojekyll (ready for GitHub Pages Branch main -> /docs or direct upload)
//    b) public/github-upload-index.html (served for 1-click download directly inside the app)
fs.mkdirSync(docsDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const docsIndexPath = path.join(docsDir, 'index.html');
const docsNoJekyllPath = path.join(docsDir, '.nojekyll');
const publicUploadPath = path.join(publicDir, 'github-upload-index.html');

fs.writeFileSync(docsIndexPath, html, 'utf8');
fs.writeFileSync(docsNoJekyllPath, '', 'utf8');
fs.writeFileSync(publicUploadPath, html, 'utf8');

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`✓ Single-file GitHub Pages bundle created (${sizeKb} KB):`);
console.log(`  - ${path.relative(rootDir, docsIndexPath)}`);
console.log(`  - ${path.relative(rootDir, publicUploadPath)}`);
