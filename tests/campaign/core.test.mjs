import test from "node:test";
import assert from "node:assert/strict";
import {
  configuration,
  sameOrigin,
  allowedPath,
  limitedBody,
} from "../../lib/campaign/gateway.mjs";
import { wheelRotation, wrapLabel } from "../../lib/campaign/wheel.mjs";
import { qrMatrix, qrSvg } from "../../lib/campaign/qr.mjs";
import { createHash } from "node:crypto";
test("gateway stays disabled unless explicit and never forwards arbitrary paths", () => {
  assert.throws(() => configuration({}));
  for (const url of [
    "https://user:secret@example.com",
    "http://example.com",
    "https://example.com/private",
  ])
    assert.throws(() =>
      configuration({
        CAMPAIGN_ENABLED: "true",
        CAMPAIGN_GATEWAY_KEY: "x".repeat(24),
        CAMPAIGN_BACKEND_URL: url,
      }),
    );
  assert.equal(
    configuration({
      CAMPAIGN_ENABLED: "true",
      CAMPAIGN_GATEWAY_KEY: "x".repeat(24),
      CAMPAIGN_BACKEND_URL: "http://127.0.0.1:8087",
    }).origin,
    "http://127.0.0.1:8087",
  );
  for (const path of [
    ["..", "staff"],
    ["event", "valid", "prizes"],
    ["event", "bad/slug"],
    ["voucher", "code", "redeem"],
  ])
    assert.equal(allowedPath(path, "POST"), false);
  assert.equal(allowedPath(["event", "test-event", "register"], "POST"), true);
  assert.equal(allowedPath(["state"], "GET"), true);
});
test("mutations require browser same origin", () => {
  const request = (origin) =>
    new Request("https://adesahq.com/api/campaign/begin", {
      headers: origin ? { Origin: origin } : {},
    });
  assert.equal(sameOrigin(request("https://adesahq.com")), true);
  assert.equal(sameOrigin(request("https://attacker.test")), false);
  assert.equal(sameOrigin(request()), false);
});
test("every awarded segment lands at the fixed 12 oclock pointer", () => {
  for (let count = 1; count <= 12; count++)
    for (let index = 0; index < count; index++) {
      const rotation = wheelRotation(index, count),
        centre = ((index + 0.5) * 360) / count;
      assert.ok(
        Math.abs((rotation + centre) % 360) < 1e-8 ||
          Math.abs(((rotation + centre) % 360) - 360) < 1e-8,
      );
      assert.ok(rotation >= 2160);
    }
  assert.throws(() => wheelRotation(-1, 5));
  assert.equal(
    wrapLabel(
      "Complimentary artwork design with a paid advertising booking",
    ).join(" "),
    "Complimentary artwork design with a paid advertising booking",
  );
});
test("QR has quiet zone, deterministic standard matrix and no external resources", () => {
  const matrix = qrMatrix("http://localhost:3000/play/demo-business-gathering");
  assert.equal(matrix.length, 49);
  assert.equal(
    matrix.every((r) => r.length === 49),
    true,
  );
  assert.equal(
    createHash("sha256").update(JSON.stringify(matrix)).digest("hex"),
    "6b5b9e5d0041ade4b5c963b1192f479bdeec7f03b047718305e5a03e327dc105",
  );
  const svg = qrSvg("https://adesahq.com/play/demo");
  assert.match(svg, /viewBox="0 0 57 57"/);
  assert.doesNotMatch(svg, /<script|<image|href=/);
  assert.throws(() => qrMatrix("x".repeat(193)));
});

test("gateway limits actual streamed bytes, including missing or false length headers", async () => {
  const small = new Request("https://adesahq.com/api/campaign/action", {
    method: "POST",
    body: '{"type":"flip"}',
  });
  assert.equal(await limitedBody(small), '{"type":"flip"}');
  const large = new Request("https://adesahq.com/api/campaign/action", {
    method: "POST",
    body: "x".repeat(12001),
  });
  await assert.rejects(() => limitedBody(large), RangeError);
  const claimed = new Request("https://adesahq.com/api/campaign/action", {
    method: "POST",
    headers: { "Content-Length": "99999" },
    body: "small",
  });
  await assert.rejects(() => limitedBody(claimed), RangeError);
});

test('same-origin checks use the configured public origin behind a loopback or TLS proxy', () => {
  const request = new Request('http://127.0.0.1:3000/api/campaign/begin', {headers:{origin:'https://adesahq.com'}});
  assert.equal(sameOrigin(request, {CAMPAIGN_PUBLIC_ORIGIN:'https://adesahq.com'}), true);
  assert.equal(sameOrigin(request, {CAMPAIGN_PUBLIC_ORIGIN:'https://different.example.test'}), false);
  assert.equal(sameOrigin(request, {CAMPAIGN_PUBLIC_ORIGIN:'http://insecure.example.test'}), false);
});

test('shared-device session clearing is allowed only as a POST', () => {
  assert.equal(allowedPath(['session','clear'],'POST'),true);
  assert.equal(allowedPath(['session','clear'],'GET'),false);
});
