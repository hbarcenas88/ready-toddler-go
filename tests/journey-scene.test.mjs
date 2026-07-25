import assert from "node:assert/strict";
import test from "node:test";
import {
  assertJourneySceneContract,
  getJourneySceneLayout
} from "../src/journeyScene.js";
import { ASSETS } from "../src/assets.js";

const airplane = {
  characterSize: "46%",
  startContactX: "20%",
  goalContactX: "82%",
  characterContactOffsetX: "74%",
  characterVisualRightOffsetX: "74%",
  goalSize: "48%",
  goalContactOffsetX: "0%",
  goalVisualLeftOffsetX: "0%"
};

const dinosaur = {
  characterSize: "45%",
  startContactX: "18%",
  goalContactX: "82%",
  characterContactOffsetX: "72%",
  characterVisualRightOffsetX: "72%",
  goalSize: "42%",
  goalContactOffsetX: "0%",
  goalVisualLeftOffsetX: "0%"
};

test("arrival contact reaches the goal only at progress one", () => {
  const almostThere = getJourneySceneLayout(airplane, 0.9);
  const arrived = getJourneySceneLayout(airplane, 1);

  assert.ok(almostThere.characterContactX < almostThere.goalContactX);
  assert.equal(arrived.characterContactX, arrived.goalContactX);
  assert.equal(arrived.arrived, true);
});

test("dinosaur retains a positive contact gap until progress reaches one", () => {
  [0, 0.5, 0.9].forEach((progress) => {
    const layout = getJourneySceneLayout(dinosaur, progress);
    assert.ok(layout.goalContactX - layout.characterContactX > 0, `progress ${progress}`);
    assert.equal(layout.arrived, false);
  });

  const arrived = getJourneySceneLayout(dinosaur, 1);
  assert.equal(arrived.characterContactX, arrived.goalContactX);
  assert.equal(arrived.arrived, true);
});

test("real layered scenes keep their visual boxes apart until the exact arrival", () => {
  for (const sceneId of ["airplane-airport", "dinosaur-cave"]) {
    const scene = ASSETS.journeyScenes[sceneId];

    for (const progress of [0, 0.5, 0.9]) {
      const layout = getJourneySceneLayout(scene, progress);
      assert.ok(
        layout.visualGapX > 0,
        `${sceneId} must retain a visible gap at ${progress * 100}%`
      );
      assert.ok(
        layout.characterVisualRightX < layout.goalVisualLeftX,
        `${sceneId} visual boxes must not overlap at ${progress * 100}%`
      );
    }

    const arrived = getJourneySceneLayout(scene, 1);
    assert.equal(
      arrived.characterVisualRightX,
      arrived.goalVisualLeftX,
      `${sceneId} must make visual contact only at arrival`
    );
  }
});

test("scene contract rejects missing or non-percentage contact data", () => {
  assert.throws(
    () => assertJourneySceneContract({ ...airplane, startContactX: undefined }, "missing-anchor"),
    /startContactX/
  );
  assert.throws(
    () => assertJourneySceneContract({ ...airplane, goalContactX: "82" }, "plain-number-anchor"),
    /goalContactX/
  );
});

test("scene contract rejects contact offsets outside the stage range", () => {
  assert.throws(
    () => assertJourneySceneContract({ ...airplane, characterContactOffsetX: "-1%" }, "negative-offset"),
    /characterContactOffsetX/
  );
  assert.throws(
    () => assertJourneySceneContract({ ...airplane, characterContactOffsetX: "101%" }, "large-offset"),
    /characterContactOffsetX/
  );
});

test("scene contract rejects a visual overlap before arrival", () => {
  assert.throws(
    () => assertJourneySceneContract({
      ...airplane,
      startContactX: "90%"
    }, "overlapping-scene"),
    /visual gap/
  );
});
