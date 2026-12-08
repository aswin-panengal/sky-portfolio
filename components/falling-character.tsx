"use client";

import { useEffect, useRef } from "react";
import { portrait } from "../content/portfolio";
import { createExperienceFlight } from "./experience-flight";
import {
  baselineOffset,
  bendAt,
  canvasHeight,
  canvasPad,
  canvasWidth,
  expressionScale,
  paintPortrait,
  poseBlend,
  poses,
  seatedCutout,
} from "./fall-artwork";
import { YoyoSpool } from "./yoyo-spool";

type Pose = { x: number; y: number; scale: number; angle: number };
type Beat = Pose & { scroll: number };
type Cue = { start: number; end: number };
type Flight = {
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  beats: Beat[];
  impact: Beat;
  approach: Beat;
  floor: number;
  cues: Cue[];
};

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const mix = (start: number, end: number, time: number) => start + (end - start) * time;
const smoothstep = (value: number) => value * value * (3 - 2 * value);

function artworkAt(cues: Cue[], scroll: number) {
  const from = cues.findIndex(({ end }) => scroll < end);
  if (from < 0) return { from: poses.length - 1, to: poses.length - 1, progress: 0 };
  const { start, end } = cues[from];
  return { from, to: from + 1, progress: smoothstep(clamp((scroll - start) / (end - start))) };
}

