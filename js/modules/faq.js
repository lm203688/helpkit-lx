/* HelpKit business module: FAQ / knowledge-base entries CRUD + search + Gemini AI drafting + soft limits.
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   ctx.db / ctx.gemini / ctx.settings / ctx.limit are attached by earlier factory modules.
   Manual-entry and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'faq',
  title: 'FAQ',
  order: 70,
  async init(ctx) {
    const api = makeFaq(ctx.config, ctx);
    ctx.faq = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeFaq(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'helpkit_manual_', max: cfg.manualMax || 50 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'helpkit_ai_', max: 20 });
  let editingId = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }

  async function list() {
    const rows = await ctx.db.getAll('faqs');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function add(rec) {
    if (!ctx.pro.isPro() && !manualLimit.canUse()) {
      return { ok: false, error: 'Manual-entry limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
    }
    rec = Object.assign({ source: 'manual', createdAt: nowIso(), updatedAt: nowIso() }, rec);
    const id = await ctx.db.add('faqs', rec);
    manualLimit.recordUsage();
    return { ok: true, id };
  }

  async function update(id, changes) { changes.updatedAt = nowIso(); return ctx.db.update('faqs', id, changes); }
  async function remove(id) { return ctx.db.remove('faqs', id); }

  async function generate(source, opts) {
    opts = opts || {};
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI generation limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const r = await ctx.gemini.extract(source, { apiKey: key, mock: !!opts.mock, provider: 'gemini' });
    if (!r.ok) return r;
    aiLimit.recordUsage();
    return r;
  }

  async function testKey() {
    return (ctx.settings && ctx.settings.getKey())
      ? ctx.gemini.testConnection(ctx.settings.getKey())
      : { ok: false, message: 'No key. Add your Gemini key in Settings.' };
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>FAQ &amp; knowledge base</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($24)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3 data-x="formTitle">New entry</h3>' +
        '<label><span>Question</span><input data-x="question" placeholder="How do returns work?" /></label>' +
        '<label><span>Answer</span><textarea data-x="answer" rows="3" placeholder="Short, direct answer for customers..."></textarea></label>' +
        '<div class="grid2">' +
          '<label><span>Category</span><input data-x="category" placeholder="Shipping" /></label>' +
          '<label><span>Tags</span><input data-x="tags" placeholder="returns, refunds" /></label>' +
        '</div>' +
        '<div class="row"><button class="primary" data-x="save">Save entry</button>' +
        '<button class="ghost" data-x="cancel" hidden>Cancel edit</button></div>' +
        '<p class="muted small" data-x="formNote"></p>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Draft with AI</h3>' +
        '<label><span>Paste source content</span><textarea data-x="aiText" rows="4" placeholder="Paste a support thread, policy text, or product notes here."></textarea></label>' +
        '<div class="row"><button class="primary" data-x="gen">Draft entry</button>' +
        '<button class="ghost" data-x="test">Test key</button>' +
        '<label class="inline"><input data-x="mock" type="checkbox" /> Mock (offline test)</label></div>' +
        '<p class="muted small" data-x="aiStatus">Bring your own key (Settings). Requests go directly to Gemini; we are not in the middle.</p>' +
      '</div>' +
      '<div class="panel narrow">' +
        '<h3>Entries</h3>' +
        '<label><span>Search</span><input data-x="search" placeholder="Search questions, answers, categories" /></label>' +
        '<p class="muted small" data-x="count"></p>' +
        '<div data-x="list"></div>' +
      '</div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — manual: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const clearForm = () => {
      q('question').value = ''; q('answer').value = ''; q('category').value = ''; q('tags').value = '';
      q('formTitle').textContent = 'New entry'; q('cancel').hidden = true;
      q('formNote').textContent = ''; editingId = null;
    };
    const fillForm = (r) => {
      q('question').value = r.question || ''; q('answer').value = r.answer || '';
      q('category').value = r.category || ''; q('tags').value = r.tags || '';
    };
    const save = async () => {
      const rec = {
        question: q('question').value.trim(), answer: q('answer').value.trim(),
        category: q('category').value.trim(), tags: q('tags').value.trim()
      };
      if (!rec.question) { q('formNote').textContent = 'Enter a question.'; return; }
      if (editingId != null) { await update(editingId, rec); q('formNote').textContent = 'Updated.'; }
      else {
        const r = await add(rec);
        if (!r.ok) { q('formNote').textContent = r.error; return; }
        q('formNote').textContent = 'Saved.';
      }
      clearForm(); renderLimits(); renderList();
    };
    const renderList = async () => {
      const rows = await list();
      const needle = q('search').value.trim().toLowerCase();
      const box = q('list');
      const shown = needle
        ? rows.filter((r) => (r.question + ' ' + r.answer + ' ' + r.category + ' ' + r.tags).toLowerCase().includes(needle))
        : rows;
      q('count').textContent = shown.length + ' of ' + rows.length + ' entries';
      if (!shown.length) { box.innerHTML = '<p class="empty">No entries yet. Add one above or draft with AI.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th>Question</th><th>Category</th><th>Answer</th><th></th></tr></thead><tbody>' +
        shown.map((r) => '<tr><td>' + esc(r.question) + '</td><td>' + esc(r.category || '—') + '</td><td>' +
          esc(String(r.answer || '').slice(0, 120)) + '</td><td><button class="btn-inline" data-edit="' + r.id + '">Edit</button>' +
          '<button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', async () => {
        const r = await ctx.db.get('faqs', Number(b.dataset.edit));
        if (!r) return;
        editingId = Number(b.dataset.edit); fillForm(r);
        q('formTitle').textContent = 'Edit entry #' + r.id; q('cancel').hidden = false;
        el.scrollIntoView({ behavior: 'smooth' });
      }));
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this entry?')) return;
        await remove(Number(b.dataset.del)); renderList();
      }));
    };

    q('save').addEventListener('click', save);
    q('cancel').addEventListener('click', () => { clearForm(); });
    q('search').addEventListener('input', renderList);
    q('gen').addEventListener('click', async () => {
      const text = q('aiText').value.trim();
      if (!text) { q('aiStatus').textContent = 'Paste source content first.'; return; }
      const mock = q('mock').checked;
      q('aiStatus').textContent = mock ? 'Drafting (mock)...' : 'Drafting…';
      const r = await generate(text, { mock });
      if (!r.ok) { q('aiStatus').textContent = r.error; return; }
      const d = r.data || {};
      q('question').value = d.question || q('question').value;
      q('answer').value = d.answer || q('answer').value;
      q('category').value = d.category || q('category').value;
      q('formTitle').textContent = 'New entry (from AI) — review and save';
      q('aiStatus').textContent = 'Drafted. Review the form, edit if needed, then Save.';
      q('aiText').value = '';
      renderLimits();
    });
    q('test').addEventListener('click', async () => {
      q('aiStatus').textContent = 'Testing…';
      const r = await testKey();
      q('aiStatus').textContent = r.message;
    });
    renderLimits();
    renderList();
  }

  return { list, add, update, remove, generate, testKey, render, limits: { manual: manualLimit, ai: aiLimit } };
}
