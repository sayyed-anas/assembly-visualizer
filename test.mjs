import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4000);
  p.on("pageerror", console.error);
  await p.goto("http://127.0.0.1:8080");
  await p.click("text=Step");
  assert.equal(await p.innerText(".changed"), "R0\n5");
  await p.selectOption("[aria-label=Speed]", "8");
  await p.click("text=Run");
  await p.waitForSelector("text=Finished");
  await p.click('text="Memory"');
  assert.equal(await p.innerText(".ram div:first-child"), "15");
  await p.click('[title="Step back"]');
  await p.click('[title="Step back"]');
  assert.equal(await p.innerText(".ram div:first-child"), "0");
  await p.click("text=Registers");
  await p.click("[title=Reset]");
  for (const width of [375, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 1440) await p.screenshot({ path: "/tmp/view.png" });
  }
  await p.fill("textarea", "MOV R8, 1");
  await p.waitForSelector(".bad");
  console.log("passed");
} finally {
  await browser.close();
}
