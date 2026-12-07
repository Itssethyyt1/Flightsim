import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWithFallback } from '../js/aircraft/modelFallback.js';

test('uses the first aircraft model that loads', async () => {
  const attempts = [];
  const result = await loadWithFallback(
    [{ url: 'remote.glb' }, { url: 'fallback.glb' }],
    async (url) => { attempts.push(url); return { url }; },
    async () => 'unused',
  );
  assert.equal(result.model.url, 'remote.glb');
  assert.equal(result.settings.url, 'remote.glb');
  assert.deepEqual(attempts, ['remote.glb']);
  assert.deepEqual(result.problems, []);
});

test('falls back when a remote aircraft model fails', async () => {
  const attempts = [];
  const result = await loadWithFallback(
    [{ url: 'remote.glb' }, { url: 'built-in.glb' }],
    async (url) => {
      attempts.push(url);
      if (url === 'remote.glb') throw new Error('network error');
      return { url };
    },
    async () => 'network unavailable',
  );
  assert.equal(result.model.url, 'built-in.glb');
  assert.equal(result.settings.url, 'built-in.glb');
  assert.deepEqual(attempts, ['remote.glb', 'built-in.glb']);
  assert.deepEqual(result.problems, ['network unavailable']);
});

test('returns a useful failure list when every model fails', async () => {
  const result = await loadWithFallback(
    [{ url: 'remote.glb' }, { url: 'built-in.glb' }],
    async () => { throw new Error('failed'); },
    async (url) => `${url} unavailable`,
  );
  assert.equal(result.model, null);
  assert.equal(result.settings, null);
  assert.deepEqual(result.problems, ['remote.glb unavailable', 'built-in.glb unavailable']);
});
