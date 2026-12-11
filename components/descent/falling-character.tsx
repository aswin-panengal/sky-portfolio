"use client";

import { useEffect, useRef } from "react";
import { portrait } from "../../content/portfolio";
import { createExperienceFlight } from "../experience/experience-flight";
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
import { YoyoSpool } from "../shared/yoyo-spool";
import { artworkAt, clamp, createFallTrajectory, glide, mix, smoothstep, type Flight, type Pose } from "./fall-trajectory";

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
    const touch = window.matchMedia("(pointer: coarse)");
    const map = experience.querySelector<HTMLElement>(".experience-map");
    const route = map && createExperienceFlight(map);
    const images = new Map<string, HTMLImageElement>();
    const art = poses.map(({ src }) => {
      if (!src) return seated;
      const existing = images.get(src);
      if (existing) return existing;
      // The preloaded hero portrait has priority over the canvas-only poses.
      const image = new Image();
      image.fetchPriority = "low";
      images.set(src, image);
      return image;
    });
    const artworkImages = [seated, ...images.values()];
    const silhouette = new Path2D(seatedCutout);
    let routeBounds: ReturnType<NonNullable<typeof route>["measure"]> | undefined;
    let flight: Flight | null = null;
    let frame = 0;
    let measurementFrame = 0;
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
      contact.removeAttribute("data-fall-ready");
      contact.removeAttribute("data-fall-landed");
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
      const scroll = window.scrollY;
      const documentTop = (element: HTMLElement) => element.getBoundingClientRect().top + scroll;
      flight = createFallTrajectory({
        rect,
        floor,
        sectionTops: {
          about: documentTop(about),
          work: documentTop(work),
          experience: documentTop(experience),
          contact: documentTop(contact),
        },
        routeBounds,
        viewportWidth,
        viewportHeight,
        documentHeight: document.documentElement.scrollHeight,
        scroll,
        coarsePointer: touch.matches,
      });
      contact.setAttribute("data-fall-ready", "");
      figure.style.width = `${rect.width}px`;
      current = window.scrollY;
      previousTarget = current;
      scrollSpeed = 0;
      previousTime = 0;
      schedule();
    };

    // Images and resize observers can notify together. Read layout once per frame.
    function scheduleMeasurement() {
      if (measurementFrame) return;
      measurementFrame = requestAnimationFrame(() => {
        measurementFrame = 0;
        measure();
      });
    }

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
      const { width, height, viewportWidth, viewportHeight, lightweightArtwork, beats, approach, impact, floor, cues } = flight;
      layer.hidden = !visible;
      hero.toggleAttribute("data-in-flight", visible);
      if (!visible) {
        current = target;
        contact?.removeAttribute("data-fall-landed");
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
      layer.toggleAttribute("data-airborne", airborne > 0);
      layer.style.setProperty("--fall-drift-strength", String(airborne));
      const windSpeed = clamp(scrollSpeed * 1.6 + Math.max(0, difference) / 160);
      const airflow = airborne * mix(0.43, 0.78, windSpeed);
      const streaming = airflow > 0.015;
      air.toggleAttribute("data-streaming", streaming);
      air.style.opacity = String(streaming ? airflow : 0);
      air.style.transform = `translate3d(${x}px, ${y - pivot}px, 0) translate(-50%, -50%) rotate(${angle * 0.22}deg) scale(${width * scale / 150})`;
      layer.toggleAttribute("data-near-floor", nearFloor > 0.3);

      // Blend the seated handoff on desktop. Touch screens keep complete poses on the canvas.
      const frameIndex = artwork.progress < 0.5 ? artwork.from : artwork.to;
      const { from, to, progress } = artwork.from === 0 && !lightweightArtwork
        ? artwork
        : { from: frameIndex, to: frameIndex, progress: 0 };
      const outgoing = poses[from];
      const incoming = poses[to];
      const beforeHandY = outgoing.hand[1] + baselineOffset(from);
      const afterHandY = incoming.hand[1] + baselineOffset(to);
      const lean = lightweightArtwork ? 0 : contacted ? bounce * 8 : (sin * 8 + drift * 9) * released;
      const bandWidth = 0.21;
      const head = mix(outgoing.head, incoming.head, poseBlend(progress, 0.12, bandWidth));
      const beforeHeadShift = (head - outgoing.head) * canvasWidth;
      const afterHeadShift = (head - incoming.head) * canvasWidth;
      const handBlend = poseBlend(progress, (beforeHandY + afterHandY) / 2, bandWidth);
      if (Math.abs(lean - lastBend) > 0.23 || progress !== lastProgress || from !== lastFrom || to !== lastTo) {
        paintPortrait(context,
          { image: art[from], offsetY: baselineOffset(from), headShift: beforeHeadShift },
          { image: art[to], offsetY: baselineOffset(to), headShift: afterHeadShift },
          silhouette, from === 0, progress, lean, bandWidth);
        lastBend = lean;
        lastProgress = progress;
        lastFrom = from;
        lastTo = to;

        const beforeHandX = outgoing.hand[0] + bendAt(beforeHandY, beforeHeadShift + (from === 0 ? 0 : lean)) / canvasWidth;
        const afterHandX = incoming.hand[0] + bendAt(afterHandY, afterHeadShift + lean) / canvasWidth;
        figure.style.setProperty("--fall-hand-x", `${100 * mix(beforeHandX, afterHandX, handBlend)}%`);
        figure.style.setProperty("--fall-hand-y", `${100 * mix(beforeHandY, afterHandY, handBlend)}%`);
      }
      const stringLength = mix(outgoing.string, incoming.string, handBlend) + Math.abs(drift) * 18;
      const swing = mix(outgoing.swing, incoming.swing, handBlend);
      figure.style.setProperty("--fall-string-length", `${contacted ? 49 + bounce * 28 : stringLength}%`);
      figure.style.setProperty("--fall-string-angle", `${contacted ? swing + bounce * 45 : swing - Math.sin(turn) * 24 - drift * 36 + Math.sin(scroll / 134) * 9}deg`);
      layer.toggleAttribute("data-yoyo-moving", airborne + landingMotion > 0.015);
      figure.style.setProperty("--fall-yoyo-sway", `${airborne * 14 + landingMotion * 10}deg`);
      figure.style.setProperty("--fall-yoyo-travel", `${airborne * 17 + landingMotion * 25}%`);
      contact?.toggleAttribute("data-fall-landed", contacted);
      landing.style.setProperty("--splash-opacity", contacted ? String(mix(0.28, 1, clamp(rebound * 1.8))) : "0");
      landing.style.setProperty("--splash-scale", String(mix(0.32, 1, clamp(rebound * 1.8))));
      if (moving) schedule();
    }

    artworkImages.forEach((image) => image.addEventListener("load", scheduleMeasurement));
    const resize = new ResizeObserver(scheduleMeasurement);
    resize.observe(seated);
    resize.observe(contact);
    resize.observe(work);
    resize.observe(about);
    resize.observe(experience);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", scheduleMeasurement);
    motion.addEventListener("change", measure);
    chair.addEventListener("load", scheduleMeasurement);
    touch.addEventListener("change", scheduleMeasurement);
    scheduleMeasurement();
    return () => {
      cancelAnimationFrame(measurementFrame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", scheduleMeasurement);
      motion.removeEventListener("change", measure);
      chair.removeEventListener("load", scheduleMeasurement);
      touch.removeEventListener("change", scheduleMeasurement);
      artworkImages.forEach((image) => image.removeEventListener("load", scheduleMeasurement));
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
