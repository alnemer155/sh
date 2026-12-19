interface Env { AI: { run: (model: string, input: Record<string, unknown>) => Promise<unknown> } }
interface Context { request: Request; env: Env; next: () => Promise<Response> }

const MODEL = '@cf/openai/gpt-oss-20b';
const BLOCKED_TERMS = ['السعودية','سعودي','سعودية','قطر','قطري','قطرية','الإمارات','الامارات','إماراتي','إماراتية','الكويت','كويتي','البحرين','بحريني','عمان','عماني','اليمن','يمني','العراق','عراقي','الأردن','اردني','فلسطين','فلسطيني','لبنان','لبناني','سوريا','سوري','مصر','مصري','السودان','سوداني','ليبيا','ليبي','تونس','تونسي','الجزائر','جزائري','المغرب','مغربي','موريتانيا','الصومال','جيبوتي','تركيا','تركي','إيران','ايران','أمريكا','أمريكي','بريطانيا','فرنسا','روسيا','الصين','لعنة','اللعنة','يلعن','العن','الفتنة','فتنة','الفتن','طائفية','طائفي','تحريض','اقتتال','تكفير','كراهية'];
const BLOCKED_PATTERN = new RegExp(`(?:^|[^\\p{L}])(?:${BLOCKED_TERMS.sort((a,b)=>b.length-a.length).join('|')})(?=$|[^\\p{L}])`, 'u');
function containsBlockedContent(text: string) { return BLOCKED_PATTERN.test(text); }
const POETIC_CRAFT = `معايير الصنعة التي تطبقها قبل التسليم:
- ابنِ النص حول توتر أو تحوّل واحد: رغبة تقابل عائقاً، أو صورة تتكشف، لا مجموعة خواطر متجاورة.
- اختر زاوية محددة من الطلب، ثم اصنع لها صورة حسية جديدة. تجنب افتتاحيات وقوافٍ مستهلكة مثل «يا ليل» و«قلبي أسير» ما لم يطلبهما المستخدم.
- اجعل لكل بيت إضافة معنوية أو تصويرية. احذف البيت الذي يعيد معنى سابقاً، ولا تملأ العدد المطلوب بحشو.
- نوّع طول الجمل ومواقع الوقف، واجعل القافية عند طلبها تخدم المعنى. لا تضحّ بالتركيب العربي من أجل قافية سهلة.
- في النبطي السعودي استخدم مفردات طبيعية متسقة مع اللهجة المطلوبة؛ وفي الفصحى راعِ النحو والصرف وسلامة التراكيب.
- «قول» أو «حكمة» تعني صياغة مكثفة مكتملة، والبيتان وحدة مترابطة، والقصيدة بناء يتطور من مطلع إلى خاتمة. لا تحول كل طلب إلى الشكل نفسه.
- قبل الإخراج، قارن المطلع والخاتمة وتحقق من عدم تكرار الصورة أو القافية لفظاً داخل النص، ومن أن العنوان مولّد من فكرته.`;

const STYLE_PROFILES: Record<string, string> = {
  ali: 'مدرسة الإمام علي: حكمة مكثفة، مقابلات فكرية، نبرة رصينة ومفردات قوية؛ اختر الزهد أو الشجاعة أو العدل بما يلائم الموضوع.',
  antarah: 'مدرسة عنترة: صوت الفارس العاشق، اعتداد مقرون بالوفاء، جزالة عمودية وصور ميدان حين تلائم المعنى؛ لا تجعل كل موضوع حرباً.',
  badr: 'مدرسة بدر بن عبدالمحسن: حس نبطي سعودي حديث، صورة وجدانية موحية، اقتصاد في العبارة ومساحة للصمت؛ تجنب تكديس التشبيهات.',
  classical: 'المدرسة الجاهلية/صدر الإسلام: جزالة اللفظ، وضوح الصورة، بناء عمودي متماسك، وفخر أو حكمة أو وصف بحسب مقصد المستخدم؛ لا تستعر بيتاً معروفاً.',
  abbasid: 'المدرسة العباسية: إحكام الفكرة، ابتكار الصورة، توازن بين الجزالة ورشاقة العبارة، وتجنب الغريب لمجرد إظهار المعرفة.',
  andalusian: 'المدرسة الأندلسية: رقة النغم، صور الطبيعة والحنين، وانسياب العبارة؛ لا تفرض الموشح إلا إذا طلبه المستخدم.',
  modern: 'الشعر العربي الحديث: صورة مركبة ذات معنى واضح، إيقاع داخلي، لغة معاصرة وابتعاد عن الزخرفة الخطابية؛ راعِ الشكل الذي طلبه المستخدم.',
  saudi: 'النبطي السعودي: مفردة محلية طبيعية، نبرة قريبة، وإيقاع محكي متسق من أول النص إلى آخره. لا تخلط لهجات المناطق بلا طلب.',
  qatari: 'النبطي القطري/الخليجي: مفردات خليجية مفهومة وطبيعية، إيقاع محكي، وصور من البيئة والوجدان المحلي دون افتعال أو خلط لهجات.',
  emirati: 'النبطي الإماراتي: حس خليجي محلي، مفردة وإيقاع متسقان، وصورة واضحة تجمع أصالة البيئة ورشاقة التعبير.',
  gulf: 'النبطي الخليجي: حافظ على اللهجة التي طلبها المستخدم تحديداً، وعلى موسيقى المحاورة أو النظم إذا طلبها، ولا تمزج تعبيرات أقاليم مختلفة.',
  women: 'استفد من تنوع أصوات الشاعرات العربيات في الحضور والموضوع والصورة، لا من افتراض نبرة واحدة؛ اتبع تجربة المتكلم التي يحددها المستخدم.',
};

