import { test, expect } from "@playwright/test";
const slug = "demo-business-gathering";
test.beforeEach(async ({ request }) => {
  const response = await request.get(`/api/campaign/event/${slug}`);
  expect(response.ok()).toBeTruthy();
  expect(
    (await response.json()).demo,
    "Browser tests may run only against the isolated demo event",
  ).toBe(true);
});
for (const [game, label] of [
  ["SPIN", "Spin & Win"],
  ["SCRATCH", "Scratch & Win"],
  ["MATCH", "Match & Win"],
  ["TRIVIA", "ADESA Trivia"],
]) {
  test(`${label}: registration, official attempt and recovery after refresh`, async ({
    page,
  }, info) => {
    const identity = `${Date.now()}${info.workerIndex}${Math.floor(Math.random() * 10000)}`;
    await page.goto(`/play/${slug}`);
    await expect(
      page.getByRole("heading", { name: /winning moment/ }),
    ).toBeVisible();
    await page
      .getByLabel("Full name", { exact: true })
      .fill(`Synthetic ${game} Participant`);
    await page
      .getByLabel("Email address", { exact: true })
      .fill(`demo-${identity}@example.test`);
    await page
      .getByLabel("Phone number", { exact: true })
      .fill(`+234${identity.slice(-10)}`);
    await expect(page.getByLabel(/future ADESA offers/)).not.toBeChecked();
    await page
      .getByLabel("I accept the participation terms and privacy notice.")
      .check();
    await page.getByRole("button", { name: "Register & Play" }).click();
    await expect(
      page.getByRole("heading", { name: /Make your move/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: new RegExp(label) }).click();
    if (game === "SPIN") {
      await page.getByRole("button", { name: "Spin the wheel" }).click();
      await expect(
        page.getByRole("heading", { name: "Congratulations!" }),
      ).toBeVisible({ timeout: 15000 });
    } else if (game === "SCRATCH") {
      await page.getByRole("button", { name: "Reveal my reward" }).click();
      await expect(
        page.getByRole("heading", { name: "Congratulations!" }),
      ).toBeVisible();
    } else if (game === "TRIVIA") {
      for (let i = 0; i < 5; i++) {
        await page.locator(".pc-answers button").first().click();
        await expect(page.locator(".pc-panel")).not.toHaveAttribute(
          "aria-busy",
          "true",
        );
      }
      await expect(
        page.getByRole("heading", { name: /out of 5/ }),
      ).toBeVisible();
      await page.locator(".pc-reward-list button").first().click();
      await expect(
        page.getByRole("heading", { name: "Congratulations!" }),
      ).toBeVisible();
    } else {
      await expect(
        page.getByRole("button", { name: /Tile \d+, closed/ }),
      ).toHaveCount(12);
      await page
        .getByRole("button", { name: "Tile 1, closed", exact: true })
        .click();
      await expect(page.locator(".pc-score")).toContainText("0 moves");
    }
    const before = await page.request.get("/api/campaign/state");
    expect(before.ok()).toBeTruthy();
    const state = await before.json();
    expect(state.attempt.game).toBe(game);
    await page.reload();
    if(state.voucher){
      await expect(page.getByRole('button',{name:'Register & Play'})).toBeVisible();
      expect((await page.request.get('/api/campaign/state')).status()).toBe(401);
      await page.getByLabel('Full name',{exact:true}).fill(`Synthetic ${game} Participant`);
      await page.getByLabel('Email address',{exact:true}).fill(`demo-${identity}@example.test`);
      await page.getByLabel('Phone number',{exact:true}).fill(`+234${identity.slice(-10)}`);
      await page.getByLabel('I accept the participation terms and privacy notice.').check();
      await page.getByRole('button',{name:'Register & Play'}).click();
      await expect(page.getByRole('alert')).toContainText('already registered');
      await expect(page.getByRole('button',{name:'Register & Play'})).toBeVisible();
    } else {
      await expect(page.getByRole('button',{name:'Register & Play'})).toHaveCount(0);
      const resumed=await(await page.request.get('/api/campaign/state')).json();
      expect(resumed.attempt.id).toBe(state.attempt.id);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
    await page.screenshot({
      path: info.outputPath(`${game.toLowerCase()}-${info.project.name}.png`),
      fullPage: true,
    });
  });
}
test("cross-origin requests cannot mutate a participant session", async ({
  request,
}) => {
  const response = await request.post("/api/campaign/begin", {
    headers: { origin: "https://untrusted.example.test" },
    data: { game: "SPIN" },
  });
  expect(response.status()).toBe(403);
});
