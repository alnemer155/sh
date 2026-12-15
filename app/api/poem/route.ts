import { NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function POST(request: Request) {
  try {
    const { prompt, mood } = await request.json() as { prompt?: string; mood?: string };
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return NextResponse.json({ error: 'اكتب شعورك في 500 حرف أو أقل.' }, { status: 400 });
    const { env } = await getCloudflareContext({ async: true });
    const ai = (env as typeof env & { AI?: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> } }).AI;
    if (!ai) return NextResponse.json({ error: 'ربط Workers AI غير مفعّل. أضف AI binding باسم AI في إعدادات Cloudflare.' }, { status: 503 });
    const result = await ai.run('@cf/openai/gpt-oss-20b', {
      stream: false,
      max_tokens: 900,
      temperature: 0.85,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'أنت شاعر عربي موهوب. اكتب قصيدة عربية أصلية وجميلة من 6 إلى 10 أبيات، مناسبة للشعور والموضوع، بلغة وأسلوب النوع المطلوب. تجنب المقدمات والشرح. أعد JSON صالحاً فقط بهذا الشكل: {"title":"عنوان موجز","verses":["البيت الأول","البيت التالي"]}. اجعل كل عنصر بيتاً واحداً وتأكد من سلامة العربية.' },
        { role: 'user', content: `نوع القصيدة: ${String(mood || 'فصيح').slice(0, 30)}. الموضوع والشعور: ${prompt.trim()}` },
      ],
    }) as { response?: string; choices?: { message?: { content?: string } }[] };
    const raw = (result.response || result.choices?.[0]?.message?.content)?.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    if (!raw) throw new Error('Empty response');
    const poem = JSON.parse(raw) as { title?: unknown; verses?: unknown };
    if (typeof poem.title !== 'string' || !Array.isArray(poem.verses) || poem.verses.length < 2 || !poem.verses.every(line => typeof line === 'string')) throw new Error('Invalid poem');
    return NextResponse.json({ poem: { title: poem.title.slice(0, 80), verses: poem.verses.slice(0, 12).map((line: string) => line.slice(0, 200)) } });
  } catch { return NextResponse.json({ error: 'حدث خطأ أثناء كتابة القصيدة. حاول مرة أخرى.' }, { status: 500 }); }
}
