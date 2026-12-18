# شِعري

واجهة عربية لكتابة القصائد باستخدام Vite وReact وCloudflare Workers AI.

## التشغيل المحلي

1. ثبّت Node.js 20. أو أحدث، ثم شغّل `npm install`.
2. شغّل `npm run dev` لمعاينة الواجهة. لا يوجد صوت أو تسجيل صوتي.

## النشر على Cloudflare

1. أنشئ مساحة KV: `npx wrangler kv namespace create POEMS`.
2. ضع قيمة `id` التي يعرضها الأمر في `wrangler.jsonc` مع إبقاء binding باسم `POEMS` (المعرّف الحالي مضبوط مسبقاً في الملف).
3. Workers AI مربوط باسم `AI` في إعداد Wrangler. يتصل النموذج بخدمات Cloudflare عند التشغيل المحلي أو المنشور وقد تترتب عليه رسوم استخدام وفق حسابك.
4. المشروع يستخدم Cloudflare Pages Functions. في إعدادات البناء استخدم Build command `npm run build` ومجلد الإخراج `dist`. أضف ربط Workers AI باسم `AI` ومساحة KV باسم `POEMS` في إعدادات Pages. للنشر اليدوي شغّل `npm run deploy`.

يخزّن KV روابط القصائد بصلاحية 1800 ثانية (30 دقيقة). النموذج المستخدم هو `@cf/openai/gpt-oss-20b`. تُضاف وصلات الكشيدة بصرياً للحروف المحددة فقط: ف، ب، ت، ق، ض، ص، س، ش، ن.
