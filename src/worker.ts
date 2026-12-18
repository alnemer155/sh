interface Env { AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> }; POEMS: KVNamespace; ASSETS: Fetcher }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/poem' && request.method === 'POST') {
      try {
        const { prompt } = await request.json() as { prompt?: string };
        if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return Response.json({ error: 'اكتب طلبك في 500 حرف أو أقل.' }, { status: 400 });
        const result = await env.AI.run('@cf/openai/gpt-oss-20b', { stream: false, max_tokens: 2400, temperature: .85, response_format: { type: 'json_object' }, messages: [
          { role: 'system', content: 'أنت شاعر منصة شِعري ومهمتك إنشاء الشعر والأقوال الشعرية فقط. للقصيدة أو الأبيات أعد JSON: {"kind":"poem","title":"عنوان موجز","verses":["سطر شعري"]}. اجعل verses من 1 إلى 24 سطراً وفق الطول المطلوب: قصير جداً سطر أو سطران، قصير 2-4، متوسط 5-8 أبيات، طويل 9-24. إذا لم يحدد الطول فاختر المتوسط. استنتج الأسلوب من الوصف واكتب أصلياً. إذا طلب مهمة غير شعرية فلا تنفذها؛ اعتذر بصياغة متجددة واقترح أفكاراً شعرية مرتبطة بطلبه وأعد JSON: {"kind":"redirect","message":"اعتذار واقتراحات شعرية للسياق"}. لا تستخدم رداً ثابتاً.' },
          { role: 'user', content: prompt.trim() },
        ] }) as { response?: string; choices?: { message?: { content?: string } }[] };
        const text = result.response || result.choices?.[0]?.message?.content; if (!text) throw new Error();
        const data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim());
        if (data.kind === 'redirect' && typeof data.message === 'string') return Response.json({ kind: 'redirect', message: data.message.slice(0, 600) });
        if (data.kind !== 'poem' || typeof data.title !== 'string' || !Array.isArray(data.verses) || data.verses.length < 1 || data.verses.length > 24 || !data.verses.every((v: unknown) => typeof v === 'string')) throw new Error();
        return Response.json({ kind: 'poem', poem: { title: data.title.slice(0, 80), verses: data.verses.map((v: string) => v.slice(0, 200)) } });
      } catch { return Response.json({ error: 'تعذّر توليد النص الشعري حالياً.' }, { status: 502 }); }
    }
    if (url.pathname === '/api/share' && request.method === 'POST') {
      try {
        const { poem } = await request.json() as { poem?: Poem };
        if (typeof poem?.title !== 'string' || !Array.isArray(poem.verses) || poem.verses.length > 24 || !poem.verses.every(v => typeof v === 'string')) return Response.json({ error: 'صيغة النص غير صالحة.' }, { status: 400 });
        const id = crypto.randomUUID().replaceAll('-', '').slice(0, 12); await env.POEMS.put(id, JSON.stringify(poem), { expirationTtl: 1800 }); return Response.json({ id });
      } catch { return Response.json({ error: 'تعذّر نشر القصيدة.' }, { status: 500 }); }
    }
    const share = url.pathname.match(/^\/api\/share\/([a-z0-9]+)$/i);
    if (share && request.method === 'GET') { const poem = await env.POEMS.get(share[1]); return poem ? Response.json({ poem }, { headers: { 'Cache-Control': 'no-store' } }) : Response.json({ error: 'انتهت صلاحية القصيدة.' }, { status: 404 }); }
    return env.ASSETS.fetch(request);
  },
};

interface Poem { title: string; verses: string[] }
