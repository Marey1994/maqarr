/* مقر العمل — مكتب افتراضي ثلاثي الأبعاد */
import * as THREE from './three.module.min.js';

const LS_KEY = 'maqarr.v1';
const VIEW2D_KEY = 'maqarr.2d';

const STATUS = {
  new: { ar: 'جديدة', color: '#7f8ea3' },
  in_progress: { ar: 'قيد التنفيذ', color: '#4aa3ff' },
  review: { ar: 'بانتظار المراجعة', color: '#f2b544' },
  done: { ar: 'مكتملة', color: '#3fbf7f' },
};
const STATUS_ORDER = ['new', 'in_progress', 'review', 'done'];

const KIND = {
  real: { ar: 'موظف حقيقي', cls: 'real' },
  demo: { ar: 'شخصية عرض (تجريبية)', cls: 'demo' },
  ai: { ar: 'مساعد AI (غير متصل)', cls: 'ai' },
};
const AVAIL = ['متاح', 'مشغول', 'في اجتماع', 'بعيد'];
const AVAIL_COLOR = { 'متاح': '#3fbf7f', 'مشغول': '#f2b544', 'في اجتماع': '#4aa3ff', 'بعيد': '#7f8ea3' };

const GOALS = [
  { value: 'delivery', label: 'متابعة التسليم' },
  { value: 'team', label: 'تنظيم الفريق' },
  { value: 'sales', label: 'إدارة المبيعات' },
];
const STAGES = ['جديد', 'تم التواصل', 'عرض سعر', 'تفاوض', 'مغلق'];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
const todayISO = () => new Date().toISOString().slice(0, 10);
const nowISO = () => new Date().toISOString();

function fmtDate(iso) {
  if (!iso) return 'بدون موعد';
  const d = new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso);
  if (isNaN(d)) return 'بدون موعد';
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short' }).format(d);
}
function fmtDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);
}
function daysFromToday(iso) {
  if (!iso) return null;
  const a = new Date(iso.slice(0, 10) + 'T00:00:00').getTime();
  const b = new Date(todayISO() + 'T00:00:00').getTime();
  return Math.round((a - b) / 86400000);
}
function initials(name) {
  const parts = String(name || '؟').trim().split(/\s+/);
  return (parts[0] || '؟').slice(0, 2);
}

/* ---------------- البيانات التجريبية ---------------- */
function seed() {
  const d1 = { id: 'd-admin', name: 'إدارة', color: '#d4af37', pos: [-7.2, -4.2] };
  const d2 = { id: 'd-ops', name: 'تشغيل', color: '#4aa3ff', pos: [-2.6, -5.4] };
  const d3 = { id: 'd-prod', name: 'إنتاج وتنفيذ', color: '#3fbf7f', pos: [2.2, -5.2] };
  const d4 = { id: 'd-mkt', name: 'تسويق ومبيعات', color: '#ef8f5f', pos: [-6.8, 1.4] };
  const d5 = { id: 'd-care', name: 'خدمة عملاء', color: '#b58cff', pos: [-1.8, 1.0] };
  const p1 = { id: 'p-site', name: 'إطلاق الموقع' };
  const p2 = { id: 'p-camp', name: 'حملة ديسمبر' };
  const p3 = { id: 'p-client', name: 'تسليم عميل أ' };
  return {
    version: 1,
    demo: true,
    role: 'owner',
    office: {
      name: 'مقر العمل',
      accent: '#d4af37',
      bg: '#0e1116',
      goals: ['delivery', 'team', 'sales'],
      clientProjectId: 'p-client',
    },
    departments: [d1, d2, d3, d4, d5],
    projects: [p1, p2, p3],
    people: [
      { id: 'u-pm', name: 'مدير المشاريع', title: 'قيادة التسليم ومتابعة الفريق', deptId: 'd-admin', kind: 'demo', status: 'متاح', responsibilities: ['متابعة التسليم عبر الأقسام', 'قرار المالك على المهام المراجعة', 'تحديث أولويات الأسبوع'], lastUpdate: { text: 'راجع خطة الأسبوع وحدد أولويات التسليم.', at: nowISO() } },
      { id: 'u-ops', name: 'مسؤول التشغيل', title: 'تنسيق المهام اليومية والموارد', deptId: 'd-ops', kind: 'demo', status: 'مشغول', responsibilities: ['توزيع المهام اليومية', 'متابعة المتأخرات', 'تنسيق مع الإنتاج'], lastUpdate: { text: 'جهّز جدول التشغيل لليوم.', at: nowISO() } },
      { id: 'u-prod', name: 'منفذ الإنتاج', title: 'تنفيذ المخرجات وتسليمها', deptId: 'd-prod', kind: 'demo', status: 'مشغول', responsibilities: ['تنفيذ المخرجات المطلوبة', 'تسليم للمراجعة', 'تحديث حالة المهمة'], lastUpdate: { text: 'شغال على مخرج حملة ديسمبر.', at: nowISO() } },
      { id: 'u-prod2', name: 'مساعد الإنتاج', title: 'دعم التنفيذ والمخرجات', deptId: 'd-prod', kind: 'demo', status: 'متاح', responsibilities: ['دعم التنفيذ', 'تجهيز الملفات'], lastUpdate: { text: 'لا تحديث بعد.', at: nowISO() } },
      { id: 'u-mkt', name: 'مسؤول التسويق', title: 'الحملات والعملاء المحتملون', deptId: 'd-mkt', kind: 'demo', status: 'في اجتماع', responsibilities: ['إدارة الحملات', 'متابعة العملاء المحتملين'], lastUpdate: { text: 'اجتماع مع عميل محتمل.', at: nowISO() } },
      { id: 'u-care', name: 'مسؤول خدمة العملاء', title: 'متابعة العملاء والطلبات', deptId: 'd-care', kind: 'demo', status: 'متاح', responsibilities: ['الرد على العملاء', 'تحويل الطلبات للأقسام'], lastUpdate: { text: 'رد على ٣ طلبات اليوم.', at: nowISO() } },
    ],
    tasks: [
      { id: 't-1', title: 'مراجعة محتوى الصفحة الرئيسية', projectId: 'p-site', ownerId: 'u-pm', deptId: 'd-admin', due: todayISO(), status: 'in_progress', deliverable: 'ملف ملاحظات على المحتوى', history: [{ at: nowISO(), type: 'create', byRole: 'owner', what: 'إنشاء المهمة' }] },
      { id: 't-2', title: 'تجهيز بانرات حملة ديسمبر', projectId: 'p-camp', ownerId: 'u-prod', deptId: 'd-prod', due: todayISO(), status: 'review', deliverable: '٣ بانرات بمقاسات جاهزة', history: [{ at: nowISO(), type: 'create', byRole: 'owner', what: 'إنشاء المهمة' }] },
      { id: 't-3', title: 'تقرير أداء الأسبوع الماضي', projectId: 'p-camp', ownerId: 'u-ops', deptId: 'd-ops', due: '2026-12-06', status: 'in_progress', deliverable: 'تقرير PDF بصفحتين', history: [{ at: nowISO(), type: 'create', byRole: 'owner', what: 'إنشاء المهمة' }] },
      { id: 't-4', title: 'تسليم مخرجات عميل أ — الدفعة الأولى', projectId: 'p-client', ownerId: 'u-prod2', deptId: 'd-prod', due: '2026-12-12', status: 'new', deliverable: 'ملف التسليم النهائي', history: [{ at: nowISO(), type: 'create', byRole: 'owner', what: 'إنشاء المهمة' }] },
      { id: 't-5', title: 'تحديث قائمة العملاء المحتملين', projectId: 'p-camp', ownerId: 'u-mkt', deptId: 'd-mkt', due: todayISO(), status: 'new', deliverable: 'قائمة محدثة بالمراحل', history: [{ at: nowISO(), type: 'create', byRole: 'owner', what: 'إنشاء المهمة' }] },
      { id: 't-6', title: 'إعداد ردود العملاء المتكررة', projectId: 'p-client', ownerId: 'u-care', deptId: 'd-care', due: '2026-12-08', status: 'done', deliverable: '٥ ردود جاهزة', history: [{ at: nowISO(), type: 'create', byRole: 'owner', what: 'إنشاء المهمة' }] },
    ],
    leads: [
      { id: 'l-1', name: 'شركة النور', contact: 'قسم المشتريات', stage: 'عرض سعر', lastContact: '2026-12-07', nextAction: 'متابعة العرض', nextDate: '2026-12-10' },
      { id: 'l-2', name: 'متجر الواحة', contact: 'صاحب المتجر', stage: 'تم التواصل', lastContact: '2026-12-05', nextAction: 'إرسال نموذج أعمال', nextDate: '2026-12-11' },
      { id: 'l-3', name: 'مكتب الأمل', contact: 'المدير', stage: 'جديد', lastContact: '2026-12-09', nextAction: 'اتصال تعريفي', nextDate: '2026-12-09' },
    ],
    activity: [],
  };
}

/* ---------------- الحالة والحفظ ---------------- */
let S = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.people)) return parsed;
    }
  } catch (e) {
    console.warn('تعذر قراءة البيانات المحفوظة', e);
  }
  const fresh = seed();
  try { localStorage.setItem(LS_KEY, JSON.stringify(fresh)); } catch (e) {}
  return fresh;
}

function save() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(S));
    flashSaved();
  } catch (e) {
    toast('تعذر الحفظ في المتصفح: ' + e.message, 'err');
  }
}

