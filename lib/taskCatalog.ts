import {
  codeTaken,
  isTaskPdfPath,
  validateCode,
  validateTitle,
} from './taskRules';

export type CatalogTask = {
  id: string;
  title: string;
  code: string;
  codeKey: string;
  isPublic: boolean;
  filename: string;
  size: number;
  createdAt: number;
  updatedAt: number;
  pdfPath: string;
};

export function parseCatalog(raw: string | null | undefined): CatalogTask[] {
  if (!raw) return [];
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const task = parseTask(item);
    return task ? [task] : [];
  });
}

export function addCatalogTask(
  tasks: CatalogTask[],
  input: {
    title: string;
    code: string;
    isPublic: boolean;
    pdfPath: string;
    filename: string;
    size: number;
  },
): CatalogTask[] {
  const title = validateTitle(input.title);
  const { code, codeKey } = validateCode(input.code);
  if (!isTaskPdfPath(input.pdfPath)) throw new Error('PDF nije ispravno sačuvan.');
  if (!Number.isFinite(input.size) || input.size <= 0) {
    throw new Error('PDF je obavezan.');
  }
  if (codeTaken(tasks, codeKey)) throw new Error('Taj kod već postoji.');
  if (tasks.some((task) => task.pdfPath === input.pdfPath)) {
    throw new Error('Taj PDF je već dodat.');
  }
  const now = Date.now();
  return [
    {
      id: crypto.randomUUID(),
      title,
      code,
      codeKey,
      isPublic: input.isPublic,
      filename: input.filename || 'zadatak.pdf',
      size: input.size,
      createdAt: now,
      updatedAt: now,
      pdfPath: input.pdfPath,
    },
    ...tasks,
  ];
}

export function changeCatalogTask(
  tasks: CatalogTask[],
  id: string,
  input: {
    title: string;
    code: string;
    isPublic: boolean;
    pdfPath?: string;
    filename?: string;
    size?: number;
  },
): CatalogTask[] {
  const current = tasks.find((task) => task.id === id);
  if (!current) throw new Error('Zadatak nije pronađen.');
  const title = validateTitle(input.title);
  const { code, codeKey } = validateCode(input.code);
  if (codeTaken(tasks, codeKey, id)) throw new Error('Taj kod već postoji.');
  const pdfPath = input.pdfPath ?? current.pdfPath;
  if (!isTaskPdfPath(pdfPath)) throw new Error('PDF nije ispravno sačuvan.');
  return tasks.map((task) =>
    task.id === id
      ? {
          ...task,
          title,
          code,
          codeKey,
          isPublic: input.isPublic,
          pdfPath,
          filename: input.filename || task.filename,
          size: input.size ?? task.size,
          updatedAt: Date.now(),
        }
      : task,
  );
}

function parseTask(value: unknown): CatalogTask | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<CatalogTask>;
  if (typeof item.id !== 'string' || typeof item.title !== 'string') return null;
  if (typeof item.code !== 'string' || typeof item.codeKey !== 'string') return null;
  if (typeof item.isPublic !== 'boolean' || typeof item.pdfPath !== 'string') return null;
  if (!isTaskPdfPath(item.pdfPath)) return null;
  if (typeof item.size !== 'number' || item.size <= 0) return null;
  if (typeof item.createdAt !== 'number' || typeof item.updatedAt !== 'number') return null;
  return {
    id: item.id,
    title: item.title,
    code: item.code,
    codeKey: item.codeKey,
    isPublic: item.isPublic,
    filename: item.filename || 'zadatak.pdf',
    size: item.size,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    pdfPath: item.pdfPath,
  };
}