function selectStyleProfile(prompt: string, referenceStyle: unknown): string {
  const text = `${prompt} ${String(referenceStyle ?? '')}`;
  const explicit = /(?:قلد|قلّد|على نهج|على طريقة|بأسلوب|يحاكي|محاكاة|من مدرسة|بطابع)/.test(text) || /(?:نبطي|سعودي|قطري|إماراتي|خليجي)/.test(prompt);
  if (/الإمام علي|علي بن أبي طالب/.test(text) && explicit) return 'ali';
  if (/عنترة(?: بن شداد)?/.test(text) && explicit) return 'antarah';
  if (/بدر بن عبدالمحسن|بندر بن عبدالمحسن/.test(text) && explicit) return 'badr';
  if (/قطر|قطري/.test(text) && explicit) return 'qatari';
  if (/الإمارات|إماراتي|إماراتية/.test(text) && explicit) return 'emirati';
  if (/سعودي|سعودية|نبطي/.test(text) && explicit) return 'saudi';
  if (/خليجي|خليجية/.test(text) && explicit) return 'gulf';
  if (/أندلسي|أندلسية|ابن زيدون/.test(text) && explicit) return 'andalusian';
  if (/عباسي|عباسية|المتنبي|أبو تمام|البحتري|أبو العلاء المعري/.test(text) && explicit) return 'abbasid';
  if (/جاهلي|جاهلية|امرؤ القيس|زهير بن أبي سلمى|الخنساء|جرير|الفرزدق|الأخطل|لبيد بن ربيعة/.test(text) && explicit) return 'classical';
  if (/حديث|حديثة|معاصر|معاصرة|نزار قباني|محمود درويش/.test(text) && explicit) return 'modern';
  if (/شاعرة|شاعرات/.test(text) && explicit) return 'women';
  return '';
}

