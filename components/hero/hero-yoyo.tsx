"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { YoyoSpool } from "../shared/yoyo-spool";

type Pose = { angle: number; length: number };
type Grab = { pointerId: number; offsetX: number; offsetY: number };
type Pull = { rest: Pose; current: Pose; grab?: Grab; frame: number };

const minLength = 0.04;
const maxLength = 1.22;
const maxAngle = 55;
const radians = Math.PI / 180;

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

export function HeroYoyo() {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const activePull = useRef<Pull | null>(null);

  useEffect(() => () => {
    if (activePull.current) cancelAnimationFrame(activePull.current.frame);
  }, []);

  function paint(pull: Pull, pose: Pose) {
    pull.current = pose;
    lineRef.current?.style.setProperty("--pull-angle", `${pose.angle}deg`);
    lineRef.current?.style.setProperty("--pull-length", `${pose.length * 100}%`);
  }

  function takeHold() {
    const line = lineRef.current;
    if (!line) return null;

    const current = activePull.current;
    if (current) {
      cancelAnimationFrame(current.frame);
      return current;
    }

    const style = getComputedStyle(line);
    const rest = {
      angle: Number.parseFloat(style.rotate) || 0,
      length: Number.parseFloat(style.getPropertyValue("--yoyo-extension")) / 100 || 0.28,
    };
    const pull: Pull = { rest, current: rest, frame: 0 };
    activePull.current = pull;
    paint(pull, rest);
    return pull;
  }

  function springBack(pull: Pull) {
    const line = lineRef.current;
    if (!line) return;
    line.dataset.pull = "return";
    const from = pull.current;
    const { rest } = pull;
    const started = performance.now();

    const resumeIdle = () => {
      delete line.dataset.pull;
      line.style.removeProperty("--pull-angle");
      line.style.removeProperty("--pull-length");
      activePull.current = null;
    };

    if (from === rest || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      resumeIdle();
      return;
    }

    function spring(now: number) {
      const elapsed = (now - started) / 620;
      if (elapsed >= 1) {
        resumeIdle();
        return;
      }

      const damping = 5.7;
      const frequency = 11;
      const oscillation = frequency * elapsed;
      const displacement = Math.exp(-damping * elapsed)
        * (Math.cos(oscillation) + damping / frequency * Math.sin(oscillation));
      paint(pull, {
        angle: clamp(rest.angle + (from.angle - rest.angle) * displacement, -maxAngle, maxAngle),
        length: clamp(rest.length + (from.length - rest.length) * displacement, minLength, maxLength),
      });
      pull.frame = requestAnimationFrame(spring);
    }

    pull.frame = requestAnimationFrame(spring);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || activePull.current?.grab) return;
    const anchor = anchorRef.current;
    const line = lineRef.current;
    if (!anchor || !line) return;
    const pull = takeHold();
    if (!pull) return;

    const bounds = anchor.getBoundingClientRect();
    const angle = pull.current.angle * radians;
    const distance = pull.current.length * bounds.height;
    pull.grab = {
      pointerId: event.pointerId,
      offsetX: event.clientX - (bounds.left + bounds.width / 2 - Math.sin(angle) * distance),
      offsetY: event.clientY - (bounds.top + Math.cos(angle) * distance),
    };
    line.dataset.pull = "drag";
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function updateDrag(event: PointerEvent<HTMLButtonElement>) {
    const pull = activePull.current;
    const anchor = anchorRef.current;
    if (!pull?.grab || pull.grab.pointerId !== event.pointerId || !anchor) return;

    const bounds = anchor.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const edgePadding = bounds.width / 2 + 8;
    const x = clamp(event.clientX - centerX - pull.grab.offsetX, edgePadding - centerX, innerWidth - edgePadding - centerX);
    const y = Math.max(0, event.clientY - bounds.top - pull.grab.offsetY);

    paint(pull, {
      angle: clamp(Math.atan2(-x, y) / radians, -maxAngle, maxAngle),
      length: clamp(Math.hypot(x, y) / bounds.height, minLength, maxLength),
    });
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const pull = activePull.current;
    if (!pull?.grab || pull.grab.pointerId !== event.pointerId) return;
    pull.grab = undefined;
    springBack(pull);
  }

  function pluck() {
    if (activePull.current?.grab || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pull = takeHold();
    if (!pull) return;
    paint(pull, { angle: pull.current.angle, length: Math.min(maxLength, pull.current.length + 0.35) });
    springBack(pull);
  }

  return (
    <span className="character-yoyo" ref={anchorRef}>
      <span className="yoyo-line" ref={lineRef} data-animated>
        <span className="yoyo-string" aria-hidden="true" />
        <button
          type="button"
          className="yoyo-handle"
          aria-label="Play with the yo-yo"
          onPointerDown={startDrag}
          onPointerMove={updateDrag}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onLostPointerCapture={finishDrag}
          onClick={(event) => {
            if (event.detail === 0) pluck();
          }}
        >
          <YoyoSpool />
        </button>
      </span>
    </span>
  );
}
