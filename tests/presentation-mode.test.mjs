import test from "node:test";
import assert from "node:assert/strict";
import { PRESENTATION_MODE } from "../src/config.js";
import { createPresentationModeController } from "../src/presentationMode.js";

function createHarness({ reducedMotion = false } = {}) {
  let clock = 0;
  let nextId = 1;
  let visible = false;
  const timeouts = new Map();
  const frames = new Map();
  const progress = [];
  const holding = [];
  const indicator = {
    dataset: {},
    style: {
      setProperty(name, value) {
        if (name === "--presentation-hold-progress") progress.push(Number(value));
      }
    }
  };

  const controller = createPresentationModeController({
    now: () => clock,
    setVisible: (value) => { visible = value; },
    getVisible: () => visible,
    setTimeoutFn(callback, delay) {
      const id = nextId++;
      timeouts.set(id, { callback, delay });
      return id;
    },
    clearTimeoutFn(id) {
      timeouts.delete(id);
    },
    requestFrameFn(callback) {
      const id = nextId++;
      frames.set(id, callback);
      return id;
    },
    cancelFrameFn(id) {
      frames.delete(id);
    },
    getIndicator: () => indicator,
    shouldReduceMotion: () => reducedMotion,
    setHolding: (value) => holding.push(value)
  });

  function fireTimeout(delay) {
    const entry = Array.from(timeouts.entries())
      .find(([, item]) => item.delay === delay);
    assert.ok(entry, "timeout " + delay + " must exist");
    timeouts.delete(entry[0]);
    entry[1].callback();
  }

  function paintAt(value) {
    clock = value;
    const entry = frames.entries().next().value;
    assert.ok(entry, "animation frame must exist");
    frames.delete(entry[0]);
    entry[1]();
  }

  return {
    controller,
    frames,
    getVisible: () => visible,
    holding,
    paintAt,
    progress,
    timeouts,
    fireTimeout
  };
}

test("a short hold cancels without revealing controls", () => {
  const harness = createHarness();
  assert.equal(harness.controller.beginHold(), true);
  harness.controller.cancelHold();

  assert.equal(harness.getVisible(), false);
  assert.equal(harness.timeouts.size, 0);
  assert.equal(harness.frames.size, 0);
  assert.deepEqual(harness.holding, [true, false]);
});

test("a complete hold reveals once and auto-hides", () => {
  const harness = createHarness();
  harness.controller.beginHold();
  harness.fireTimeout(PRESENTATION_MODE.holdMs);

  assert.equal(harness.getVisible(), true);
  assert.equal(
    Array.from(harness.timeouts.values())[0].delay,
    PRESENTATION_MODE.autoHideMs
  );

  harness.fireTimeout(PRESENTATION_MODE.autoHideMs);
  assert.equal(harness.getVisible(), false);
});

test("adult interaction replaces the auto-hide deadline", () => {
  const harness = createHarness();
  harness.controller.beginHold();
  harness.fireTimeout(PRESENTATION_MODE.holdMs);
  const firstId = harness.timeouts.keys().next().value;

  harness.controller.noteInteraction();
  const secondId = harness.timeouts.keys().next().value;

  assert.notEqual(secondId, firstId);
  assert.equal(harness.timeouts.size, 1);
});

test("a new gesture replaces the prior hold without parallel work", () => {
  const harness = createHarness();
  assert.equal(harness.controller.beginHold(), true);
  const firstTimeoutId = harness.timeouts.keys().next().value;
  const firstFrameId = harness.frames.keys().next().value;

  assert.equal(harness.controller.beginHold(), true);
  assert.equal(harness.timeouts.size, 1);
  assert.equal(harness.frames.size, 1);
  assert.notEqual(harness.timeouts.keys().next().value, firstTimeoutId);
  assert.notEqual(harness.frames.keys().next().value, firstFrameId);
  assert.deepEqual(harness.holding, [true, false, true]);

  harness.paintAt(PRESENTATION_MODE.holdMs / 2);
  assert.equal(harness.frames.size, 1);
  assert.ok(harness.progress.at(-1) >= 0.49);
  assert.ok(harness.progress.at(-1) <= 0.51);
});

test("reduced motion keeps the hold but skips continuous frames", () => {
  const harness = createHarness({ reducedMotion: true });
  harness.controller.beginHold();

  assert.equal(harness.timeouts.size, 1);
  assert.equal(harness.frames.size, 0);
  harness.fireTimeout(PRESENTATION_MODE.holdMs);
  assert.equal(harness.getVisible(), true);
});

test("reset clears hold, auto-hide, frames, and visibility", () => {
  const harness = createHarness();
  harness.controller.beginHold();
  harness.fireTimeout(PRESENTATION_MODE.holdMs);
  harness.controller.reset();

  assert.equal(harness.getVisible(), false);
  assert.equal(harness.timeouts.size, 0);
  assert.equal(harness.frames.size, 0);
  assert.equal(harness.controller.hasActiveHold(), false);
});
