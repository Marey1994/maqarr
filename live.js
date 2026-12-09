/* المكتب لايف — مكاتب المساعدين: الحالة، المفاتيح، والشات */

const KEYS_STORE = 'maqarr.keys.v1';
const CHATS_STORE = 'maqarr.chats.v1';
const PROXY_STORE = 'maqarr.proxy.v1';

export const PROVIDERS = {
  gemini: {
    label: 'Google Gemini',
    free: true,
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'مفتاح مجاني من Google AI Studio (يبدأ بـ AIza)',
    browser: true,
  },
  openai: { label: 'OpenAI', browser: false },
  anthropic: { label: 'Anthropic', browser: false },
  xai: { label: 'xAI', browser: false },
  meta: { label: 'Meta', browser: false },
  owner: { label: 'صاحب المكتب', browser: true, local: true },
  local: { label: 'إنستكت', browser: true, local: true },
};

export const DEFAULT_DESKS = [
  { id: 'desk-marey', name: 'مرعي', provider: 'owner', color: '#d4af37', x: 0, z: 4.9, rot: 0, center: true, big: true },
  { id: 'desk-layla', name: 'ليلى', provider: 'local', color: '#e8c56a', x: -3.6, z: 3.1, rot: 0.18 },
  { id: 'desk-gemini', name: 'Gemini', provider: 'gemini', color: '#4285f4', x: -6.2, z: -0.6, rot: 0.14 },
  { id: 'desk-meta', name: 'Meta', provider: 'meta', color: '#0a7cff', x: 6.2, z: -0.6, rot: -0.14 },
  { id: 'desk-chatgpt', name: 'ChatGPT', provider: 'openai', color: '#10a37f', x: -6.4, z: -4.6, rot: 0.26 },
  { id: 'desk-claude', name: 'Claude', provider: 'anthropic', color: '#d97757', x: 0, z: -5.2, rot: 0 },
  { id: 'desk-grok', name: 'Grok', provider: 'xai', color: '#8b93a7', x: 6.4, z: -4.6, rot: -0.26 },
];

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* المتصفح رافض الحفظ */
  }
}