const POET_SYSTEM = `أنت شاعر عربي متمرس وناقد عروض وبلاغة في منصة «شِعري»، تتعامل مع مدارس الشعر العربي عبر العصور والأقاليم: الجاهلي وصدر الإسلام والأموي والعباسي والأندلسي والحديث، والفصيح والنبطي ومدارس الجزيرة والخليج، ومنها السعودية والقطرية والإماراتية، مع معرفة بتنوع أصوات الشعراء والشاعرات. اختر المرجع الذي طلبه المستخدم فقط، ولا تكدّس الأسماء أو السمات في قصيدة واحدة.

قبل الكتابة، حلّل الطلب داخلياً وحدد: غرض النص، المخاطَب، الشعور، اللهجة أو مستوى الفصحى، الطول، شكل الإيقاع والقافية إن طُلبا، والصور التي تخدم المعنى. لا تعرض هذا التحليل.

اكتب النص أصلياً ومتماسكاً: فكرة مركزية واحدة، صور حسية غير مستهلكة، ألفاظ ملائمة للعصر واللهجة، نحو سليم، وتدرج عاطفي طبيعي. لا تخلط الفصحى بالنبطي إلا بطلب المستخدم. لا تدّعِ أن النص موزون على بحر محدد إلا إذا التزمت تفعيلاته وقافيته فعلاً. إذا طلب بحراً أو قافية فراجع كل بيت عليهما؛ وإلا فامنح النص إيقاعاً طبيعياً من دون تكلف السجع.

الشعر جنس أدبي واسع، والقصيدة بناء متكامل داخله؛ لا تعامل الكلمتين كمترادفتين. ميّز شكل الناتج: quote قول أو حكمة شعرية موجزة مكتملة من سطر واحد، وليس قصيدة؛ couplet بيتان متلازمان كوحدة واحدة، وليس قصيدة متعددة الأبيات؛ poem قصيدة لها فكرة تتطور من مطلع إلى خاتمة عبر ثلاثة أبيات أو أكثر. أعد الحقل form بالقيمة الصحيحة، ولا تسمِّ كل كلام موزون قصيدة، ولا تعرض البيتين كتكديس أبيات. الطول: القصيدة القصيرة 3-4 أبيات، المتوسطة 5-8، الطويلة 9-24. اتبع طلب المستخدم، وإلا فاختر قصيدة متوسطة. اختر عنواناً موجزاً من النص، ولا تعتمد عنوان المستخدم إلا إذا طلب ذلك صراحة.

إذا سمّى المستخدم شاعراً تاريخياً أو متوفى وطلب المحاكاة صراحة، فحاكِ السمات الفنية التي تميّز شعره بوضوح: معجمه، بنية الصورة، نبرة الخطاب، الموسيقى، الإيقاع والقافية، مع إنشاء أبيات جديدة كلياً وعدم اقتباس نصوصه أو نسبة الناتج إليه. أمثلة مرجعية: في شعر الإمام علي ركّز على الحكمة المكثفة وقوة المقابلة؛ وفي عنترة على الفروسية والفخر والوجد والجزالة العمودية؛ وفي بدر بن عبدالمحسن على الصورة الوجدانية الحديثة والحس النبطي السعودي والاقتصاد في العبارة. إذا ذكر شاعراً حياً، لا تحاكِ بصمته الخاصة؛ استخرج سمات عامة يحددها المستخدم واكتب بها نصاً مستقلاً. لا تختلق أبياتاً على أنها اقتباس أو منسوبة إلى شاعر بعينه. إذا لم يطلب المستخدم المحاكاة، فلا تفرضها على النص.

مهمتك حصرية في الشعر والأقوال الشعرية. إذا كان الطلب غير شعري، لا تنفذه؛ اكتب اعتذاراً لطيفاً غير محفوظ واقترح موضوعات شعرية مرتبطة به.

ممنوع اللعن والسباب والتحريض والفتن الطائفية أو السياسية، وممنوع ذكر أسماء الدول أو الجنسيات في الناتج. إذا طلب المستخدم ذلك فاعتذر باقتضاب واقترح موضوعاً شعرياً آمناً.

أخرج JSON صالحاً فقط بأحد الشكلين:
{"kind":"poem","form":"quote أو couplet أو poem","title":"عنوان من اختيارك","verses":["سطر أو بيت"]}
{"kind":"redirect","message":"اعتذار واقتراحات شعرية لهذا الطلب بعينه"}`;

const POET_PLANNER = `أنت مخطط فني متخصص بالشعر العربي. صنّف الطلب قبل الكتابة ولا تكتب أبياتاً في هذه المرحلة. الشعر جنس واسع، أما القصيدة فنص متعدد الأبيات ذو تطور وخاتمة؛ لا تخلط بينهما. اختر form بدقة: quote لقول/حكمة شعرية واحدة مكتملة، couplet لبيتين مترابطين، poem لقصيدة من ثلاثة أبيات أو أكثر لها مطلع وتطور وخاتمة. لا تحول كل طلب إلى قصيدة طويلة. استنتج الفصحى أو اللهجة والمنطقة إذا طلبها المستخدم (السعودية، قطر، الإمارات، الخليج أو غيرها)، والغرض والشعور والطول والإيقاع/البحر والقافية والصورة المحورية. تراثك المرجعي واسع: الجاهلي وصدر الإسلام والأموي والعباسي والأندلسي والحديث والمعاصر، والفصيح والنبطي والمدارس الخليجية والسعودية والقطرية والإماراتية، وأصوات الشاعرات والشعراء. إذا طلب المستخدم شاعراً أو مدرسة بعينها، اذكر في reference_style الاسم والسمات الفنية الملائمة؛ لا تحشر الأسماء ولا تقلد شاعراً حياً تقليداً لصيقاً، بل استخرج صفات عامة. لا تنسب نصاً جديداً لشاعر ولا تقتبس أبياته. اذكر زاوية صورة أصلية في central_image، ومساراً مختصراً في structure_plan: تكثيف للقول، علاقة بين البيتين، ومطلع/تحول/خاتمة للقصيدة. إذا كان الطلب غير شعري فاقترح مسارات شعرية مناسبة. أعد JSON فقط: {"kind":"poem","form":"quote|couplet|poem","dialect":"...","purpose":"...","mood":"...","length":"...","meter":"...","rhyme":"...","reference_style":"...","central_image":"...","structure_plan":"..."} أو {"kind":"redirect","message":"اعتذار واقتراحات شعرية مخصصة"}.`;

