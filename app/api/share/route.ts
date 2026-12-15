import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function POST(request: Request) {
  try {
    const { poem } = await request.json() as { poem?: { title?: string; verses?: string[] } };
    if (typeof poem?.title !== 'string' || !Array.isArray(poem.verses) || poem.verses.length > 12 || !poem.verses.every(line => typeof line === 'string' && line.length <= 200)) return NextResponse.json({ error: 'صيغة القصيدة غير صالحة.' }, { status: 400 });
    const { env } = await getCloudflareContext({ async: true });
    const store = (env as typeof env & { POEMS?: { put: (key: string, value: string, options: { expirationTtl: number }) => Promise<void> } }).POEMS;
    if (!store) return NextResponse.json({ error: 'خدمة النشر غير مهيأة. اربط مساحة KV باسم POEMS.' }, { status: 503 });
    const id = crypto.randomUUID().replaceAll('-', '').slice(0, 12);
    await store.put(id, JSON.stringify({ title: poem.title.slice(0, 80), verses: poem.verses }), { expirationTtl: 1800 });
    return NextResponse.json({ id });
  } catch { return NextResponse.json({ error: 'تعذّر نشر القصيدة.' }, { status: 500 }); }
}
