import { treeCoverAt } from "./worldcover";
import { isLandAt } from "./land-mask";
import { analyzeReadWindow, chooseGround } from "./surface-analysis";

export const climateColors = {
  arid: { label: "Dry", color: "#ff9647" },
  mixed: { label: "Land", color: "#c489ff" },
  vegetated: { label: "Forest", color: "#64fa89" },
  ocean: { label: "Ocean", color: "#4166b6" },
} as const;

export type ClimatePoint = { east: number; north: number; front: number };
export type ClimateGroup = { color: string; dots: ClimatePoint[]; path: string };
export type ClimateMap = ClimateGroup[];

// Each dot represents an independent sample. LIVE may retain a previous reading under cloud.
export async function sampleClimate(image: HTMLImageElement, signal: AbortSignal): Promise<ClimateMap> {
  const source = document.createElement("canvas");
  source.width = source.height = 40;
  const ctx = source.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("地表画像を解析できません");
  const groups = new Map(Object.entries(climateColors).map(([key, {color}]) =>
    [key, {color, dots: [] as ClimatePoint[], path: ""}]));
  const w = image.naturalWidth, h = image.naturalHeight, size = Math.max(16, w / 60);
  const rad = Math.PI / 180;
  let sliceStart = performance.now();
  for (let lat = 88; lat > -90; lat -= 4) {
    const north = Math.sin(lat * rad), radius = Math.cos(lat * rad);
    const y = Math.min(h - size, Math.max(0, (90 - lat) / 180 * h - size / 2));
    for (let lon = -178; lon < 180; lon += 4) {
      if (performance.now() - sliceStart > 6) {
        await new Promise(resolve => setTimeout(resolve, 0));
        sliceStart = performance.now();
      }
      signal.throwIfAborted();
      let profile = "ocean";
      if (isLandAt(lat, lon)) {
        const x = Math.min(w - size, Math.max(0, (lon + 180) / 360 * w - size / 2));
        ctx.drawImage(image, x, y, size, size, 0, 0, 40, 40);
        const reading = analyzeReadWindow(ctx.getImageData(0, 0, 40, 40).data, 40);
        profile = chooseGround(true, reading.features, undefined, treeCoverAt(lat, lon)).profile;
      }
      const group = groups.get(profile)!;
      group.dots.push({ east: radius * Math.sin(lon * rad), north, front: radius * Math.cos(lon * rad) });
      group.path += `M${((lon+180)/3.6).toFixed(2)} ${((90-lat)/1.8).toFixed(2)}h.01`;
    }
  }
  return [...groups.values()];
}

export function paintClimate(ctx: CanvasRenderingContext2D, groups: ClimateMap, lon: number, lat: number, radius: number) {
  const rad = Math.PI / 180, sinLon = Math.sin(lon*rad), cosLon = Math.cos(lon*rad);
  const sinLat = Math.sin(lat*rad), cosLat = Math.cos(lat*rad);
  const dot = Math.max(1, radius * .009);
  for (const group of groups) {
    ctx.fillStyle = group.color;
    ctx.beginPath();
    for (const p of group.dots) {
      const front = p.front*cosLon + p.east*sinLon;
      if (p.north*sinLat + front*cosLat < 0) continue;
      const x = (p.east*cosLon - p.front*sinLon)*radius;
      const y = (front*sinLat - p.north*cosLat)*radius;
      ctx.rect(x-dot, y-dot, 2*dot, 2*dot);
    }
    ctx.fill();
  }
}
