# شِعري

واجهة عربية لكتابة القصائد باستخدام Next.js وCloudflare Workers AI.

## التشغيل المحلي

1. ثبّت Node.js 20. أو أحدث، ثم شغّل `npm install`.
2. شغّل `npm run dev`. ربط Workers AI مضبوط في `wrangler.jsonc` ويستدعي نموذج `@cf/openai/gpt-oss-20b` على بنية Cloudflare.

## النشر على Cloudflare

1. أنشئ مساحة KV: `npx wrangler kv namespace create POEMS`.
2. ضع قيمة `id` التي يعرضها الأمر في `wrangler.jsonc` مع إبقاء binding باسم `POEMS` (المعرّف الحالي مضبوط مسبقاً في الملف).
3. Workers AI مربوط باسم `AI` في إعداد Wrangler. يتصل النموذج بخدمات Cloudflare عند التشغيل المحلي أو المنشور وقد تترتب عليه رسوم استخدام وفق حسابك.
4. في إعدادات بناء Cloudflare، اجعل Build command هو `npm run cf-build`، واترك Deploy command على `npx wrangler deploy`. لا تستخدم `npm run build` لبناء Cloudflare؛ هذا الأمر مخصص لبناء Next.js العادي. محلياً يمكنك تشغيل `npm run deploy`.

يخزّن KV روابط القصائد بصلاحية 1800 ثانية (30 دقيقة). النموذج المستخدم هو `@cf/openai/gpt-oss-20b`. تُضاف وصلات الكشيدة بصرياً للحروف المحددة فقط: ف، ب، ت، ق، ض، ص، س، ش، ن.
