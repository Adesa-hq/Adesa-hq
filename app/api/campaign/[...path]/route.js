import { NextResponse } from "next/server";
import {
  COOKIE,
  configuration,
  allowedPath,
  sameOrigin,
  clientKey,
  limitedBody,
  publicOrigin,
} from "@/lib/campaign/gateway.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function gateway(request, context) {
  const { path } = await context.params;
  const headers = {
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  };
  if (!allowedPath(path, request.method))
    return NextResponse.json(
      { message: "Unknown campaign endpoint." },
      { status: 404, headers },
    );
  if (
    request.method !== "GET" &&
    (!sameOrigin(request) ||
      !request.headers.get("content-type")?.startsWith("application/json"))
  )
    return NextResponse.json(
      { message: "Use the campaign form on this website." },
      { status: 403, headers },
    );
  if (request.method === "POST" && path.join("/") === "session/clear") {
    const result = NextResponse.json({ cleared: true }, { headers });
    result.cookies.set(COOKIE, "", {
      httpOnly: true,
      secure: publicOrigin(request).startsWith("https:"),
      sameSite: "strict",
      path: "/api/campaign",
      maxAge: 0,
    });
    return result;
  }
  try {
    const config = configuration();
    const body =
      request.method === "POST" ? await limitedBody(request) : undefined;
    if (body?.length > 12000)
      return NextResponse.json(
        { message: "Request too large." },
        { status: 413, headers },
      );
    const response = await fetch(
      `${config.origin}/api/v1/campaign/public/${path.map(encodeURIComponent).join("/")}`,
      {
        method: request.method,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        body,
        headers: {
          "Content-Type": "application/json",
          "X-Campaign-Gateway": config.key,
          "X-Campaign-Client": clientKey(request, config.key),
          ...(request.cookies.get(COOKIE)?.value
            ? { Authorization: `Bearer ${request.cookies.get(COOKIE).value}` }
            : {}),
        },
      },
    );
    const data = await response.json();
    const session = data.session;
    delete data.session;
    const result = NextResponse.json(data, {
      status: response.status,
      headers,
    });
    if (response.ok && session)
      result.cookies.set(COOKIE, session, {
        httpOnly: true,
        secure: publicOrigin(request).startsWith("https:"),
        sameSite: "strict",
        path: "/api/campaign",
        maxAge: 172800,
      });
    return result;
  } catch (error) {
    if (error instanceof RangeError)
      return NextResponse.json(
        { message: "Request too large." },
        { status: 413, headers },
      );
    return NextResponse.json(
      {
        message:
          "The campaign service is unavailable. Please try again shortly or ask the ADESA team.",
      },
      { status: 503, headers },
    );
  }
}
export const GET = gateway;
export const POST = gateway;
