"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import styles from "./dino-runner.module.css";

const DEFAULT_WIDTH = 320;
const HEIGHT = 76;
const DINO_X = 45;
const BEST_KEY = "sky-portfolio:dino-best";

const DINO = [
  "..........#######.",
  ".........#########",
  ".........##.######",
  ".........#########",
  ".........#####....",
  ".........######...",
  "#.......#####.....",
  "#......######.....",
  "##....##########..",
  "###..########..#..",
  ".############.....",
  "..##########......",
  "...########.......",
  ".....#####........",
  "......####........",
];

const ANGLES = ["...#...#...", "..#.....#..", ".#.......#.", "#.........#", ".#.......#.", "..#.....#..", "...#...#..."];
const BRACES = ["..##...##..", ".#.......#.", ".#.......#.", "#.........#", ".#.......#.", ".#.......#.", "..##...##.."];
const TAG = ["...#.....#.#...", "..#......#..#..", ".#......#....#.", "#......#......#", ".#....#......#.", "..#...#.....#..", "...#.#.....#..."];

function obstacle(rows: string[], minScore = 0) {
  return { rows, width: rows[0].length * 2, height: rows.length * 2, minScore };
}

const SINGLE = obstacle(ANGLES);
const OBSTACLES = [
  SINGLE,
  obstacle(BRACES),
  obstacle(["###.....###", "#.........#", "#.........#", "#.........#", "#.........#", "#.........#", "###.....###"]), // []
  obstacle(["..#.....#..", ".#.......#.", "#.........#", "#.........#", "#.........#", ".#.......#.", "..#.....#.."]), // ()
  obstacle(["........", ".....#..", "####..#.", ".......#", "####..#.", ".....#..", "........"]), // =>
  obstacle([".........", ".#....#..", ".#....#..", "###..###.", ".#....#..", ".#....#..", "........."]), // ++
  obstacle([".#...#.", "#######", ".#...#.", ".#...#.", "#######", ".#...#.", ".#...#."], 25), // #
  obstacle(["###...#", "#.#..#.", "###.#..", "...#...", "..#.###", ".#..#.#", "#...###"], 25), // %
  obstacle(["...#....", "#..#....", "#.#####.", "...#....", "#.#####.", ".#......", "#......."], 25), // !=
  obstacle([".###....###.", "#...#..#...#", ".##.....##..", ".##.....##..", "#..##..#..##", "#..#...#..#.", ".##.#...##.#"], 25), // &&
  obstacle(TAG, 25),
  obstacle(ANGLES.map((row, i) => row + "..." + BRACES[i]), 55), // <> {}
  obstacle([...TAG, ".".repeat(TAG[0].length), ...TAG], 100),
];

type Obstacle = { x: number; shape: ReturnType<typeof obstacle> };

type LegPose = readonly [kneeX: number, footX: number, footY: number];
const STRIDE: readonly LegPose[] = [
  [2, 3, 5], [1, 2, 5], [0, 0, 5], [-1, -2, 5],
  [-2, -3, 5], [-1, -2, 3], [1, 0, 3], [2, 2, 4],
];
const STANDING: LegPose = [0, 0, 5];
const TUCKED: LegPose = [-1, 1, 3];

function createRun(width = DEFAULT_WIDTH) {
  const obstacles: Obstacle[] = [{ x: width - SINGLE.width - 1, shape: SINGLE }];
  return { elapsed: 0, distance: 0, lift: 0, velocity: 0, gait: 0, obstacles, gapJitter: 0.12 };
}

function drawPixels(context: CanvasRenderingContext2D, rows: string[], x: number, y: number) {
  context.fillStyle = "#fff";
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      if (row[column] === "#") context.fillRect(x + column * 2, y + rowIndex * 2, 2, 2);
    }
  });
}

function drawLeg(context: CanvasRenderingContext2D, x: number, y: number, [knee, foot, footY]: LegPose, color: string) {
  context.fillStyle = color;
  context.fillRect(x, y, 2, 2);
  context.fillRect(x + knee, y + 2, 2, 2);
  context.fillRect(x + knee * 2, y + 4, 2, 2);
  for (let row = 3; row < footY; row++) {
    const column = Math.round(knee + (foot - knee) * (row - 2) / (footY - 2));
    context.fillRect(x + column * 2, y + row * 2, 2, 2);
  }
  context.fillRect(x + foot * 2, y + footY * 2, 4, 2);
}

function drawScene(canvas: HTMLCanvasElement, run: ReturnType<typeof createRun>, running: boolean) {
  const context = canvas.getContext("2d");
  if (!context) return;

  context.clearRect(0, 0, canvas.width, HEIGHT);
  if (run.distance > 0) {
    context.fillStyle = "#ffffff42";
    const offset = Math.round(run.distance) % 72;
    for (let x = -offset; x < canvas.width; x += 72) {
      context.fillRect(x, HEIGHT - 2, 7, 1);
      context.fillRect(x + 19, HEIGHT - 4, 2, 1);
    }
  }
  for (const { x, shape } of run.obstacles) {
    if (x < canvas.width && x + shape.width > 0) {
      drawPixels(context, shape.rows, Math.round(x), HEIGHT - shape.height);
    }
  }

  const hipY = HEIGHT - 12 - Math.round(run.lift);
  const step = Math.floor(run.gait * STRIDE.length) % STRIDE.length;
  const front = run.lift > 0 ? TUCKED : running ? STRIDE[step] : STANDING;
  const back = run.lift > 0 ? TUCKED : running ? STRIDE[(step + STRIDE.length / 2) % STRIDE.length] : STANDING;
  drawLeg(context, DINO_X + 12, hipY, back, "#bcbcbc");
  drawLeg(context, DINO_X + 18, hipY, front, "#fff");
  const bodyBounce = running && run.lift === 0 && step % 4 === 2 ? 1 : 0;
  drawPixels(context, DINO, DINO_X, hipY + 2 - DINO.length * 2 - bodyBounce);
}

