import { deleteTask, updateTask } from '@/lib/taskStore';
import { adminOnlyResponse, isRequestAdmin } from '@/lib/requireAdmin';
import { createClient } from '@/lib/supabaseServer';
import { taskErrorResponse } from '@/lib/taskHttp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  if (!(await isRequestAdmin(request))) return adminOnlyResponse();
  const { id } = await context.params;

  try {
    const body = (await request.json()) as {
      title?: unknown;
      code?: unknown;
      isPublic?: unknown;
      pdfPath?: unknown;
      filename?: unknown;
      size?: unknown;
    };
    const task = await updateTask(id, {
      title: String(body.title ?? ''),
      code: String(body.code ?? ''),
      isPublic: body.isPublic === true,
      pdfPath: typeof body.pdfPath === 'string' ? body.pdfPath : undefined,
      filename: typeof body.filename === 'string' ? body.filename : undefined,
      size: body.size === undefined ? undefined : Number(body.size),
    });
    return Response.json({ task });
  } catch (error) {
    return taskErrorResponse(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!(await isRequestAdmin(request))) return adminOnlyResponse();
  const { id } = await context.params;

  try {
    const removed = await deleteTask(id);
    if (removed.pdfPath) {
      const header = request.headers.get('authorization') ?? '';
      const token = header.toLowerCase().startsWith('bearer ')
        ? header.slice(7).trim()
        : undefined;
      const supabase = await createClient(token);
      await supabase.storage.from('lesson_pdfs').remove([removed.pdfPath]);
    }
    return Response.json({ ok: true });
  } catch (error) {
    return taskErrorResponse(error);
  }
}
