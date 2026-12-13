import test from 'node:test';
import assert from 'node:assert/strict';
import { projectHash, projectIndex, sectionHash, projects, adjacentProject } from '../src/logic/navigation.js';

test('each project has its own stable URL under Projects', () => {
  const hashes = ['#projects/atur-duit-lu', '#projects/sigma', '#projects/temperature-overlay'];
  assert.deepEqual(projects.map((_, i) => projectHash(i)), hashes);
  hashes.forEach((hash, i) => {
    assert.equal(projectIndex(hash), i);
    assert.equal(sectionHash(hash), '#projects');
  });
});

test('career and invalid detail URLs do not open a dialog', () => {
  assert.equal(sectionHash('#career'), '#career');
  assert.equal(sectionHash('#projects/unknown'), '#projects');
  for (const hash of ['', '#career', '#projects', '#projects/unknown']) assert.equal(projectIndex(hash), null);
});

test('previous and next cycle through the whole deck', () => {
  assert.equal(adjacentProject(0, -1), projects.length - 1);
  assert.equal(adjacentProject(projects.length - 1, 1), 0);
  for (const i of projects.keys()) assert.equal(adjacentProject(adjacentProject(i, 1), -1), i);
});