let savedTimer = null;
function flashSaved() {
  const el = $('#saveState');
  if (!el) return;
  el.textContent = 'بيت… ';
  el.classList.add('flash');
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => {
    el.textContent = 'محفوظ محليًا ' + new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' }).format(new Date());
    el.classList.remove('flash');
  }, 500);
}

const deptById = (id) => S.departments.find((d) => d.id === id);
const personById = (id) => S.people.find((p) => p.id === id);
const projectById = (id) => S.projects.find((p) => p.id === id);
const leadById = (id) => S.leads.find((l) => l.id === id);
const tasksOf = (personId) => S.tasks.filter((t) => t.ownerId === personId);
const deptTasks = (deptId) => S.tasks.filter((t) => t.deptId === deptId);
const isOverdue = (t) => t.status !== 'done' && t.due && daysFromToday(t.due) < 0;
const isDueToday = (t) => t.status !== 'done' && t.due && daysFromToday(t.due) === 0;
const awaitingOwner = () => S.tasks.filter((t) => t.status === 'review');

const can = {
  editSettings: () => S.role === 'owner',
  editTask: (t) => S.role === 'owner' || (S.role === 'team' && t.ownerId === S.currentPersonId),
  deleteTask: () => S.role === 'owner',
  seeLeads: () => S.role === 'owner' && S.office.goals.includes('sales'),
  seeTeam: () => S.role !== 'client',
};

function logActivity(text) {
  S.activity.unshift({ at: nowISO(), text });
  S.activity = S.activity.slice(0, 80);
}

function toast(msg, type) {
  const root = $('#toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast' + (type ? ' ' + type : '');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* ---------------- الثيم والعرض العام ---------------- */
function syncTheme() {
  const root = document.documentElement;
  root.style.setProperty('--accent', S.office.accent || '#d4af37');
  root.style.setProperty('--bg', S.office.bg || '#0e1116');
  const name = S.office.name || 'مقر العمل';
  $('#officeName').textContent = name;
  $('#brandLogo').textContent = name.trim().slice(0, 1) || 'م';
  document.title = name + ' — مكتب افتراضي 3D';
  $('#demoBadge').classList.toggle('hidden', !S.demo);
  $('#leadsTab').classList.toggle('hidden', !can.seeLeads());
  $('#roleSelect').value = S.role;
  applyRole();
}

function applyRole() {
  $$('[data-owner-only]').forEach((el) => {
    el.classList.toggle('hidden', S.role !== 'owner');
  });
  $$('.tab').forEach((t) => {
    const v = t.dataset.view;
    let hide = false;
    if (S.role === 'client') hide = v !== 'tasks';
    else if (S.role === 'team') hide = v === 'settings' || v === 'leads';
    t.classList.toggle('hidden', hide);
  });
  if (S.role === 'client') {
    const current = $('.view.active');
    if (current && current.id !== 'view-tasks') switchView('tasks');
  }
  if (S.role === 'team' && $('.view.active') && $('.view.active').id === 'view-settings') switchView('tasks');
  $('#newTaskBtn').classList.toggle('hidden', S.role === 'client');
  $('#newPersonBtn').classList.toggle('hidden', S.role !== 'owner');
}

function switchView(view) {
  if (view === 'settings' && S.role !== 'owner') return;
  if (view === 'leads' && !can.seeLeads()) return;
  if (view === 'team' && !can.seeTeam()) return;
  if (S.role === 'client' && view !== 'tasks') view = 'tasks';
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + view));
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === view));
  if (view === 'office') {
    if (use2d) renderOffice2D();
    else { ensureScene(); rebuildOffice(); }
  }
}

/* ---------------- لوحة المهام ---------------- */
function visibleTasks() {
  if (S.role === 'client') {
    const pid = S.office.clientProjectId;
    return S.tasks.filter((t) => t.projectId === pid);
  }
  return S.tasks.slice();
}

function renderBoard() {
  const board = $('#board');
  const tasks = visibleTasks();
  const isClient = S.role === 'client';
  $('#tasksTitle').textContent = isClient
    ? 'بوابة العميل — ' + (projectById(S.office.clientProjectId)?.name || 'مشروعك')
    : 'لوحة المهام';
  const summary = isClient
    ? `${tasks.length} مهمة في مشروعك · ${tasks.filter((t) => t.status === 'done').length} مكتملة`
    : `${tasks.length} مهمة · ${tasks.filter((t) => t.status !== 'done').length} مفتوحة · ${tasks.filter(isOverdue).length} متأخرة · ${awaitingOwner().length} بانتظار قرارك`;
  $('#taskSummary').textContent = summary;

  board.innerHTML = STATUS_ORDER.map((st) => {
    const items = tasks.filter((t) => t.status === st);
    return `
      <div class="col" data-status="${st}">
        <div class="col-head">
          <h4><span class="status-dot" style="background:${STATUS[st].color}"></span>${STATUS[st].ar}</h4>
          <span class="count">${items.length}</span>
        </div>
        <div class="col-body">
          ${items.length ? items.map(taskCardHtml).join('') : '<div class="empty">لا مهام هنا</div>'}
        </div>
      </div>`;
  }).join('');

  $$('#board .tcard').forEach((el) => {
    el.addEventListener('click', () => openTaskModal(el.dataset.task));
  });
}

function taskCardHtml(t) {
  const p = projectById(t.projectId);
  const owner = personById(t.ownerId);
  const late = isOverdue(t);
  const d = t.due ? daysFromToday(t.due) : null;
  const daysWord = (n) => (n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? 'أيام' : 'يوم');
  const dueLabel = t.due
    ? (late ? `متأخرة ${Math.abs(d)} ${daysWord(Math.abs(d))}` : d === 0 ? 'اليوم' : d === 1 ? 'غدًا' : fmtDate(t.due))
    : 'بدون موعد';
  return `
    <div class="tcard ${late ? 'overdue' : ''}" data-task="${t.id}" tabindex="0">
      <h5>${esc(t.title)}</h5>
      <div class="meta">
        ${p ? `<span class="tag project">${esc(p.name)}</span>` : ''}
        <span class="who"><span class="avatar" style="background:${deptById(t.deptId)?.color || '#8fa3b8'}">${esc(initials(owner?.name || '؟'))}</span>${esc(owner?.name || 'بدون مسؤول')}</span>
        <span class="tag due ${late ? 'late' : ''}">${dueLabel}</span>
      </div>
      ${t.deliverable ? `<div class="deliverable">المخرج: ${esc(t.deliverable)}</div>` : ''}
    </div>`;
}

/* ---------------- الفريق ---------------- */
function renderTeam() {
  const grid = $('#teamGrid');
  const people = S.people;
  grid.innerHTML = people.map((p) => {
    const d = deptById(p.deptId);
    const mine = tasksOf(p.id).filter((t) => t.status !== 'done');
    return `
      <div class="pcard" data-person="${p.id}" tabindex="0">
        <div class="top">
          <div class="big-avatar" style="background:${d?.color || '#8fa3b8'}">${esc(initials(p.name))}</div>
          <div>
            <h4>${esc(p.name)}</h4>
            <div class="role-line">${esc(p.title || '')}</div>
          </div>
        </div>
        <div class="rows">
          <span class="badge ${KIND[p.kind].cls}">${KIND[p.kind].ar}</span>
          <span class="badge">${esc(d?.name || 'بدون قسم')}</span>
          <span class="badge"><span class="dot" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${AVAIL_COLOR[p.status] || '#7f8ea3'};margin-inline-end:4px"></span>${esc(p.status)}</span>
          <span class="badge">${mine.length} مهمة مفتوحة</span>
        </div>
      </div>`;
  }).join('');
  $$('#teamGrid .pcard').forEach((el) => el.addEventListener('click', () => openPersonCard(el.dataset.person)));
}

/* ---------------- العملاء المحتملون ---------------- */
function renderLeads() {
  const wrap = $('#leadsWrap');
  if (!S.leads.length) {
    wrap.innerHTML = '<p class="empty">لا عملاء محتملين بعد.</p>';
    return;
  }
  wrap.innerHTML = `
    <table class="leads">
      <thead><tr><th>الاسم</th><th>جهة التواصل</th><th>المرحلة</th><th>آخر تواصل</th><th>الإجراء التالي</th><th>موعده</th><th></th></tr></thead>
      <tbody>
        ${S.leads.map((l) => `
          <tr>
            <td><b>${esc(l.name)}</b></td>
            <td class="muted">${esc(l.contact || '')}</td>
            <td><span class="stage">${esc(l.stage)}</span></td>
            <td class="muted">${fmtDate(l.lastContact)}</td>
            <td>${esc(l.nextAction || '')}</td>
            <td class="muted">${fmtDate(l.nextDate)}</td>
            <td><button class="btn ghost small" data-lead="${l.id}" type="button">تعديل</button></td>
          </tr>`).join('')}
      </tbody>
    </table>`;
  $$('#leadsWrap [data-lead]').forEach((b) => b.addEventListener('click', () => openLeadForm(b.dataset.lead)));
}

/* ---------------- لوحة اليوم ---------------- */
function renderTodayCount() {
  const n = S.tasks.filter((t) => isOverdue(t) || isDueToday(t)).length + awaitingOwner().length;
  $('#todayCount').textContent = String(n);
}

