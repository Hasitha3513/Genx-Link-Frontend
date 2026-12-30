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
        "http://127.0.0.1:" + server.address().port + "/?portal=companies";
      const click = (name) => (
        console.log(name),
        p.getByRole("button", { name, exact: true }).click()
      );
      const fill = (key, value) =>
        p.locator('[name="' + key + '"]').fill(value);
      const see = (t) => p.getByText(t, { exact: false }).first().waitFor();
      await p.goto(url);
      await p
        .getByRole("button", { name: "Suspend", exact: true })
        .and(p.locator("button:enabled"))
        .first()
        .click();
      await fill("reason", "Contract review");
      await click("Confirm access change");
      await see("Access history");
      await click("Resume");
      await fill("reason", "Contract accepted");
      await click("Confirm access change");
      await p
        .locator("select:has(option[value=METRO])")
        .first()
        .selectOption("METRO");
      await fill("amount", "100");
      await click("Generate invoice");
      await fill("reference", "demo-12");
      await fill("partial", "20");
      await click("Simulate timeout");
      await p.getByText("Record verified bank deposit").click();
      await fill("bankRef", "deposit-01");
      await fill("bankAmount", "100");
      await click("Save deposit");
      await see("Bank reconciliation");
      await p.reload();
      await p
        .locator("select:has(option[value=METRO])")
        .first()
        .selectOption("METRO");
      await click("View invoice");
      await click("Confirm receipt");
      await see("of excess funds");
      if (width < 960) await click("Open navigation");
      await click("Sign out");
      await p.getByLabel("Username.CompanyCode").fill("cashier.LR");
      await click("Forgot password?");
      await see("If the account exists");
      await click("admin.LR");
      await click("Open ERP");
      await p.getByRole("button", { name: "Route to company" }).waitFor();
      await click("Route to company");
      await p.goto(url.replace("companies", "access"));
      await click("Review reset");
      await fill("password", "TempPass847");
      await p.getByLabel("I verified").check();
      await p
        .locator("#reset-form")
        .getByRole("button", { name: "Reset password" })
        .click();
      await see("Awaiting password change");
      if (width < 960) await click("Open navigation");
      await click("Sign out");
      await click("cashier.LR");
      await p.getByLabel("Demo password", { exact: true }).fill("TempPass847");
      await click("Open ERP");
      await fill("replacement", "AfterChange42");
      await fill("confirm", "AfterChange42");
      await click("Change password and enter");
      await p.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("genex.commerce.v2")).tenants.find(
            (t) => t.key === "LR",
          ).recoveryCases[0].state === "Closed",
      );
      assert.deepEqual(errors, []);
      console.log(width, "access, reconciliation and recovery passed");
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
