export function filterBeehivesForProducer(beehives, producerId) {
  if (!Array.isArray(beehives)) return [];
  return beehives.filter(
    (beehive) => String(beehive.producerId) === String(producerId)
  );
}

export async function withTimeout(promise, timeoutMs, message = "A operação expirou") {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function removeCachedBeehive(storage, producerId, beehiveId) {
  if (producerId === null || producerId === undefined) return false;

  const key = `beehives_${producerId}`;
  const cachedValue = await storage.getItem(key);
  if (!cachedValue) return false;

  let cachedBeehives;
  try {
    cachedBeehives = JSON.parse(cachedValue);
  } catch {
    cachedBeehives = [];
  }

  const remainingBeehives = Array.isArray(cachedBeehives)
    ? cachedBeehives.filter(
        (beehive) => String(beehive.id) !== String(beehiveId)
      )
    : [];
  await storage.setItem(key, JSON.stringify(remainingBeehives));
  return true;
}
