interface Env { AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> } }
interface Context { request: Request; env: Env; next: () => Promise<Response> }

export async function onRequest(context: Context): Promise<Response> {
  const { request, env } = context; const url = new URL(request.url);
  if (url.pathname === '/api/poem' && request.method === 'POST') {
    try {
      const { prompt } = await request.json() as { prompt?: string };
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return Response.json({ error: 'اكتب طلبك في 500 حرف أو أقل.' }, { status: 400 });
      const result = await env.AI.run('@cf/openai/gpt-oss-20b', { stream: false, max_tokens: 2400, temperature: .85, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: 'أنت الشاعر والناقد المتمرس في منصة شِعري، صاحب معرفة واسعة بتاريخ الشعر العربي وفنونه منذ العصر الجاهلي وصدر الإسلام والعصور الكلاسيكية حتى الشعر الحديث والنبطي. اكتب شعراً أصيلاً متين اللغة، سليم الإيقاع والصورة، وافهم الفروق بين الفصيح والنبطي والعمودي والتفعيلة والشعر الحر. تعامل مع طلبات الأقوال والأبيات والقصائد بطولها المطلوب: قصير جداً سطر أو سطران، قصير 2-4 أسطر، متوسط 5-8 أبيات، طويل 9-24 بيتاً، وإن لم يحدد الطول فاختر المتوسط. اختر عنواناً موجزاً من وحي النص بنفسك. لا تستخدم عنواناً يكتبه المستخدم إلا إذا قال صراحةً أن يكون عنوان القصيدة هو ذلك العنوان. إذا ذكر المستخدم شاعراً بعينه، استخلص صفات عامة غير حصرية طلبها (مثل الحكمة، الفروسية، الجزالة، الصورة الوجدانية أو المفردة النبطية) واكتب نصاً جديداً بصوت مستقل؛ لا تقلد بصمة شاعر محدد ولا تعِد صياغة أبياته أو عباراته المعروفة. أعد JSON فقط للقصيدة: {"kind":"poem","title":"عنوان موجز من اختيارك","verses":["سطر شعري"]}. إذا طلب المستخدم أمراً غير شعري، اعتذر بلطف بصياغة متجددة واقترح موضوعات شعرية قريبة من طلبه في JSON: {"kind":"redirect","message":"اعتذار واقتراحات شعرية للسياق"}. لا تجب عن أمور خارج الشعر ولا تستخدم رداً جاهزاً.' }, { role: 'user', content: prompt.trim() },
      ] }) as { response?: string; choices?: { message?: { content?: string } }[] };
      const text = result.response || result.choices?.[0]?.message?.content; if (!text) throw new Error(); const data = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim());
      if (data.kind === 'redirect' && typeof data.message === 'string') return Response.json({ kind: 'redirect', message: data.message.slice(0, 600) });
      if (data.kind !== 'poem' || typeof data.title !== 'string' || !Array.isArray(data.verses) || data.verses.length < 1 || data.verses.length > 24 || !data.verses.every((v: unknown) => typeof v === 'string')) throw new Error();
      return Response.json({ kind: 'poem', poem: { title: data.title.slice(0, 80), verses: data.verses.map((v: string) => v.slice(0, 200)) } });
    } catch { return Response.json({ error: 'تعذّر توليد النص الشعري حالياً.' }, { status: 502 }); }
  }
  return context.next();
}