function openTodayPanel() {
  const overdue = S.tasks.filter(isOverdue);
  const today = S.tasks.filter(isDueToday);
  const review = awaitingOwner();
  const line = (t) => `
    <div class="task-line" data-task="${t.id}">
      <span class="t"><span class="status-dot" style="background:${STATUS[t.status].color};margin-inline-end:6px"></span>${esc(t.title)}</span>
      <span class="muted">${esc(personById(t.ownerId)?.name || '')} · ${t.due ? fmtDate(t.due) : 'بدون موعد'}</span>
    </div>`;
  openModal(`
    <div class="modal-head"><h3>لوحة اليوم</h3><button class="icon-btn" data-close type="button">✕</button></div>
    <div class="modal-body">
      <div class="today-group"><h4>متأخرة (${overdue.length})</h4>${overdue.length ? overdue.map(line).join('') : '<p class="empty">لا شيء متأخر</p>'}</div>
      <div class="today-group"><h4>مطلوب اليوم (${today.length})</h4>${today.length ? today.map(line).join('') : '<p class="empty">لا شيء مستحق اليوم</p>'}</div>
      <div class="today-group"><h4>بانتظار قرار المالك (${review.length})</h4>${review.length ? review.map(line).join('') : '<p class="empty">لا شيء بانتظار قرارك</p>'}</div>
    </div>
    <div class="modal-foot end"><button class="btn" data-close type="button">إغلاق</button></div>`);
  $$('#modalRoot [data-task]').forEach((el) => el.addEventListener('click', () => openTaskModal(el.dataset.task)));
}

/* ---------------- التنقل السريع ---------------- */
function renderNavChips() {
  const chips = [{ id: 'all', name: 'المقر كله', pos: [0, 0, 0] }, { id: 'reception', name: 'الاستقبال', pos: [4.2, 0, 4.6] }, { id: 'meeting', name: 'غرفة الاجتماعات', pos: [6.2, 0, -4.4] }]
    .concat(S.departments.map((d) => ({ id: d.id, name: d.name, pos: [d.pos[0], 0, d.pos[1]] })));
  $('#navChips').innerHTML = chips.map((c) => `<button class="chip" type="button" data-focus="${c.id}">${esc(c.name)}</button>`).join('');
  $$('#navChips .chip').forEach((b) => b.addEventListener('click', () => {
    const c = chips.find((x) => x.id === b.dataset.focus);
    if (use2d) { if (c.id !== 'all') openDeptPanel(c.id); return; }
    focusOn(c.pos);
  }));
}

