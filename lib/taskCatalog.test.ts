import assert from 'node:assert/strict';
import test from 'node:test';
import { addCatalogTask, changeCatalogTask, parseCatalog } from './taskCatalog';

const pdfPath = 'tasks/11111111-1111-4111-8111-111111111111.pdf';

test('catalog keeps a task and rejects a repeated code', () => {
  const saved = addCatalogTask([], {
    title: 'Razlomci',
    code: 'Zima 7',
    isPublic: true,
    pdfPath,
    filename: 'razlomci.pdf',
    size: 1200,
  });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].codeKey, 'zima 7');
  assert.equal(parseCatalog(JSON.stringify(saved))[0].title, 'Razlomci');
  assert.throws(
    () =>
      addCatalogTask(saved, {
        title: 'Drugi',
        code: 'zima 7',
        isPublic: false,
        pdfPath: 'tasks/22222222-2222-4222-8222-222222222222.pdf',
        filename: 'drugi.pdf',
        size: 20,
      }),
    /već postoji/,
  );
  const renamed = changeCatalogTask(saved, saved[0].id, {
    title: 'Razlomci 2',
    code: 'Proljece',
    isPublic: false,
  });
  assert.equal(renamed[0].title, 'Razlomci 2');
  assert.equal(renamed[0].pdfPath, pdfPath);
});
