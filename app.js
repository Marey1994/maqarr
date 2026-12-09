/* مقر العمل — مكتب افتراضي ثلاثي الأبعاد */
import * as THREE from './three.module.min.js';
import { LIVE, PROVIDERS, openDeskChat, closeDeskChat, renderLiveHud } from './live.js';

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
  const chips = [{ id: 'all', name: 'كل المكاتب' }, { id: 'team', name: 'مكاتب الفريق (2D)' }]
    .concat(LIVE.desks.map((d) => ({ id: d.id, name: d.name })));
  $('#navChips').innerHTML = chips.map((c) => `<button class="chip" type="button" data-focus="${c.id}">${esc(c.name)}</button>`).join('');
  $$('#navChips .chip').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.focus;
    if (id === 'all') { if (use2d) set2D(false); focusOn([0, 0, 0]); return; }
    if (id === 'team') { set2D(true); return; }
    const desk = LIVE.desk(id);
    if (!desk) return;
    if (use2d) { openDesk(id); return; }
    focusOn([desk.x, 0, desk.z]);
    openDesk(id);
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
let cam = { radius: 25, theta: 0.06, phi: 1.02, target: new THREE.Vector3(0, 1.1, 1.0), want: null };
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
  scene.background = new THREE.Color(S.office.bg || '#0b1420');
  scene.fog = new THREE.Fog(new THREE.Color(S.office.bg || '#0b1420'), 46, 96);

  camera = new THREE.PerspectiveCamera(32, (host.clientWidth || 800) / (host.clientHeight || 600), 0.1, 260);
  raycaster = new THREE.Raycaster();

  scene.add(buildRoom());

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

function skylineTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 384;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, '#0d1a2b');
  sky.addColorStop(0.55, '#16304a');
  sky.addColorStop(1, '#1d3d5c');
  x.fillStyle = sky; x.fillRect(0, 0, 1024, 384);
  x.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 60; i++) {
    x.globalAlpha = 0.25 + Math.random() * 0.6;
    x.fillRect(Math.random() * 1024, Math.random() * 150, 2, 2);
  }
  x.globalAlpha = 1;
  let px = -20;
  const cols = ['#33506e', '#3b5c7d', '#2c455f', '#456b90'];
  while (px < 1030) {
    const w = 46 + Math.random() * 54;
    const h = 90 + Math.random() * 210;
    x.fillStyle = cols[Math.floor(Math.random() * cols.length)];
    x.fillRect(px, 384 - h, w, h);
    x.fillStyle = 'rgba(255,226,150,.85)';
    for (let wy = 384 - h + 12; wy < 372; wy += 18) {
      for (let wx = px + 8; wx < px + w - 10; wx += 16) {
        if (Math.random() > 0.45) x.fillRect(wx, wy, 6, 8);
      }
    }
    px += w + 8 + Math.random() * 12;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function buildRoom() {
  const g = new THREE.Group();

  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#1b2836'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#213244'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128);
  x.strokeStyle = 'rgba(120,175,220,.16)'; x.lineWidth = 2;
  x.strokeRect(1, 1, 126, 126); x.strokeRect(129, 129, 126, 126);
  x.strokeRect(1, 129, 126, 126); x.strokeRect(129, 1, 126, 126);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(17, 13);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 19),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.06 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData = { pick: 'floor' };
  g.add(floor);

  const base = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.5, 19.6), new THREE.MeshStandardMaterial({ color: 0x0a1017, roughness: 1 }));
  base.position.y = -0.26;
  g.add(base);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x18232f, roughness: 0.95, metalness: 0.02 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(24.4, 9.5, 0.5), wallMat);
  back.position.set(0, 4.75, -9.6);
  g.add(back);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.5, 9.5, 19.4), wallMat);
  left.position.set(-12.1, 4.75, 0);
  g.add(left);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.5, 9.5, 19.4), wallMat);
  right.position.set(12.1, 4.75, 0);
  g.add(right);

  // الشباك اللي بيطل على المدينة
  const win = new THREE.Mesh(new THREE.PlaneGeometry(17, 6), new THREE.MeshBasicMaterial({ map: skylineTexture() }));
  win.position.set(0, 4.9, -9.32);
  g.add(win);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x22303d, roughness: 0.7, metalness: 0.3 });
  const mkBar = (w, h, px, py) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), frameMat);
    bar.position.set(px, py, -9.2);
    g.add(bar);
  };
  mkBar(17.6, 0.28, 0, 8.05);
  mkBar(17.6, 0.28, 0, 1.85);
  mkBar(0.22, 6.4, -8.85, 4.95);
  mkBar(0.22, 6.4, 8.85, 4.95);
  mkBar(0.14, 6.2, 0, 4.95);
  mkBar(0.14, 6.2, -4.4, 4.95);
  mkBar(0.14, 6.2, 4.4, 4.95);

  // إضاءة دافية
  const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x1d2a38, 1.05);
  g.add(hemi);
  const key = new THREE.DirectionalLight(0xfff2d8, 1.45);
  key.position.set(6, 14, 9);
  g.add(key);
  const warm = new THREE.PointLight(0xffb86b, 60, 26, 2);
  warm.position.set(-5, 5.5, 3);
  g.add(warm);
  const warm2 = new THREE.PointLight(0xffd9a0, 50, 26, 2);
  warm2.position.set(5.5, 5.5, -1);
  g.add(warm2);
  const cool = new THREE.PointLight(0x9ec8ff, 40, 30, 2);
  cool.position.set(0, 4.5, -8);
  g.add(cool);

  // زرع
  const plant = (px, pz, s) => {
    const grp = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xb4663d, roughness: 0.85 }));
    pot.position.y = 0.25;
    grp.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d4f, roughness: 0.75 });
    [[0, 0.95, 0, 0.55], [-0.3, 0.8, 0.12, 0.38], [0.3, 0.85, -0.1, 0.4], [0.05, 1.25, 0.05, 0.32]].forEach(([lx, ly, lz, lr]) => {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(lr, 1), leafMat);
      leaf.position.set(lx, ly, lz);
      grp.add(leaf);
    });
    grp.position.set(px, 0, pz);
    grp.scale.setScalar(s || 1);
    g.add(grp);
  };
  // نجف معلّق
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x2a3542 });
  [[-6, 5.6], [0, 5.0], [6, 5.6]].forEach(([lx, lz]) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.6, 6), cordMat);
    cord.position.set(lx, 7.9, lz);
    g.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd9a0, emissiveIntensity: 1.2 }));
    bulb.position.set(lx, 6.5, lz);
    g.add(bulb);
    const pl = new THREE.PointLight(0xffe6bd, 22, 14, 2);
    pl.position.set(lx, 5.6, lz);
    g.add(pl);
  });

  // سجادة وسط المكتب
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(8.2, 48),
    new THREE.MeshStandardMaterial({ color: 0x152232, transparent: true, opacity: 0.55, roughness: 1 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.008, -0.6);
  g.add(rug);

  plant(-11.4, -8.2, 1.15);
  plant(11.4, -8.2, 1.15);
  plant(-11.6, 6.4, 0.95);
  plant(11.6, 6.4, 0.95);
  plant(-8.4, 8.4, 0.8);
  plant(8.4, 8.4, 0.8);

  return g;
}

