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
  const goalSize = percent(scene?.goalSize, "goalSize");
  const goalContactOffsetX = percent(scene?.goalContactOffsetX, "goalContactOffsetX");
  const goalVisualLeftOffsetX = percent(
    scene?.goalVisualLeftOffsetX,
    "goalVisualLeftOffsetX"
  );
  const parsedProgress = Number(progress);
  const normalizedProgress = Number.isFinite(parsedProgress)
    ? Math.min(1, Math.max(0, parsedProgress))
    : 0;
  const characterContactX = startContactX + ((goalContactX - startContactX) * normalizedProgress);
  const characterLeftX = characterContactX - ((characterSize * characterContactOffsetX) / 100);
  const characterVisualRightX = characterLeftX + (
    (characterSize * characterVisualRightOffsetX) / 100
  );
  const goalLeftX = goalContactX - ((goalSize * goalContactOffsetX) / 100);
  const goalVisualLeftX = goalLeftX + ((goalSize * goalVisualLeftOffsetX) / 100);

  return {
    progress: normalizedProgress,
    goalContactX,
    characterContactX,
    characterLeftX,
    characterVisualRightX,
    goalLeftX,
    goalVisualLeftX,
    visualGapX: goalVisualLeftX - characterVisualRightX,
    arrived: normalizedProgress === 1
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
    if (layout.visualGapX <= 0) {
      throw new Error(`Invalid visual gap before arrival for journey scene ${sceneId}`);
    }
  }
  return { start, arrival };
}
