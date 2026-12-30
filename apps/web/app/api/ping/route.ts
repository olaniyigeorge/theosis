export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const base = (process.env.BACKEND_URL || "http://127.0.0.1:8000").replace(
    /\/(ai\/?)?$/,
    "",
  );
  try {
    const response = await fetch(base + "/ready", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok && (await response.json()).status === "ready") {
      return Response.json({ ok: true });
    }
  } catch {
    console.warn("Backend readiness probe failed");
  }
  return Response.json({ ok: false }, { status: 503 });
}
