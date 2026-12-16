import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePinchRatio,
  createHandGestureDecoderState,
  decodeHandGestures,
  type HandLandmarkPoint,
} from './handGestureEngine';

function makeHand(
  palmX: number,
  palmY: number,
  pinchDist = 0.14
): HandLandmarkPoint[] {
  const pts: HandLandmarkPoint[] = Array.from({ length: 21 }, () => ({
    x: palmX,
    y: palmY,
    z: 0,
  }));
  // Wrist below palm -> palmScale = 0.2
  pts[0] = { x: palmX, y: palmY + 0.2, z: 0 };
  pts[9] = { x: palmX, y: palmY, z: 0 };
  pts[8] = { x: palmX, y: palmY - 0.08, z: 0 };
  pts[4] = { x: palmX + pinchDist, y: palmY - 0.08, z: 0 };
  return pts;
}

test('zero hands returns idle mode and clears pinch state', () => {
  const s0 = createHandGestureDecoderState();
  const res = decodeHandGestures(s0, [], 0.033);
  assert.equal(res.output.mode, 'idle');
  assert.equal(res.output.handCount, 0);
  assert.equal(res.output.cursorNdc, null);
  assert.equal(res.output.justPinched, false);
});

test('single hand movement produces mirrored cursor NDC and smooth yaw rotation', () => {
  let state = createHandGestureDecoderState();
  // Hand at raw x=0.3 -> mirrored x=0.7 (right side of screen)
  const r1 = decodeHandGestures(state, [makeHand(0.3, 0.5, 0.14)], 0.033);
  state = r1.state;
  assert.equal(r1.output.mode, 'single-nav');
  assert.ok(r1.output.cursorNdc && r1.output.cursorNdc.x > 0.3);

  // Move hand toward raw x=0.15 -> mirrored x=0.85 (positive yaw delta)
  const r2 = decodeHandGestures(state, [makeHand(0.15, 0.5, 0.14)], 0.033);
  assert.equal(r2.output.mode, 'single-nav');
  assert.ok(r2.output.rotateDelta.yaw > 0.05);
});

test('single hand pinch uses hysteresis and fires edge-triggered justPinched exactly once per hold', () => {
  const pinchedHand = makeHand(0.5, 0.5, 0.04); // ratio = 0.04 / 0.2 = 0.20 < 0.42
  assert.ok(computePinchRatio(pinchedHand) < 0.42);

  let state = createHandGestureDecoderState();
  // Initial frame engages pinch but dwell not reached yet
  let res = decodeHandGestures(state, [pinchedHand], 0.05);
  state = res.state;
  assert.equal(res.output.mode, 'pinch');
  assert.equal(res.output.justPinched, false);
  assert.ok(res.output.pinchProgress > 0 && res.output.pinchProgress < 1);

  // Hold across two realistic frames past 0.16s dwell -> fires justPinched once
  res = decodeHandGestures(state, [pinchedHand], 0.06);
  state = res.state;
  res = decodeHandGestures(state, [pinchedHand], 0.06);
  state = res.state;
  assert.equal(res.output.justPinched, true);
  assert.equal(res.output.pinchProgress, 1);

  // Continuing to hold does NOT spam justPinched
  res = decodeHandGestures(state, [pinchedHand], 0.05);
  state = res.state;
  assert.equal(res.output.justPinched, false);

  // Releasing pinch resets state cleanly
  const openHand = makeHand(0.5, 0.5, 0.15); // ratio = 0.75 > 0.56
  res = decodeHandGestures(state, [openHand], 0.05);
  assert.equal(res.output.mode, 'single-nav');
  assert.equal(res.output.pinchProgress, 0);
});

test('two hands spreading apart zooms in and locks out accidental pinch', () => {
  let state = createHandGestureDecoderState();
  const closeHands = [makeHand(0.42, 0.5, 0.03), makeHand(0.58, 0.5, 0.03)];
  const r1 = decodeHandGestures(state, closeHands, 0.033);
  state = r1.state;
  assert.equal(r1.output.mode, 'two-hand-zoom');
  assert.equal(r1.output.justPinched, false);

  const wideHands = [makeHand(0.25, 0.5, 0.03), makeHand(0.75, 0.5, 0.03)];
  const r2 = decodeHandGestures(state, wideHands, 0.033);
  assert.equal(r2.output.mode, 'two-hand-zoom');
  assert.ok(r2.output.zoomDelta > 0.1, `Expected positive zoomDelta, got ${r2.output.zoomDelta}`);
  assert.equal(r2.output.justPinched, false);

  const narrowerHands = [makeHand(0.38, 0.5, 0.03), makeHand(0.62, 0.5, 0.03)];
  const r3 = decodeHandGestures(r2.state, narrowerHands, 0.033);
  assert.ok(r3.output.zoomDelta < -0.1, `Expected negative zoomDelta, got ${r3.output.zoomDelta}`);
});