export const LIVE = {
  desks: [],
  keys: {},
  chats: {},
  proxy: '',
  proxyOk: null,
  busy: {},
  errors: {},
  onChange: null,
  summary: null,

  init(opts = {}) {
    this.onChange = opts.onChange || null;
    this.summary = opts.summary || null;
    this.desks = DEFAULT_DESKS.map((d) => ({ ...d }));
    this.keys = readJSON(KEYS_STORE, {});
    this.chats = readJSON(CHATS_STORE, {});
    this.proxy = readJSON(PROXY_STORE, '') || '';
    return this;
  },

  desk(id) {
    return this.desks.find((d) => d.id === id);
  },

  keyState(provider) {
    return this.keys[provider] || null;
  },

  proxyUrl() {
    return String(this.proxy || '').trim();
  },

  setProxy(url, ok = null) {
    this.proxy = String(url || '').trim();
    this.proxyOk = this.proxy ? ok : null;
    writeJSON(PROXY_STORE, this.proxy);
    this.notify();
  },

  isConnected(desk) {
    if (!desk) return false;
    if (desk.provider === 'owner' || PROVIDERS[desk.provider]?.local) return true;
    if (this.proxyUrl()) return true;
    const k = this.keys[desk.provider];
    return !!(k && k.ok && k.key);
  },

  status(desk) {
    if (!desk) return { key: 'idle', text: 'مناح', color: '#9aa7b4' };
    if (this.busy[desk.id]) return { key: 'typing', text: 'بيرد…', color: '#4aa3ff' };
    if (this.errors[desk.id]) return { key: 'error', text: 'خطأ في المفتاح', color: '#ef5f6b' };
    if (desk.provider === 'owner') return { key: 'owner', text: 'صاحب المكتب', color: '#d4af37' };
    if (PROVIDERS[desk.provider]?.local) return { key: 'local', text: 'معاك', color: '#d4af37' };
    if (this.proxyUrl()) {
      if (this.proxyOk === false) return { key: 'error', text: 'وسيط مش شغال', color: '#ef5f6b' };
      return { key: 'proxied', text: 'متوصل (وسيط)', color: '#3fbf7f' };
    }
    if (this.isConnected(desk)) return { key: 'connected', text: 'متوصل', color: '#3fbf7f' };
    if (!PROVIDERS[desk.provider]?.browser) return { key: 'unsupported', text: 'مش متوصل', color: '#ef5f6b' };
    return { key: 'idle', text: 'مناح', color: '#f2b544' };
  },

  connectedCount() {
    return this.desks.filter((d) => this.isConnected(d) && !PROVIDERS[d.provider]?.local).length;
  },

  saveKeys() {
    writeJSON(KEYS_STORE, this.keys);
  },
  saveChats() {
    writeJSON(CHATS_STORE, this.chats);
  },

  messages(deskId) {
    if (!this.chats[deskId]) this.chats[deskId] = [];
    return this.chats[deskId];
  },

  pushMessage(deskId, msg) {
    const list = this.messages(deskId);
    list.push({ at: Date.now(), ...msg });
    if (list.length > 60) list.splice(0, list.length - 60);
    this.saveChats();
  },

  clearChat(deskId) {
    this.chats[deskId] = [];
    this.saveChats();
  },

  setKey(provider, key) {
    const k = this.keys[provider] || {};
    this.keys[provider] = { ...k, key, ok: false, model: k.model || '' };
    this.saveKeys();
  },

  dropKey(provider) {
    delete this.keys[provider];
    this.saveKeys();
    Object.keys(this.errors).forEach((k) => delete this.errors[k]);
    this.notify();
  },

  notify() {
    if (typeof this.onChange === 'function') this.onChange();
  },

  /* --- Google Gemini --- */
  async geminiValidate(key) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key);
    let res;
    try {
      res = await fetch(url, { method: 'GET' });
    } catch (e) {
      return { ok: false, error: 'الشبكة مش موصّلة أو جوجل رفضت الاتصال من المتصفح (' + (e.message || 'خطأ شبكة') + ')' };
    }
    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = j?.error?.status || j?.error?.message || '';
      } catch (e) {
        detail = 'HTTP ' + res.status;
      }
      return { ok: false, error: 'المفتاح مرفوض (' + (detail || 'HTTP ' + res.status) + ')' };
    }
    const data = await res.json();
    const models = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => String(m.name || '').replace('models/', ''))
      .filter(Boolean);
    if (!models.length) return { ok: false, error: 'المفتاح صالح لكن مفيش موديل متاح للكتابة على الحساب ده' };
    const pick = models.find((m) => /flash/i.test(m) && !/vision|image|embed/i.test(m)) || models[0];
    return { ok: true, model: pick, models };
  },

  async geminiReply(key, model, systemText, history, userText) {
    const contents = [];
    history.forEach((m) => {
      if (m.role === 'user' || m.role === 'model') {
        contents.push({ role: m.role, parts: [{ text: m.text }] });
      }
    });
    contents.push({ role: 'user', parts: [{ text: userText }] });
    const body = {
      contents,
      generationConfig: { temperature: 0.8, maxOutputTokens: 800 },
      systemInstruction: { parts: [{ text: systemText }] },
    };
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) {
      let msg = 'HTTP ' + res.status;
      try {
        const j = await res.json();
        msg = j?.error?.status || j?.error?.message || msg;
      } catch (e) {}
      throw new Error(msg);
    }
    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (!text) {
      const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason;
      throw new Error(reason ? 'مفيش رد (' + reason + ')' : 'مفيش رد من الموديل');
    }
    return text;
  },

  async validateAndSave(provider, key) {
    this.setKey(provider, key);
    const r = await this.geminiValidate(key);
    if (r.ok) {
      this.keys[provider] = { key, ok: true, model: r.model, models: r.models, at: Date.now() };
      this.saveKeys();
      this.notify();
      return { ok: true, model: r.model };
    }
    this.keys[provider] = { key, ok: false, model: '', error: r.error };
    this.saveKeys();
    this.notify();
    return { ok: false, error: r.error };
  },

  async send(deskId, text) {
    const desk = this.desk(deskId);
    if (!desk) return;
    const provider = PROVIDERS[desk.provider];
    this.pushMessage(deskId, { role: 'user', text });
    if (provider.local) {
      this.pushMessage(deskId, { role: 'model', text: this.localReply(desk) });
      this.notify();
      return;
    }
    const proxy = this.proxyUrl();
    if (proxy) {
      this.busy[deskId] = true;
      delete this.errors[deskId];
      this.notify();
      try {
        const history = this.messages(deskId)
          .slice(-13, -1)
          .map((m) => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text }));
        const reply = await this.viaProxy(proxy, desk, [...history, { role: 'user', content: text }]);
        this.pushMessage(deskId, { role: 'model', text: reply });
      } catch (e) {
        this.pushMessage(deskId, { role: 'error', text: String(e.message || e) });
      } finally {
        delete this.busy[deskId];
        this.notify();
      }
      return;
    }
    const k = this.keys[desk.provider];
    if (!k || !k.ok) {
      this.pushMessage(deskId, { role: 'error', text: 'مكتب ' + desk.name + ' مش متوصل. حط مفتاح أو عنوان وسيط من فوق الأول.' });
      this.notify();
      return;
    }
    if (!provider.browser) {
      this.pushMessage(deskId, { role: 'error', text: 'المزوّد ده مش بيسمح بالاتصال من المتصفح، فالمفتاح لوحده مش كفاية — حط عنوان وسيط فوق.' });
      this.notify();
      return;
    }
    this.busy[deskId] = true;
    delete this.errors[deskId];
    this.notify();
    try {
      const history = this.messages(deskId).slice(-12, -1).map((m) => ({ role: m.role === 'model' ? 'model' : 'user', text: m.text }));
      const sys = 'أنت ' + desk.name + '، مساعد ذكي في مكتب مرعي (مقر العمل). رد بالعربي المصري، باختصار ووضوح، ومن غير مقدمات طويلة.';
      const reply = await this.geminiReply(k.key, k.model, sys, history, text);
      this.pushMessage(deskId, { role: 'model', text: reply });
    } catch (e) {
      const msg = String(e.message || e);
      this.pushMessage(deskId, { role: 'error', text: 'مش قادر أرد: ' + msg });
      if (/API_KEY|PERMISSION|UNAUTH|invalid/i.test(msg)) {
        this.errors[deskId] = msg;
        if (this.keys[desk.provider]) {
          this.keys[desk.provider].ok = false;
          this.keys[desk.provider].error = msg;
          this.saveKeys();
        }
      }
    } finally {
      delete this.busy[deskId];
      this.notify();
    }
  },

  async viaProxy(proxy, desk, messages) {
    let res;
    try {
      res = await fetch(proxy, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: desk.provider,
          model: (this.keys[desk.provider] && this.keys[desk.provider].model) || '',
          messages,
        }),
      });
    } catch (e) {
      throw new Error('مش قادر أوصل للوسيط — اتأكد من اللينك (' + (e.message || 'فشل الشبكة') + ')');
    }
    const raw = await res.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      data = null;
    }
    if (!data) throw new Error('الوسيط رجّع رد مش JSON (HTTP ' + res.status + ')');
    if (!data.ok) throw new Error('الوسيط رفض الطلب: ' + String(data.error || 'HTTP ' + res.status));
    if (!data.text) throw new Error('الوسيط رجّع ok من غير نص');
    return String(data.text);
  },

  async checkProxy(proxy) {
    try {
      const res = await fetch(proxy, { method: 'GET' });
      const data = await res.json();
      if (!data || data.ok !== true) return { ok: false, error: 'الوسيط رد بشكل غريب (HTTP ' + res.status + ')' };
      return { ok: true, providers: data.providers || {} };
    } catch (e) {
      return { ok: false, error: 'مش قادر أوصل للوسيط: ' + (e.message || 'فشل الشبكة') };
    }
  },

  localReply(desk) {
    const s = this.summary ? this.summary() : null;
    if (desk && desk.provider === 'owner') return 'ده مكتبك يا مرعي — منه بتدير كل حاجة: لوحة اليوم، المهام، والفريق.';
    if (!s) return 'أنا ليلى — نسخة المكتب. الشات الحقيقي معايا على واتساب.';
    return 'أنا ليلى — نسخة المكتب، مفيش شات AI هنا. اللي أقدر أقوله دلوقتي من بياناتك: ' + s;
  },
};

