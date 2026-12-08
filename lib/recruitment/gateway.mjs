import { createHmac } from "node:crypto";
const sites = {
  HOLDINGS: "",
  ENERGY: "ADESA Energy",
  MEDIA: "ADESA Media",
  SERVICES: "ADESA Solutions",
  DISTRIBUTION: "ADESA Distribution",
  SOLUTIONS: "ADESA Solutions",
};
export function recruitmentConfig(env = process.env) {
  if (
    env.RECRUITMENT_ENABLED !== "true" ||
    (env.RECRUITMENT_GATEWAY_KEY || "").length < 32
  )
    throw Error("Recruitment disabled");
  const backend = new URL(env.RECRUITMENT_BACKEND_URL),
    origin = new URL(env.RECRUITMENT_PUBLIC_ORIGIN);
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
      throw Error("Invalid recruitment origin");
  const site = env.RECRUITMENT_SITE;
  if (!(site in sites)) throw Error("Invalid recruitment site");
  return {
    backend: backend.origin,
    origin: origin.origin,
    key: env.RECRUITMENT_GATEWAY_KEY,
    applicationsEnabled: env.RECRUITMENT_APPLICATIONS_ENABLED === "true",
    subsidiary: sites[site],
    site,
  };
}
export function allowedRecruitment(path, method) {
  if (method === "GET")
    return (
      (path.length === 1 && path[0] === "vacancies") ||
      (path.length === 2 &&
        path[0] === "vacancies" &&
        /^[0-9a-f-]{36}$/.test(path[1]))
    );
  return (
    method === "POST" &&
    path.length === 3 &&
    path[0] === "vacancies" &&
    /^[0-9a-f-]{36}$/.test(path[1]) &&
    path[2] === "applications"
  );
}
export async function recruitmentBody(request) {
  const limit = 4400000;
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new RangeError();
  let size = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new RangeError();
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString("utf8");
}
export function recruitmentClient(request, key) {
  const client =
    process.env.RECRUITMENT_TRUST_PROXY === "true"
      ? request.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
      : "shared";
  return createHmac("sha256", key).update(client).digest("hex");
}
