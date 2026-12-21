const RETRY_DELAYS = [2_000, 5_000, 15_000, 30_000] as const;

/** Both the proxy and the browser fallback must sample the same observation. */
export function nasaImageUrl(date: string) {
  const params = new URLSearchParams({
    SERVICE: "WMS", REQUEST: "GetMap", VERSION: "1.1.1",
    LAYERS: "VIIRS_NOAA20_CorrectedReflectance_TrueColor", STYLES: "",
    FORMAT: "image/jpeg", TRANSPARENT: "false", HEIGHT: "720", WIDTH: "1440",
    SRS: "EPSG:4326", BBOX: "-180,-90,180,90", TIME: date,
  });
  return `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?${params}`;
}

export function retryImageUrl(proxy: string, date: string, failures: number, attempt: number) {
  // Alternate routes for Pages. Same-origin deployments keep their proxy.
  if (proxy.startsWith("https://") && failures % 2 === 1) return nasaImageUrl(date);
  return `${proxy}?retry=${attempt}`;
}

/** Four bounded retries, then leave the explicit retry/LOCAL controls available. */
export function imageRetryDelay(failures: number): number | null {
  return RETRY_DELAYS[failures - 1] ?? null;
}

/** A cached failed image may report through both the DOM event and mount check. */
export class ImageFailureCounter {
  private attempt: number | null = null;
  private failures = 0;
  report(attempt: number): number | null {
    if (this.attempt === attempt) return null;
    this.attempt = attempt;
    return ++this.failures;
  }
  reset() { this.attempt = null; this.failures = 0; }
}

/** Reject error documents and truncated downloads before caching them as imagery. */
export function hasJpegEnvelope(bytes: Uint8Array): boolean {
  return bytes.length >= 64 && bytes[0] === 0xff && bytes[1] === 0xd8
    && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}
