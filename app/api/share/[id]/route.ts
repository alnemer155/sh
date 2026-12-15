import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { env } = await getCloudflareContext({ async: true });
  const store = (env as typeof env & { POEMS?: { get: (key: string) => Promise<string | null> } }).POEMS;
  if (!store) return NextResponse.json({ error: 'خدمة النشر غير مهيأة.' }, { status: 503 });
  const poem = await store.get(id);
  if (!poem) return NextResponse.json({ error: 'انتهت صلاحية هذا الرابط أو لم يعد موجوداً.' }, { status: 404 });
  return NextResponse.json({ poem: JSON.parse(poem) }, { headers: { 'Cache-Control': 'no-store' } });
}
