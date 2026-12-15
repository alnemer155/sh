import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
  const model = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
  try {
    const { prompt, mood } = await request.json() as { prompt?: string; mood?: string };
    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return NextResponse.json({ error: 'اكتب شعورك في 500 حرف أو أقل.' }, { status: 400 });
    const response = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, format: 'json', options: { temperature: 0.85 }, messages: [
        { role: 'system', content: 'أنت شاعر عربي موهوب. اكتب قصيدة عربية أصلية وجميلة من 6 إلى 10 أبيات، مناسبة للشعور والموضوع، بلغة وأسلوب النوع المطلوب. تجنب المقدمات والشرح. أعد JSON صالحاً فقط بهذا الشكل: {"title":"عنوان موجز","verses":["البيت الأول","البيت التالي"]}. اجعل كل عنصر بيتاً واحداً وتأكد من سلامة العربية.' },
        { role: 'user', content: `نوع القصيدة: ${String(mood || 'فصيح').slice(0, 30)}. الموضوع والشعور: ${prompt.trim()}` },
      ] }),
    });
    if (!response.ok) return NextResponse.json({ error: 'تعذّر الاتصال بالنموذج المحلي. تأكد من تشغيل Ollama وتحميل النموذج.' }, { status: 502 });
    const data = await response.json() as { message?: { content?: string } };
    const raw = data.message?.content?.trim();
    if (!raw) throw new Error('Empty response');
    const poem = JSON.parse(raw) as { title?: unknown; verses?: unknown };
    if (typeof poem.title !== 'string' || !Array.isArray(poem.verses) || poem.verses.length < 2 || !poem.verses.every(line => typeof line === 'string')) throw new Error('Invalid poem');
    return NextResponse.json({ poem: { title: poem.title.slice(0, 80), verses: poem.verses.slice(0, 12).map((line: string) => line.slice(0, 200)) } });
  } catch { return NextResponse.json({ error: 'حدث خطأ أثناء كتابة القصيدة. حاول مرة أخرى.' }, { status: 500 }); }
}
