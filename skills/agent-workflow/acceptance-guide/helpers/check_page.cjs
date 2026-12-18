// Check a finished guide page before publishing: at phone and desktop width, no sideways overflow, every image
// loads, no script error, no {{placeholder}} left. Exit 0 only when all pass.
//
//   node <skills-repo>/skills/agent-workflow/acceptance-guide/helpers/check_page.cjs docs/agents/evidence/M3/guide/index.html

const path = require('path');
const { pathToFileURL } = require('url');
// Playwright from the repo being checked first, then a global or ~/.node_modules install.
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), ...module.paths] }));

(async () => {
  const file = path.resolve(process.argv[2] || 'index.html');
  const browser = await chromium.launch();
  let failed = false;
  try {
    for (const width of [390, 1200]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(() => Promise.all([...document.images].map((i) => {
        i.loading = 'eager';
        return i.decode().catch(() => {});
      })));
      const broken = await page.$$eval('img', (imgs) => imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const left = await page.evaluate(() => (document.documentElement.outerHTML.match(/\{\{[^}]*\}\}/g) || []).slice(0, 5));
      const ok = !broken.length && overflow <= 0 && !errors.length && !left.length;
      failed ||= !ok;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${width}px: overflow ${overflow}px, broken images ${JSON.stringify(broken)}, ` +
        `script errors ${JSON.stringify(errors)}, placeholders ${JSON.stringify(left)}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  process.exit(failed ? 1 : 0);
})();
