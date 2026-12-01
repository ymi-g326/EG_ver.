/** Original synthesized instruments; field recordings remain a separate layer. */
export type ThemeVoice = "harp" | "water" | "reed" | "staccatoReed" | "wood";
const themes = new Map<string, ThemeVoice>([
  ["vegetated", "reed"], ["ocean", "water"], ["arid", "staccatoReed"], ["mixed", "wood"],
]);
const names: Record<ThemeVoice, string> = {
  harp: "ハープ", water: "海の水滴・泡", reed: "森のリード", staccatoReed: "乾いた大地のスタッカート", wood: "丸い木琴",
};

export function themeForProfile(profile: string): ThemeVoice | null {
  return themes.get(profile) ?? null;
}

export function motifInstrument(profile: string, style: "themed" | "original" = "themed") {
  if (style === "original") return "以前のFM音色";
  const theme = themeForProfile(profile);
  return theme ? names[theme] : "地表のFM音色";
}

/** The short reed leaves space even when the score asks for a sustained note. */
export function soundingDuration(theme: ThemeVoice | null, duration: number) {
  return theme === "staccatoReed" ? Math.min(.15, duration * .38) : duration;
}

/** A finite note with a quiet start/end, deterministic across audition resets. */
export function renderThemeVoice(theme: ThemeVoice, frequency: number, duration: number, sampleRate: number): Float32Array {
  if (![frequency, duration, sampleRate].every(Number.isFinite) || frequency <= 0 || duration <= 0 || sampleRate < 8000 || frequency >= sampleRate * .45) {
    throw new RangeError("Invalid theme voice parameters");
  }
  const seconds = Math.min(3, Math.max(.08, duration));
  const samples = new Float32Array(Math.ceil(seconds * sampleRate));
  const partials = [1, .52, .28, .16, .09, .045];
  let waterPhase = 0;
  let peak = 0;
  const noteSeconds = soundingDuration(theme, seconds);
  const soundingSamples = Math.ceil(noteSeconds * sampleRate);
  const reedAttack = theme === "staccatoReed" ? .0045 : .035;
  for (let i = 0; i < soundingSamples; i++) {
    const t = i / sampleRate;
    const attack = Math.min(1, t / (theme === "harp" ? .003 : .006));
    const release = Math.min(1, (soundingSamples - 1 - i) / (sampleRate * .025));
    let value = 0;
    if (theme === "harp") {
      // Harmonic string body; upper partials die away before the fundamental.
      for (let k = 0; k < partials.length; k++) {
        const harmonic = k + 1;
        if (frequency * harmonic >= sampleRate * .45) break;
        value += partials[k] * Math.sin(2 * Math.PI * frequency * harmonic * t)
          * Math.exp(-(4.2 + k * 1.8) * t / seconds);
      }
      value *= .66;
    } else if (theme === "reed" || theme === "staccatoReed") {
      // Shared reed body with a shallow pitch flutter and a hollow odd harmonic.
      const phase = 2 * Math.PI * frequency * t + .07 * Math.sin(2 * Math.PI * 4.6 * t);
      const overtone = frequency * 3 < sampleRate * .45 ? .23 * Math.sin(3 * phase) : 0;
      const breath = (1 - Math.exp(-t / reedAttack)) * Math.exp(-2.8 * t / noteSeconds);
      const exhale = Math.min(1, (noteSeconds - t) / (.3 * noteSeconds));
      // A brief fifth harmonic gives the tongued onset an edge, then yields to the breath.
      const tongue = theme === "staccatoReed" && frequency * 5 < sampleRate * .45
        ? .32 * Math.sin(5 * phase) * Math.exp(-t / .025) : 0;
      value = (.78 * Math.sin(phase) + overtone + tongue) * breath * exhale;
    } else if (theme === "wood") {
      // A short damped bar. The high strike fades before the rounded fundamental.
      const phase = 2 * Math.PI * frequency * t;
      const strike = frequency * 3.9 < sampleRate * .45 ? .18 * Math.sin(3.9 * phase) * Math.exp(-t / .024) : 0;
      value = .85 * Math.sin(phase) * Math.exp(-t / Math.min(.11, seconds / 5)) + strike;
    } else {
      // A quick upward bubble glide settles onto the musical note within 80 ms.
      const pitch = frequency * (1 - .52 * Math.exp(-t / .014));
      waterPhase += 2 * Math.PI * pitch / sampleRate;
      value = .82 * Math.sin(waterPhase) * Math.exp(-5.5 * t / seconds)
        + .2 * Math.sin(waterPhase * 2.73) * Math.exp(-t / .032);
    }
    samples[i] = value * attack * release;
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  // Preserve normal dynamics while bounding any coincident partial peaks.
  if (peak > .95) for (let i = 0; i < samples.length; i++) samples[i] *= .95 / peak;
  return samples;
}
