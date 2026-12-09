/**
 * وسيط المقر — Cloudflare Worker
 * ------------------------------------------------------------------
 * بيخلي مفاتيح المزودين تفضل على السيرفر (Variables في Cloudflare)
 * بدل ما تتحط في صفحة عامة على GitHub Pages.
 *
 * طريقة الاستخدام:
 *   1) Cloudflare → Workers & Pages → Create → Worker → الصق الكود ده.
 *   2) Settings → Variables and Secrets → أضف GEMINI_API_KEY (Secret).
 *   3) Deploy، وخد لينك الـWorker وحطه في «عنوان الوسيط» جوه شات المكتب.
 *
 * العقد (Contract):
 *   POST /   { "provider": "gemini", "model": "", "messages": [{"role":"user","content":"..."}] }
 *        →   { "ok": true,  "text": "..." }
 *        →   { "ok": false, "error": "..." }
 *   GET  /   →   { "ok": true, "providers": { "gemini": true, ... } }
 *
 * مفيش أي مفتاح مكتوب في الكود، ومفيش مكتبات خارجية — fetch بس.
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
const ANTHROPIC_MODEL = 'claude-3-5-sonnet-latest';
const OPENAI_MODEL = 'gpt-4o-mini';
const XAI_MODEL = 'grok-2-latest';

const PROVIDER_ENV = {
  gemini: 'GEMINI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  xai: 'XAI_API_KEY',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS },
  });
}

function fail(error, status = 200) {
  return json({ ok: false, error }, status);
}

/** رسالة خطأ مفهومة من رد المزود */
async function providerError(res, provider) {
  let detail = '';
  try {
    const j = await res.json();
    detail = j?.error?.message || j?.error?.status || j?.error?.type || '';
  } catch (e) {
    detail = '';
  }
  if (res.status === 429) return `${provider}: تعديت حد الاستخدام (429)${detail ? ' — ' + detail : ''}`;
  if (res.status === 401 || res.status === 403) return `${provider}: المفتاح مرفوض (${res.status})${detail ? ' — ' + detail : ''}`;
  if (res.status === 404) return `${provider}: الموديل مش موجود (404)${detail ? ' — ' + detail : ''}`;
  return `${provider}: خطأ ${res.status}${detail ? ' — ' + detail : ''}`;
}

/* ------------------------------ Gemini ------------------------------ */
async function callGemini(env, model, messages) {
  const key = env.GEMINI_API_KEY;
  if (!key) return { ok: false, error: 'الوسيط مفيهوش GEMINI_API_KEY. ضيفه في Variables وجرّب تاني.' };

  const contents = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'model' || m.role === 'assistant'))
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : m.role, parts: [{ text: String(m.content || '') }] }));
  if (!contents.length) return { ok: false, error: 'مفيش رسائل في الطلب.' };

  const candidates = model ? [model] : GEMINI_MODELS;
  let lastError = '';
  for (const m of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: { temperature: 0.8, maxOutputTokens: 900 },
        }),
      });
    } catch (e) {
      return { ok: false, error: 'مش قادر أوصل لجوجل من الوسيط: ' + (e.message || 'خطأ شبكة') };
    }
    if (!res.ok) {
      lastError = await providerError(res, 'Gemini');
      // لو الموديل مش موجود، جرّب اللي بعده
      if (res.status === 404) continue;
      return { ok: false, error: lastError };
    }
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) {
      const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || '';
      return { ok: false, error: 'Gemini رجّع رد فاضي' + (reason ? ' (' + reason + ')' : '') };
    }
    return { ok: true, text };
  }
  return { ok: false, error: lastError || 'Gemini: مفيش موديل متاح' };
}

/* ---------------------------- Anthropic ---------------------------- */
async function callAnthropic(env, model, messages) {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, error: 'الوسيط مفيهوش ANTHROPIC_API_KEY. ضيفه في Variables وجرّب تاني.' };
  const msgs = messages.map((m) => ({
    role: m.role === 'model' || m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content || ''),
  }));
  let res;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({ model: model || ANTHROPIC_MODEL, max_tokens: 900, messages: msgs }),
    });
  } catch (e) {
    return { ok: false, error: 'مش قادر أوصل لـ Anthropic: ' + (e.message || 'خطأ شبكة') };
  }
  if (!res.ok) return { ok: false, error: await providerError(res, 'Anthropic') };
  const data = await res.json();
  const text = (data?.content || []).map((p) => p.text || '').join('').trim();
  if (!text) return { ok: false, error: 'Anthropic رجّع رد فاضي' };
  return { ok: true, text };
}

/* ------------------- OpenAI / xAI (متوافقين مع بعض) ------------------- */
async function callOpenAICompatible(env, provider, model, messages) {
  const key = provider === 'xai' ? env.XAI_API_KEY : env.OPENAI_API_KEY;
  const envName = PROVIDER_ENV[provider];
  if (!key) return { ok: false, error: `الوسيط مفيهوش ${envName}. ضيفه في Variables وجرّب تاني.` };
  const base = provider === 'xai' ? 'https://api.x.ai/v1' : 'https://api.openai.com/v1';
  const msgs = messages.map((m) => ({
    role: m.role === 'model' || m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content || ''),
  }));
  let res;
  try {
    res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: model || (provider === 'xai' ? XAI_MODEL : OPENAI_MODEL),
        messages: msgs,
        max_tokens: 900,
        temperature: 0.8,
      }),
    });
  } catch (e) {
    return { ok: false, error: `مش قادر أوصل لـ ${provider}: ` + (e.message || 'خطأ شبكة') };
  }
  if (!res.ok) return { ok: false, error: await providerError(res, provider) };
  const data = await res.json();
  const text = (data?.choices?.[0]?.message?.content || '').trim();
  if (!text) return { ok: false, error: provider + ' رجّع رد فاضي' };
  return { ok: true, text };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    const url = new URL(request.url);

    // فحص سريع من المتصفح: الوسيط شغال؟ وأنهي مزودين متظبطين؟ (من غير أي مفاتيح)
    if (request.method === 'GET') {
      const providers = {};
      Object.keys(PROVIDER_ENV).forEach((p) => {
        providers[p] = !!env[PROVIDER_ENV[p]];
      });
      return json({ ok: true, worker: 'maqarr-proxy', providers });
    }

    if (request.method !== 'POST') return fail('الوسيط بيقبل POST بس (و GET للفحص).', 405);

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return fail('الطلب مش JSON صالح.', 400);
    }

    const provider = String(body?.provider || '').toLowerCase().trim();
    const model = String(body?.model || '').trim();
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    if (!messages.length) return fail('مفيش رسائل في الطلب (messages).', 400);

    if (provider === 'gemini') return json(await callGemini(env, model, messages));
    if (provider === 'anthropic') return json(await callAnthropic(env, model, messages));
    if (provider === 'openai' || provider === 'xai') return json(await callOpenAICompatible(env, provider, model, messages));

    return fail(
      `المزود «${provider || 'فاضي'}» مش مدعوم في الوسيط. المدعوم: gemini, anthropic, openai, xai.`
    );
  },
};
