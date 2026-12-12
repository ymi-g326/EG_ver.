import { useStyleFeedback } from "./style-feedback";
import type { ListeningMode } from "@/lib/audio-engine";

export default function ListeningSwitch({ mode, onChange }: { mode: ListeningMode; onChange: (mode: ListeningMode) => void }) {
  const feedback = useStyleFeedback();
  const groove = mode === "groove";
  return <button type="button" role="switch" aria-label="GROOVEモード" aria-checked={groove} className="v2-style-switch"
    onClick={event => {
      const next = groove ? "ambient" : "groove";
      onChange(next);
      feedback(next, event.currentTarget);
    }}><span>AMBIENT</span><span>GROOVE</span></button>;
}
