// Try each model in turn, so a file that will not load never stops the flight.

// The map library's error often omits the cause, so ask the server directly.
export async function describeFailure(url, error, fetcher = fetch) {
  try {
    const response = await fetcher(url, { cache: 'no-store' });
    if (!response.ok) return `HTTP ${response.status}`;
  } catch {
    return 'the request was blocked or the network failed';
  }
  return String(error?.message ?? error).trim().split('\n').pop();
}

// Returns the first model that loads (or null) and the reason for each failure.
export async function loadWithFallback(candidates, load, describe = describeFailure) {
  const problems = [];
  for (const settings of candidates) {
    try {
      return { model: await load(settings.url), settings, problems };
    } catch (error) {
      console.warn('Aircraft model failed to load', error);
      problems.push(await describe(settings.url, error));
    }
  }
  return { model: null, settings: null, problems };
}
