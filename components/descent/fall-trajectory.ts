import { poses } from "./fall-artwork";

export type Pose = { x: number; y: number; scale: number; angle: number };
type Beat = Pose & { scroll: number };
type Cue = { start: number; end: number };
export type Flight = {
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  lightweightArtwork: boolean;
  beats: Beat[];
  impact: Beat;
  approach: Beat;
  floor: number;
  cues: Cue[];
};

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
export const mix = (start: number, end: number, time: number) => start + (end - start) * time;
export const smoothstep = (value: number) => value * value * (3 - 2 * value);

export function artworkAt(cues: Cue[], scroll: number) {
  const from = cues.findIndex(({ end }) => scroll < end);
  if (from < 0) return { from: poses.length - 1, to: poses.length - 1, progress: 0 };
  const { start, end } = cues[from];
  return { from, to: from + 1, progress: smoothstep(clamp((scroll - start) / (end - start))) };
}

// Interpolate neighboring scroll poses with shared tangents so each turn joins smoothly.
export function glide(beats: Beat[], scroll: number): Pose {
  const index = beats.findIndex((beat) => beat.scroll >= scroll);
  if (index <= 0) return beats[index === 0 ? 0 : beats.length - 1];
  const from = beats[index - 1];
  const to = beats[index];
  const before = beats[index - 2] ?? from;
  const after = beats[index + 1] ?? to;
  const length = to.scroll - from.scroll;
  const t = clamp((scroll - from.scroll) / length);
  const smooth = smoothstep(t);

  function interpolate(key: keyof Pose) {
    const startTangent = (to[key] - before[key]) / (to.scroll - before.scroll) * length;
    const endTangent = (after[key] - from[key]) / (after.scroll - from.scroll) * length;
    return mix(from[key], to[key], smooth) + t * (1 - t)
      * ((1 - t) * startTangent - t * endTangent);
  }

  return { x: interpolate("x"), y: interpolate("y"), scale: interpolate("scale"), angle: interpolate("angle") };
}

type FlightLayout = {
  rect: DOMRectReadOnly;
  floor: DOMRectReadOnly;
  sectionTops: { about: number; work: number; experience: number; contact: number };
  routeBounds?: { start: number; end: number };
  viewportWidth: number;
  viewportHeight: number;
  documentHeight: number;
  scroll: number;
  coarsePointer: boolean;
};

// Convert measured layout into scroll cues. The frame loop uses this snapshot
// until the layout changes, so it does not have to remeasure the page on scroll.
export function createFallTrajectory({
  rect, floor, sectionTops, routeBounds, viewportWidth, viewportHeight, documentHeight, scroll, coarsePointer,
}: FlightLayout): Flight {
  const mobile = viewportWidth <= 700;
  const floorY = floor.top + scroll;
  const floorX = floor.left + floor.width / 2;
  const airWidth = Math.min(mobile ? Math.min(116, viewportWidth * 0.36) : 198, viewportHeight * 0.3);
  const landingWidth = Math.min(mobile ? 124 : 194, viewportHeight * 0.4);
  const airScale = Math.min(0.54, airWidth / rect.width);
  const landingScale = Math.min(0.63, landingWidth / rect.width);
  const impactAt = Math.max(1, documentHeight - viewportHeight - clamp(viewportHeight * 0.1, 58, 98));
  const approachAt = Math.max(
    impactAt - clamp(viewportHeight * 0.32, 150, 295),
    Math.min((routeBounds?.end ?? 0) + 80, impactAt - 115),
  );
  const aboutBeat = sectionTops.about - viewportHeight * 0.42;
  const workBeat = sectionTops.work - viewportHeight * 0.18;
  const experienceBeat = Math.min(sectionTops.experience - viewportHeight * 0.19, (routeBounds?.start ?? Infinity) - 70, approachAt - 170);
  const routeStart = routeBounds?.start ?? experienceBeat;
  const routeEnd = routeBounds?.end ?? approachAt;
  const contactBeat = Math.max(sectionTops.contact - viewportHeight * 0.52, (routeBounds?.end ?? -Infinity) + 45);
  const beats: Beat[] = [];

  const add = (at: number, x: number, y: number, scale: number, angle: number) => {
    const previous = beats.at(-1)?.scroll ?? -1;
    beats.push({ scroll: Math.max(previous + 1, at), x, y, scale, angle });
  };

  const seatBottom = rect.bottom + scroll;
  const seatX = rect.left + rect.width / 2;
  add(0, seatX, seatBottom, 1, 0);
  add(42, seatX, seatBottom - 42, 1, 0);
  add(118, seatX + viewportWidth * 0.055, seatBottom - 63, 0.88, -10);
  add(aboutBeat,
    viewportWidth * (mobile ? 0.87 : 0.81), viewportHeight * (mobile ? 0.57 : 0.69), airScale * 1.25, -13);
  add(workBeat, viewportWidth * 0.89, viewportHeight * (mobile ? 0.26 : 0.31), airScale * 1.1, 10);
  add(mix(workBeat, experienceBeat, 0.56),
    viewportWidth * 0.90, viewportHeight * (mobile ? 0.36 : 0.39), airScale * 1.07, -4);
  add(experienceBeat,
    viewportWidth * (mobile ? 0.91 : 0.87), viewportHeight * 0.53, airScale * 0.91, -12);
  add(Math.min(contactBeat, approachAt - 72),
    viewportWidth * (mobile ? 0.82 : 0.58), viewportHeight * 0.51, airScale * 1.08, 14);
  add(approachAt, floorX + (mobile ? 22 : 38),
    Math.min(viewportHeight * 0.53, floorY - impactAt - 54), landingScale * 0.92, -9);

  return {
    width: rect.width, height: rect.height, viewportWidth, viewportHeight,
    lightweightArtwork: mobile || coarsePointer,
    beats, floor: floorY, approach: beats[beats.length - 1],
    impact: { scroll: impactAt, x: floorX, y: floorY - impactAt, scale: landingScale, angle: 0 },
    // Pose cues follow section positions on resize.
    cues: [
      { start: 42, end: 116 },
      { start: Math.max(145, aboutBeat * 0.34), end: Math.max(210, aboutBeat * 0.70) },
      { start: mix(aboutBeat, workBeat, 0.62), end: mix(aboutBeat, workBeat, 0.78) },
      { start: mix(workBeat, experienceBeat, 0.21), end: mix(workBeat, experienceBeat, 0.39) },
      { start: mix(workBeat, experienceBeat, 0.64), end: mix(workBeat, experienceBeat, 0.83) },
      { start: mix(routeStart, routeEnd, 0.24), end: mix(routeStart, routeEnd, 0.35) },
      { start: mix(routeStart, routeEnd, 0.41), end: mix(routeStart, routeEnd, 0.49) },
      { start: mix(routeStart, routeEnd, 0.64), end: mix(routeStart, routeEnd, 0.75) },
      // Airborne poses switch at the midpoint of each cue.
      { start: impactAt - 9, end: impactAt + 9 },
    ],
  };
}
