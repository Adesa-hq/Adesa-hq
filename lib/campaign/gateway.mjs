import { createHmac } from "node:crypto";
export const COOKIE = "adesa_campaign_session";
export function configuration(env = process.env) {
  const url = new URL(env.CAMPAIGN_BACKEND_URL || "http://127.0.0.1:8087");
  if (
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["127.0.0.1", "localhost"].includes(url.hostname)
      ))
  )
    throw new Error("Invalid campaign backend");
  if (
    env.CAMPAIGN_ENABLED !== "true" ||
    (env.CAMPAIGN_GATEWAY_KEY || "").length < 24
  )
    throw new Error("Campaign disabled");
  return { origin: url.origin, key: env.CAMPAIGN_GATEWAY_KEY };
}
export function allowedPath(path, method) {
  if (path.length > 3 || path.some((part) => part.length > 80)) return false;
  const route = path.join("/");
  return method === "GET"
    ? /^(state|event\/[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(route)
    : /^(begin|action|choose|recover|session\/clear|event\/[a-z0-9]+(?:-[a-z0-9]+)*\/(register|recovery))$/.test(
        route,
      );
}
export function publicOrigin(request, env = process.env) {
  const url = new URL(env.CAMPAIGN_PUBLIC_ORIGIN || request.url);
  if (
    url.username ||
    url.password ||
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname)
      ))
  )
    throw new Error("Invalid campaign public origin");
  return url.origin;
}
export function sameOrigin(request, env = process.env) {
  try {
    return (
      request.headers.get("origin") === publicOrigin(request, env) &&
      request.headers.get("sec-fetch-site") !== "cross-site"
    );
  } catch {
    return false;
  }
}
export function clientKey(request, key) {
  // Only enable this header on hosting that overwrites it with the real client IP.
  const ip =
    process.env.CAMPAIGN_TRUST_PROXY === "true"
      ? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown"
      : "loopback-demo";
  return createHmac("sha256", key).update(ip).digest("hex");
}

export async function limitedBody(request, limit = 12000) {
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new RangeError("Request too large");
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      throw new RangeError("Request too large");
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString("utf8");
}