/* ---------------- الإعدادات ---------------- */
function renderSettings() {
  const body = $('#settingsBody');
  const goals = GOALS.map((g) => `<span class="badge">${g.label}</span>`).join('');
  body.innerHTML = `
    <div class="scard">
      <h3>المقر</h3>
      <p class="muted">الاسم والألوان والأهداف.</p>
      <div class="scard-body">
        <div class="kv"><span>الاسم</span><b>${esc(S.office.name)}</b></div>
        <div class="kv"><span>اللون الأساسي</span><b><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${esc(S.office.accent)}"></span> ${esc(S.office.accent)}</b></div>
        <div class="kv"><span>الخلفية</span><b>${esc(S.office.bg)}</b></div>
        <div class="kv"><span>الأهداف</span><span>${goals}</span></div>
        <button class="btn" data-act="edit-office" type="button">تعديل المقر</button>
      </div>
    </div>

    <div class="scard">
      <h3>الأقسام</h3>
      <p class="muted">كل قسم له مكان في المقر وفريق ومهام.</p>
      <div class="scard-body">
        ${S.departments.map((d) => `
          <div class="srow">
            <div class="grow"><span class="swatch" style="width:10px;height:10px;border-radius:3px;background:${esc(d.color)}"></span><b>${esc(d.name)}</b><span class="muted">${S.people.filter((p) => p.deptId === d.id).length} عضو</span></div>
            <div class="actions">
              <button class="btn ghost small" data-act="edit-dept" data-id="${d.id}" type="button">تعديل</button>
              <button class="btn ghost small danger" data-act="del-dept" data-id="${d.id}" type="button">حذف</button>
            </div>
          </div>`).join('')}
        <button class="btn" data-act="add-dept" type="button">إضافة قسم</button>
      </div>
    </div>

    <div class="scard">
      <h3>الفريق</h3>
      <p class="muted">الاسم والمسمى والقسم والمسؤوليات ونوع الحساب.</p>
      <div class="scard-body">
        ${S.people.map((p) => `
          <div class="srow">
            <div class="grow"><b>${esc(p.name)}</b><span class="muted">${esc(deptById(p.deptId)?.name || '')}</span><span class="badge ${KIND[p.kind].cls}">${KIND[p.kind].ar}</span></div>
            <div class="actions">
              <button class="btn ghost small" data-act="edit-person" data-id="${p.id}" type="button">تعديل</button>
              <button class="btn ghost small danger" data-act="del-person" data-id="${p.id}" type="button">حذف</button>
            </div>
          </div>`).join('')}
        <button class="btn" data-act="add-person" type="button">إضافة عضو</button>
      </div>
    </div>

    <div class="scard">
      <h3>المشاريع</h3>
      <p class="muted">تُستخدم في ربط المهام وبوابة العميل.</p>
      <div class="scard-body">
        ${S.projects.map((p) => `
          <div class="srow">
            <div class="grow"><b>${esc(p.name)}</b><span class="muted">${S.tasks.filter((t) => t.projectId === p.id).length} مهمة</span></div>
            <div class="actions"><button class="btn ghost small danger" data-act="del-project" data-id="${p.id}" type="button">حذف</button></div>
          </div>`).join('')}
        <button class="btn" data-act="add-project" type="button">إضافة مشروع</button>
      </div>
    </div>

    <div class="scard">
      <h3>الصلاحيات</h3>
      <p class="muted">تبديل الدور من الشريط العلوي لتجربة كل مستوى.</p>
      <div class="scard-body">
        <div class="kv"><span>المالك</span><span class="muted">كل شيء: إعدادات، صلاحيات، حذف</span></div>
        <div class="kv"><span>الفريق</span><span class="muted">يرى الشغل، ويحرّك مهامه فقط</span></div>
        <div class="kv"><span>العميل</span><span class="muted">مشروعه ومخرجاته فقط</span></div>
        <div class="field" style="margin-top:8px">
          <label>المشروع المرتبط ببوابة العميل</label>
          <select id="clientProjectSelect">
            ${S.projects.map((p) => `<option value="${p.id}" ${p.id === S.office.clientProjectId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <p class="note">الصلاحيات هنا على مستوى الواجهة فقط لأن البيانات محلية في المتصفح؛ الحماية الحقيقية تحتاج سيرفر وحسابات.</p>
      </div>
    </div>

    <div class="scard">
      <h3>البيانات</h3>
      <p class="muted">حفظ فعلي في المتصفح + تصدير/استيراد.</p>
      <div class="scard-body">
        <div class="kv"><span>عدد المهام</span><b>${S.tasks.length}</b></div>
        <div class="kv"><span>عدد الأعضاء</span><b>${S.people.length}</b></div>
        <div class="kv"><span>نوع البيانات</span><b>${S.demo ? 'تجريبية' : 'خاصة بك'}</b></div>
        <button class="btn" data-act="export" type="button">تصدير JSON</button>
        <label class="btn" style="text-align:center;cursor:pointer">استيراد JSON<input type="file" id="importFile" accept="application/json" class="hidden" /></label>
        <button class="btn danger" data-act="reset-demo" type="button">إرجاع البيانات التجريبية</button>
        <button class="btn danger" data-act="wipe" type="button">حذف كل البيانات</button>
      </div>
    </div>

    <div class="scard">
      <h3>التكاملات</h3>
      <p class="muted">غير متصلة في هذه النسخة، ومعطّلة عن أي إرسال أو تعديل خارجي.</p>
      <div class="scard-body">
        ${['تقويم جوجل', 'Gmail', 'نظام CRM', 'إدارة مهام خارجية', 'ملفات Drive'].map((n) => `
          <div class="integration">
            <div><b>${n}</b><div class="state">غير متصل — لا يمكن الإرسال أو النشر</div></div>
            <button class="btn small" type="button" disabled>ربط</button>
          </div>`).join('')}
      </div>
    </div>`;

  $$('#settingsBody [data-act]').forEach((b) => b.addEventListener('click', () => settingsAction(b.dataset.act, b.dataset.id)));
  const sel = $('#clientProjectSelect');
  if (sel) sel.addEventListener('change', () => { S.office.clientProjectId = sel.value; save(); toast('تم ربط بوابة العميل بالمشروع', 'ok'); });
  const imp = $('#importFile');
  if (imp) imp.addEventListener('change', importJSON);
}

function settingsAction(act, id) {
  if (act === 'edit-office') return openOfficeForm();
  if (act === 'add-dept') return openDeptForm(null);
  if (act === 'edit-dept') return openDeptForm(id);
  if (act === 'del-dept') return confirmDelete('قسم', deptById(id)?.name, () => {
    if (S.people.some((p) => p.deptId === id)) return toast('فيه أعضاء في القسم — انقلهم الأول', 'err');
    S.departments = S.departments.filter((d) => d.id !== id);
    save(); renderAll(); toast('تم حذف القسم', 'ok');
  });
  if (act === 'add-person') return openPersonForm(null);
  if (act === 'edit-person') return openPersonForm(id);
  if (act === 'del-person') return confirmDelete('عضو', personById(id)?.name, () => {
    S.people = S.people.filter((p) => p.id !== id);
    S.tasks.forEach((t) => { if (t.ownerId === id) t.ownerId = S.people[0]?.id || ''; });
    save(); renderAll(); toast('تم حذف العضو', 'ok');
  });
  if (act === 'add-project') return openProjectForm();
  if (act === 'del-project') return confirmDelete('مشروع', projectById(id)?.name, () => {
    S.projects = S.projects.filter((p) => p.id !== id);
    S.tasks = S.tasks.filter((t) => t.projectId !== id);
    if (S.office.clientProjectId === id) S.office.clientProjectId = S.projects[0]?.id || '';
    save(); renderAll(); toast('تم حذف المشروع', 'ok');
  });
  if (act === 'export') return exportJSON();
  if (act === 'reset-demo') return confirmDelete('البيانات الحالية', 'كل ما عدّلته سيُستبدل بالبيانات التجريبية', () => {
    const role = S.role;
    S = seed(); S.role = role; save(); renderAll(); toast('رجعت البيانات التجريبية', 'ok');
  });
  if (act === 'wipe') return confirmDelete('كل البيانات', 'المقر والفريق والمهام ستصبح فارغة', () => {
    const role = S.role;
    S = { version: 1, demo: false, role, office: { name: 'مقر العمل', accent: '#d4af37', bg: '#0e1116', goals: ['delivery', 'team'], clientProjectId: '' }, departments: [{ id: 'd-1', name: 'إدارة', color: '#d4af37', pos: [0, -3] }], projects: [], people: [], tasks: [], leads: [], activity: [] };
    save(); renderAll(); toast('تم حذف كل البيانات', 'ok');
  });
}

/* ---------------- المشهد ثلاثي الأبعاد ---------------- */
let renderer = null, scene = null, camera = null, raycaster = null;
let dynamicGroup = null;
let labelEntries = [];
let use2d = localStorage.getItem(VIEW2D_KEY) === '1' || window.innerWidth < 760;
let cam = { radius: 23, theta: 0.85, phi: 0.83, target: new THREE.Vector3(-0.6, 0.8, 0.4), want: null };
let pointerDown = null;

function ensureScene() {
  if (renderer) return true;
  const host = $('#scene3d');
  if (!host) return false;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch (e) {
    set2D(true);
    toast('المتصفح لا يدعم WebGL — فتحت العرض 2D', 'err');
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth || 800, host.clientHeight || 600);
  host.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(S.office.bg || '#0e1116');
  scene.fog = new THREE.Fog(new THREE.Color(S.office.bg || '#0e1116'), 34, 62);

  camera = new THREE.PerspectiveCamera(46, (host.clientWidth || 800) / (host.clientHeight || 600), 0.1, 200);
  raycaster = new THREE.Raycaster();

  const hemi = new THREE.HemisphereLight(0xdfe9f5, 0x1a2230, 1.15);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffffff, 1.35);
  dir.position.set(9, 16, 10);
  scene.add(dir);
  const warm = new THREE.PointLight(0xffd9a0, 45, 30, 2);
  warm.position.set(-6, 5, 5);
  scene.add(warm);
  const cool = new THREE.PointLight(0x86b8ff, 35, 30, 2);
  cool.position.set(7, 5, -5);
  scene.add(cool);

  scene.add(buildFloor());
  scene.add(buildWalls());

  dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);

  new ResizeObserver(() => {
    if (!renderer) return;
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(host);

  bindControls(renderer.domElement);
  animate();
  return true;
}

function buildFloor() {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#141b24';
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(120,150,180,.16)';
  x.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 18),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData = { pick: 'floor' };
  g.add(floor);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(24.6, 0.4, 18.6),
    new THREE.MeshStandardMaterial({ color: 0x0b1016, roughness: 1 })
  );
  base.position.y = -0.22;
  g.add(base);
  return g;
}

function buildWalls() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x1b2431, roughness: 0.9, metalness: 0.05 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(24.4, 3.6, 0.3), mat);
  back.position.set(0, 1.8, -9.1);
  g.add(back);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 18.4), mat);
  left.position.set(-12.1, 1.8, 0);
  g.add(left);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 18.4), mat);
  right.position.set(12.1, 1.8, 0);
  g.add(right);
  return g;
}

function deskMesh(color) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.1, 0.95),
    new THREE.MeshStandardMaterial({ color: 0x2c3846, roughness: 0.7, metalness: 0.25 })
  );
  top.position.y = 0.74;
  g.add(top);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x222c38, roughness: 0.8 });
  [[-0.9, -0.36], [0.9, -0.36], [-0.9, 0.36], [0.9, 0.36]].forEach(([px, pz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), legMat);
    leg.position.set(px, 0.37, pz);
    g.add(leg);
  });
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.4, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x101821, emissive: new THREE.Color(color), emissiveIntensity: 0.55 })
  );
  screen.position.set(0, 0.99, -0.3);
  screen.rotation.x = -0.08;
  g.add(screen);
  return g;
}

function personMesh(person) {
  const dept = deptById(person.deptId);
  const color = new THREE.Color(dept ? dept.color : '#8fa3b8');
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.26, 0.86, 14),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15 })
  );
  body.position.y = 0.86;
  g.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 18, 14),
    new THREE.MeshStandardMaterial({ color: 0xe8c9a8, roughness: 0.7 })
  );
  head.position.y = 1.42;
  g.add(head);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.38, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(AVAIL_COLOR[person.status] || '#7f8ea3'), transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);
  g.userData = { pick: 'person', id: person.id, baseY: 0, phase: Math.random() * Math.PI * 2 };
  return g;
}

function boardTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#0f161e'; x.fillRect(0, 0, 1024, 512);
  x.strokeStyle = S.office.accent; x.lineWidth = 10; x.strokeRect(6, 6, 1012, 500);
  x.direction = 'rtl'; x.textAlign = 'right';
  x.fillStyle = '#e9eff7'; x.font = 'bold 62px Tahoma, Arial';
  x.fillText('لوحة المهام', 980, 100);
  const counts = STATUS_ORDER.map((s) => S.tasks.filter((t) => t.status === s).length);
  const open = S.tasks.filter((t) => t.status !== 'done').length;
  x.font = '40px Tahoma, Arial';
  x.fillStyle = '#93a1b3';
  x.fillText(`مفتوحة: ${open}   ·   متأخرة: ${S.tasks.filter(isOverdue).length}`, 980, 165);
  STATUS_ORDER.forEach((s, i) => {
    const y = 240 + i * 66;
    x.fillStyle = STATUS[s].color;
    x.beginPath(); x.arc(940, y - 14, 14, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#dce7f3'; x.font = '38px Tahoma, Arial';
    x.fillText(STATUS[s].ar, 905, y);
    x.fillStyle = S.office.accent; x.font = 'bold 42px Tahoma, Arial';
    x.fillText(String(counts[i]), 300, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function rebuildOffice() {
  if (!scene || !dynamicGroup) return;
  while (dynamicGroup.children.length) {
    const ch = dynamicGroup.children.pop();
    ch.traverse?.((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose?.(); });
  }
  const labels = $('#labels');
  labels.innerHTML = '';
  labelEntries = [];

  scene.background = new THREE.Color(S.office.bg || '#0e1116');
  if (scene.fog) scene.fog.color = new THREE.Color(S.office.bg || '#0e1116');

  // الأقسام
  S.departments.forEach((d) => {
    const group = new THREE.Group();
    group.position.set(d.pos[0], 0, d.pos[1]);
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 3.8),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(d.color), transparent: true, opacity: 0.16, roughness: 1 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.02;
    rug.userData = { pick: 'dept', id: d.id };
    group.add(rug);

    const desk = deskMesh(d.color);
    desk.position.set(0, 0, 0);
    desk.rotation.y = Math.PI;
    desk.userData = { pick: 'dept', id: d.id };
    group.add(desk);

    const members = S.people.filter((p) => p.deptId === d.id);
    members.slice(0, 4).forEach((p, i) => {
      const pm = personMesh(p);
      const spread = members.length > 1 ? (i - (members.length - 1) / 2) : 0;
      pm.position.set(spread * 1.15, 0, 1.25 + (i % 2) * 0.5);
      group.add(pm);
      const el = document.createElement('button');
      el.className = 'lbl';
      el.type = 'button';
      el.innerHTML = `<span class="dot" style="background:${AVAIL_COLOR[p.status] || '#7f8ea3'}"></span>${esc(p.name)}`;
      el.addEventListener('click', () => openPersonCard(p.id));
      labels.appendChild(el);
      labelEntries.push({ el, obj: pm, offset: 1.95, kind: 'person' });
    });

    dynamicGroup.add(group);

    const dl = document.createElement('button');
    dl.className = 'lbl dept';
    dl.type = 'button';
    dl.innerHTML = `<span class="dot" style="background:${esc(d.color)}"></span>${esc(d.name)}`;
    dl.addEventListener('click', () => openDeptPanel(d.id));
    labels.appendChild(dl);
    labelEntries.push({ el: dl, pos: new THREE.Vector3(d.pos[0], 3.05, d.pos[1]), kind: 'dept' });
  });

  // الاستقبال
  const rec = new THREE.Group();
  rec.position.set(4.2, 0, 4.6);
  const recDesk = deskMesh(S.office.accent);
  recDesk.scale.set(1.3, 1, 1.1);
  rec.add(recDesk);
  const recLight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24),
    new THREE.MeshStandardMaterial({ color: 0x1b2431, emissive: new THREE.Color(S.office.accent), emissiveIntensity: 0.5 })
  );
  recLight.position.y = 2.6;
  rec.add(recLight);
  rec.userData = { pick: 'room', id: 'reception' };
  dynamicGroup.add(rec);
  const rl = document.createElement('div');
  rl.className = 'lbl room';
  rl.textContent = 'الاستقبال';
  labels.appendChild(rl);
  labelEntries.push({ el: rl, pos: new THREE.Vector3(4.2, 2.1, 4.6), kind: 'dept' });

  // غرفة الاجتماعات
  const mr = new THREE.Group();
  mr.position.set(6.2, 0, -4.4);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.4 });
  const wallShape = [[4.4, 0.15, 3.4, 0, 1.1, -1.7], [4.4, 0.15, 3.4, 0, 1.1, 1.7], [0.15, 3.4, 3.4, 2.2, 1.1, 0]];
  wallShape.forEach(([w, h, dpt, px, py, pz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), glassMat);
    m.position.set(px, py, pz);
    mr.add(m);
  });
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.12, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x2c3846, roughness: 0.6, metalness: 0.2 })
  );
  table.position.y = 0.74;
  mr.add(table);
  mr.userData = { pick: 'room', id: 'meeting' };
  dynamicGroup.add(mr);
  const ml = document.createElement('div');
  ml.className = 'lbl room';
  ml.textContent = 'غرفة الاجتماعات';
  labels.appendChild(ml);
  labelEntries.push({ el: ml, pos: new THREE.Vector3(6.2, 2.6, -4.4), kind: 'dept' });

  // لوحة المهام على الحائط
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 2.7),
    new THREE.MeshBasicMaterial({ map: boardTexture() })
  );
  board.position.set(0, 1.9, -8.9);
  dynamicGroup.add(board);

  // طاولة المالك
  const ownerDesk = deskMesh(S.office.accent);
  ownerDesk.position.set(-9.4, 0, 5.6);
  ownerDesk.rotation.y = Math.PI / 2.6;
  ownerDesk.userData = { pick: 'room', id: 'owner' };
  dynamicGroup.add(ownerDesk);
  const ol = document.createElement('div');
  ol.className = 'lbl room';
  ol.textContent = 'مكتب المالك';
  labels.appendChild(ol);
  labelEntries.push({ el: ol, pos: new THREE.Vector3(-9.4, 1.9, 5.6), kind: 'dept' });
}

function focusOn(pos) {
  if (!cam) return;
  const [x, , z] = pos;
  cam.want = { target: new THREE.Vector3(x, 0.8, z), radius: x === 0 && z === 0 ? 23 : 12 };
}

function bindControls(el) {
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  const down = (e) => {
    dragging = true; moved = 0;
    const p = e.touches ? e.touches[0] : e;
    lastX = p.clientX; lastY = p.clientY;
    pointerDown = { x: p.clientX, y: p.clientY };
  };
  const move = (e) => {
    if (!dragging) return;
    const p = e.touches ? e.touches[0] : e;
    const dx = p.clientX - lastX, dy = p.clientY - lastY;
    lastX = p.clientX; lastY = p.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    cam.theta -= dx * 0.005;
    cam.phi = Math.min(1.32, Math.max(0.32, cam.phi - dy * 0.004));
    if (e.cancelable && e.touches) e.preventDefault();
  };
  const up = (e) => {
    if (!dragging) return;
    dragging = false;
    if (moved < 7 && pointerDown) pickAt(pointerDown.x, pointerDown.y);
    pointerDown = null;
  };
  el.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.radius = Math.min(52, Math.max(8, cam.radius + Math.sign(e.deltaY) * 1.6));
  }, { passive: false });
  let pinch = null;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && pinch) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      cam.radius = Math.min(52, Math.max(8, cam.radius - (d - pinch) * 0.06));
      pinch = d;
    }
  }, { passive: true });
  el.addEventListener('touchend', () => { pinch = null; });
}

function pickAt(clientX, clientY) {
  if (!renderer || !camera) return;
  const rect = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(dynamicGroup.children, true);
  for (const h of hits) {
    let o = h.object;
    while (o && !o.userData?.pick) o = o.parent;
    if (!o) continue;
    const { pick, id } = o.userData;
    if (pick === 'person') return openPersonCard(id);
    if (pick === 'dept') return openDeptPanel(id);
    if (pick === 'room') return openDeptPanel(id);
    if (pick === 'floor') return;
  }
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  if (!renderer || !scene || !camera) return;
  const t = clock.getElapsedTime();

  if (cam.want) {
    cam.target.lerp(cam.want.target, 0.12);
    cam.radius += (cam.want.radius - cam.radius) * 0.12;
    if (cam.target.distanceTo(cam.want.target) < 0.05) cam.want = null;
  }
  const r = cam.radius;
  camera.position.set(
    cam.target.x + r * Math.sin(cam.phi) * Math.sin(cam.theta),
    cam.target.y + r * Math.cos(cam.phi),
    cam.target.z + r * Math.sin(cam.phi) * Math.cos(cam.theta)
  );
  camera.lookAt(cam.target);

  dynamicGroup.traverse((o) => {
    if (o.userData?.pick === 'person') {
      o.position.y = Math.sin(t * 1.6 + (o.userData.phase || 0)) * 0.04;
    }
  });

  updateLabels();
  renderer.render(scene, camera);
}

function updateLabels() {
  if (!camera || !renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  labelEntries.forEach((entry) => {
    const el = entry.el;
    if (!el.isConnected) return;
    const world = entry.obj ? entry.obj.getWorldPosition(new THREE.Vector3()).setY(entry.offset) : entry.pos.clone();
    const p = world.clone().project(camera);
    const visible = p.z < 1 && p.x > -1.2 && p.x < 1.2 && p.y > -1.2 && p.y < 1.2;
    el.style.display = visible ? '' : 'none';
    if (!visible) return;
    el.style.left = ((p.x + 1) / 2) * rect.width + 'px';
    el.style.top = ((1 - p.y) / 2) * rect.height + 'px';
  });
}

function set2D(on) {
  use2d = on;
  localStorage.setItem(VIEW2D_KEY, on ? '1' : '0');
  $('#office2d').classList.toggle('hidden', !on);
  $('#navChips').classList.toggle('hidden', on);
  $('#scene3d').classList.toggle('hidden', on);
  $('#labels').classList.toggle('hidden', on);
  $('#toggle2d').textContent = on ? 'عرض 3D' : 'عرض 2D';
  $('#officeHint').textContent = on
    ? 'اضغط على أي قسم أو شخص لعرض التفاصيل'
    : 'اسحب للدوران · عجلة الماوس للتقريب · اضغط على أي شخص أو قسم لفتح تفاصيله';
  if (on) renderOffice2D();
  else { ensureScene(); rebuildOffice(); }
}

function renderOffice2D() {
  const host = $('#office2d');
  const cards = S.departments.map((d) => {
    const people = S.people.filter((p) => p.deptId === d.id);
    const tasks = deptTasks(d.id).filter((t) => t.status !== 'done');
    return `
      <div class="map-card">
        <h4><span class="swatch" style="background:${esc(d.color)}"></span>${esc(d.name)} <span class="muted">· ${tasks.length} مهمة</span></h4>
        <div class="people-chips">
          ${people.length ? people.map((p) => `<button class="pchip" type="button" data-person="${p.id}"><span class="dot" style="background:${AVAIL_COLOR[p.status] || '#7f8ea3'}"></span>${esc(p.name)}</button>`).join('') : '<span class="muted">لا أعضاء</span>'}
        </div>
        <div style="margin-top:8px"><button class="btn ghost small" type="button" data-dept="${d.id}">تفاصيل القسم</button></div>
      </div>`;
  }).join('');
  host.innerHTML = `
    <div class="map-legend">
      <span><span class="status-dot" style="background:#3fbf7f"></span>متاح</span>
      <span><span class="status-dot" style="background:#f2b544"></span>مشغول</span>
      <span><span class="status-dot" style="background:#4aa3ff"></span>في اجتماع</span>
      <span><span class="status-dot" style="background:#7f8ea3"></span>بعيد</span>
      <span>· ${esc(S.office.name)} · غرفة اجتماعات · استقبال · لوحة مهام</span>
    </div>
    <div class="map-grid">
      ${cards}
      <div class="map-card">
        <h4><span class="swatch" style="background:${esc(S.office.accent)}"></span>غرفة الاجتماعات</h4>
        <p class="muted">مساحة مشتركة للمراجعات وقرارات المالك.</p>
        <div style="margin-top:8px"><button class="btn ghost small" type="button" data-dept="meeting">تفاصيل</button></div>
      </div>
      <div class="map-card">
        <h4><span class="swatch" style="background:#8fa3b8"></span>الاستقبال</h4>
        <p class="muted">نقطة الدخول ونقطة استقبال العملاء.</p>
      </div>
    </div>`;
  $$('#office2d [data-person]').forEach((b) => b.addEventListener('click', () => openPersonCard(b.dataset.person)));
  $$('#office2d [data-dept]').forEach((b) => b.addEventListener('click', () => openDeptPanel(b.dataset.dept)));
}

/* ---------------- النوافذ والنماذج ---------------- */
function openModal(html, opts = {}) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal ${opts.wide ? 'wide' : ''}">${html}</div></div>`;
  $$('#modalRoot [data-close]').forEach((b) => b.addEventListener('click', closeModal));
  const backdrop = $('.modal-backdrop');
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(); });
  return root;
}
function closeModal() { $('#modalRoot').innerHTML = ''; }