// Interpolate neighboring scroll poses with shared tangents so each turn joins smoothly.
function glide(beats: Beat[], scroll: number): Pose {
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

export function FallingCharacter() {
  const layerRef = useRef<HTMLDivElement>(null);
  const airRef = useRef<SVGSVGElement>(null);
  const figureRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const air = airRef.current;
    const figure = figureRef.current;
    const context = canvasRef.current?.getContext("2d");
    const hero = document.querySelector<HTMLElement>(".hero-character");
    const seated = hero?.querySelector<HTMLImageElement>(".hero-seated-art");
    const chair = hero?.querySelector<HTMLImageElement>(".hero-empty-chair");
    const about = document.getElementById("about");
    const work = document.getElementById("work");
    const experience = document.getElementById("experience");
    const contact = document.getElementById("contact");
    const landing = contact?.querySelector<HTMLElement>(".fall-landing");
    const ground = landing?.querySelector<HTMLElement>(".fall-ground");
    if (!layer || !air || !figure || !context || !hero || !seated || !chair || !about || !work || !experience || !contact || !landing || !ground) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const map = experience.querySelector<HTMLElement>(".experience-map");
    const route = map && createExperienceFlight(map);
    const images = new Map<string, HTMLImageElement>();
    const art = poses.map(({ src }) => {
      if (!src) return seated;
      const existing = images.get(src);
      if (existing) return existing;
      const image = new Image();
      images.set(src, image);
      return image;
    });
    const artworkImages = [seated, ...images.values()];
    const silhouette = new Path2D(seatedCutout);
    let routeBounds: ReturnType<NonNullable<typeof route>["measure"]> | undefined;
    let flight: Flight | null = null;
    let frame = 0;
    let current = window.scrollY;
    let previousTime = 0;
    let previousTarget = current;
    let scrollSpeed = 0;
    let lastBend = Number.POSITIVE_INFINITY;
    let lastProgress = -1;
    let lastFrom = -1;
    let lastTo = -1;

    const reset = () => {
      flight = null;
      routeBounds = undefined;
      route?.clear();
      cancelAnimationFrame(frame);
      frame = 0;
      landing.hidden = true;
      layer.hidden = true;
      hero.removeAttribute("data-in-flight");
    };

    const measure = () => {
      if (!motion.matches) {
        reset();
        return;
      }

      const viewportHeight = window.innerHeight;
      routeBounds = route?.measure(viewportHeight);
      images.forEach((image, src) => {
        if (!image.getAttribute("src")) image.src = src;
      });
      if (!chair.naturalWidth || artworkImages.some((image) => !image.naturalWidth)) {
        schedule();
        return;
      }

      landing.hidden = false;
      const rect = seated.getBoundingClientRect();
      const floor = ground.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const mobile = viewportWidth <= 700;
      const documentTop = (element: HTMLElement) => element.getBoundingClientRect().top + window.scrollY;
      const floorY = floor.top + window.scrollY;
      const floorX = floor.left + floor.width / 2;
      const airWidth = Math.min(mobile ? Math.min(116, viewportWidth * 0.36) : 198, viewportHeight * 0.3);
      const landingWidth = Math.min(mobile ? 124 : 194, viewportHeight * 0.4);
      const airScale = Math.min(0.54, airWidth / rect.width);
      const landingScale = Math.min(0.63, landingWidth / rect.width);
      const impactAt = Math.max(1, document.documentElement.scrollHeight - viewportHeight - clamp(viewportHeight * 0.1, 58, 98));
      const approachAt = Math.max(
        impactAt - clamp(viewportHeight * 0.32, 150, 295),
        Math.min((routeBounds?.end ?? 0) + 80, impactAt - 115),
      );
      const aboutBeat = documentTop(about) - viewportHeight * 0.42;
      const workBeat = documentTop(work) - viewportHeight * 0.18;
      const experienceBeat = Math.min(documentTop(experience) - viewportHeight * 0.19, (routeBounds?.start ?? Infinity) - 70, approachAt - 170);
      const routeStart = routeBounds?.start ?? experienceBeat;
      const routeEnd = routeBounds?.end ?? approachAt;
      const contactBeat = Math.max(documentTop(contact) - viewportHeight * 0.52, (routeBounds?.end ?? -Infinity) + 45);
      const beats: Beat[] = [];

      const add = (at: number, x: number, y: number, scale: number, angle: number) => {
        const previous = beats.at(-1)?.scroll ?? -1;
        beats.push({ scroll: Math.max(previous + 1, at), x, y, scale, angle });
      };

      const seatBottom = rect.bottom + window.scrollY;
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

      flight = {
        width: rect.width, height: rect.height, viewportWidth, viewportHeight,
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
          { start: impactAt, end: impactAt + 18 },
        ],
      };
      figure.style.width = `${rect.width}px`;
      current = window.scrollY;
      previousTarget = current;
      scrollSpeed = 0;
      previousTime = 0;
      schedule();
    };

    function schedule() {
      if (!frame && (flight || routeBounds)) frame = requestAnimationFrame(render);
    }

    function render(now: number) {
      frame = 0;
      if (!figure || !layer || !air || !hero || !landing || !context) return;
      const target = window.scrollY;
      const elapsed = previousTime ? clamp((now - previousTime) / 16.67, 0.6, 3) : 1;
      previousTime = now;
      scrollSpeed = mix(scrollSpeed, clamp((target - previousTarget) / (40 * elapsed), -1, 1), 0.44);
      previousTarget = target;
      const difference = target - current;
      current = Math.abs(difference) < 0.42
        ? target
        : current + difference * (1 - 0.73 ** elapsed);
      const moving = Math.abs(target - current) >= 0.42 || Math.abs(scrollSpeed) > 0.015;
      const visible = target > 30;
      const routePoint = routeBounds ? route?.draw(visible ? current : target) : undefined;
      if (!flight) {
        if (moving) schedule();
        return;
      }
      const { width, height, viewportWidth, viewportHeight, beats, approach, impact, floor, cues } = flight;
      layer.hidden = !visible;
      hero.toggleAttribute("data-in-flight", visible);
      if (!visible) {
        current = target;
        landing.style.setProperty("--splash-opacity", "0");
        return;
      }

      // Stay locked to the original art during the hero handoff and to the
      // document's floor once the shoes have reached it.
      const scroll = Math.min(current, target) < 100 ? target : current;
      const nearFloor = clamp((scroll - approach.scroll) / Math.max(1, impact.scroll - approach.scroll));
      const contacted = scroll >= impact.scroll;
      const rebound = clamp((scroll - impact.scroll) / 68);
      const bounce = Math.sin(rebound * Math.PI) * (1 - rebound);
      const artwork = artworkAt(cues, scroll);
      const before = poses[artwork.from];
      const after = poses[artwork.to];
      const tumble = mix(Number(before.name === "tumble"), Number(after.name === "tumble"), artwork.progress);
      let pose: Pose;

      if (contacted) {
        pose = { ...impact, y: floor - target - bounce * 10, angle: impact.angle + bounce * 5 };
      } else if (scroll >= approach.scroll) {
        const drop = nearFloor * nearFloor;
        pose = {
          x: mix(approach.x, impact.x, nearFloor),
          y: Math.min(mix(approach.y, impact.y, drop), floor - target),
          scale: mix(approach.scale, impact.scale, drop),
          angle: mix(approach.angle, impact.angle, drop),
        };
      } else {
        pose = glide(beats, scroll);
        if (routePoint && routeBounds && routePoint.progress > 0 && routePoint.progress < 1) {
          const { progress, bank, x, crossTrack } = routePoint;
          const blend = smoothstep(clamp(Math.min(
            (scroll - routeBounds.start) / 140,
            (routeBounds.end - scroll) / 92,
            (approach.scroll - scroll) / 100,
          )));
          const lift = Math.sin(progress * Math.PI * 4);
          const outsideTurn = Math.min(180, viewportWidth * 0.125) * clamp((crossTrack - 0.5) / 0.19, -1, 1);
          pose = {
            x: mix(pose.x, x + outsideTurn, blend),
            y: mix(pose.y, viewportHeight * 0.52 + lift * 27, blend),
            scale: mix(pose.scale, pose.scale * (0.9 + lift * 0.09 + tumble * 0.18), blend),
            angle: mix(pose.angle, bank * 0.63 + lift * 8 + tumble * 12, blend),
          };
        }
      }

      const released = clamp((scroll - 55) / 280);
      const drift = scrollSpeed * released * (1 - nearFloor);
      const angle = pose.angle - drift * 18;
      const turn = angle * Math.PI / 180;
      // A small scale boost makes the stronger expressions easier to read mid-fall.
      const emphasis = mix(expressionScale[before.name], expressionScale[after.name], artwork.progress);
      const scale = clamp(pose.scale * (1 + emphasis * released * (1 - nearFloor)), 0.14, 1);
      const squash = contacted ? (1 - rebound) ** 3 : 0;
      const stretch = Math.max(0, drift) * 0.055;
      const scaleX = scale * (1 + 0.08 * squash);
      const scaleY = scale * (1 - 0.095 * squash + stretch);
      const pivot = height * scale * 0.47;
      const sin = Math.sin(turn);
      const cos = Math.cos(turn);
      const pivotX = -sin * pivot;
      const pivotY = (cos - 1) * pivot;
      const artworkWidth = width * (1 + 2 * canvasPad / canvasWidth) * scaleX;
      const artworkHeight = height * scaleY;
      const airborneClearance = (Math.abs(cos) * artworkHeight + Math.abs(sin) * artworkWidth) / 2
        - pivotY + cos * artworkHeight / 2 + 12;
      const freeY = pose.y + drift * Math.min(73, viewportHeight * 0.16);
      const keepInView = smoothstep(clamp((scroll - 118) / 170)) * (1 - nearFloor);
      const y = Math.min(mix(freeY, Math.max(freeY, airborneClearance), keepInView), viewportHeight - 10);
      const turnedHalfWidth = (Math.abs(cos) * artworkWidth + Math.abs(sin) * artworkHeight) / 2;
      const centerShiftX = pivotX + sin * artworkHeight / 2;
      const fittedInset = turnedHalfWidth + Math.abs(centerShiftX) + 6;
      const normalInset = Math.hypot(width, height) * scale * 0.42 + 4;
      const inset = Math.min(viewportWidth / 2, mix(normalInset, fittedInset, keepInView));
      const x = clamp(pose.x, inset, viewportWidth - inset);
      figure.style.transform = `translate3d(${x - width / 2 + pivotX}px, ${y - height + pivotY}px, 0) rotate(${angle}deg) scale(${scaleX}, ${scaleY})`;

      const landingMotion = smoothstep(nearFloor);
      const airborne = smoothstep(released) * (1 - landingMotion);
      const windSpeed = clamp(scrollSpeed * 1.6 + Math.max(0, difference) / 160);
      const airflow = airborne * mix(0.43, 0.78, windSpeed);
      const streaming = airflow > 0.015;
      air.toggleAttribute("data-streaming", streaming);
      air.style.opacity = String(streaming ? airflow : 0);
      air.style.transform = `translate3d(${x}px, ${y - pivot}px, 0) translate(-50%, -50%) rotate(${angle * 0.22}deg) scale(${width * scale / 150})`;
      layer.toggleAttribute("data-near-floor", nearFloor > 0.3);

      // Keep the seated handoff soft. Airborne poses switch as a whole so limbs never double up.
      const frameIndex = artwork.progress < 0.5 ? artwork.from : artwork.to;
      const { from, to, progress } = artwork.from === 0
        ? artwork
        : { from: frameIndex, to: frameIndex, progress: 0 };
      const outgoing = poses[from];
      const incoming = poses[to];
      const beforeHandY = outgoing.hand[1] + baselineOffset(from);
      const afterHandY = incoming.hand[1] + baselineOffset(to);
      const lean = contacted ? bounce * 8 : (Math.sin(turn) * 8 + drift * 9) * released;
      const bandWidth = 0.21;
      const head = mix(outgoing.head, incoming.head, poseBlend(progress, 0.12, bandWidth));
      const beforeHeadShift = (head - outgoing.head) * canvasWidth;
      const afterHeadShift = (head - incoming.head) * canvasWidth;
      if (Math.abs(lean - lastBend) > 0.23 || progress !== lastProgress || from !== lastFrom || to !== lastTo) {
        paintPortrait(context,
          { image: art[from], offsetY: baselineOffset(from), headShift: beforeHeadShift },
          { image: art[to], offsetY: baselineOffset(to), headShift: afterHeadShift },
          silhouette, from === 0, progress, lean, bandWidth);
        lastBend = lean;
        lastProgress = progress;
        lastFrom = from;
        lastTo = to;
      }
      const handBlend = poseBlend(progress, (beforeHandY + afterHandY) / 2, bandWidth);
      const handY = mix(beforeHandY, afterHandY, handBlend);
      const beforeHandX = outgoing.hand[0] + bendAt(beforeHandY, beforeHeadShift + (from === 0 ? 0 : lastBend)) / canvasWidth;
      const afterHandX = incoming.hand[0] + bendAt(afterHandY, afterHeadShift + lastBend) / canvasWidth;
      const handX = mix(beforeHandX, afterHandX, handBlend);
      const stringLength = mix(outgoing.string, incoming.string, handBlend) + Math.abs(drift) * 18;
      const swing = mix(outgoing.swing, incoming.swing, handBlend);
      figure.style.setProperty("--fall-hand-x", `${100 * handX}%`);
      figure.style.setProperty("--fall-hand-y", `${100 * handY}%`);
      figure.style.setProperty("--fall-string-length", `${contacted ? 49 + bounce * 28 : stringLength}%`);
      figure.style.setProperty("--fall-string-angle", `${contacted ? swing + bounce * 45 : swing - Math.sin(turn) * 24 - drift * 36 + Math.sin(scroll / 134) * 9}deg`);
      layer.toggleAttribute("data-yoyo-moving", airborne + landingMotion > 0.015);
      figure.style.setProperty("--fall-yoyo-sway", `${airborne * 14 + landingMotion * 10}deg`);
      figure.style.setProperty("--fall-yoyo-travel", `${airborne * 17 + landingMotion * 25}%`);
      landing.style.setProperty("--splash-opacity", contacted ? String(mix(0.28, 1, clamp(rebound * 1.8))) : "0");
      landing.style.setProperty("--splash-scale", String(mix(0.32, 1, clamp(rebound * 1.8))));
      if (moving) schedule();
    }

    artworkImages.forEach((image) => image.addEventListener("load", measure));
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(contact);
    resize.observe(work);
    resize.observe(about);
    resize.observe(experience);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    motion.addEventListener("change", measure);
    chair.addEventListener("load", measure);
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      motion.removeEventListener("change", measure);
      chair.removeEventListener("load", measure);
      artworkImages.forEach((image) => image.removeEventListener("load", measure));
      reset();
    };
  }, []);

  return (
    <div className="fall-layer" ref={layerRef} aria-hidden="true" hidden>
      <svg ref={airRef} className="fall-air" viewBox="0 0 200 220" fill="none">
        <path d="M26 85C22 69 18 61 19 44" />
        <path d="M42 139C36 123 37 110 32 100" />
        <path d="M17 175C14 168 12 161 12 154" />
        <path d="M170 79C173 64 180 55 180 36" />
        <path d="M183 152C188 139 189 127 190 115" />
        <path d="M157 192C160 185 163 176 164 166" />
      </svg>
      <div className="fall-figure" ref={figureRef} style={{ aspectRatio: `${portrait.width} / ${portrait.height}` }}>
        <canvas
          className="fall-portrait"
          ref={canvasRef}
          width={canvasWidth + 2 * canvasPad}
          height={canvasHeight}
          style={{ width: `${(1 + 2 * canvasPad / canvasWidth) * 100}%`, left: `${-canvasPad / canvasWidth * 100}%` }}
        />
        <span className="character-yoyo fall-yoyo">
          <span className="yoyo-line">
            <span className="yoyo-string" />
            <span className="yoyo-handle"><YoyoSpool /></span>
          </span>
        </span>
      </div>
    </div>
  );
}
