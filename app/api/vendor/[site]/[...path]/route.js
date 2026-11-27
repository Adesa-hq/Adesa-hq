import { NextResponse } from "next/server";
import {
  settings,
  allowed,
  boundedBody,
  client,
} from "@/lib/vendor/gateway.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function gateway(request, context) {
  const headers = {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
  try {
    const config = settings(request);
    const { site: raw, path } = await context.params;
    const site = raw.toUpperCase();
    if (!allowed(site, path, request.method, config.site))
      return NextResponse.json(
        { message: "Invalid vendor endpoint." },
        { status: 404, headers },
      );
    if (
      request.method !== "GET" &&
      (request.headers.get("origin") !== config.origin ||
        request.headers.get("sec-fetch-site") === "cross-site" ||
        !request.headers.get("content-type")?.startsWith("application/json"))
    )
      return NextResponse.json(
        { message: "Use the authorised vendor registration page." },
        { status: 403, headers },
      );
    const cookie = `adesa_vendor_${site.toLowerCase()}`;
    const response = await fetch(
      `${config.backend}/api/v1/vendor/public/${path.join("/")}`,
      {
        method: request.method,
        body: request.method === "GET" ? undefined : await boundedBody(request),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(40000),
        headers: {
          "Content-Type": "application/json",
          "X-Vendor-Gateway": config.key,
          "X-Vendor-Site": site,
          "X-Vendor-Client": client(request, config.key),
          ...(request.cookies.get(cookie)?.value
            ? { Authorization: `Bearer ${request.cookies.get(cookie).value}` }
            : {}),
        },
      },
    );
    const data = response.status === 204 ? {} : await response.json();
    const credential = data.session;
    delete data.session;
    const result = NextResponse.json(data, {
      status: response.status === 204 ? 200 : response.status,
      headers,
    });
    if (response.ok && credential)
      result.cookies.set(cookie, credential, {
        httpOnly: true,
        secure: config.origin.startsWith("https:"),
        sameSite: "strict",
        path: `/api/vendor/${site}`,
        maxAge: 86400,
      });
    return result;
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof RangeError
            ? "File chunk is too large."
            : "Vendor registration is temporarily unavailable. Please contact your ADESA administrator.",
      },
      { status: error instanceof RangeError ? 413 : 503, headers },
    );
  }
}
export const GET = gateway;
export const POST = gateway;
