// Shared by shot.mjs and the tests: a software-GL Chromium page that fails loudly on any console error or outside request.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR ?? '/opt/node22/lib/node_modules/x.js')('playwright');

export async function openPage(target, { width = 1366, height = 1024, dpr = 1, touch = false, query = 'test', timeout = 180000 } = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch }), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(timeout);
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' || /THREE\.|GL_INVALID|INVALID_/.test(t) && !/GPU stall|ReadPixels|KHR_parallel_shader_compile/.test(t)) errors.push(`${m.type()}: ${t}`); });
  page.on('pageerror', e => errors.push('exception: ' + e.message));
  const url = /^https?:/.test(target) ? target : pathToFileURL(target).href;
  if (url.startsWith('file:')) page.on('request', r => { if (/^(https?|wss?):/.test(r.url())) errors.push('outside request: ' + r.url()); });
  await page.goto(url + (query ? '?' + query : ''));
  const check = async () => { if (errors.length) { await browser.close(); throw new Error('console errors:\n  ' + errors.join('\n  ')); } };
  return { browser, context, page, errors, check };
}
export const args = () => Object.fromEntries(process.argv.slice(2).map((a, i, l) => a.startsWith('--') ? [a.slice(2), l[i + 1]?.startsWith('--') || l[i + 1] === undefined ? true : l[i + 1]] : null).filter(Boolean));
