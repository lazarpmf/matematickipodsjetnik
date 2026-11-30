import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { findTaskByCode } from './taskRules';
import { createTask, deleteTask, readTasks, updateTask } from './taskStore';

const pdfPath = 'tasks/11111111-1111-4111-8111-111111111111.pdf';

test('task store saves a pdf path, updates it, and deletes it', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tasks-'));
  const previousDir = process.env.TASKS_DIR;
  const previousNetlify = process.env.NETLIFY;
  process.env.TASKS_DIR = dir;
  delete process.env.NETLIFY;

  try {
    const created = await createTask({
      title: 'Sabiranje',
      code: 'Zima 7',
      isPublic: false,
      pdfPath,
      filename: 'sabiranje.pdf',
      size: 1200,
    });
    assert.equal(created.pdfPath, pdfPath);
    assert.equal(findTaskByCode(await readTasks(), 'zima   7')?.id, created.id);

    await assert.rejects(
      () =>
        createTask({
          title: 'Drugi',
          code: 'zima 7',
          isPublic: true,
          pdfPath: 'tasks/22222222-2222-4222-8222-222222222222.pdf',
          filename: 'drugi.pdf',
          size: 10,
        }),
      /već postoji/,
    );

    const updated = await updateTask(created.id, {
      title: 'Sabiranje do 20',
      code: 'Proljece',
      isPublic: true,
    });
    assert.equal(updated.title, 'Sabiranje do 20');
    assert.equal(updated.pdfPath, pdfPath);
    assert.equal((await readTasks())[0].code, 'Proljece');

    const removed = await deleteTask(created.id);
    assert.equal(removed.pdfPath, pdfPath);
    assert.deepEqual(await readTasks(), []);
  } finally {
    if (previousDir === undefined) delete process.env.TASKS_DIR;
    else process.env.TASKS_DIR = previousDir;
    if (previousNetlify === undefined) delete process.env.NETLIFY;
    else process.env.NETLIFY = previousNetlify;
    await rm(dir, { recursive: true, force: true });
  }
});

test('task store rejects a path outside the tasks folder', async () => {
  await assert.rejects(
    () =>
      createTask({
        title: 'Tekst',
        code: 'tekst',
        isPublic: false,
        pdfPath: '1795430143864_IMG_5968.pdf',
        filename: 'tekst.pdf',
        size: 10,
      }),
    /nije ispravno/,
  );
});
