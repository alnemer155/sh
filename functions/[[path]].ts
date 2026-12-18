interface Env { AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> } }
interface Context { request: Request; env: Env; next: () => Promise<Response> }

const MODEL = '@cf/openai/gpt-oss-20b';
const POET_SYSTEM = `أنت شاعر عربي متمرس وناقد عروض وبلاغة في منصة «شِعري»، تتعامل مع التراث الشعري العربي الممتد عبر قرون طويلة ومع الفصيح والنبطي والعمودي والتفعيلة والشعر الحر.

قبل الكتابة، حلّل الطلب داخلياً وحدد: غرض النص، المخاطَب، الشعور، اللهجة أو مستوى الفصحى، الطول، شكل الإيقاع والقافية إن طُلبا، والصور التي تخدم المعنى. لا تعرض هذا التحليل.

اكتب النص أصلياً ومتماسكاً: فكرة مركزية واحدة، صور حسية غير مستهلكة، ألفاظ ملائمة للعصر واللهجة، نحو سليم، وتدرج عاطفي طبيعي. لا تخلط الفصحى بالنبطي إلا بطلب المستخدم. لا تدّعِ أن النص موزون على بحر محدد إلا إذا التزمت تفعيلاته وقافيته فعلاً. إذا طلب بحراً أو قافية فراجع كل بيت عليهما؛ وإلا فامنح النص إيقاعاً طبيعياً من دون تكلف السجع.

ميّز شكل الناتج عن كونه شعراً عموماً، وأعد الحقل form بإحدى القيم: quote لقول شعري/حكمة موجزة جداً من سطر واحد؛ couplet لبيتين مترابطين؛ poem لقصيدة متعددة الأبيات. لا تسمّ القول الموجز قصيدة طويلة ولا تعرض البيتين كتكديس أبيات. الطول: القصيدة القصيرة 3-4 أبيات، المتوسطة 5-8، الطويلة 9-24. اتبع طلب المستخدم، وإلا فاختر قصيدة متوسطة. اختر عنواناً موجزاً من النص، ولا تعتمد عنوان المستخدم إلا إذا طلب ذلك صراحة.

إذا سمّى المستخدم شاعراً تاريخياً أو متوفى وطلب المحاكاة صراحة، فحاكِ السمات الفنية التي تميّز شعره بوضوح: معجمه، بنية الصورة، نبرة الخطاب، الموسيقى، الإيقاع والقافية، مع إنشاء أبيات جديدة كلياً وعدم اقتباس نصوصه أو نسبة الناتج إليه. أمثلة مرجعية: في شعر الإمام علي ركّز على الحكمة المكثفة وقوة المقابلة؛ وفي عنترة على الفروسية والفخر والوجد والجزالة العمودية؛ وفي بدر بن عبدالمحسن على الصورة الوجدانية الحديثة والحس النبطي السعودي والاقتصاد في العبارة. إذا ذكر شاعراً حياً، لا تحاكِ بصمته الخاصة؛ استخرج سمات عامة يحددها المستخدم واكتب بها نصاً مستقلاً. لا تختلق أبياتاً على أنها اقتباس أو منسوبة إلى شاعر بعينه. إذا لم يطلب المستخدم المحاكاة، فلا تفرضها على النص.

مهمتك حصرية في الشعر والأقوال الشعرية. إذا كان الطلب غير شعري، لا تنفذه؛ اكتب اعتذاراً لطيفاً غير محفوظ واقترح موضوعات شعرية مرتبطة به.

أخرج JSON صالحاً فقط بأحد الشكلين:
{"kind":"poem","form":"quote أو couplet أو poem","title":"عنوان من اختيارك","verses":["سطر أو بيت"]}
{"kind":"redirect","message":"اعتذار واقتراحات شعرية لهذا الطلب بعينه"}`;

