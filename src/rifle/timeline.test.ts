import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILD_CHAPTERS,
  PART_SPECS,
  getActiveChapter,
  getPartTransformState,
  getCameraPoseAtProgress,
  formatTimecode,
  type RiflePartId,
} from './timeline';

test('chapters cover [0, 1] contiguously without gaps', () => {
  assert.equal(BUILD_CHAPTERS[0].startProgress, 0);
  for (let i = 0; i < BUILD_CHAPTERS.length - 1; i++) {
    assert.equal(
      BUILD_CHAPTERS[i].endProgress,
      BUILD_CHAPTERS[i + 1].startProgress,
      `Gap between chapter ${i} and ${i + 1}`,
    );
  }
  assert.equal(BUILD_CHAPTERS[BUILD_CHAPTERS.length - 1].endProgress, 1);
});

test('getActiveChapter resolves boundary progresses deterministically', () => {
  assert.equal(getActiveChapter(0).id, 'lower');
  assert.equal(getActiveChapter(0.5).id, 'barrel');
  assert.equal(getActiveChapter(1).id, 'chamber');
});

test('all parts are fully exploded at progress 0 and fully seated at progress 1', () => {
  const partIds = Object.keys(PART_SPECS) as RiflePartId[];
  for (const id of partIds) {
    const start = getPartTransformState(id, 0, 0);
    assert.equal(start.assemblyFactor, 0, `${id} should start at assemblyFactor 0`);
    assert.deepEqual(start.offset, PART_SPECS[id].explodedOffset);

    const end = getPartTransformState(id, 1, 0);
    assert.equal(end.assemblyFactor, 1, `${id} should finish at assemblyFactor 1`);
    assert.equal(Math.abs(end.offset.x) < 1e-6, true, `${id} X offset should be 0 at end`);
    assert.equal(Math.abs(end.offset.y) < 1e-6, true, `${id} Y offset should be 0 at end`);
    assert.equal(Math.abs(end.offset.z) < 1e-6, true, `${id} Z offset should be 0 at end`);
  }
});

test('manual explode slider separates seated parts smoothly', () => {
  const seated = getPartTransformState('optic', 1, 0);
  assert.equal(seated.offset.y, 0);

  const exploded = getPartTransformState('optic', 1, 1);
  assert.equal(exploded.offset.y, PART_SPECS.optic.explodedOffset.y);
});

test('charging handle and BCG cycle rearward during final bolt rack window', () => {
  const midRack = getPartTransformState('bcg', 0.972, 0);
  assert.ok(midRack.offset.x < -0.2, 'BCG should pull rearward during bolt rack');

  const endRack = getPartTransformState('bcg', 1, 0);
  assert.equal(endRack.offset.x, 0, 'BCG should return forward to battery');
});

test('camera keyframes interpolate smoothly without NaN', () => {
  for (let p = 0; p <= 1; p += 0.1) {
    const pose = getCameraPoseAtProgress(p);
    assert.ok(Number.isFinite(pose.position.x));
    assert.ok(Number.isFinite(pose.position.y));
    assert.ok(Number.isFinite(pose.position.z));
    assert.ok(Number.isFinite(pose.target.x));
  }
});

test('formatTimecode formats seconds and tenths cleanly', () => {
  assert.equal(formatTimecode(0, 24), '00:00.0');
  assert.equal(formatTimecode(0.5, 24), '00:12.0');
  assert.equal(formatTimecode(1, 24), '00:24.0');
});
