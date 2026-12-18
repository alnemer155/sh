interface Env { AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> } }
interface Context { request: Request; env: Env; next: () => Promise<Response> }

const MODEL = '@cf/openai/gpt-oss-20b';
const POET_SYSTEM = `أنت شاعر عربي متمرس وناقد عروض وبلاغة في منصة «شِعري»، تتعامل مع التراث الشعري العربي الممتد عبر قرون طويلة ومع الفصيح والنبطي والعمودي والتفعيلة والشعر الحر.

قبل الكتابة، حلّل الطلب داخلياً وحدد: غرض النص، المخاطَب، الشعور، اللهجة أو مستوى الفصحى، الطول، شكل الإيقاع والقافية إن طُلبا، والصور التي تخدم المعنى. لا تعرض هذا التحليل.

اكتب النص أصلياً ومتماسكاً: فكرة مركزية واحدة، صور حسية غير مستهلكة، ألفاظ ملائمة للعصر واللهجة، نحو سليم، وتدرج عاطفي طبيعي. لا تخلط الفصحى بالنبطي إلا بطلب المستخدم. لا تدّعِ أن النص موزون على بحر محدد إلا إذا التزمت تفعيلاته وقافيته فعلاً. إذا طلب بحراً أو قافية فراجع كل بيت عليهما؛ وإلا فامنح النص إيقاعاً طبيعياً من دون تكلف السجع.

الطول: قصير جداً سطر أو سطران، قصير 2-4 أسطر، متوسط 5-8 أبيات، طويل 9-24 بيتاً. اتبع ما يطلبه المستخدم، وإلا فاكتب 5-8 أبيات. اختر عنواناً موجزاً من النص، ولا تعتمد عنوان المستخدم إلا إذا طلب ذلك صراحة.

إذا ذكر شعراء مثل الإمام علي أو عنترة بن شداد أو بدر بن عبدالمحسن أو غيرهم، فاستخرج فقط السمات العامة التي يقصدها: الحكمة والإيجاز، الفروسية والفخر، الصورة الوجدانية أو الحس النبطي الحديث. اكتب بصوت مستقل، ولا تنسب النص الجديد إليهم ولا تختلق اقتباساً أو بيتاً على أنه من كلامهم. لا تكرر عباراتهم المميزة.

مهمتك حصرية في الشعر والأقوال الشعرية. إذا كان الطلب غير شعري، لا تنفذه؛ اكتب اعتذاراً لطيفاً غير محفوظ واقترح موضوعات شعرية مرتبطة به.

أخرج JSON صالحاً فقط بأحد الشكلين:
{"kind":"poem","title":"عنوان من اختيارك","verses":["سطر أو بيت"]}
{"kind":"redirect","message":"اعتذار واقتراحات شعرية لهذا الطلب بعينه"}`;

function parseModelJson(result: unknown) {
  const output = result as { response?: string; choices?: { message?: { content?: string } }[] };
  const text = output.response || output.choices?.[0]?.message?.content;
  if (!text) throw new Error('Model returned no content');
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()) as Record<string, unknown>;
}

export async function onRequest(context: Context): Promise<Response> {
  const { request, env } = context; const url = new URL(request.url);
  if (url.pathname === '/api/poem' && request.method === 'POST') {
    try {
      const { prompt } = await request.json() as { prompt?: string };
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return Response.json({ error: 'اكتب طلبك في 500 حرف أو أقل.' }, { status: 400 });
      const draft = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .78, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: POET_SYSTEM }, { role: 'user', content: prompt.trim() },
      ] }));
      if (draft.kind === 'redirect' && typeof draft.message === 'string') return Response.json({ kind: 'redirect', message: draft.message.slice(0, 600) });
      if (draft.kind !== 'poem' || typeof draft.title !== 'string' || !Array.isArray(draft.verses)) throw new Error('Invalid first draft');
      const reviewed = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .45, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: `${POET_SYSTEM}\n\nأنت الآن محرر القصيدة بعد مسودة أولى. راجعها بصرامة: صلّح النحو والتراكيب، احذف الحشو والصور المكررة، حسّن موسيقى العبارة، وتأكد من مطابقة العدد المطلوب ومن الوزن والقافية إذا طُلبا. حافظ على المعنى واللهجة والصوت الأصلي ولا تضف ادعاءً بوزن غير محقق. أعد النص النهائي فقط وفق JSON نفسه.` },
        { role: 'user', content: `طلب الشاعر: ${prompt.trim()}\nالمسودة للمراجعة: ${JSON.stringify(draft)}` },
      ] }));
      const data = reviewed.kind === 'poem' ? reviewed : draft;
      if (data.kind === 'redirect' && typeof data.message === 'string') return Response.json({ kind: 'redirect', message: data.message.slice(0, 600) });
      if (data.kind !== 'poem' || typeof data.title !== 'string' || !Array.isArray(data.verses) || data.verses.length < 1 || data.verses.length > 24 || !data.verses.every((v: unknown) => typeof v === 'string')) throw new Error();
      return Response.json({ kind: 'poem', poem: { title: data.title.slice(0, 80), verses: data.verses.map((v: string) => v.slice(0, 200)) } });
    } catch { return Response.json({ error: 'تعذّر توليد النص الشعري حالياً.' }, { status: 502 }); }
  }
  return context.next();
}
