import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
const executablePath = process.env.CHROME_PATH || "/usr/bin/chromium";
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    acceptDownloads: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  const snap = async (n) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + "/" + n + ".png" });
  };
  const click = async (name) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 5500 });
  const fit = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  await page.goto(
    process.env.APP_URL || pathToFileURL("dist/Mars-Biodome.html").href,
  );
  await page.waitForSelector("h1", { timeout: 7000 });
  await page.evaluate(() => document.fonts.ready);
  await fit();
  await snap("desktop");
  assert.ok(
    await page.locator(".art").evaluate((img) => img.naturalWidth > 800),
  );
  await click("EN");
  await click("3D model");
  await page.waitForSelector("canvas", { timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelector("canvas").width > 350,
  );
  await snap("model");
  await click("Cutaway");
  await snap("cutaway");
  await click("Cutaway");
  const glb = page.waitForEvent("download", { timeout: 18000 });
  await click("Download 3D model • GLB");
  const f = await glb;
  const data = fs.readFileSync(await f.path());
  assert.equal(data.toString("ascii", 0, 4), "glTF");
  if (process.env.SHOTS)
    await f.saveAs(process.env.SHOTS + "/Mars-Biodome.glb");
  console.log("GLB:", data.length);
  await click("Exterior");
  await click("Switch off oxygen generator");
  await click("Pause");
  await click("Step");
  await click("Restore generator");
  await click("Reset");
  await click("Results");
  await snap("report");
  const dl = page.waitForEvent("download");
  await click("CSV");
  assert.equal(
    fs.readFileSync(await (await dl).path(), "utf8").split("\n").length,
    1443,
  );
  await click("Evidence");
  await click("Inside the dome");
  await snap("inside");
  await click("Experiment");
  await click("Settings");
  await click("Save");
  await click("Reset");
  await click("Exterior");
  await click("हिन्दी");
  await page.setViewportSize({ width: 360, height: 800 });
  await fit();
  await snap("mobile");
  await click("ऑक्सीजन मशीन बंद करें");
  await click("परिणाम");
  await fit();
  await click("वैज्ञानिक प्रमाण");
  await fit();
  await click("प्रयोग");
  await click("गुंबद खोलें");
  await page.waitForSelector(".end");
  assert.deepEqual(errors, []);
  console.log("Desktop, mobile, controls, language, CSV and WebGL passed");
} finally {
  await browser.close();
}
