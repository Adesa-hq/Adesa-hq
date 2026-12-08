import { NextResponse } from "next/server";
import {
  recruitmentConfig,
  allowedRecruitment,
  recruitmentBody,
  recruitmentClient,
} from "@/lib/recruitment/gateway.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handler(request, context) {
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  try {
    const config = recruitmentConfig();
    const { path } = await context.params;
    if (!allowedRecruitment(path, request.method))
      return NextResponse.json(
        { message: "Not found" },
        { status: 404, headers },
      );
    if (request.method === "POST" && !config.applicationsEnabled)
      return NextResponse.json(
        { message: "Applications are not open yet." },
        { status: 403, headers },
      );
    if (
      request.method === "POST" &&
      (request.headers.get("origin") !== config.origin ||
        request.headers.get("sec-fetch-site") === "cross-site" ||
        !request.headers.get("content-type")?.startsWith("application/json"))
    )
      return NextResponse.json(
        { message: "Use the official careers form." },
        { status: 403, headers },
      );
    const backendHeaders = {
      "Content-Type": "application/json",
      "X-Recruitment-Gateway": config.key,
      "X-Recruitment-Client": recruitmentClient(request, config.key),
    };
    const options = {
      cache: "no-store",
      redirect: "error",
      headers: backendHeaders,
      signal: AbortSignal.timeout(40000),
    };
    // The website supplies the subsidiary; visitors cannot change it in a URL/body.
    if (config.subsidiary && path.length >= 2) {
      const check = await fetch(
        `${config.backend}/api/v1/recruitment/public/vacancies/${path[1]}`,
        options,
      );
      if (!check.ok)
        return NextResponse.json(
          { message: "This vacancy is unavailable." },
          { status: 404, headers },
        );
      const vacancy = await check.json();
      if (vacancy.subsidiary !== config.subsidiary)
        return NextResponse.json(
          { message: "This vacancy belongs to another subsidiary." },
          { status: 404, headers },
        );
    }
    const query = new URLSearchParams();
    if (path.length === 1) {
      query.set(
        "subsidiary",
        config.subsidiary ||
          request.nextUrl.searchParams.get("subsidiary") ||
          "",
      );
      query.set(
        "search",
        (request.nextUrl.searchParams.get("search") || "").slice(0, 150),
      );
    }
    const response = await fetch(
      `${config.backend}/api/v1/recruitment/public/${path.join("/")}?${query}`,
      {
        ...options,
        method: request.method,
        body:
          request.method === "POST"
            ? await recruitmentBody(request)
            : undefined,
      },
    );
    return NextResponse.json(await response.json(), {
      status: response.status,
      headers,
    });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof RangeError
            ? "The application exceeds the allowed upload size."
            : "Careers are temporarily unavailable. Please try again later.",
      },
      { status: error instanceof RangeError ? 413 : 503, headers },
    );
  }
}
export const GET = handler;
export const POST = handler;
