// Cache-Control policy of the app (TG-LOAD-017). API routes set their own `no-store`.
export const HTML_CACHE = "no-cache, no-store, must-revalidate";
export const ASSET_CACHE = "public, max-age=31536000, immutable";

/** Hashed build files live under /assets/ (or /_build/assets/ behind some hosts). */
export const isBuildAsset = (pathname: string) => pathname.startsWith("/assets/") || pathname.startsWith("/_build/assets/");

/** Header value for a response, or null to leave the response as it is. */
export function cacheControlFor(pathname: string, contentType: string | null, status = 200): string | null {
  if ((contentType ?? "").toLowerCase().includes("text/html")) return HTML_CACHE;
  if (isBuildAsset(pathname) && status < 400) return ASSET_CACHE;
  return null;
}

export function withCacheControl(request: Request, response: Response): Response {
  const value = cacheControlFor(new URL(request.url).pathname, response.headers.get("content-type"), response.status);
  if (!value) return response;
  try {
    response.headers.set("cache-control", value);
    return response;
  } catch {
    // immutable headers: copy the response
    const headers = new Headers(response.headers);
    headers.set("cache-control", value);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
}