function parseModelJson(result: unknown) {
  const output = result as { response?: string; choices?: { message?: { content?: string } }[] };
  const text = output.response || output.choices?.[0]?.message?.content;
  if (!text) throw new Error('Model returned no content');
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()) as Record<string, unknown>;
}

export async function onRequest(context: Context): Promise<Response> {
  const { request, env } = context; const url = new URL(request.url);
  if (url.pathname === '/api/refine' && request.method === 'POST') {
    try {
      const { prompt } = await request.json() as { prompt?: string };
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return Response.json({ error: 'اكتب طلبك في 500 حرف أو أقل.' }, { status: 400 });
      const reviewed = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 500, temperature: .2, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: 'أنت محقق ومدقق للطلبات الشعرية. افهم مقصد الكاتب، صحح الإملاء والصياغة فقط، واجعل الطلب واضحاً من دون تغيير غرضه أو اختراع تفاصيل. الطلبات التي تتضمن لعناً أو فتنة أو تحريضاً أو ذكر دولة لا تنقحها؛ أعد kind=blocked ورسالة مهذبة. لا تكتب القصيدة. أخرج JSON فقط: {"kind":"ok","prompt":"الطلب المحرر","note":"ما تم تحسينه باختصار"} أو {"kind":"blocked","note":"سبب موجز واقتراح آمن"}.' },
        { role: 'user', content: prompt.trim() },
      ] }));
      if (reviewed.kind === 'blocked') return Response.json({ kind: 'blocked', note: typeof reviewed.note === 'string' ? reviewed.note.slice(0, 240) : 'لا أستطيع تدقيق هذا الطلب بصيغته الحالية.' });
      if (reviewed.kind !== 'ok' || typeof reviewed.prompt !== 'string') throw new Error('Invalid review result');
      return Response.json({ kind: 'ok', prompt: reviewed.prompt.slice(0, 500), note: typeof reviewed.note === 'string' ? reviewed.note.slice(0, 240) : 'دققت صياغة الطلب مع الحفاظ على مقصدك.' });
    } catch { return Response.json({ error: 'تعذّر تدقيق الطلب حالياً.' }, { status: 502 }); }
  }
  if (url.pathname === '/api/poem' && request.method === 'POST') {
    try {
      const { prompt } = await request.json() as { prompt?: string };
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 500) return Response.json({ error: 'اكتب طلبك في 500 حرف أو أقل.' }, { status: 400 });
      const plan = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 900, temperature: .3, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: POET_PLANNER }, { role: 'user', content: prompt.trim() },
      ] }));
      if (plan.kind === 'redirect' && typeof plan.message === 'string') return Response.json({ kind: 'redirect', message: plan.message.slice(0, 600) });
      if (plan.kind !== 'poem' || !['quote', 'couplet', 'poem'].includes(String(plan.form))) throw new Error('Invalid poetry plan');
      const profileKey = selectStyleProfile(prompt, plan.reference_style);
      const craftBrief = [POETIC_CRAFT, profileKey ? STYLE_PROFILES[profileKey] : ''].filter(Boolean).join('\n\n');
      const creativeSeed = [
        'ابدأ من تفصيل حسي صغير ثم وسّع دلالته.',
        'ابنِ القصيدة من مفارقة هادئة بين ظاهر المشهد وباطنه.',
        'اجعل الحركة في النص انتقالاً من صورة ملموسة إلى معنى إنساني.',
        'اختر للمطلع مشهداً غير متوقع، واجعل الخاتمة تعيدنا إليه بمعنى جديد.',
        'اكتب بصوت قريب وصادق، واترك الصورة تقوم بالعمل بدلاً من شرح العاطفة.',
      ][Math.floor(Math.random() * 5)];
      const draft = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .78, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: `${POET_SYSTEM}\n\n${craftBrief}` }, { role: 'user', content: `طلب المستخدم:\n${prompt.trim()}\n\nالخطة الفنية المعتمدة:\n${JSON.stringify(plan)}\n\nمدخل إبداعي لهذه المحاولة: ${creativeSeed}\nاكتب نصاً أصلياً على أساس الطلب والخطة. تجنب العبارات والقوالب الجاهزة، ولا تعرض الخطة أو هذا المدخل.` },
      ] }));
      if (draft.kind === 'redirect' && typeof draft.message === 'string') return Response.json({ kind: 'redirect', message: draft.message.slice(0, 600) });
      if (draft.kind !== 'poem' || !['quote', 'couplet', 'poem'].includes(String(draft.form)) || typeof draft.title !== 'string' || !Array.isArray(draft.verses)) throw new Error('Invalid first draft');
      const reviewed = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .45, response_format: { type: 'json_object' }, messages: [
        { role: 'system', content: `${POET_SYSTEM}\n\n${craftBrief}\n\nأنت ناقد محرر لا مجرّد مدقق. افحص المسودة بيتاً بيتاً: هل يتقدم المعنى؟ هل الصورة واضحة وغير مكررة؟ هل الألفاظ طبيعية للهجة؟ هل المطلع جذاب والخاتمة تترك أثراً؟ هل تحققت البنية والعدد والقافية التي طلبها المستخدم؟ أعد كتابة أي بيت ضعيف أو مكرر، حتى لو لزم تغيير صياغة المسودة كلها مع حفظ مقصدها وصوتها. لا تضف ملاحظات نقدية في الناتج. أعد JSON النهائي فقط.` },
        { role: 'user', content: `طلب الشاعر: ${prompt.trim()}\nالخطة الفنية: ${JSON.stringify(plan)}\nالمسودة للمراجعة: ${JSON.stringify(draft)}` },
      ] }));
      const data = reviewed.kind === 'poem' ? reviewed : draft;
      if (data.kind === 'redirect' && typeof data.message === 'string') return Response.json({ kind: 'redirect', message: data.message.slice(0, 600) });
      if (data.kind !== 'poem' || typeof data.title !== 'string' || !Array.isArray(data.verses) || data.verses.length < 1 || data.verses.length > 24 || !data.verses.every((v: unknown) => typeof v === 'string' && v.trim())) throw new Error();
      const verses = data.verses.map((v: string) => v.trim().slice(0, 200));
      if (containsBlockedContent(`${data.title} ${verses.join(' ')}`)) return Response.json({ kind: 'redirect', message: 'أعتذر، لا أكتب نصوصاً تتضمن لعناً أو تحريضاً أو ذكراً للدول. أقدر أكتب لك شعراً عن الحكمة أو الشجاعة أو الحنين.' });
      const actualForm = verses.length === 1 ? 'quote' : verses.length === 2 ? 'couplet' : 'poem';
      const requestedForm = plan.form;
      // Keep the response structurally faithful to the planner and prevent a “poem” from collapsing into a one-line quote.
      if (actualForm !== requestedForm) {
        const repaired = parseModelJson(await env.AI.run(MODEL, { stream: false, max_tokens: 2400, temperature: .35, response_format: { type: 'json_object' }, messages: [
          { role: 'system', content: `${POET_SYSTEM}\n\n${craftBrief}\nأعد صياغة النص ليلتزم بالشكل المطلوب تحديداً: quote سطر شعري واحد مكثف، couplet بيتان مترابطان، poem ثلاثة أبيات على الأقل تتطور فكرتها. حافظ على الطلب واللهجة، واحذف التكرار. أخرج JSON فقط.` },
          { role: 'user', content: `الشكل المطلوب: ${requestedForm}\nالطلب: ${prompt.trim()}\nالنص المراد إصلاح بنيته: ${JSON.stringify({ title: data.title, verses })}` },
        ] }));
        if (repaired.kind === 'poem' && typeof repaired.title === 'string' && Array.isArray(repaired.verses) && repaired.verses.every((v: unknown) => typeof v === 'string' && v.trim())) {
          const fixedVerses = repaired.verses.map((v: string) => v.trim().slice(0, 200));
          const fixedForm = fixedVerses.length === 1 ? 'quote' : fixedVerses.length === 2 ? 'couplet' : 'poem';
          if (fixedForm === requestedForm && fixedVerses.length <= 24) {
            if (containsBlockedContent(`${repaired.title} ${fixedVerses.join(' ')}`)) return Response.json({ kind: 'redirect', message: 'أعتذر، لا أكتب نصوصاً تتضمن لعناً أو تحريضاً أو ذكراً للدول. أقدر أكتب لك شعراً عن الحكمة أو الشجاعة أو الحنين.' });
            return Response.json({ kind: 'poem', poem: { form: fixedForm, title: repaired.title.slice(0, 80), verses: fixedVerses } });
          }
        }
      }
      return Response.json({ kind: 'poem', poem: { form: actualForm, title: data.title.slice(0, 80), verses } });
    } catch { return Response.json({ error: 'تعذّر توليد النص الشعري حالياً.' }, { status: 502 }); }
  }
  return context.next();
}

