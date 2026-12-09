# الوسيط (Cloudflare Worker) — خطوات بسيطة

الوسيط ده بيخلي مفاتيح المزودين تفضل على السيرفر، مش في الصفحة العامة.

1. افتح https://dash.cloudflare.com واضغط Sign up لو معندكش حساب (مجاني، مش محتاج كارت).
2. من القايمة الشمال: **Workers & Pages** ← **Create** ← **Worker** ← سمّيه `maqarr-proxy` ← **Deploy**.
3. اضغط **Edit code**، امسح اللي موجود، والصق كود `worker/worker.js` كله، وبعدين **Deploy**.
4. ارجع لصفحة الـWorker ← **Settings** ← **Variables and Secrets** ← **Add**:
   - Name: `GEMINI_API_KEY`
   - Value: المفتاح بتاعك من https://aistudio.google.com/apikey
   - النوع: **Secret** ← Save (ممكن يحتاج Redeploy صغير).
5. خد لينك الـWorker من فوق الصفحة (شكله: `https://maqarr-proxy.<اسمك>.workers.dev`).
6. افتح https://marey1994.github.io/maqarr/ ← دوس على مكتب **Gemini** ← في خانة **«عنوان الوسيط»** الصق اللينك ← **احفظ العنوان**.
7. ابعت رسالة في الشات. لو ظهرت «متوصل (وسيط)» والمكتب رد، خلاص.
8. عايز تضيف Claude أو ChatGPT أو Grok بعدين؟ نفس الخطوة ٤ بمفتاح `ANTHROPIC_API_KEY` أو `OPENAI_API_KEY` أو `XAI_API_KEY`، وخلاص — مفيش تعديل في الكود.

**ملاحظات:**
- مفيش أي مفتاح في الكود ولا في الريبو. المفاتيح بتتخزن Secrets في Cloudflare.
- الوسيط مسموح له أي موقع (CORS مفتوح) لأن اللينك بتاعه مش سر؛ السر هو المفتاح اللي جواه.
- عايز تتأكد إنه شغال؟ افتح لينك الـWorker في المتصفح — بيرجّع `{"ok":true,...}` وبقولك أنهي مزودين متظبطين.
- عايز تقفل الاستخدام على موقعك بس؟ في `worker.js` غيّر `Access-Control-Allow-Origin: '*'` للينك بتاعك.
