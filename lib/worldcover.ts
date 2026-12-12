import { worldCoverRuns } from "../data/worldcover-2021-grid";

// 0.5° cells, ordered west-to-east and north-to-south. Decode once for the
// globe, map and audio engine; no requests during playback or scratching.
const columns = 720, rows = 360;
const grid = new Uint8Array(columns * rows);
const runs = atob(worldCoverRuns);
let offset = 0;
for (let i = 0; i < runs.length; i += 2) {
  const count = runs.charCodeAt(i), value = runs.charCodeAt(i + 1);
  grid.fill(value, offset, offset + count);
  offset += count;
}
if (offset !== grid.length) throw new Error("Incomplete WorldCover grid");

export type TreeCover = { percent: number; majority: boolean };
export function treeCoverAt(latitude: number, longitude: number): TreeCover | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90) return null;
  const x = Math.floor((((longitude + 180) % 360 + 360) % 360) * 2);
  const y = Math.min(rows - 1, Math.floor((90 - latitude) * 2));
  const value = grid[y * columns + x];
  return value === 255 ? null : { percent: value >> 1, majority: (value & 1) === 1 };
}