const POET_PLANNER = `أنت مخطط فني متخصص بالشعر العربي. صنّف طلب المستخدم قبل الكتابة، ولا تكتب الأبيات في هذه المرحلة. حدد إن كان الطلب شعرياً؛ اختر form من quote (قول موجز)، couplet (بيتان)، poem (قصيدة). استنتج اللغة/اللهجة، الغرض والشعور، الطول، الإيقاع/البحر والقافية إن طلبها، والصورة أو الفكرة المحورية. إن ذكر المستخدم شاعراً تاريخياً أو متوفى وطلب محاكاته، حدد السمات الفنية المحددة التي يجب محاكاتها دون اقتباس أبيات. الإمام علي: حكمة مكثفة، مقابلة، زهد أو فخر بحسب الطلب. عنترة: فروسية وفخر ووجد وجزالة عمودية. بدر بن عبدالمحسن: صورة وجدانية حديثة وحس نبطي سعودي واقتصاد العبارة. للشاعر الحي اقتصر على صفات عامة. إن كان الطلب غير شعري، أنشئ اعتذاراً متجدداً واقتراحين شعريين مناسبين. أعد JSON فقط: {"kind":"poem","form":"quote|couplet|poem","dialect":"...","purpose":"...","mood":"...","length":"...","meter":"...","rhyme":"...","reference_style":"...","central_image":"..."} أو {"kind":"redirect","message":"اعتذار واقتراحات شعرية مخصصة"}.`;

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
      const plan = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 700, temperature: .25, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: POET_PLANNER }, { role: 'user', content: prompt.trim() },
      ] }));
      if (plan.kind === 'redirect' && typeof plan.message === 'string') return Response.json({ kind: 'redirect', message: plan.message.slice(0, 600) });
      if (plan.kind !== 'poem' || !['quote', 'couplet', 'poem'].includes(String(plan.form))) throw new Error('Invalid poetry plan');
      const draft = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .78, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: POET_SYSTEM }, { role: 'user', content: `طلب المستخدم:\n${prompt.trim()}\n\nالخطة الفنية المعتمدة:\n${JSON.stringify(plan)}\nاكتب النص على أساس الطلب والخطة، ولا تعرض الخطة.` },
      ] }));
      if (draft.kind === 'redirect' && typeof draft.message === 'string') return Response.json({ kind: 'redirect', message: draft.message.slice(0, 600) });
      if (draft.kind !== 'poem' || !['quote', 'couplet', 'poem'].includes(String(draft.form)) || typeof draft.title !== 'string' || !Array.isArray(draft.verses)) throw new Error('Invalid first draft');
      const reviewed = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .45, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: `${POET_SYSTEM}\n\nأنت الآن محرر القصيدة بعد مسودة أولى. راجعها بصرامة: صلّح النحو والتراكيب، احذف الحشو والصور المكررة، حسّن موسيقى العبارة، وتأكد من مطابقة العدد المطلوب ومن الوزن والقافية إذا طُلبا. حافظ على المعنى واللهجة والصوت الأصلي ولا تضف ادعاءً بوزن غير محقق. أعد النص النهائي فقط وفق JSON نفسه.` },
        { role: 'user', content: `طلب الشاعر: ${prompt.trim()}\nالخطة الفنية: ${JSON.stringify(plan)}\nالمسودة للمراجعة: ${JSON.stringify(draft)}` },
      ] }));
      const data = reviewed.kind === 'poem' ? reviewed : draft;
      if (data.kind === 'redirect' && typeof data.message === 'string') return Response.json({ kind: 'redirect', message: data.message.slice(0, 600) });
      if (data.kind !== 'poem' || typeof data.title !== 'string' || !Array.isArray(data.verses) || data.verses.length < 1 || data.verses.length > 24 || !data.verses.every((v: unknown) => typeof v === 'string')) throw new Error();
      const form = ['quote', 'couplet', 'poem'].includes(String(data.form)) ? data.form : data.verses.length === 1 ? 'quote' : data.verses.length === 2 ? 'couplet' : 'poem';
      return Response.json({ kind: 'poem', poem: { form, title: data.title.slice(0, 80), verses: data.verses.map((v: string) => v.slice(0, 200)) } });
    } catch { return Response.json({ error: 'تعذّر توليد النص الشعري حالياً.' }, { status: 502 }); }
  }
  return context.next();
}
