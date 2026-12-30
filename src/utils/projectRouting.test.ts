import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECTS } from '../data/projects';
import { parseVideoSource } from './videoUrl';
import {
  buildProjectPath,
  getNextProject,
  getProjectBySlug,
  parseProjectSlugFromPath,
} from './projectRouting';

test('parseProjectSlugFromPath extracts valid slugs with or without trailing slash', () => {
  assert.equal(parseProjectSlugFromPath('/proyecto/secscanner'), 'secscanner');
  assert.equal(parseProjectSlugFromPath('/proyecto/secscanner/'), 'secscanner');
  assert.equal(parseProjectSlugFromPath('/proyecto/vekthor-ai'), 'vekthor-ai');
  assert.equal(parseProjectSlugFromPath('/proyecto/TuFarmacia'), 'tufarmacia');
  assert.equal(parseProjectSlugFromPath('/proyecto/supern'), 'supern');
});

test('parseProjectSlugFromPath returns null for root, unknown slugs, or nested paths', () => {
  assert.equal(parseProjectSlugFromPath('/'), null);
  assert.equal(parseProjectSlugFromPath('/proyecto/'), null);
  assert.equal(parseProjectSlugFromPath('/proyecto/inexistente'), null);
  assert.equal(parseProjectSlugFromPath('/proyecto/secscanner/extra'), null);
  assert.equal(parseProjectSlugFromPath('/about'), null);
});

test('buildProjectPath formats clean SPA route', () => {
  assert.equal(buildProjectPath('secscanner'), '/proyecto/secscanner');
  assert.equal(buildProjectPath('vekthor-ai'), '/proyecto/vekthor-ai');
});

test('getProjectBySlug resolves matching project or null', () => {
  const project = getProjectBySlug('tufarmacia');
  assert.ok(project);
  assert.equal(project.title, 'TuFarmacia');
  assert.equal(getProjectBySlug('unknown'), null);
  assert.equal(getProjectBySlug(null), null);
});

test('getNextProject cycles smoothly through all 4 projects', () => {
  assert.equal(getNextProject('tufarmacia').slug, 'secscanner');
  assert.equal(getNextProject('secscanner').slug, 'vekthor-ai');
  assert.equal(getNextProject('vekthor-ai').slug, 'supern');
  assert.equal(getNextProject('supern').slug, 'tufarmacia');
});

test('every project asset referenced in PROJECTS exists in public/', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  assert.equal(PROJECTS.length, 4);

  for (const project of PROJECTS) {
    const assetPaths = [
      project.preview,
      project.video,
      ...project.screenshots.map((shot) => shot.src),
    ];

    for (const assetPath of assetPaths) {
      if (/^https?:\/\//i.test(assetPath)) {
        const parsed = parseVideoSource(assetPath);
        assert.ok(
          parsed.kind === 'youtube' ? parsed.videoId.length === 11 : parsed.src.startsWith('http'),
          `Invalid external video URL for ${project.slug}: ${assetPath}`,
        );
        continue;
      }

      const fullPath = path.join(publicDir, assetPath.replace(/^\//, ''));
      assert.equal(
        fs.existsSync(fullPath),
        true,
        `Missing asset for ${project.slug}: ${assetPath}`,
      );
    }
  }
});
