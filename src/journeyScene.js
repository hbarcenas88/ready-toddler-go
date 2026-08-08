function percent(value, name) {
  if (typeof value !== "string" || !/^\s*(?:\d+(?:\.\d+)?|\.\d+)\s*%\s*$/.test(value)) {
    throw new Error(`Invalid ${name}`);
  }
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new Error(`Invalid ${name}`);
  }
  return parsed;
}

export function getJourneySceneLayout(scene, progress) {
  const startContactX = percent(scene?.startContactX, "startContactX");
  const goalContactX = percent(scene?.goalContactX, "goalContactX");
  const characterSize = percent(scene?.characterSize, "characterSize");
  const characterContactOffsetX = percent(
    scene?.characterContactOffsetX,
    "characterContactOffsetX"
  );
  const characterVisualRightOffsetX = percent(
    scene?.characterVisualRightOffsetX,
    "characterVisualRightOffsetX"
  );
  const characterVisualLeftOffsetX = percent(
    scene?.characterVisualLeftOffsetX,
    "characterVisualLeftOffsetX"
  );
  const goalSize = percent(scene?.goalSize, "goalSize");
  const goalContactOffsetX = percent(scene?.goalContactOffsetX, "goalContactOffsetX");
  const goalVisualLeftOffsetX = percent(
    scene?.goalVisualLeftOffsetX,
    "goalVisualLeftOffsetX"
  );
  const goalVisualRightOffsetX = percent(
    scene?.goalVisualRightOffsetX,
    "goalVisualRightOffsetX"
  );
  const parsedProgress = Number(progress);
  const normalizedProgress = Number.isNaN(parsedProgress)
    ? 0
    : Math.min(1, Math.max(0, parsedProgress));
  const characterContactX = startContactX + ((goalContactX - startContactX) * normalizedProgress);
  const characterLeftX = characterContactX - ((characterSize * characterContactOffsetX) / 100);
  const goalLeftX = goalContactX - ((goalSize * goalContactOffsetX) / 100);
  const characterVisualRightX = characterLeftX + (
    (characterSize * characterVisualRightOffsetX) / 100
  );
  const characterVisualLeftX = characterLeftX + (
    (characterSize * characterVisualLeftOffsetX) / 100
  );
  const goalVisualLeftX = goalLeftX + ((goalSize * goalVisualLeftOffsetX) / 100);
  const goalVisualRightX = goalLeftX + ((goalSize * goalVisualRightOffsetX) / 100);
  const visualGap = goalVisualLeftX - characterVisualRightX;

  return {
    progress: normalizedProgress,
    goalContactX,
    characterContactX,
    characterLeftX,
    characterVisualLeftX,
    characterVisualRightX,
    goalLeftX,
    goalVisualLeftX,
    goalVisualRightX,
    visualGap,
    visualGapX: visualGap,
    arrived: normalizedProgress >= 1
  };
}

export function assertJourneySceneContract(scene, sceneId) {
  const start = getJourneySceneLayout(scene, 0);
  const arrival = getJourneySceneLayout(scene, 1);
  if (Math.abs(arrival.characterContactX - arrival.goalContactX) > 0.001) {
    throw new Error(`Invalid arrival anchor for journey scene ${sceneId}`);
  }
  if (Math.abs(arrival.visualGapX) > 0.001) {
    throw new Error(`Invalid visual arrival boundary for journey scene ${sceneId}`);
  }
  for (const progress of [0, 0.5, 0.9]) {
    const layout = getJourneySceneLayout(scene, progress);
    if (layout.goalVisualLeftX - layout.characterVisualRightX <= 0) {
      throw new Error(`Invalid visual gap before arrival for journey scene ${sceneId}`);
    }
  }
  for (const progress of [0, 0.5, 0.9, 1]) {
    const layout = getJourneySceneLayout(scene, progress);
    if (layout.characterVisualLeftX < 0 || layout.characterVisualRightX > 100
      || layout.goalVisualLeftX < 0 || layout.goalVisualRightX > 100) {
      throw new Error(`Invalid visible mobile bounds for journey scene ${sceneId}`);
    }
  }
  return { start, arrival };
}
