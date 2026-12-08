import { experiencePath, experiencePathSize, experienceWaypoints, mobileRouteInset } from "./experience-path";

export function createExperienceFlight(map: HTMLElement) {
  const svg = map.querySelector<SVGSVGElement>(".experience-map-svg");
  const track = svg?.querySelector<SVGPathElement>(".experience-track");
  const reveal = svg?.querySelector<SVGPathElement>(".experience-route-reveal");
  const trace = svg?.querySelector<SVGPathElement>(".experience-trace");
  const plane = map.querySelector<HTMLElement>(".experience-plane");
  if (!svg || !track || !reveal || !trace || !plane) return null;

  const stops = [...map.querySelectorAll("[data-flight-stop]")];
  const mobileLayout = window.matchMedia("(max-width: 760px)");
  const waypointProgress = experienceWaypoints.map(({ y }) => y / experiencePathSize.height);
  const routeProgress = [0, ...waypointProgress, 1];
  let width = 0;
  let height = 0;
  let left = 0;
  let start = 0;
  let pathLength = 0;
  let stopDistances: number[] = [];
  const lastReveals = stops.map(() => -1);
  let lastProgress = -1;
  let lastStop = -1;
  let point = { x: 0, crossTrack: 0, bank: 0, progress: 0 };

  const measure = (viewportHeight: number) => {
    const box = svg.getBoundingClientRect();
    start = box.top + window.scrollY - viewportHeight * 0.62;
    left = box.left;
    lastProgress = -1;

    if (box.width !== width || box.height !== height || svg.hasAttribute("data-mobile-route") !== mobileLayout.matches) {
      width = box.width;
      height = box.height;
      // Draw in CSS pixels so the plane and stroke share the same arc length,
      // including around loops and when the route narrows on mobile.
      const mobile = mobileLayout.matches;
      const path = experiencePath(width, height, mobile);
      svg.toggleAttribute("data-mobile-route", mobile);
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      track.setAttribute("d", path);
      trace.setAttribute("d", path);
      reveal.setAttribute("d", path);
      pathLength = track.getTotalLength();
      reveal.style.strokeDasharray = `${pathLength} ${pathLength}`;

      const sampleCount = 960;
      const samples = Array.from({ length: sampleCount + 1 }, (_, index) =>
        track.getPointAtLength(index * pathLength / sampleCount),
      );
      stopDistances = experienceWaypoints.map((waypoint) => {
        const x = mobile ? width - mobileRouteInset : waypoint.x * width / experiencePathSize.width;
        const y = waypoint.y * height / experiencePathSize.height;
        let closest = 0;
        let gap = Infinity;
        samples.forEach((sample, index) => {
          const distance = Math.hypot(sample.x - x, sample.y - y);
          if (distance < gap) {
            closest = index;
            gap = distance;
          }
        });
        return closest * pathLength / sampleCount;
      });
      stopDistances = [0, ...stopDistances, pathLength];
    }

    return { start, end: start + height };
  };

  const draw = (scroll: number) => {
    if (!pathLength) return point;
    const progress = Math.max(0, Math.min(1, (scroll - start) / height));
    if (progress === lastProgress) return point;

    const next = routeProgress.findIndex((stop, index) => index > 0 && progress <= stop);
    const fraction = (progress - routeProgress[next - 1]) / (routeProgress[next] - routeProgress[next - 1]);
    const distance = stopDistances[next - 1] + (stopDistances[next] - stopDistances[next - 1]) * fraction;
    const tip = track.getPointAtLength(distance);
    const before = track.getPointAtLength(Math.max(0, distance - 6));
    const after = track.getPointAtLength(Math.min(pathLength, distance + 6));
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const heading = Math.atan2(dy, dx) * 180 / Math.PI;
    const bank = Math.atan2(dx, Math.hypot(4, dy)) * 180 / Math.PI;

    reveal.style.strokeDashoffset = String(pathLength - distance);
    plane.style.transform = `translate3d(${tip.x}px, ${tip.y}px, 0) rotate(${heading}deg)`;
    const reached = waypointProgress.filter((stopProgress) => progress >= stopProgress).length;
    if (reached !== lastStop) {
      stops.forEach((stop, index) => stop.toggleAttribute("data-flight-arrived", index < reached));
      lastStop = reached;
    }
    stops.forEach((stop, index) => {
      const distanceToStop = (progress - waypointProgress[index]) * height;
      const revealProgress = Math.max(0, Math.min(1, (distanceToStop + 112) / 220));
      if (stop instanceof HTMLElement && lastReveals[index] !== revealProgress) {
        stop.style.setProperty("--arrival", revealProgress.toFixed(4));
        lastReveals[index] = revealProgress;
      }
    });

    if (lastProgress === -1) map.setAttribute("data-flight-motion", "");
    lastProgress = progress;
    point = { x: left + tip.x, crossTrack: tip.x / width, bank, progress };
    return point;
  };

  const clear = () => {
    map.removeAttribute("data-flight-motion");
    stops.forEach((stop, index) => {
      stop.removeAttribute("data-flight-arrived");
      if (stop instanceof HTMLElement) stop.style.removeProperty("--arrival");
      lastReveals[index] = -1;
    });
    plane.style.removeProperty("transform");
    lastProgress = lastStop = -1;
  };

  return { measure, draw, clear };
}
