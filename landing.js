// Landing page widgets: the check builder and the admin checklist.
// The Jira simulation lives in walkthrough.js; tabs, nav and motion come from /assets.
(function () {
  const sandboxState = {
    tab: 'see',
    see: { text: 'Pack for your next adventure.' },
    click: { before: '3 products', control: 'Available only', after: '2 products' },
    fill: { before: 'Cart (1)', field: 'Promo code', value: 'SAVE10', after: 'Code SAVE10 applied' }
  };
  const sandboxSchema = {
    see: { fields: [{ key: 'text', label: 'Visible text' }] },
    click: { fields: [{ key: 'before', label: 'Before text' }, { key: 'control', label: 'Button or link' }, { key: 'after', label: 'After text' }] },
    fill: { fields: [{ key: 'before', label: 'Before text' }, { key: 'field', label: 'Field name' }, { key: 'value', label: 'Fictional value' }, { key: 'after', label: 'After text' }] }
  };
  const sensitivePattern = /\b(password|passcode|passwd|card|credit|cvv|cvc|secret|token|api[-_\s]?key|key)\b/i;
  const inputsEl = document.getElementById('sandboxInputs');
  const syntaxBox = document.getElementById('studioSyntaxBox');
  const guard = document.getElementById('sandboxGuard');
  const guardText = document.getElementById('sandboxGuardText');
  const unsafeBtn = document.getElementById('testUnsafeBtn');
  const kindTabs = document.querySelectorAll('.check-tab');
  if (!inputsEl) return;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kw = t => `<span class="syntax-kw">${t}</span>`;
  const str = t => `<span class="syntax-str">"${esc(t)}"</span>`;

  function renderOutput() {
    const t = sandboxState.tab, v = sandboxState[t];
    let blocked = false;
    if (t === 'see') syntaxBox.innerHTML = `${kw('See')} ${str(v.text)}.`;
    else if (t === 'click') syntaxBox.innerHTML = `${kw('From')} ${str(v.before)}, ${kw('click')} ${str(v.control)}, ${kw('then see')} ${str(v.after)}.`;
    else {
      blocked = sensitivePattern.test(v.field);
      syntaxBox.innerHTML = `${kw('From')} ${str(v.before)}, ${kw('fill')} ${str(v.field)} ${kw('with')} ${str(v.value)}, ${kw('then see')} ${str(v.after)}.`;
    }
    syntaxBox.classList.toggle('refused', blocked);
    guard.classList.toggle('blocked', blocked);
    guardText.textContent = blocked
      ? 'Refused: checks cannot fill password, card, key, secret or token fields.'
      : 'Valid check · ready for approval in Jira';
    unsafeBtn.textContent = blocked ? 'Use the promo code field' : 'Try a password field';
  }

  function renderInputs() {
    const t = sandboxState.tab;
    inputsEl.innerHTML = '';
    sandboxSchema[t].fields.forEach((f, i) => {
      const id = `sb-${t}-${i}`;
      const wrap = document.createElement('div');
      wrap.className = 'sandbox-field';
      const lab = document.createElement('label');
      lab.htmlFor = id;
      lab.textContent = f.label;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.id = id;
      inp.value = sandboxState[t][f.key];
      inp.addEventListener('input', () => { sandboxState[t][f.key] = inp.value; renderOutput(); });
      wrap.append(lab, inp);
      inputsEl.appendChild(wrap);
    });
    renderOutput();
  }

  function selectKind(kind) {
    sandboxState.tab = kind;
    kindTabs.forEach(b => {
      const on = b.dataset.checkTab === kind;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderInputs();
  }
  kindTabs.forEach(b => b.addEventListener('click', () => selectKind(b.dataset.checkTab)));

  unsafeBtn.addEventListener('click', () => {
    const blocked = sandboxState.tab === 'fill' && sensitivePattern.test(sandboxState.fill.field);
    sandboxState.fill.field = blocked ? 'Promo code' : 'Password';
    sandboxState.fill.value = blocked ? 'SAVE10' : 'hunter2';
    selectKind('fill');
  });
  renderInputs();

  const copyBtn = document.getElementById('copyExampleBtn');
  const pre = document.getElementById('exampleChecksPre');
  copyBtn?.addEventListener('click', () => {
    navigator.clipboard?.writeText(pre.textContent.trim()).then(() => {
      copyBtn.textContent = 'Copied';
      setTimeout(() => { copyBtn.textContent = 'Copy 4 checks'; }, 1800);
    });
  });

  // Admin checklist: tick steps as you go.
  const steps = Array.from(document.querySelectorAll('.qs-step'));
  const progress = document.getElementById('qsProgress');
  steps.forEach(step => {
    step.querySelector('.qs-check').addEventListener('click', () => {
      const done = step.classList.toggle('done');
      const btn = step.querySelector('.qs-check');
      btn.setAttribute('aria-pressed', String(done));
      btn.textContent = done ? '✓' : step.dataset.step;
      progress.textContent = `${steps.filter(s => s.classList.contains('done')).length} of ${steps.length} done`;
    });
  });
})();
