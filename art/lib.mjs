import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const here = new URL('.', import.meta.url);

export async function openStudio() {
  const bundle = await build({ entryPoints: [new URL('studio.ts', here).pathname], bundle: true, write: false, format: 'iife', target: 'es2022' });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error));
  await page.setContent('<canvas></canvas>');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  return { page, close: () => browser.close() };
}

export function save(path, dataUrl) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.from(dataUrl.split(',')[1], 'base64'));
}
