/** Run only against the isolated vendor demo. No production target is accepted. */
import { chromium, request, expect } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
const home = "http://localhost:5180",
  website = "http://localhost:3110";
const api = await request.newContext({ baseURL: home });
async function csrf(client) {
  const r = await client.get("/api/v1/auth/csrf");
  expect(r.ok()).toBeTruthy();
  return (await r.json()).token;
}
async function login(client, email) {
  let token = await csrf(client);
  let r = await client.post("/api/v1/auth/login", {
    headers: { "X-XSRF-TOKEN": token },
    data: { email, password: "Vendor-Demo-Only-2026!" },
  });
  expect(r.ok(), await r.text()).toBeTruthy();
  return csrf(client);
}
let browser;
try {
  const token = await login(api, "admin@vendor.example.test");
  const overview = await api.get("/api/v1/vendor/admin/overview");
  expect(overview.ok()).toBeTruthy();
  expect((await overview.json()).demo).toBe(true);
  const made = await api.post("/api/v1/vendor/admin/links", {
    headers: { "X-XSRF-TOKEN": token },
    data: {
      subsidiary: "ENERGY",
      kind: "REUSABLE",
      label: "Automated local presentation check",
    },
  });
  expect(made.ok(), await made.text()).toBeTruthy();
  const invitation = await made.json();
  expect(new URL(invitation.url).origin).toBe(website);
  const output = path.resolve("../Adesa-home/docs/vendor-demo/screenshots");
  await fs.mkdir(output, { recursive: true });
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(invitation.url);
  await expect(page.getByLabel("Registered business name")).toBeVisible();
  await page.screenshot({
    path: path.join(output, "registration-desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: path.join(output, "registration-mobile.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const suffix = Date.now();
  await page
    .getByLabel("Registered business name")
    .fill(`Fictional Browser Vendor ${suffix}`);
  await page
    .getByLabel("Business type", { exact: false })
    .first()
    .selectOption("Limited company");
  await page
    .getByLabel("Business address")
    .fill("10 Fictional Demonstration Road, Lagos");
  await page.getByLabel("Primary contact full name").fill("Demo Signatory");
  await page
    .getByLabel("Primary contact email address")
    .fill(`browser-${suffix}@vendor.example.test`);
  await page.getByLabel("Primary contact phone number").fill("+2348012345678");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("IT and software services", { exact: true }).check();
  await page
    .getByLabel("Description of products or services")
    .fill("Fictional services for local presentation only.");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("No", { exact: true }).check();
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "Fictional_Profile.pdf",
      mimeType: "application/pdf",
      buffer: await fs.readFile(
        "../Adesa-home/docs/vendor-demo/Vendor_Application_Fictional_Atlas_Engineering_VND-ENG-DEMO0001.pdf",
      ),
    });
  await expect(
    page.getByText("Fictional_Profile.pdf", { exact: false }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByLabel("I accept the declaration above.", { exact: false })
    .check();
  await page
    .getByLabel("Authorised signatory", { exact: false })
    .fill("Demo Signatory");
  await page.getByLabel("Signatory position").fill("Director");
  await page
    .getByLabel("Declaration date")
    .fill(new Date().toISOString().slice(0, 10));
  await page
    .getByLabel(
      "I consent to the use of my selected or uploaded electronic signature",
      { exact: false },
    )
    .check();
  await page.getByLabel("Type and generate", { exact: true }).check();
  await page.locator(".vf-signature-options button").first().click();
  await page.screenshot({
    path: path.join(output, "signature-mobile.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: /Review application/i }).click();
  await page.getByRole("button", { name: "Submit signed application" }).click();
  await expect(
    page.getByText("Submission does not constitute vendor approval.", {
      exact: false,
    }),
  ).toBeVisible({ timeout: 30000 });
  await page.screenshot({
    path: path.join(output, "confirmation-mobile.png"),
    fullPage: true,
  });
  const own = await context.request.get(`${website}/api/vendor/ENERGY/session`);
  expect(own.ok()).toBeTruthy();
  const receipt = (await own.json()).receipt;
  expect(receipt.reference).toMatch(/^VND-/);
  const list = await (await api.get("/api/v1/vendor/admin/overview")).json();
  const application = list.applications.find(
    (a) => a.reference === receipt.reference,
  );
  expect(application).toBeTruthy();
  const pdf = await api.get(
    `/api/v1/vendor/admin/applications/${application.id}/pdf`,
  );
  expect(pdf.ok()).toBeTruthy();
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  await fs.writeFile(
    path.join(output, "browser-submitted-application.pdf"),
    await pdf.body(),
  );
  const admin = await browser.newContext({
    storageState: await api.storageState(),
    viewport: { width: 1440, height: 1000 },
  });
  const dashboard = await admin.newPage();
  await dashboard.goto(`${home}/vendors`);
  await expect(
    dashboard.getByRole("heading", { name: "Vendor Management", exact: true }),
  ).toBeVisible();
  await dashboard.screenshot({
    path: path.join(output, "administrator-dashboard.png"),
    fullPage: true,
  });
  for (const role of ["hr", "employee"]) {
    const other = await request.newContext({ baseURL: home });
    await login(other, `${role}@vendor.example.test`);
    for (const route of [
      "/overview",
      `/applications/${application.id}`,
      `/applications/${application.id}/pdf`,
    ]) {
      const denied = await other.get("/api/v1/vendor/admin" + route);
      expect(denied.status(), `${role} ${route}`).toBe(403);
    }
    await other.dispose();
  }
  await api.put(`/api/v1/vendor/admin/links/${invitation.id}`, {
    headers: { "X-XSRF-TOKEN": token },
    data: { state: "REVOKED" },
  });
  const fresh = await browser.newContext();
  const invalid = await fresh.newPage();
  await invalid.goto(invitation.url);
  await expect(
    invalid.getByLabel("Registered business name"),
  ).not.toBeVisible();
  console.log(
    "PASS: demo-only registration, upload, explicit signature consent, submission, private PDF, ADMIN dashboard, HR/employee API denial, revoked link and mobile overflow. Screenshots: " +
      output,
  );
} finally {
  await browser?.close();
  await api.dispose();
}
