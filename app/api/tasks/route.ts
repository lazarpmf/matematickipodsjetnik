import { createTask } from '@/lib/taskStore';
import { adminOnlyResponse, isRequestAdmin } from '@/lib/requireAdmin';
import { taskErrorResponse, taskListResponse } from '@/lib/taskHttp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const header = request.headers.get('authorization') ?? '';
    const accessToken = header.toLowerCase().startsWith('bearer ')
      ? header.slice(7).trim()
      : undefined;
    return await taskListResponse(await isRequestAdmin(request), accessToken);
  } catch (error) {
    console.error('Failed to list tasks:', error);
    return Response.json({ message: 'Zadaci trenutno nisu dostupni.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isRequestAdmin(request))) return adminOnlyResponse();

  try {
    const body = (await request.json()) as {
      title?: unknown;
      code?: unknown;
      isPublic?: unknown;
      pdfPath?: unknown;
      filename?: unknown;
      size?: unknown;
    };
    const task = await createTask({
      title: String(body.title ?? ''),
      code: String(body.code ?? ''),
      isPublic: body.isPublic === true,
      pdfPath: String(body.pdfPath ?? ''),
      filename: String(body.filename ?? 'zadatak.pdf'),
      size: Number(body.size),
    });
    return Response.json({ task }, { status: 201 });
  } catch (error) {
    return taskErrorResponse(error);
  }
}
