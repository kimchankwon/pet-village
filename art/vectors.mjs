import { chromium } from 'playwright';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';

const out = process.argv[2];
mkdirSync(out, { recursive: true });
const source = new URL('vector/', import.meta.url);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 } });
for (const file of readdirSync(source).filter((name) => name.endsWith('.svg'))) {
  const art = readFileSync(new URL(file, source), 'utf8').replace(/<\?xml.*?\?>/, '');
  await page.setContent(`<style>*{margin:0}svg{display:block;width:1536px;height:1024px}</style>${art}`);
  await page.screenshot({ path: `${out}/${file.replace('.svg', '.png')}`, omitBackground: true });
}
await browser.close();