function buildDesk(desk, index) {
  const g = new THREE.Group();
  const big = !!desk.big;
  const sc = big ? 1.5 : 1.14;
  const topMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55, metalness: 0.08 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xcdd7e1, roughness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.6, metalness: 0.25 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 1.02), topMat);
  top.position.y = 0.76;
  g.add(top);
  [[-0.95, -0.42], [0.95, -0.42], [-0.95, 0.42], [0.95, 0.42]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), legMat);
    leg.position.set(lx, 0.38, lz);
    g.add(leg);
  });

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.05), darkMat);
  screen.position.set(0, 1.16, -0.26);
  screen.rotation.x = -0.06;
  g.add(screen);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.36),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(desk.color), transparent: true, opacity: 0.85 })
  );
  glow.position.set(0, 1.16, -0.232);
  glow.rotation.x = -0.06;
  g.add(glow);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.08), darkMat);
  stand.position.set(0, 0.94, -0.3);
  g.add(stand);

  const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0xe3e9f0, roughness: 0.7 }));
  keyboard.position.set(0, 0.83, 0.06);
  g.add(keyboard);
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe3e9f0, roughness: 0.7 }));
  mouse.position.set(0.42, 0.83, 0.06);
  mouse.scale.y = 0.7;
  g.add(mouse);

  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.11, 12), new THREE.MeshStandardMaterial({ color: 0xd8dee6 }));
  mug.position.set(-0.62, 0.87, 0.16);
  g.add(mug);

  // كرسي
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 0.56), darkMat);
  seat.position.y = 0.5;
  chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.09), darkMat);
  back.position.set(0, 0.82, 0.28);
  chair.add(back);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), legMat);
  pole.position.y = 0.26;
  chair.add(pole);
  chair.position.set(0, 0, 0.95);
  g.add(chair);

  // الشخصية
  const skinTones = ['#e8c9a8', '#d9a97e', '#c78a5a', '#f0d3b6', '#b9793f', '#e6b98d'];
  const shirt = new THREE.Color(desk.color).lerp(new THREE.Color(0xffffff), 0.15);
  const person = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.5, 14), new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.7 }));
  body.position.y = 0.86;
  person.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), new THREE.MeshStandardMaterial({ color: skinTones[index % skinTones.length], roughness: 0.75 }));
  head.position.y = 1.2;
  person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.9 }));
  hair.position.y = 1.22;
  person.add(hair);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.4, 8), new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.75 }));
  armL.position.set(-0.24, 0.92, 0.12);
  armL.rotation.x = -0.7;
  person.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.24;
  person.add(armR);
  person.position.set(0, 0, 0.72);
  person.userData = { pick: 'char', phase: index * 0.9 };
  g.add(person);

  // هالة أرضية
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.32, 40),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(desk.color), transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.015;
  g.add(ring);

  if (big) {
    const podium = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.5), new THREE.MeshStandardMaterial({ color: 0x22303d, roughness: 0.8 }));
    podium.position.y = 0.08;
    g.add(podium);
    const lamp = new THREE.PointLight(0xffd9a0, 18, 8, 2);
    lamp.position.set(0, 1.9, 0);
    g.add(lamp);
  }

  g.scale.setScalar(sc);
  g.position.set(desk.x, 0, desk.z);
  g.rotation.y = desk.rot || 0;
  g.userData = { pick: 'desk', id: desk.id };
  return g;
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

  scene.background = new THREE.Color(S.office.bg || '#0b1420');
  if (scene.fog) scene.fog.color = new THREE.Color(S.office.bg || '#0b1420');

  LIVE.desks.forEach((desk, i) => {
    const grp = buildDesk(desk, i);
    dynamicGroup.add(grp);
    const st = LIVE.status(desk);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'lbl desk-lbl' + (desk.big ? ' big' : '');
    el.innerHTML = `<span class="dot" style="background:${st.color}"></span><b>${esc(desk.name)}</b><span class="lbl-status">${esc(st.text)}</span>`;
    el.addEventListener('click', () => openDesk(desk.id));
    labels.appendChild(el);
    labelEntries.push({ el, obj: grp, offset: desk.big ? 2.35 : 1.95, kind: 'desk', deskId: desk.id, status: st.text });
  });

  renderLiveHud();
}

