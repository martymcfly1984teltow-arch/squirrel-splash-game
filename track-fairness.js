export const FAIR_LANES = Object.freeze([-3.8, 0, 3.8]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function predictedHazardX(hazard, timeAhead, nowMs) {
  if (hazard.type !== 'shark') return hazard.x;
  const phase = hazard.phase || 0;
  const speed = hazard.speed || 0;
  const range = hazard.range || 0;
  return hazard.x + Math.sin((nowMs + timeAhead * 1000) * 0.001 * speed + phase) * range;
}

/**
 * Finds a reachable lateral landing position that is clear of every water hazard.
 * The horizon includes time until the ramp reaches the player plus the flight.
 * Checks both the expected ramp contact and the final landing position.
 */
export function findSafeLandingPosition({
  hazards,
  playerX,
  playerZ = 6,
  worldSpeed,
  timeToRamp = 0,
  flightDuration,
  lateralSpeed = 5.2,
  lateralBounds = 5.3,
  nowMs = 0,
  zRadius = 2.1,
  xRadius = 1.35
}) {
  const launchTime = Math.max(0, timeToRamp);
  const horizon = launchTime + Math.max(0, flightDuration);
  const checkpoints = [...new Set([launchTime, horizon])];
  const reachableMin = clamp(playerX - lateralSpeed * horizon, -lateralBounds, lateralBounds);
  const reachableMax = clamp(playerX + lateralSpeed * horizon, -lateralBounds, lateralBounds);
  const candidates = [];
  for (let x = reachableMin; x <= reachableMax + 0.001; x += 0.2) candidates.push(x);
  candidates.push(reachableMin, reachableMax, clamp(playerX, reachableMin, reachableMax));

  const safe = candidates.filter(x => hazards.every(hazard => {
    if (hazard.type !== 'shark' && hazard.type !== 'tnt') return true;
    return checkpoints.every(checkpoint => {
      const futureZ = hazard.z + worldSpeed * checkpoint;
      if (Math.abs(futureZ - playerZ) >= zRadius + (hazard.radius || 0)) return true;
      if (Math.abs(x - playerX) > lateralSpeed * checkpoint + 0.001) return false;
      const futureX = predictedHazardX(hazard, checkpoint, nowMs);
      return Math.abs(futureX - x) >= xRadius + (hazard.radius || 0) * 0.15;
    });
  }));
  if (!safe.length) return null;
  safe.sort((a, b) => Math.abs(a - playerX) - Math.abs(b - playerX));
  return safe[0];
}

/** A hazard may be added only if at least one of the three steering lanes stays clear. */
export function isHazardWaveFair(existingHazards, candidate, {
  playerX = 0,
  playerZ = 6,
  worldSpeed = 14,
  lateralSpeed = 5.2,
  lateralBounds = 5.3,
  nowMs = 0
} = {}) {
  const hazards = [...existingHazards, candidate].filter(h => h.type === 'shark' || h.type === 'tnt');
  const events = hazards
    .map(hazard => ({hazard, time: (playerZ - hazard.z) / Math.max(0.001, worldSpeed)}))
    .filter(event => event.time >= 0)
    .sort((a,b) => a.time - b.time);
  const groups = [];
  for (const event of events) {
    const group = groups.find(g => Math.abs(g.time - event.time) <= 0.2);
    if (group) group.hazards.push(event.hazard);
    else groups.push({time:event.time,hazards:[event.hazard]});
  }
  return groups.every(group => {
    const minX = clamp(playerX - lateralSpeed * group.time, -lateralBounds, lateralBounds);
    const maxX = clamp(playerX + lateralSpeed * group.time, -lateralBounds, lateralBounds);
    const reachable = FAIR_LANES.filter(lane => lane >= minX && lane <= maxX);
    return reachable.some(lane => group.hazards.every(hazard => {
      const futureX = predictedHazardX(hazard, group.time, nowMs);
      return Math.abs(futureX - lane) >= 1.35 + (hazard.radius || 0) * 0.15;
    }));
  });
}

/** True while an approaching ramp or active jump reserves a hazard-free landing window. */
export function hasRampReservation(objects, playerZ = 6, approachDistance = 38) {
  return objects.some(object =>
    object.type === 'ramp' &&
    object.group.position.z <= playerZ &&
    object.group.position.z >= playerZ - approachDistance
  );
}
