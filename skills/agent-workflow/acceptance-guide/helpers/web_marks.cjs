// Screenshot a Playwright page with the acceptance-guide marks: red numbered boxes for what to click, green boxes
// for the expected result. CommonJS, so `require('playwright')` resolves from a global or ~/.node_modules install.
//
//   const { shot } = require('<skills-repo>/skills/agent-workflow/acceptance-guide/helpers/web_marks.cjs');
//   await shot(page, 'guide/item1-1-save.png', [
//     { selector: '#save', label: '1' },               // red box, number 1 at its left
//     { selector: '.toast', pass: true },              // green box, no number
//     { selector: 'nav >> text=Settings', label: '2', side: 'right' },
//   ], { clip: 'main' });                              // optional: crop to an element
//
// Each selector must match a visible element; the first match is used. Marks are removed after the shot.

const RED = '#d62828';
const GREEN = '#1a7f37';

async function shot(page, path, marks = [], options = {}) {
  const boxes = [];
  for (const m of marks) {
    const box = await page.locator(m.selector).first().boundingBox({ timeout: 5000 }).catch(() => null);
    if (!box) throw new Error(`mark not visible: ${m.selector}`);
    boxes.push({ ...box, label: m.label || '', pass: !!m.pass, side: m.side || 'left' });
  }
  await page.evaluate(({ boxes, RED, GREEN }) => {
    const layer = document.createElement('div');
    layer.id = '__guide_marks';
    layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';
    for (const b of boxes) {
      const color = b.pass ? GREEN : RED;
      const x = b.x + window.scrollX, y = b.y + window.scrollY;
      const box = document.createElement('div');
      box.style.cssText = `position:absolute;left:${x - 4}px;top:${y - 4}px;width:${b.width + 8}px;` +
        `height:${b.height + 8}px;border:3px solid ${color};border-radius:6px;box-sizing:border-box`;
      layer.append(box);
      if (b.label) {
        const d = 24;
        const left = b.side === 'right' ? x + b.width + 10 : Math.max(x - d - 8, 2);
        const n = document.createElement('div');
        n.textContent = b.label;
        n.style.cssText = `position:absolute;left:${left}px;top:${y - 4}px;width:${d}px;height:${d}px;` +
          `border-radius:50%;background:${color};color:#fff;font:bold 14px/${d}px sans-serif;text-align:center`;
        layer.append(n);
      }
    }
    document.documentElement.append(layer);
  }, { boxes, RED, GREEN });
  try {
    const shotOptions = { path };
    if (options.clip) {
      const area = await page.locator(options.clip).first().boundingBox({ timeout: 5000 }).catch(() => null);
      if (!area) throw new Error(`clip not visible: ${options.clip}`);
      shotOptions.clip = area;
    }
    await page.screenshot(shotOptions);
  } finally {
    await page.evaluate(() => document.getElementById('__guide_marks')?.remove());
  }
}

module.exports = { shot, RED, GREEN };
