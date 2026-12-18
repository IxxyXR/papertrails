// Animation loop with a capped variable timestep.

export function createLoop({ renderer, update, render, maxDt = 1 / 20 }) {
  let running = false;
  let last = 0;
  let time = 0;
  let frame = 0;

  function tick(now, xrFrame) {
    const raw = last ? now - last : 1000 / 60;
    last = now;
    const dt = Math.max(0, Math.min(raw / 1000, maxDt));
    time += dt;
    frame++;
    update(dt, xrFrame);
    render(dt);
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      renderer.setAnimationLoop(tick);
    },
    stop() { running = false; renderer.setAnimationLoop(null); },
    get time() { return time; },
    get frame() { return frame; },
  };
}
