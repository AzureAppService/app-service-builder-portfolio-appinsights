import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('homepage links to sections, contact and a published page for every project', async () => {
  const [html, rawProfile] = await Promise.all([read('dist/index.html'), read('src/profile.json')]);
  const { email } = JSON.parse(rawProfile);
  for (const section of ['work', 'about', 'contact']) {
    assert.ok(html.includes(`id="${section}"`), `Missing ${section} section`);
  }
  assert.ok(html.includes(`href="mailto:${email}"`));
  const projects = [...html.matchAll(/class="project" href="\/projects\/([^/"]+)\/"/g)];
  assert.ok(projects.length > 0, 'No project links rendered');
  for (const [, id] of projects) {
    const detail = await read(`dist/projects/${id}/index.html`);
    assert.match(detail, /href="\/#work"/);
    assert.match(detail, /class="prose"/);
  }
});
