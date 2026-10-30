/** Preview documents remain untracked even without an authenticated cookie. */
export function previewTraffic(request: Request) {
  try {
    const source = new URL(request.headers.get("referer") ?? "");
    return (
      source.host === request.headers.get("host") &&
      source.pathname.startsWith("/preview/")
    );
  } catch {
    return false;
  }
}

/** Exclude speculative requests, RSC reads, link scanners and known crawlers. */
export function speculativeTraffic(request: Request) {
  return (
    new URL(request.url).searchParams.has("_rsc") ||
    request.headers.has("next-router-prefetch") ||
    request.headers.has("next-router-segment-prefetch") ||
    request.headers.has("rsc") ||
    /prefetch|prerender/i.test(
      `${request.headers.get("purpose") ?? ""} ${request.headers.get("sec-purpose") ?? ""}`,
    ) ||
    /bot|crawler|spider|slurp|facebookexternalhit|whatsapp|telegrambot/i.test(
      request.headers.get("user-agent") ?? "",
    )
  );
}

/** Native links work without click handlers, including new tabs and mobile. */
export function isOutboundNavigation(request: Request) {
  const mode = request.headers.get("sec-fetch-mode");
  const destination = request.headers.get("sec-fetch-dest");
  const user = request.headers.get("sec-fetch-user");
  return (
    request.method === "GET" &&
    !speculativeTraffic(request) &&
    !!request.headers.get("accept")?.includes("text/html") &&
    (!mode || mode === "navigate") &&
    (!destination || destination === "document") &&
    (!user || user === "?1")
  );
}