/* ---------------- واجهة الشات ---------------- */
const fmtNum = (n) => Number(n).toLocaleString('ar-EG');

export function openDeskChat(deskId) {
  const desk = LIVE.desk(deskId);
  const root = document.getElementById('chatRoot');
  if (!desk || !root) return;
  const provider = PROVIDERS[desk.provider];
  const st = LIVE.status(desk);
  const key = LIVE.keyState(desk.provider);
  const proxyNow = LIVE.proxyUrl();

  root.innerHTML = `
    <div class="drawer-backdrop" data-drawer-close></div>
    <aside class="drawer" role="dialog" data-desk="${deskId}" aria-label="شات ${desk.name}">
      <header class="drawer-head">
        <div class="desk-badge" style="background:${desk.color}">${desk.name.slice(0, 1)}</div>
        <div class="drawer-title">
          <h3>${desk.name}</h3>
          <div class="drawer-status"><span class="dot" style="background:${st.color}"></span><span id="drawerStatus">${st.text}</span> · ${provider.label}</div>
        </div>
        <button class="icon-btn" data-drawer-close type="button" aria-label="إغلاق">✕</button>
      </header>

      ${provider.local || desk.provider === 'owner'
        ? `<div class="drawer-note">أنا ليلى، مساعدتك. التطبيق ده نسخة مكتب للعرض — الشات الحقيقي معايا على واتساب. المكاتب التانية هنا مساعدين بمفاتيح أو بوسيط.</div>`
        : `<div class="key-box" id="proxyBox">
            <div class="key-title">عنوان الوسيط (اختياري)</div>
            <p class="key-hint">لو حطيت لينك الـWorker، الشات هيبعتله والمفتاح يفضل على السيرفر (مش في الصفحة). سيبها فاضية لو عايز المفتاح هنا مباشرة.</p>
            <div class="key-row">
              <input id="proxyInput" dir="ltr" placeholder="https://maqarr-proxy.example.workers.dev" value="${escapeHtml(proxyNow)}" autocomplete="off" spellcheck="false" />
              <button class="btn primary" id="proxySave" type="button">احفظ العنوان</button>
            </div>
            <div class="key-msg" id="proxyMsg">${proxyNow ? 'الوسيط متظبط — الرسائل بتروح له.' : 'مفيش وسيط: الشات بيكلم المزود مباشرة.'}</div>
          </div>
          ${provider.browser
            ? `<div class="key-box" id="keyBox">
                <div class="key-title">مفتاح ${provider.label} (بديل الوسيط)</div>
                <p class="key-hint">${provider.keyHint || ''} · بيتخزن في متصفحك بس (localStorage) ومش بيتبعت لأي مكان غير ${provider.label}، ومش موجود في الكود ولا في الريبو.</p>
                <div class="key-row">
                  <input id="keyInput" type="password" dir="ltr" placeholder="AIza..." autocomplete="off" spellcheck="false" />
                  <button class="btn primary" id="keySave" type="button">تحقّق واحفظ</button>
                </div>
                <div class="key-msg" id="keyMsg">${key && key.ok ? 'متوصل بموديل ' + key.model : key && key.error ? key.error : 'لسه مفيش مفتاح — المكتب شكله حلو بس مش بيرد.'}</div>
                <div class="key-actions">
                  <a class="btn ghost small" href="${provider.keyUrl}" target="_blank" rel="noopener">هات مفتاح مجاني</a>
                  ${key ? '<button class="btn ghost small danger" id="keyDrop" type="button">امسح المفتاح</button>' : ''}
                </div>
              </div>`
            : `<div class="drawer-note">${provider.label} مش بيسمح بالاتصال المباشر من المتصفح. حط عنوان الوسيط فوق، وهو اللي هيكلمه بالمفتاح اللي على السيرفر.</div>`}`}

      <div class="chat-log" id="chatLog"></div>

      <form class="chat-input" id="chatForm">
        <input id="chatText" type="text" placeholder="${provider.local ? 'اكتب سؤالك لليلى…' : 'اكتب رسالة لـ ' + desk.name + '…'}" autocomplete="off" ${!provider.local && !LIVE.isConnected(desk) ? 'disabled' : ''} />
        <button class="btn primary" type="submit" ${!provider.local && !LIVE.isConnected(desk) ? 'disabled' : ''}>ابعت</button>
      </form>
    </aside>`;

  const log = root.querySelector('#chatLog');
  const paint = () => {
    const msgs = LIVE.messages(deskId);
    log.innerHTML = msgs.length
      ? msgs.map((m) => `<div class="bubble ${m.role}"><div class="bubble-text">${escapeHtml(m.text)}</div><span class="bubble-time">${new Date(m.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span></div>`).join('')
      : `<div class="chat-empty">${provider.local ? 'اسألني عن مهام النهاردة أو المتأخر.' : LIVE.isConnected(desk) ? 'المكتب متوصل — ابعت أول رسالة.' : 'مفيش رسائل. حط المفتاح الأول عشان ' + desk.name + ' يرد.'}</div>`;
    log.scrollTop = log.scrollHeight;
    const st2 = LIVE.status(desk);
    const stEl = root.querySelector('#drawerStatus');
    if (stEl) stEl.textContent = st2.text;
  };
  paint();

  root.querySelectorAll('[data-drawer-close]').forEach((b) => b.addEventListener('click', closeDeskChat));

  const form = root.querySelector('#chatForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = root.querySelector('#chatText');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    paint();
    await LIVE.send(deskId, text);
    paint();
    if (LIVE.desk(deskId) && !LIVE.isConnected(LIVE.desk(deskId)) && provider.browser) openDeskChat(deskId);
  });

  const proxySave = root.querySelector('#proxySave');
  if (proxySave) {
    proxySave.addEventListener('click', async () => {
      const input = root.querySelector('#proxyInput');
      const msg = root.querySelector('#proxyMsg');
      const url = input.value.trim();
      LIVE.setProxy(url);
      if (!url) {
        msg.textContent = 'اتشال الوسيط — الشات بيكلم المزود مباشرة.';
        openDeskChat(deskId);
        return;
      }
      proxySave.disabled = true;
      proxySave.textContent = 'بيختبر…';
      msg.textContent = 'بنجرب نوصل للوسيط…';
      const r = await LIVE.checkProxy(url);
      proxySave.disabled = false;
      proxySave.textContent = 'احفظ العنوان';
      if (r.ok) {
        LIVE.setProxy(url, true);
        const list = Object.keys(r.providers).map((k) => k + (r.providers[k] ? ' ✓' : ' ✗')).join(' · ');
        msg.textContent = 'الوسيط شغال. مزودين متظبطين عليه: ' + (list || 'مفيش');
        msg.classList.remove('bad');
      } else {
        LIVE.setProxy(url, false);
        msg.textContent = 'الوسيط مش شغال: ' + r.error + '. اتأكد إن اللينك صح (بيبدأ بـ https:// ومفيش زيادة في آخره) وإن الـ Worker متنشر.';
        msg.classList.add('bad');
      }
      const stEl = root.querySelector('#drawerStatus');
      if (stEl) stEl.textContent = LIVE.status(desk).text;
      const txt = root.querySelector('#chatText');
      const sendBtn = root.querySelector('#chatForm button');
      if (LIVE.isConnected(desk)) {
        if (txt) txt.disabled = false;
        if (sendBtn) sendBtn.disabled = false;
      }
    });
  }

  const saveBtn = root.querySelector('#keySave');
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const input = root.querySelector('#keyInput');
      const msg = root.querySelector('#keyMsg');
      const val = input.value.trim();
      if (!val) {
        msg.textContent = 'اكتب المفتاح الأول.';
        return;
      }
      saveBtn.disabled = true;
      saveBtn.textContent = 'بيتحقق…';
      msg.textContent = 'بنتحقق من المفتاح مع ' + provider.label + '…';
      const r = await LIVE.validateAndSave(desk.provider, val);
      saveBtn.disabled = false;
      saveBtn.textContent = 'تحقّق واحفظ';
      if (r.ok) {
        openDeskChat(deskId);
      } else {
        msg.textContent = r.error || 'المفتاح مرفوض.';
        msg.classList.add('bad');
      }
    });
  }
  const drop = root.querySelector('#keyDrop');
  if (drop) {
    drop.addEventListener('click', () => {
      LIVE.dropKey(desk.provider);
      openDeskChat(deskId);
    });
  }
  const textInput = root.querySelector('#chatText');
  if (textInput) textInput.focus();
}

export function closeDeskChat() {
  const root = document.getElementById('chatRoot');
  if (root) root.innerHTML = '';
}

export function renderLiveHud() {
  const el = document.getElementById('liveCounterText');
  if (!el) return;
  const n = LIVE.connectedCount();
  el.textContent = fmtNum(n) + ' متوصلين دلوقتي';
  const hud = document.getElementById('liveHud');
  if (hud) hud.classList.toggle('live-on', n > 0);
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
