// Blinking parts: a part blinks red to show why it did not move. Used by robot-viewer.js.
// Fast when it would hit something (the collision check is on), slower while a joint lock holds it still.

export const BLINK_HIT = 90, BLINK_LOCK = 300; // ms per on or off step

/**
 * @param {Function} requestRender  asks the viewer to draw a new frame
 * @param {Function} onDone         runs when the last part stops blinking (puts the hover glow back)
 * @returns {{ blink(meshes: object[], ms: number, period: number): void }}
 */
export function createBlinker(requestRender, onDone) {
  const blinks = new Map(); // mesh -> { until, period }
  let blinkTimer = 0;
  // Blink these meshes for ms milliseconds, switching every `period` ms.
  // A mesh that is already blinking keeps the longer time and the faster blink.
  function blink(meshes, ms, period) {
    const until = performance.now() + ms;
    for (const m of meshes) {
      const b = blinks.get(m);
      if (b) { b.until = Math.max(b.until, until); b.period = Math.min(b.period, period); }
      else blinks.set(m, { until, period });
    }
    if (!blinkTimer && blinks.size) blinkTimer = setInterval(tick, 40);
    tick();
  }
  function tick() {
    const now = performance.now();
    for (const [m, b] of blinks) {
      const on = now < b.until && Math.floor(now / b.period) % 2 === 0;
      m.material.emissive.setHex(on ? 0xd32f2f : 0x000000);
      m.material.emissiveIntensity = on ? 0.6 : 0;
      if (now >= b.until) blinks.delete(m);
    }
    if (!blinks.size) {
      clearInterval(blinkTimer);
      blinkTimer = 0;
      onDone();
    }
    requestRender();
  }
  return { blink };
}
