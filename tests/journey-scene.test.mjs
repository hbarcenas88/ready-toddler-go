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
  characterVisualLeftOffsetX: "8%",
  characterVisualRightOffsetX: "74%",
  goalSize: "48%",
  goalContactOffsetX: "0%",
  goalVisualLeftOffsetX: "0%",
  goalVisualRightOffsetX: "80%"
};

const dinosaur = {
  characterSize: "45%",
  startContactX: "18%",
  goalContactX: "82%",
  characterContactOffsetX: "72%",
  characterVisualLeftOffsetX: "8%",
  characterVisualRightOffsetX: "72%",
  goalSize: "42%",
  goalContactOffsetX: "0%",
  goalVisualLeftOffsetX: "0%",
  goalVisualRightOffsetX: "80%"
};

function percent(value) {
  return Number.parseFloat(value);
}

function cssGeometry(scene, progress) {
  const parsedProgress = Number(progress);
  const safeProgress = Number.isNaN(parsedProgress)
    ? 0
    : Math.min(1, Math.max(0, parsedProgress));
  const startContactX = percent(scene.startContactX);
  const goalContactX = percent(scene.goalContactX);
  const characterSize = percent(scene.characterSize);
  const goalSize = percent(scene.goalSize);
  const characterContactX = startContactX + ((goalContactX - startContactX) * safeProgress);
  const characterLeftX = characterContactX - ((characterSize * percent(scene.characterContactOffsetX)) / 100);
  const characterVisualRightX = characterLeftX + (
    (characterSize * percent(scene.characterVisualRightOffsetX)) / 100
  );
  const goalLeftX = goalContactX - ((goalSize * percent(scene.goalContactOffsetX)) / 100);
  const goalVisualLeftX = goalLeftX + ((goalSize * percent(scene.goalVisualLeftOffsetX)) / 100);

  return { safeProgress, characterLeftX, goalLeftX, characterVisualRightX, goalVisualLeftX };
}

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

test("every journey is visibly separate before arrival and contacts only at one", () => {
  for (const [journeyId, scene] of Object.entries(ASSETS.journeyScenes)) {
    for (const progress of [0, 0.5, 0.9, 1]) {
      const layout = getJourneySceneLayout(scene, progress);
      const expected = cssGeometry(scene, progress);

      assert.equal(layout.progress, expected.safeProgress, `${journeyId} progress at ${progress}`);
      assert.equal(layout.characterLeftX, expected.characterLeftX, `${journeyId} character left at ${progress}`);
      assert.equal(layout.goalLeftX, expected.goalLeftX, `${journeyId} goal left at ${progress}`);
      assert.equal(layout.characterVisualRightX, expected.characterVisualRightX, `${journeyId} character visual edge at ${progress}`);
      assert.equal(layout.goalVisualLeftX, expected.goalVisualLeftX, `${journeyId} goal visual edge at ${progress}`);
      assert.equal(
        layout.visualGap,
        expected.goalVisualLeftX - expected.characterVisualRightX,
        `${journeyId} CSS visual gap at ${progress}`
      );

      if (progress < 1) {
        assert.equal(layout.arrived, false, `${journeyId} at ${progress}`);
        assert.ok(layout.visualGap > 0, `${journeyId} visual gap at ${progress}`);
      } else {
        assert.equal(layout.arrived, true, journeyId);
        assert.equal(layout.visualGap, 0, journeyId);
      }
    }
  }
});

test("every mobile journey keeps its painted character and destination inside the observed stage widths", () => {
  const observedMobileStageWidths = [313, 343, 383];

  for (const [journeyId, scene] of Object.entries(ASSETS.journeyScenes)) {
    const characterSize = percent(scene.characterSize);
    const goalSize = percent(scene.goalSize);
    const characterLeftPaintOffset = percent(scene.characterVisualLeftOffsetX);
    const characterRightPaintOffset = percent(scene.characterVisualRightOffsetX);
    const goalLeftPaintOffset = percent(scene.goalVisualLeftOffsetX);
    const goalRightPaintOffset = percent(scene.goalVisualRightOffsetX);

    for (const progress of [0, 0.5, 0.9, 1]) {
      const contactX = percent(scene.startContactX)
        + ((percent(scene.goalContactX) - percent(scene.startContactX)) * progress);
      const characterLeft = contactX - ((characterSize * percent(scene.characterContactOffsetX)) / 100);
      const goalLeft = percent(scene.goalContactX)
        - ((goalSize * percent(scene.goalContactOffsetX)) / 100);
      const paintedCharacterLeft = characterLeft + ((characterSize * characterLeftPaintOffset) / 100);
      const paintedCharacterRight = characterLeft + ((characterSize * characterRightPaintOffset) / 100);
      const paintedGoalLeft = goalLeft + ((goalSize * goalLeftPaintOffset) / 100);
      const paintedGoalRight = goalLeft + ((goalSize * goalRightPaintOffset) / 100);

      for (const stageWidth of observedMobileStageWidths) {
        assert.ok(paintedCharacterLeft * stageWidth / 100 >= 0, `${journeyId} character left at ${progress} in ${stageWidth}px`);
        assert.ok(paintedCharacterRight * stageWidth / 100 <= stageWidth, `${journeyId} character right at ${progress} in ${stageWidth}px`);
        assert.ok(paintedGoalLeft * stageWidth / 100 >= 0, `${journeyId} goal left at ${progress} in ${stageWidth}px`);
        assert.ok(paintedGoalRight * stageWidth / 100 <= stageWidth, `${journeyId} goal right at ${progress} in ${stageWidth}px`);
      }

      if (progress < 1) {
        assert.ok(paintedGoalLeft > paintedCharacterRight, `${journeyId} gap at ${progress}`);
      } else {
        assert.equal(paintedGoalLeft, paintedCharacterRight, `${journeyId} contact at arrival`);
      }
    }
  }
});

test("layout clamps Infinity to the completed CSS geometry", () => {
  const layout = getJourneySceneLayout(ASSETS.journeyScenes["airplane-airport"], Infinity);
  const expected = cssGeometry(ASSETS.journeyScenes["airplane-airport"], Infinity);

  assert.equal(layout.progress, 1);
  assert.equal(layout.arrived, true);
  assert.equal(layout.characterLeftX, expected.characterLeftX);
  assert.equal(layout.goalLeftX, expected.goalLeftX);
  assert.equal(layout.visualGap, expected.goalVisualLeftX - expected.characterVisualRightX);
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
