import { supabase } from './supabaseClient';
import { getPublicURL } from './storage';
import { isTaskPdfPath } from './taskRules';
import { parseCatalog, type CatalogTask } from './taskCatalog';

const INDEX_PATH = 'tasks/catalog.pdf';
const BUCKET = 'lesson_pdfs';

export async function loadCatalog(): Promise<CatalogTask[]> {
  const response = await fetch(`${getPublicURL(INDEX_PATH)}?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (response.status === 400 || response.status === 404) return [];
  if (!response.ok) throw new Error('Zadaci nisu učitani.');
  return parseCatalog(await response.text());
}

export async function saveCatalog(tasks: CatalogTask[]): Promise<void> {
  // The lesson bucket only accepts PDF uploads, so the task list uses that type.
  const body = new Blob([JSON.stringify(tasks)], { type: 'application/pdf' });
  const options = {
    contentType: 'application/pdf',
    cacheControl: '0',
    upsert: true,
  };
  const uploaded = await supabase.storage.from(BUCKET).upload(INDEX_PATH, body, options);
  if (!uploaded.error) return;

  await supabase.storage.from(BUCKET).remove([INDEX_PATH]);
  const retry = await supabase.storage.from(BUCKET).upload(INDEX_PATH, body, {
    ...options,
    upsert: false,
  });
  if (retry.error) throw new Error(retry.error.message);
}

export async function listTaskPdfs(): Promise<
  Array<{ pdfPath: string; size: number; createdAt: number }>
> {
  const { data, error } = await supabase.storage.from(BUCKET).list('tasks', {
    limit: 100,
  });
  if (error || !data) return [];
  return data.flatMap((file) => {
    const pdfPath = `tasks/${file.name}`;
    if (!isTaskPdfPath(pdfPath)) return [];
    const size = file.metadata?.size;
    return [
      {
        pdfPath,
        size: typeof size === 'number' && size > 0 ? size : 1,
        createdAt: Date.parse(file.created_at || '') || 0,
      },
    ];
  });
}
