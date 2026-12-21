import { publicDataCors } from "@/lib/public-data-cors";
import { NextResponse } from "next/server";
import { hasJpegEnvelope, nasaImageUrl } from "@/lib/image-recovery";

function observationDate() {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - 2);
  return date.toISOString().slice(0, 10);
}

async function getData() {
  const date = observationDate();
  try {
    const source = nasaImageUrl(date);
    const response = await fetch(source, {
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 21600 },
    });
    if (!response.ok) throw new Error(`NASA GIBS ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!response.headers.get("content-type")?.toLowerCase().startsWith("image/jpeg") || !hasJpegEnvelope(bytes)) {
      throw new Error("NASA GIBS returned invalid or incomplete imagery");
    }
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": response.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400",
        "X-Earth-Observation-Date": date,
        "X-Earth-Imagery-Source": "NASA GIBS / VIIRS NOAA-20",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "EARTH IMAGERY UNAVAILABLE",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function GET() { return publicDataCors(await getData()); }