function fieldHtml(f) {
  const val = f.value == null ? '' : f.value;
  if (f.type === 'textarea') {
    return `<div class="field"><label for="f-${f.name}">${esc(f.label)}</label>
      <textarea id="f-${f.name}" name="${f.name}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>
      ${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
  }
  if (f.type === 'select') {
    return `<div class="field"><label for="f-${f.name}">${esc(f.label)}</label>
      <select id="f-${f.name}" name="${f.name}">
        ${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
      </select>${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
  }
  if (f.type === 'checks') {
    const sel = Array.isArray(val) ? val : [];
    return `<div class="field"><label>${esc(f.label)}</label>
      <div class="checks">
        ${f.options.map((o) => `<label class="check"><input type="checkbox" name="${f.name}:${esc(o.value)}" ${sel.includes(o.value) ? 'checked' : ''}/> ${esc(o.label)}</label>`).join('')}
      </div></div>`;
  }
  const type = f.type || 'text';
  return `<div class="field"><label for="f-${f.name}">${esc(f.label)}</label>
    <input id="f-${f.name}" name="${f.name}" type="${type}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${f.required ? 'required' : ''} ${type === 'color' ? 'style="height:40px;padding:2px"' : ''} />
    ${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
}

function formModal(opts) {
  const id = 'form-' + uid('f');
  const fields = opts.fields;
  openModal(`
    <div class="modal-head"><h3>${esc(opts.title)}</h3><button class="icon-btn" data-close type="button">✕</button></div>
    <form id="${id}" class="form" novalidate>
      <div class="modal-body">
        ${fields.map(fieldHtml).join('')}
        ${opts.note ? `<p class="note">${opts.note}</p>` : ''}
      </div>
      <div class="modal-foot end">
        <button type="button" class="btn ghost" data-close>إلغاء</button>
        <button type="submit" class="btn primary" id="${id}-submit">${esc(opts.submitLabel || 'حفظ')}</button>
      </div>
    </form>`);
  const form = document.getElementById(id);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const values = {};
    fields.forEach((f) => {
      if (f.type === 'checks') {
        values[f.name] = f.options.filter((o) => fd.get(f.name + ':' + o.value)).map((o) => o.value);
      } else {
        values[f.name] = String(fd.get(f.name) || '').trim();
      }
    });
    if (opts.onSubmit(values) !== false) closeModal();
  });
  const first = form.querySelector('input,textarea,select');
  if (first) first.focus();
}

function confirmDelete(label, name, fn) {
  openModal(`
    <div class="modal-head"><h3>تأكيد الحذف</h3><button class="icon-btn" data-close type="button">✕</button></div>
    <div class="modal-body"><p>هل تريد حذف <b>${esc(name || '')}</b> (${esc(label)})؟ لا يمكن الرجوع بعد الحفظ.</p></div>
    <div class="modal-foot end">
      <button class="btn ghost" data-close type="button">إلغاء</button>
      <button class="btn danger" id="confirm-del" type="button">حذف</button>
    </div>`);
  $('#confirm-del').addEventListener('click', () => { closeModal(); fn(); });
}

/* ---------------- بطاقة الشخص ---------------- */
function openPersonCard(id) {
  const p = personById(id);
  if (!p) return;
  const d = deptById(p.deptId);
  const mine = tasksOf(p.id);
  const open = mine.filter((t) => t.status !== 'done');
  const html = `
    <div class="modal-head">
      <div style="display:flex;align-items:center;gap:10px">
        <div class="big-avatar" style="background:${d?.color || '#8fa3b8'}">${esc(initials(p.name))}</div>
        <div>
          <h3>${esc(p.name)}</h3>
          <div class="muted">${esc(p.title || '')} · ${esc(d?.name || 'بدون قسم')}</div>
        </div>
      </div>
      <button class="icon-btn" data-close type="button">✕</button>
    </div>
    <div class="modal-body">
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        <span class="badge ${KIND[p.kind].cls}">${KIND[p.kind].ar}</span>
        <span class="badge">${esc(p.status)}</span>
        <span class="badge">${open.length} مهمة مفتوحة</span>
      </div>

      <div class="section-title">المسؤوليات</div>
      ${p.responsibilities && p.responsibilities.length
        ? `<ul style="margin:0;padding-inline-start:18px;font-size:13.5px">${p.responsibilities.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`
        : '<p class="muted">لا مسؤوليات مسجلة.</p>'}

      <div class="section-title">المهام الحالية</div>
      ${open.length ? open.map((t) => `
        <div class="task-line" data-task="${t.id}">
          <span class="t"><span class="status-dot" style="background:${STATUS[t.status].color};margin-inline-end:6px"></span>${esc(t.title)}</span>
          <span class="muted">${t.due ? fmtDate(t.due) : 'بدون موعد'}</span>
        </div>`).join('') : '<p class="muted">لا مهام مفتوحة.</p>'}

      <div class="section-title">آخر تحديث</div>
      <p style="font-size:13.5px">${esc(p.lastUpdate?.text || 'لا تحديث بعد.')} <span class="muted">${p.lastUpdate?.at ? '· ' + fmtDateTime(p.lastUpdate.at) : ''}</span></p>

      <div class="field" style="margin-top:14px">
        <label for="p-status">حالة التوفر (تُضبط يدويًا — لا يوجد مصدر حقيقي متصل)</label>
        <select id="p-status">${AVAIL.map((s) => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn primary" id="p-assign" type="button">إسناد مهمة</button>
      ${S.role === 'owner' ? '<button class="btn" id="p-edit" type="button">تعديل البيانات</button>' : ''}
      ${S.role === 'owner' ? '<button class="btn danger" id="p-del" type="button">حذف</button>' : ''}
      <button class="btn ghost" data-close type="button">إغلاق</button>
    </div>`;
  openModal(html);
  $$('#modalRoot [data-task]').forEach((el) => el.addEventListener('click', () => openTaskModal(el.dataset.task)));
  $('#p-status').addEventListener('change', (e) => {
    p.status = e.target.value;
    save(); rebuildOffice(); renderTeam(); renderOffice2DIfVisible();
    toast('تم تحديث حالة ' + p.name + ' إلى ' + p.status, 'ok');
  });
  $('#p-assign').addEventListener('click', () => openTaskForm(null, { ownerId: p.id, deptId: p.deptId }));
  const editBtn = $('#p-edit');
  if (editBtn) editBtn.addEventListener('click', () => openPersonForm(p.id));
  const delBtn = $('#p-del');
  if (delBtn) delBtn.addEventListener('click', () => {
    closeModal();
    confirmDelete('عضو', p.name, () => {
      S.people = S.people.filter((x) => x.id !== p.id);
      S.tasks.forEach((t) => { if (t.ownerId === p.id) t.ownerId = S.people[0]?.id || ''; });
      save(); renderAll(); toast('تم حذف العضو', 'ok');
    });
  });
}

/* ---------------- بطاقة المهمة ---------------- */
function openTaskModal(id) {
  const t = S.tasks.find((x) => x.id === id);
  if (!t) return;
  const owner = personById(t.ownerId);
  const dept = deptById(t.deptId);
  const project = projectById(t.projectId);
  const late = isOverdue(t);
  const editable = can.editTask(t);
  const history = (t.history || []).slice().reverse();
  const html = `
    <div class="modal-head">
      <div>
        <h3>${esc(t.title)}</h3>
        <div class="muted">${esc(project?.name || 'بدون مشروع')} · ${esc(dept?.name || '')}</div>
      </div>
      <button class="icon-btn" data-close type="button">✕</button>
    </div>
    <div class="modal-body">
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
        <span class="badge" style="color:${STATUS[t.status].color};border-color:${STATUS[t.status].color}44">${STATUS[t.status].ar}</span>
        <span class="badge">${esc(owner?.name || 'بدون مسؤول')}</span>
        <span class="badge ${late ? 'demo' : ''}">${t.due ? (late ? 'متأخرة · ' : 'الموعد: ') + fmtDate(t.due) : 'بدون موعد'}</span>
      </div>
      <div class="kv"><span class="muted">المخرج المطلوب</span><span>${esc(t.deliverable || 'غير محدد')}</span></div>
      <div class="kv"><span class="muted">مسؤول التسليم</span><span>${esc(owner?.name || 'غير محدد')}</span></div>

      <div class="section-title">سجل التسليم والانتقالات</div>
      ${history.length ? `<div class="timeline">${history.map((h) => `
        <div class="tl-item">
          ${esc(describeHistory(h))}
          <span class="when">${fmtDateTime(h.at)}</span>
        </div>`).join('')}</div>` : '<p class="muted">لا سجل بعد.</p>'}
    </div>
    <div class="modal-foot">
      ${editable && t.status === 'new' ? '<button class="btn primary" id="t-start" type="button">ابدأ التنفيذ</button>' : ''}
      ${editable && t.status === 'in_progress' ? '<button class="btn primary" id="t-review" type="button">أرسل للمراجعة</button>' : ''}
      ${editable && t.status === 'review' ? '<button class="btn primary" id="t-done" type="button">اعتمدها مكتملة</button><button class="btn" id="t-back" type="button">إرجاع للتنفيذ</button>' : ''}
      ${editable && t.status === 'done' ? '<button class="btn" id="t-reopen" type="button">إعادة فتح</button>' : ''}
      ${editable ? '<button class="btn" id="t-handoff" type="button">نقل لقسم آخر</button>' : ''}
      ${S.role === 'owner' ? '<button class="btn ghost" id="t-edit" type="button">تعديل</button>' : ''}
      ${S.role === 'owner' ? '<button class="btn danger" id="t-del" type="button">حذف</button>' : ''}
      <button class="btn ghost" data-close type="button">إغلاق</button>
    </div>`;
  openModal(html, { wide: true });

  const bind = (sel, fn) => { const el = $(sel); if (el) el.addEventListener('click', fn); };
  bind('#t-start', () => moveTask(t.id, 'in_progress', 'بدء التنفيذ'));
  bind('#t-review', () => moveTask(t.id, 'review', 'تسليم للمراجعة'));
  bind('#t-done', () => moveTask(t.id, 'done', 'اعتماد المخرج كمكتمل'));
  bind('#t-back', () => moveTask(t.id, 'in_progress', 'إرجاع للتنفيذ بعد المراجعة'));
  bind('#t-reopen', () => moveTask(t.id, 'in_progress', 'إعادة فتح المهمة'));
  bind('#t-handoff', () => openHandoffForm(t.id));
  bind('#t-edit', () => openTaskForm(t.id));
  bind('#t-del', () => {
    closeModal();
    confirmDelete('مهمة', t.title, () => {
      S.tasks = S.tasks.filter((x) => x.id !== t.id);
      save(); renderAll(); toast('تم حذف المهمة', 'ok');
    });
  });
}

function describeHistory(h) {
  const pn = (id) => personById(id)?.name || 'شخص';
  const dn = (id) => deptById(id)?.name || 'قسم';
  if (h.type === 'create') return 'تم إنشاء المهمة';
  if (h.type === 'status') return `الحالة: ${STATUS[h.from]?.ar || h.from} ← ${STATUS[h.to]?.ar || h.to}${h.note ? ' — ' + h.note : ''}`;
  if (h.type === 'handoff') return `تسليم من ${pn(h.fromPersonId)} (${dn(h.fromDeptId)}) إلى ${pn(h.toPersonId)} (${dn(h.toDeptId)}) — اتسلّم: ${h.what || 'غير محدد'} · الخطوة الجاية: ${h.next || 'غير محددة'}`;
  if (h.type === 'edit') return 'تم تعديل بيانات المهمة';
  return 'تحديث';
}

/* ---------------- نماذج الإضافة والتعديل ---------------- */
function openPersonForm(id) {
  const p = id ? personById(id) : null;
  formModal({
    title: p ? 'تعديل عضو' : 'إضافة عضو فريق',
    submitLabel: p ? 'حفظ' : 'إضافة',
    fields: [
      { name: 'name', label: 'الاسم', value: p?.name || '', required: true, placeholder: 'مثال: مسؤول التسويق' },
      { name: 'title', label: 'المسمى الوظيفي', value: p?.title || '', placeholder: 'مثال: مسؤول الحملات' },
      { name: 'deptId', label: 'القسم', type: 'select', value: p?.deptId || S.departments[0]?.id, options: S.departments.map((d) => ({ value: d.id, label: d.name })) },
      { name: 'kind', label: 'نوع الحساب', type: 'select', value: p?.kind || 'demo', options: Object.keys(KIND).map((k) => ({ value: k, label: KIND[k].ar })) },
      { name: 'status', label: 'حالة التوفر (يدوية)', type: 'select', value: p?.status || 'متاح', options: AVAIL.map((a) => ({ value: a, label: a })) },
      { name: 'resp', label: 'المسؤوليات', type: 'textarea', value: (p?.responsibilities || []).join('\n'), hint: 'كل مسؤولية في سطر.' },
    ],
    note: 'الشخصية التجريبية للعرض فقط ولا تُحسب كموظف حقيقي. مساعد AI لا يُعرض كمنفّذ إلا إذا كان متصلًا فعليًا.',
    onSubmit: (v) => {
      if (!v.name) { toast('الاسم مطلوب', 'err'); return false; }
      const responsibilities = v.resp.split('\n').map((s) => s.trim()).filter(Boolean);
      if (p) {
        Object.assign(p, { name: v.name, title: v.title, deptId: v.deptId, kind: v.kind, status: v.status, responsibilities });
        toast('تم تعديل بيانات العضو', 'ok');
      } else {
        const np = { id: uid('u'), name: v.name, title: v.title, deptId: v.deptId, kind: v.kind, status: v.status, responsibilities, lastUpdate: { text: 'تمت الإضافة من الإعدادات.', at: nowISO() } };
        S.people.push(np);
        S.demo = false;
        toast('تمت إضافة ' + v.name, 'ok');
      }
      save(); renderAll();
    },
  });
}

function openTaskForm(taskId, preset = {}) {
  const t = taskId ? S.tasks.find((x) => x.id === taskId) : null;
  if (!S.people.length) { toast('أضف عضو فريق الأول', 'err'); return; }
  if (!S.projects.length) { toast('أضف مشروع الأول من الإعدادات', 'err'); return; }
  formModal({
    title: t ? 'تعديل مهمة' : 'مهمة جديدة',
    submitLabel: t ? 'حفظ' : 'إنشاء المهمة',
    fields: [
      { name: 'title', label: 'عنوان المهمة', value: t?.title || '', required: true },
      { name: 'projectId', label: 'المشروع', type: 'select', value: t?.projectId || S.projects[0]?.id, options: S.projects.map((p) => ({ value: p.id, label: p.name })) },
      { name: 'ownerId', label: 'مسؤول التسليم (شخص واحد)', type: 'select', value: t?.ownerId || preset.ownerId || S.people[0].id, options: S.people.map((p) => ({ value: p.id, label: p.name + ' — ' + (deptById(p.deptId)?.name || '') })) },
      { name: 'due', label: 'الموعد', type: 'date', value: t?.due || todayISO() },
      { name: 'status', label: 'الحالة', type: 'select', value: t?.status || 'new', options: STATUS_ORDER.map((s) => ({ value: s, label: STATUS[s].ar })) },
      { name: 'deliverable', label: 'المخرج المطلوب', type: 'textarea', value: t?.deliverable || '', hint: 'إيه اللي المفروض يتسلّم بالظبط.' },
    ],
    onSubmit: (v) => {
      if (!v.title) { toast('عنوان المهمة مطلوب', 'err'); return false; }
      const owner = personById(v.ownerId);
      if (t) {
        Object.assign(t, { title: v.title, projectId: v.projectId, ownerId: v.ownerId, deptId: owner?.deptId || t.deptId, due: v.due, status: v.status, deliverable: v.deliverable });
        t.history.push({ at: nowISO(), type: 'edit', byRole: S.role, what: 'تعديل بيانات المهمة' });
        toast('تم تعديل المهمة', 'ok');
      } else {
        const nt = { id: uid('t'), title: v.title, projectId: v.projectId, ownerId: v.ownerId, deptId: owner?.deptId || S.departments[0]?.id, due: v.due, status: v.status, deliverable: v.deliverable, history: [{ at: nowISO(), type: 'create', byRole: S.role, what: 'إنشاء المهمة' }] };
        S.tasks.push(nt);
        S.demo = false;
        toast('تمت إضافة المهمة وإسنادها لـ ' + (owner?.name || ''), 'ok');
      }
      save(); renderAll();
    },
  });
}

function openHandoffForm(taskId) {
  const t = S.tasks.find((x) => x.id === taskId);
  if (!t) return;
  const options = S.people.filter((p) => p.id !== t.ownerId).map((p) => ({ value: p.id, label: p.name + ' — ' + (deptById(p.deptId)?.name || '') }));
  if (!options.length) { toast('محتاج عضو تاني عشان تنقل المهمة', 'err'); return; }
  formModal({
    title: 'نقل مهمة لقسم آخر',
    submitLabel: 'سجّل التسليم وانقل',
    fields: [
      { name: 'toPersonId', label: 'المسؤول الجديد (الخطوة الجاية عليه)', type: 'select', value: options[0].value, options },
      { name: 'what', label: 'إيه اللي اتسلّم', type: 'textarea', value: '', placeholder: 'مثال: ٣ بانرات جاهزة + الملف المصدري' },
      { name: 'next', label: 'الخطوة الجاية', type: 'textarea', value: '', placeholder: 'مثال: مراجعة الألوان قبل النشر' },
    ],
    note: 'هيتسجل في سجل المهمة: مين سلّم، إيه اللي اتسلّم، ومين عليه الخطوة الجاية.',
    onSubmit: (v) => {
      const to = personById(v.toPersonId);
      if (!to) return false;
      t.history.push({
        at: nowISO(), type: 'handoff', byRole: S.role,
        fromPersonId: t.ownerId, fromDeptId: t.deptId,
        toPersonId: to.id, toDeptId: to.deptId,
        what: v.what, next: v.next,
      });
      t.ownerId = to.id;
      t.deptId = to.deptId;
      save(); renderAll();
      toast('اتنقلت لـ ' + to.name + ' واتسجل التسليم', 'ok');
    },
  });
}

function openDeptPanel(id) {
  if (id === 'meeting' || id === 'reception' || id === 'owner') {
    const names = { meeting: 'غرفة الاجتماعات', reception: 'الاستقبال', owner: 'مكتب المالك' };
    openModal(`
      <div class="modal-head"><h3>${names[id]}</h3><button class="icon-btn" data-close type="button">✕</button></div>
      <div class="modal-body">
        <p class="muted">${id === 'meeting' ? 'مساحة للمراجعات وقرارات المالك.' : id === 'reception' ? 'نقطة استقبال العملاء والزوار.' : 'مكان صاحب المقر — منه بتدير الإعدادات.'}</p>
      </div>
      <div class="modal-foot end"><button class="btn" data-close type="button">إغلاق</button></div>`);
    return;
  }
  const d = deptById(id);
  if (!d) return;
  const people = S.people.filter((p) => p.deptId === id);
  const tasks = deptTasks(id);
  const byStatus = STATUS_ORDER.map((s) => ({ s, items: tasks.filter((t) => t.status === s) })).filter((g) => g.items.length);
  openModal(`
    <div class="modal-head">
      <div style="display:flex;align-items:center;gap:8px"><span style="width:12px;height:12px;border-radius:4px;background:${esc(d.color)}"></span><h3>${esc(d.name)}</h3></div>
      <button class="icon-btn" data-close type="button">✕</button>
    </div>
    <div class="modal-body">
      <div class="section-title">الفريق (${people.length})</div>
      ${people.length ? `<div class="people-chips">${people.map((p) => `<button class="pchip" type="button" data-person="${p.id}"><span class="dot" style="background:${AVAIL_COLOR[p.status] || '#7f8ea3'}"></span>${esc(p.name)}</button>`).join('')}</div>` : '<p class="muted">لا أعضاء في القسم.</p>'}
      <div class="section-title">المهام (${tasks.length})</div>
      ${byStatus.length ? byStatus.map((g) => `
        <div style="margin-bottom:8px">
          <div class="muted" style="font-size:11.5px;margin-bottom:4px">${STATUS[g.s].ar} (${g.items.length})</div>
          ${g.items.map((t) => `<div class="task-line" data-task="${t.id}"><span class="t">${esc(t.title)}</span><span class="muted">${esc(personById(t.ownerId)?.name || '')}</span></div>`).join('')}
        </div>`).join('') : '<p class="muted">لا مهام.</p>'}
    </div>
    <div class="modal-foot">
      <button class="btn primary" id="d-assign" type="button">مهمة للقسم</button>
      ${S.role === 'owner' ? `<button class="btn ghost" id="d-edit" type="button">تعديل القسم</button>` : ''}
      <button class="btn ghost" data-close type="button">إغلاق</button>
    </div>`, { wide: true });
  $$('#modalRoot [data-person]').forEach((b) => b.addEventListener('click', () => openPersonCard(b.dataset.person)));
  $$('#modalRoot [data-task]').forEach((el) => el.addEventListener('click', () => openTaskModal(el.dataset.task)));
  $('#d-assign').addEventListener('click', () => {
    const first = people[0];
    if (!first) { toast('القسم مفيهوش أعضاء — ضيف عضو الأول', 'err'); return; }
    openTaskForm(null, { ownerId: first.id, deptId: id });
  });
  const de = $('#d-edit');
  if (de) de.addEventListener('click', () => openDeptForm(id));
}

function openDeptForm(id) {
  const d = id ? deptById(id) : null;
  formModal({
    title: d ? 'تعديل قسم' : 'إضافة قسم',
    submitLabel: d ? 'حفظ' : 'إضافة',
    fields: [
      { name: 'name', label: 'اسم القسم', value: d?.name || '', required: true },
      { name: 'color', label: 'لون القسم', type: 'color', value: d?.color || '#4aa3ff' },
    ],
    onSubmit: (v) => {
      if (!v.name) { toast('اسم القسم مطلوب', 'err'); return false; }
      if (d) { d.name = v.name; d.color = v.color; }
      else {
        const n = S.departments.length;
        S.departments.push({ id: uid('d'), name: v.name, color: v.color, pos: [-8 + (n % 3) * 4, 3.6 + Math.floor(n / 3) * 2.4] });
        S.demo = false;
      }
      save(); renderAll(); toast('تم حفظ القسم', 'ok');
    },
  });
}

function openProjectForm() {
  formModal({
    title: 'إضافة مشروع',
    submitLabel: 'إضافة',
    fields: [{ name: 'name', label: 'اسم المشروع', value: '', required: true }],
    onSubmit: (v) => {
      if (!v.name) return false;
      S.projects.push({ id: uid('p'), name: v.name });
      if (!S.office.clientProjectId) S.office.clientProjectId = S.projects[0].id;
      save(); renderAll(); toast('تمت إضافة المشروع', 'ok');
    },
  });
}

function openLeadForm(id) {
  const l = id ? leadById(id) : null;
  formModal({
    title: l ? 'تعديل عميل محتمل' : 'عميل محتمل جديد',
    submitLabel: 'حفظ',
    fields: [
      { name: 'name', label: 'الاسم / الشركة', value: l?.name || '', required: true },
      { name: 'contact', label: 'جهة التواصل', value: l?.contact || '' },
      { name: 'stage', label: 'المرحلة', type: 'select', value: l?.stage || 'جديد', options: STAGES.map((s) => ({ value: s, label: s })) },
      { name: 'lastContact', label: 'آخر تواصل', type: 'date', value: l?.lastContact || todayISO() },
      { name: 'nextAction', label: 'الإجراء التالي', value: l?.nextAction || '' },
      { name: 'nextDate', label: 'موعد الإجراء التالي', type: 'date', value: l?.nextDate || todayISO() },
    ],
    onSubmit: (v) => {
      if (!v.name) return false;
      if (l) Object.assign(l, v);
      else S.leads.push({ id: uid('l'), ...v });
      save(); renderLeads(); toast('تم حفظ العميل المحتمل', 'ok');
    },
  });
}

function openOfficeForm() {
  formModal({
    title: 'تعديل المقر',
    submitLabel: 'حفظ',
    fields: [
      { name: 'name', label: 'اسم الشركة أو المشروع', value: S.office.name, required: true },
      { name: 'accent', label: 'اللون الأساسي', type: 'color', value: S.office.accent },
      { name: 'bg', label: 'لون الخلفية', type: 'color', value: S.office.bg },
      { name: 'goals', label: 'أهداف المقر', type: 'checks', value: S.office.goals, options: GOALS },
    ],
    onSubmit: (v) => {
      if (!v.name) return false;
      S.office.name = v.name;
      S.office.accent = v.accent;
      S.office.bg = v.bg;
      S.office.goals = v.goals;
      S.demo = false;
      save(); renderAll(); toast('تم حفظ إعدادات المقر', 'ok');
    },
  });
}

/* ---------------- الحركة والبيانات ---------------- */
function moveTask(id, to, note) {
  const t = S.tasks.find((x) => x.id === id);
  if (!t) return;
  const from = t.status;
  if (from === to) return;
  t.status = to;
  t.history.push({ at: nowISO(), type: 'status', from, to, byRole: S.role, note });
  save(); renderAll();
  toast('المهمة بقت: ' + STATUS[to].ar, 'ok');
  if ($('.modal-backdrop')) openTaskModal(id);
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'maqarr-backup-' + todayISO() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('تم تصدير نسخة JSON', 'ok');
}

function importJSON(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!data || data.version !== 1 || !Array.isArray(data.people) || !Array.isArray(data.tasks)) throw new Error('ملف غير متوافق');
      S = data;
      save(); renderAll();
      toast('تم استيراد البيانات', 'ok');
    } catch (err) {
      toast('تعذر الاستيراد: ' + err.message, 'err');
    }
  };
  reader.readAsText(file);
}

/* ---------------- التشغيل ---------------- */
function renderAll() {
  syncTheme();
  renderNavChips();
  renderBoard();
  renderTeam();
  renderLeads();
  renderTodayCount();
  if (S.role === 'owner') renderSettings();
  const officeActive = $('#view-office').classList.contains('active');
  if (officeActive) {
    if (use2d) renderOffice2D();
    else { ensureScene(); rebuildOffice(); }
  }
}

function renderOffice2DIfVisible() {
  if (use2d && $('#view-office').classList.contains('active')) renderOffice2D();
}

function init() {
  $('#roleSelect').addEventListener('change', (e) => {
    S.role = e.target.value;
    if (S.role === 'team' && !S.currentPersonId) S.currentPersonId = S.people[0]?.id;
    save();
    syncTheme();
    renderAll();
    if (S.role === 'client') switchView('tasks');
    toast('أنت الآن داخل كـ: ' + ({ owner: 'المالك', team: 'فريق', client: 'عميل' })[S.role], 'ok');
  });

  $$('.tab').forEach((tab) => tab.addEventListener('click', () => switchView(tab.dataset.view)));
  $('#todayBtn').addEventListener('click', openTodayPanel);
  $('#toggle2d').addEventListener('click', () => set2D(!use2d));
  $('#newTaskBtn').addEventListener('click', () => openTaskForm(null));
  $('#newPersonBtn').addEventListener('click', () => openPersonForm(null));
  $('#newLeadBtn').addEventListener('click', () => openLeadForm(null));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  set2D(use2d);
  renderAll();
  if (!localStorage.getItem('maqarr.seen')) {
    localStorage.setItem('maqarr.seen', '1');
    toast('مرحبًا — البيانات الحالية تجريبية وقابلة للتعديل من الإعدادات', 'ok');
  }
}

document.addEventListener('DOMContentLoaded', init);
