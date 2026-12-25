import { Layers } from "lucide-react";
import { climateColors, type ClimateMap } from "@/lib/climate-layer";

export type ClimateLayer = {
  enabled: boolean; toggle: () => void; map: ClimateMap | null; status: string;
};
export function ClimateToggle({ layer }: { layer: ClimateLayer }) {
  return <button type="button" aria-pressed={layer.enabled} onClick={layer.toggle}
    title="土地被覆・地表画像・海陸地図から推定した音色の分布（4°間隔）"><Layers size={13}/> CLIMATE <span className="v2-layer-state">{layer.enabled ? "ON" : "OFF"}</span></button>;
}
export function ClimateKey({ layer }: { layer?: ClimateLayer }) {
  if (!layer) return null;
  return <div className="v2-climate-key" aria-label="地表音の分布・凡例" aria-hidden={!layer.enabled}>
    {layer.enabled && (layer.map ? Object.values(climateColors).map(({label,color}) =>
      <span key={label}><i style={{color}}/>{label}</span>) : <span role="status">{layer.status}</span>)}
  </div>;
}
