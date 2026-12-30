// Run after npm run build with node tests/review-browser.cjs.
const { chromium } = require("@playwright/test");
const http = require("node:http");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const server = http.createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = path === "/" ? "index.html" : path.slice(1);
  if (
    !/^[a-zA-Z0-9.-]+$/.test(file) ||
    !fs.existsSync("dist/" + file) ||
    !fs.statSync("dist/" + file).isFile()
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.end(fs.readFileSync("dist/" + file));
});
server.listen(0, "127.0.0.1", async () => {
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
    });
    for (const width of [1280, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 880 } });
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const url =
        "http://127.0.0.1:" + server.address().port + "/?portal=workflows";
      const click = (name) => (
        console.log(name),
        p.getByRole("button", { name, exact: true }).click()
      );
      const fill = (key, value) =>
        p.locator('[name="' + key + '"]').fill(value);
      const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
      await p.goto(url);
      await see("Operating branch");
      const op = p.locator("select:has(option[value='Pay rate'])");
      await op.selectOption("Pay rate");
      await fill("hourly_rate", "675");
      await click("Submit for review");
      await see("Submitted for independent review");
      await p.getByRole("button", { name: /Pay rate .*Submitted/ }).click();
      assert.equal(await p.getByText("Approve revision").count(), 0);
      if (width < 960) await click("Open navigation");
      await click("Sign out");
      await click("owner.LR");
      await click("Open ERP");
      await p.locator("aside").waitFor({ state: "attached" });
      await p.goto(url);
      await click("Queue · 1");
      await p.getByRole("button", { name: /Pay rate .*Submitted/ }).click();
      await fill("reason", "Approved hourly rate");
      await click("Approve revision");
      await click("Balances");
      await see("Standard hourly rate · Rs. 675");
      await click("New");
      await p
        .locator("select:has(option:text-is('Strategy'))")
        .selectOption("Strategy");
      await click("Save draft");
      await see("Draft saved");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      );
      console.log(width, "ERP workflows passed");
      assert.deepEqual(errors, []);

      await p.close();
    }
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
