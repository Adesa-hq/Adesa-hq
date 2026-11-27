import { createHmac } from "node:crypto";
export const SITES = [
  "HOLDINGS",
  "ENERGY",
  "MEDIA",
  "SERVICES",
  "DISTRIBUTION",
];
export function allowed(site, path, method, configured = "HOLDINGS") {
  if (
    !SITES.includes(site) ||
    (configured !== "HOLDINGS" && site !== configured)
  )
    return false;
  const route = path.join("/");
  return method === "GET"
    ? route === "session"
    : /^(open|submit|uploads|uploads\/[0-9a-f-]{36}\/(chunk|finish|remove))$/.test(
        route,
      );
}
export function settings(request, env = process.env) {
  if (
    env.VENDOR_ENABLED !== "true" ||
    (env.VENDOR_GATEWAY_KEY || "").length < 24
  )
    throw new Error("Vendor service disabled");
  const backend = new URL(env.VENDOR_BACKEND_URL || "http://127.0.0.1:8088");
  const origin = new URL(env.VENDOR_PUBLIC_ORIGIN || request.url);
  for (const url of [backend, origin])
    if (
      url.username ||
      url.password ||
      (url.protocol !== "https:" &&
        !(
          url.protocol === "http:" &&
          ["localhost", "127.0.0.1"].includes(url.hostname)
        ))
    )
      throw new Error("Invalid vendor origin");
  return {
    backend: backend.origin,
    origin: origin.origin,
    key: env.VENDOR_GATEWAY_KEY,
    site: env.VENDOR_SITE || "HOLDINGS",
  };
}
export async function boundedBody(request) {
  if (Number(request.headers.get("content-length") || 0) > 730000)
    throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) return "";
  let total = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > 730000) {
      await reader.cancel();
      throw new RangeError();
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString("utf8");
}
export function client(request, key) {
  const ip =
    process.env.VENDOR_TRUST_PROXY === "true"
      ? request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
      : "local-demo";
  return createHmac("sha256", key).update(ip).digest("hex");
}
