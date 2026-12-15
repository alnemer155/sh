# شِعري

واجهة عربية لكتابة القصائد باستخدام Next.js، وتتصل بنموذج Ollama المحلي على الكمبيوتر.

## التشغيل المحلي

1. ثبّت Ollama وحمّل نموذجاً مناسباً للعربية، مثلاً `ollama pull qwen2.5:7b`، ثم شغّله.
2. ثبّت Node.js 20. أو أحدث، ثم شغّل `npm install`.
3. انسخ `.env.example` إلى `.env.local`. عدّل `OLLAMA_MODEL` إن اخترت نموذجاً آخر.
4. شغّل `npm run dev` على نفس الكمبيوتر؛ التطبيق يتصل بـ Ollama على `127.0.0.1:11434`.

## النشر على Cloudflare

1. أنشئ مساحة KV: `npx wrangler kv namespace create POEMS`.
2. ضع قيمة `id` التي يعرضها الأمر في `wrangler.jsonc` مع إبقاء binding باسم `POEMS` (المعرّف الحالي مضبوط مسبقاً في الملف).
3. شغّل Ollama في جهاز يمكن لوظائف Cloudflare الوصول إليه، واضبط `OLLAMA_URL` و`OLLAMA_MODEL` في بيئة Worker.
4. في إعدادات بناء Cloudflare، اجعل Build command هو `npm run cf-build`، واترك Deploy command على `npx wrangler deploy`. لا تستخدم `npm run build` لبناء Cloudflare؛ هذا الأمر مخصص لبناء Next.js العادي. محلياً يمكنك تشغيل `npm run deploy`.

يخزّن KV روابط القصائد بصلاحية 1800 ثانية (30 دقيقة). النموذج يعمل محلياً عند التشغيل على الكمبيوتر؛ رابط `127.0.0.1` لن يعمل بعد النشر على Cloudflare، إذ يلزم توفير عنوان Ollama يمكن للخادم الوصول إليه. تُضاف وصلات الكشيدة بصرياً للحروف المحددة فقط: ف، ب، ت، ق، ض، ص، س، ش، ن.