function openDesk(id) {
  const desk = LIVE.desk(id);
  if (!desk) return;
  if (desk.provider === 'owner') { openTodayPanel(); return; }
  openDeskChat(id);
}

function focusOn(pos) {
  if (!cam) return;
  const [x, , z] = pos;
  cam.want = { target: new THREE.Vector3(x, 0.9, z), radius: (x === 0 && z === 0) ? 25 : 12 };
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
    if (pick === 'desk') return openDesk(id);
    if (pick === 'char') {
      const desk = LIVE.desks.find((d) => Math.abs(d.x - o.parent.position.x) < 0.2 && Math.abs(d.z - o.parent.position.z) < 0.2);
      if (desk) return openDesk(desk.id);
      return;
    }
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
    if (o.userData?.pick === 'char') {
      o.position.y = Math.sin(t * 1.5 + (o.userData.phase || 0)) * 0.02;
    }
  });
  labelEntries.forEach((e) => {
    if (!e.deskId) return;
    const d = LIVE.desk(e.deskId);
    const st = d ? LIVE.status(d) : null;
    if (st && st.text !== e.status) {
      e.status = st.text;
      const stEl = e.el.querySelector('.lbl-status');
      const dot = e.el.querySelector('.dot');
      if (stEl) stEl.textContent = st.text;
      if (dot) dot.style.background = st.color;
      e.el.classList.toggle('typing', st.key === 'typing');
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
  const deskCards = LIVE.desks.map((desk) => {
    const st = LIVE.status(desk);
    return `
      <div class="map-card desk-card">
        <h4><span class="swatch" style="background:${esc(desk.color)}"></span>${esc(desk.name)}
          <span class="muted">· ${esc(st.text)}</span></h4>
        <p class="muted">${esc(PROVIDERS[desk.provider]?.label || '')}</p>
        <div style="margin-top:8px"><button class="btn ghost small" type="button" data-desk="${desk.id}">${desk.provider === 'owner' ? 'لوحة اليوم' : 'افتح الشات'}</button></div>
      </div>`;
  }).join('');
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
      ${deskCards}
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
  $$('#office2d [data-desk]').forEach((b) => b.addEventListener('click', () => openDesk(b.dataset.desk)));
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
  LIVE.init({
    summary: () => {
      const open = S.tasks.filter((t) => t.status !== 'done');
      const late = S.tasks.filter(isOverdue);
      const review = awaitingOwner();
      return `${open.length} مهمة مفتوحة، ${late.length} متأخرة، و${review.length} بانتظار قرارك.`;
    },
    onChange: () => {
      renderLiveHud();
      renderNavChips();
      if ($('#view-office').classList.contains('active') && !use2d) rebuildOffice();
      else if (use2d) renderOffice2DIfVisible();
      const open = document.querySelector('.drawer');
      if (open) {
        const deskId = open.getAttribute('data-desk');
        if (deskId) {
          const st = LIVE.status(LIVE.desk(deskId));
          const el = open.querySelector('#drawerStatus');
          if (el) el.textContent = st.text;
        }
      }
    },
  });
  closeDeskChat();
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
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeDeskChat(); } });

  set2D(use2d);
  renderAll();
  if (!localStorage.getItem('maqarr.seen')) {
    localStorage.setItem('maqarr.seen', '1');
    toast('مرحبًا — البيانات الحالية تجريبية وقابلة للتعديل من الإعدادات', 'ok');
  }
}

document.addEventListener('DOMContentLoaded', init);