function readBest() {
  try {
    const saved = Number(localStorage.getItem(BEST_KEY));
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

export function DinoRunner() {
  const [phase, setPhase] = useState<"ready" | "running" | "over">("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Store physics outside React state. Only the visible score and phase rerender.
  const run = useRef(createRun());

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;

    function resize(surface: HTMLCanvasElement) {
      const width = surface.clientWidth;
      if (!width || width === surface.width) return;

      surface.width = width;
      if (run.current.elapsed === 0) {
        run.current.obstacles[0].x = width - SINGLE.width - 1;
      }
      drawScene(surface, run.current, false);
    }

    resize(surface);
    const observer = new ResizeObserver(() => resize(surface));
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface || phase === "over") return;

    if (phase === "ready") {
      drawScene(surface, run.current, false);
      const frame = requestAnimationFrame(() => setBest(record => Math.max(record, readBest())));
      return () => cancelAnimationFrame(frame);
    }

    let frame: number;
    let previousTime: number | undefined;
    let shownScore = 0;

    const tick = (time: number) => {
      const dt = previousTime === undefined || document.hidden ? 0 : Math.min((time - previousTime) / 1000, 0.032);
      previousTime = time;
      const current = run.current;
      current.elapsed += dt;
      const points = Math.floor(current.elapsed * 10);
      current.velocity -= 780 * dt;
      current.lift = Math.max(0, current.lift + current.velocity * dt);
      const baseSpeed = Math.min(310, 110 + surface.width * 0.15);
      const speed = baseSpeed + Math.min(165, points);
      const travel = speed * dt;
      current.distance += travel;
      if (current.lift === 0 && current.velocity <= 0) {
        current.velocity = 0;
        current.gait += Math.min(3.7, speed / 80) * dt;
      }

      for (const obstacle of current.obstacles) obstacle.x -= travel;

      const last = current.obstacles[current.obstacles.length - 1];
      // Keep enough time between jumps even as the track speeds up.
      const recovery = Math.max(0.74, 1.02 - points * 0.0024) + current.gapJitter;
      if (last.x + last.shape.width + speed * recovery <= surface.width) {
        const choices = OBSTACLES.filter(shape => shape.minScore <= points && shape !== last.shape);
        const shape = choices[Math.floor(Math.random() * choices.length)];
        current.obstacles.push({ x: surface.width, shape });
        current.gapJitter = Math.random() * 0.24;
      }
      if (current.obstacles.length > 1 && current.obstacles[0].x + current.obstacles[0].shape.width < 0) {
        current.obstacles.shift();
      }

      if (points !== shownScore) {
        shownScore = points;
        setScore(points);
      }

      const hitObstacle = current.obstacles.some(({ x, shape }) =>
        x < DINO_X + 33 && x + shape.width > DINO_X + 12 && current.lift < shape.height - 4
      );

      drawScene(surface, current, !hitObstacle);
      if (hitObstacle) {
        const saved = readBest();
        const record = Math.max(best, points, saved);
        setBest(record);
        try {
          if (record > saved) localStorage.setItem(BEST_KEY, String(record));
        } catch {
          // The current session can still track a best score.
        }
        setPhase("over");
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [best, phase]);

  function play() {
    if (phase !== "running") {
      run.current = createRun(canvas.current?.width);
      setScore(0);
      setPhase("running");
    } else if (run.current.lift === 0) {
      run.current.velocity = 250;
    }
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape" && phase !== "ready") {
      event.preventDefault();
      run.current = createRun(canvas.current?.width);
      setScore(0);
      setPhase("ready");
    }
    if (event.key === " " || event.key === "ArrowUp") {
      event.preventDefault();
      if (!event.repeat) play();
    }
  }

  return (
    <div className={styles.runner}>
      <button type="button" aria-describedby="footer-dino-instructions" onClick={play} onKeyDown={handleKey}>
        <span className={styles.labels}>
          <span>{phase === "ready" ? "Play Dino" : phase === "running" ? "Jump" : "Play again"}</span>
          <span aria-hidden="true">{score} <span className={styles.best}>Best {best}</span></span>
        </span>
        <canvas ref={canvas} className={styles.scene} width={DEFAULT_WIDTH} height={HEIGHT} aria-hidden="true" />
      </button>
      <span id="footer-dino-instructions" className="sr-only">Tap or press Space or Arrow Up to jump over code symbols. Press Escape to reset.</span>
      <span className="sr-only" role="status">{phase === "over" ? `Run over. Score ${score}. Best ${best}.` : ""}</span>
    </div>
  );
}
