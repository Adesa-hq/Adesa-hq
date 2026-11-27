import { qrSvg } from "@/lib/campaign/qr.mjs";
export const runtime = "nodejs";
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const slug = params.get("event") || "";
  const disposition = params.get("inline") === "1" ? "inline" : "attachment";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80)
    return new Response("Invalid event", { status: 400 });
  try {
    const origin =
      process.env.CAMPAIGN_PUBLIC_ORIGIN || new URL(request.url).origin;
    const target = `${new URL(origin).origin}/play/${slug}`;
    return new Response(qrSvg(target), {
      headers: {
        "Content-Type": "image/svg+xml",
        "Content-Disposition": `${disposition}; filename=adesa-${slug}-qr.svg`,
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return new Response("Campaign URL is too long for this QR format.", {
      status: 400,
    });
  }
}
