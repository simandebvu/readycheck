// ReadyCheck interactive landing page controller
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ----------------------------------------------------------------------
     1. Adaptive Header Tone, Scroll-Spy & Mobile Drawer
     ---------------------------------------------------------------------- */
  // Keep one Atlassian URL in the markup. Without JS, shortcuts lead to that installer.
  const installer = document.getElementById('jira-installer');
  document.querySelectorAll('[data-install]').forEach(link => {
    link.href = installer.href;
    link.target = '_blank';
    link.rel = 'noopener';
  });
  document.getElementById('copy-admin').addEventListener('click', async () => {
    const field = document.querySelector('.share-guide input');
    const status = document.getElementById('copy-admin-status');
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = 'Admin setup link copied.';
    } catch {
      field.focus();
      field.select();
      status.textContent = 'Select Copy to share the highlighted link.';
    }
  });

  const nav = document.getElementById('siteNav');
  const navProgress = document.getElementById('navProgress');
  const navLinks = Array.from(document.querySelectorAll('.nav__link'));
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  const toneSections = Array.from(document.querySelectorAll('[data-nav-tone]'));

  function updateNavToneAndSpy() {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', window.scrollY > 24);

    if (navProgress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      navProgress.style.width = `${Math.min(100, (window.scrollY / maxScroll) * 100).toFixed(2)}%`;
    }

    const probeY = 48;
    let activeTone = 'dark';
    for (const sec of toneSections) {
      const r = sec.getBoundingClientRect();
      if (r.top <= probeY && r.bottom > probeY) {
        activeTone = sec.dataset.navTone || 'dark';
        break;
      }
    }
    nav.classList.toggle('is-light', activeTone === 'light');

    // Scroll spy for nav links
    const spyY = window.innerHeight * 0.35;
    let activeId = '';
    for (const link of navLinks) {
      const id = link.getAttribute('href')?.slice(1);
      const target = id && document.getElementById(id);
      if (!target) continue;
      const r = target.getBoundingClientRect();
      if (r.top <= spyY && r.bottom > 90) activeId = id;
    }
    navLinks.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + activeId));
  }
  window.addEventListener('scroll', updateNavToneAndSpy, { passive: true });
  window.addEventListener('resize', updateNavToneAndSpy, { passive: true });
  updateNavToneAndSpy();

  if (navToggle && navDrawer) {
    const closeDrawer = () => {
      navDrawer.hidden = true;
      navDrawer.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    };
    navToggle.addEventListener('click', () => {
      const open = navDrawer.classList.toggle('is-open');
      navDrawer.hidden = !open;
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navDrawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  }

  /* ----------------------------------------------------------------------
     2. Hero Live Ticket Inspector (SHOP-42 / SHOP-148 / SHOP-139)
     ---------------------------------------------------------------------- */
  const heroTickets = {
    'SHOP-42': {
      title: ' · Verify catalogue counts after clearing filters',
      metaKey: 'SHOP-42 · Description diff detected',
      metaHash: 'rev #a9c4 · edited after sign-off',
      desc: 'The page shows 3 products. “Available only” shows 2. “Clear filter” shows 3 again. <mark>Clearing the filter also restores Camp Mug.</mark>',
      tool: 'Comparing the edited ticket with the approved checks',
      toolDone: false,
      tone: 'warn',
      badge: 'Out of date',
      badgeClass: 'st st--warn',
      headline: 'No saved check verifies that Camp Mug returns.',
      sub: 'Last run: 3 of 3 checks passed'
    },
    'SHOP-148': {
      title: ' · Promo code discount applies on cart',
      metaKey: 'SHOP-148 · Browser run failed on checkout',
      metaHash: 'rev #8e21 · 4 checks approved',
      desc: 'Add Trail Backpack to cart, enter <mark>SAVE10</mark> in Promo code, and verify “Code SAVE10 applied” and discounted total appear.',
      tool: 'Playwright captured DOM mismatch on cart summary',
      toolDone: true,
      tone: 'fail',
      badge: 'Failed',
      badgeClass: 'st st--fail',
      headline: 'Expected “Code SAVE10 applied”, saw “Invalid coupon”.',
      sub: 'Build #808d3ea · 3 of 4 checks passed · 1 failed'
    },
    'SHOP-139': {
      title: ' · Empty cart banner links back to catalogue',
      metaKey: 'SHOP-139 · Verified against current revision',
      metaHash: 'rev #4f10 · hash matched',
      desc: 'Open empty cart view, verify “Your cart is empty” is shown, click “Browse catalogue”, and confirm all 3 products load cleanly.',
      tool: 'All approved checks match current ticket revision',
      toolDone: true,
      tone: 'pass',
      badge: 'Passed · v2',
      badgeClass: 'st st--pass',
      headline: 'Every approved browser check passed with 0 console errors.',
      sub: 'Build #91af20c · 3 of 3 checks passed · 1.8s'
    }
  };

  const results = {
    'SHOP-42': ['Open catalogue · 3 products', 'Available only · 2 products', 'Clear filter · 3 products'],
    'SHOP-148': ['Add Trail Backpack to cart', 'Find the Promo code field', 'Enter SAVE10', 'Expected “Code SAVE10 applied” but saw “Invalid coupon”'],
    'SHOP-139': ['Open cart · Your cart is empty', 'Find Browse catalogue', 'Browse catalogue · 3 products']
  };
  const heroBtns = Array.from(document.querySelectorAll('[data-hero-ticket]'));
  const heroPanel = document.getElementById('heroPanel');
  if (heroBtns.length && heroPanel) {
    const report = document.getElementById('ticketResult');
    const inspect = document.getElementById('inspectResult');
    const action = document.getElementById('heroAction');
    function expand(open) {
      report.hidden = !open;
      inspect.setAttribute('aria-expanded', String(open));
      inspect.textContent = open ? 'Hide results' : 'Inspect results';
    }
    inspect.onclick = () => expand(report.hidden);
    const winKey = document.getElementById('heroWinKey');
    const winTitle = document.getElementById('heroWinTitle');
    const metaKey = document.getElementById('heroMetaKey');
    const metaHash = document.getElementById('heroMetaHash');
    const desc = document.getElementById('heroDesc');
    const tool = document.getElementById('heroTool');
    const toolText = document.getElementById('heroToolText');
    const flag = document.getElementById('heroFlag');
    const flagBadge = document.getElementById('heroFlagBadge');
    const flagHeadline = document.getElementById('heroFlagHeadline');
    const flagSub = document.getElementById('heroFlagSub');

    function selectHeroTicket(id) {
      const data = heroTickets[id];
      if (!data) return;
      heroBtns.forEach(b => {
        const on = b.dataset.heroTicket === id;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', String(on));
      });
      expand(false);
      report.innerHTML = '<b>' + id + ' · Sample results</b><ol>' + results[id].map((line,i) =>
        '<li>' + (data.tone === 'fail' && i === 3 ? 'Failed' : 'Passed') + ' · ' + line + '</li>').join('') + '</ol>';
      action.href = id === 'SHOP-42' ? '#walkthrough' : '#exercise';
      action.textContent = {'SHOP-42':'Review SHOP-42','SHOP-148':'Investigate SAVE10','SHOP-139':'Write the cart check'}[id];
      if (id === 'SHOP-42') delete action.dataset.practice;
      else action.dataset.practice = id === 'SHOP-148' ? '3' : '2';
      winKey.textContent = id;
      winTitle.textContent = data.title;
      metaKey.textContent = data.metaKey;
      metaHash.textContent = data.metaHash;
      desc.innerHTML = data.desc;
      toolText.textContent = data.tool;
      tool.classList.toggle('rc-tool--done', data.toolDone);
      flag.dataset.tone = data.tone;
      flagBadge.className = data.badgeClass;
      flagBadge.textContent = data.badge;
      flagHeadline.textContent = data.headline;
      flagSub.textContent = data.sub;

      if (!reducedMotion) {
        heroPanel.classList.remove('is-scanning');
        void heroPanel.offsetWidth;
        heroPanel.classList.add('is-scanning');
      }
    }

    selectHeroTicket('SHOP-42');
    heroBtns.forEach(b => b.addEventListener('click', () => selectHeroTicket(b.dataset.heroTicket)));
  }

  /* ----------------------------------------------------------------------
     3. Real Jira Panel Tour Tabs (#how-it-works)
     ---------------------------------------------------------------------- */
  const tourTabs = Array.from(document.querySelectorAll('.tour-tab'));
  const tourTag = document.getElementById('tourStageTag');
  const tourShots = [
    document.getElementById('sc-1'),
    document.getElementById('sc-2'),
    document.getElementById('sc-3')
  ].filter(Boolean);

  function activateTourTab(idx) {
    tourTabs.forEach((t, i) => {
      const on = i === idx;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && tourTag) tourTag.textContent = t.dataset.tourTag || '';
    });
    tourShots.forEach((img, i) => { img.hidden = i !== idx; });
  }
  tourTabs.forEach((t, i) => {
    t.addEventListener('click', () => activateTourTab(i));
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (i + 1) % tourTabs.length;
        activateTourTab(next);
        tourTabs[next].focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (i - 1 + tourTabs.length) % tourTabs.length;
        activateTourTab(prev);
        tourTabs[prev].focus();
      }
    });
  });

  /* ----------------------------------------------------------------------
     4. Interactive Check Builder + Live Playwright Step Trace (#checks)
     ---------------------------------------------------------------------- */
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
  const kindTabs = Array.from(document.querySelectorAll('.check-tab'));
  const kindSyncCards = Array.from(document.querySelectorAll('[data-kind-sync]'));
  const studioTrace = document.getElementById('studioTrace');
  const studioTraceSteps = document.getElementById('studioTraceSteps');
  const studioTraceStatus = document.getElementById('studioTraceStatus');

  if (inputsEl) {
    const kw = t => `<span class="syntax-kw">${t}</span>`;
    const str = t => `<span class="syntax-str">"${esc(t)}"</span>`;
    const chip = (idx, label) => `<span class="trace-chip"><i>${idx}</i> ${esc(label)}</span>`;

    function renderOutput() {
      const t = sandboxState.tab;
      const v = sandboxState[t];
      let blocked = false;
      let stepsHtml = '';

      if (t === 'see') {
        syntaxBox.innerHTML = `${kw('See')} ${str(v.text)}.`;
        stepsHtml = chip('1', `Assert visible: "${v.text}"`);
      } else if (t === 'click') {
        syntaxBox.innerHTML = `${kw('From')} ${str(v.before)}, ${kw('click')} ${str(v.control)}, ${kw('then see')} ${str(v.after)}.`;
        stepsHtml = [
          chip('1', `Wait for "${v.before}"`),
          '<span class="trace-arrow">→</span>',
          chip('2', `Click "${v.control}"`),
          '<span class="trace-arrow">→</span>',
          chip('3', `Assert "${v.after}"`)
        ].join('');
      } else {
        blocked = sensitivePattern.test(v.field);
        syntaxBox.innerHTML = `${kw('From')} ${str(v.before)}, ${kw('fill')} ${str(v.field)} ${kw('with')} ${str(v.value)}, ${kw('then see')} ${str(v.after)}.`;
        stepsHtml = blocked
          ? chip('✕', `Blocked field "${v.field}" — sensitive input refused before saving`)
          : [
              chip('1', `Wait for "${v.before}"`),
              '<span class="trace-arrow">→</span>',
              chip('2', `Fill "${v.field}" = "${v.value}"`),
              '<span class="trace-arrow">→</span>',
              chip('3', `Assert "${v.after}"`)
            ].join('');
      }

      syntaxBox.classList.toggle('refused', blocked);
      guard.classList.toggle('blocked', blocked);
      guardText.textContent = blocked
        ? 'Refused: checks cannot fill password, card, key, secret or token fields.'
        : 'Valid check · ready for approval in Jira';
      unsafeBtn.textContent = blocked ? 'Use the promo code field' : 'Try a password field';

      if (studioTrace && studioTraceSteps && studioTraceStatus) {
        studioTrace.classList.toggle('is-blocked', blocked);
        studioTraceSteps.innerHTML = stepsHtml;
        studioTraceStatus.textContent = blocked ? 'GUARDRAIL REFUSED' : 'READY FOR APPROVAL';
      }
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
      kindSyncCards.forEach(c => c.classList.toggle('is-active', c.dataset.kindSync === kind));
      renderInputs();
    }

    kindTabs.forEach(b => b.addEventListener('click', () => selectKind(b.dataset.checkTab)));
    kindSyncCards.forEach(c => c.addEventListener('click', () => selectKind(c.dataset.kindSync)));

    unsafeBtn.addEventListener('click', () => {
      const blocked = sandboxState.tab === 'fill' && sensitivePattern.test(sandboxState.fill.field);
      sandboxState.fill.field = blocked ? 'Promo code' : 'Password';
      sandboxState.fill.value = blocked ? 'SAVE10' : 'hunter2';
      selectKind('fill');
    });
    renderInputs();
  }

  const copyBtn = document.getElementById('copyExampleBtn');
  const pre = document.getElementById('exampleChecksPre');
  copyBtn?.addEventListener('click', () => {
    navigator.clipboard?.writeText(pre.textContent.trim()).then(() => {
      copyBtn.textContent = 'Copied ✓';
      setTimeout(() => { copyBtn.textContent = 'Copy 4 checks'; }, 1800);
    });
  });

  /* ----------------------------------------------------------------------
     5. Manifesto Scroll Word-by-Word Illumination (#promise)
     ---------------------------------------------------------------------- */
  const promiseEl = document.getElementById('promiseText');
  if (promiseEl) {
    const raw = promiseEl.textContent.trim();
    promiseEl.setAttribute('aria-label', raw);
    const keyWords = new Set(['never', 'start', 'run.', 'person', 'approves', 'Done', 'merges', 'code.']);
    const words = raw.split(/\s+/);
    promiseEl.innerHTML = words
      .map(w => `<span class="promise__word${keyWords.has(w) ? ' is-key' : ''}${reducedMotion ? ' is-lit' : ''}" aria-hidden="true">${esc(w)}</span>`)
      .join(' ');

    if (!reducedMotion) {
      const spans = Array.from(promiseEl.querySelectorAll('.promise__word'));
      const updatePromise = () => {
        const r = promiseEl.getBoundingClientRect();
        const vh = window.innerHeight;
        // Start lighting as text enters lower 82% of viewport; finish by upper 32%
        const progress = Math.max(0, Math.min(1, (vh * 0.82 - r.top) / (vh * 0.52 + r.height * 0.45)));
        const litCount = Math.round(progress * spans.length);
        spans.forEach((s, idx) => s.classList.toggle('is-lit', idx < litCount));
      };
      window.addEventListener('scroll', updatePromise, { passive: true });
      window.addEventListener('resize', updatePromise, { passive: true });
      updatePromise();
    }
  }

  /* ----------------------------------------------------------------------
     6. Bento Interactive Widgets (#features)
     ---------------------------------------------------------------------- */
  // 6a. Board filters
  const boardMini = document.getElementById('boardMini');
  if (boardMini) {
    const filterBtns = Array.from(boardMini.querySelectorAll('[data-bf]'));
    const rows = Array.from(boardMini.querySelectorAll('[data-row-state]'));
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.bf;
        filterBtns.forEach(b => b.classList.toggle('is-on', b === btn));
        rows.forEach(row => { row.hidden = target !== 'all' && row.dataset.rowState !== target; });
      });
    });
  }

  // 6b. Rovo MCP tool inspector
  const mcpData = {
    context: {
      head: 'Read-only ticket context',
      code: '{ issue: "SHOP-42", status: "Out of date", approvedChecks: 3, missingRequirement: "Camp Mug" }'
    },
    explain: {
      head: 'Explains why evidence went stale',
      code: 'Ticket text changed after approval. Run #1 checked product count (3), not product name ("Camp Mug").'
    },
    readiness: {
      head: 'Project readiness summary',
      code: '{ passed: 9, outOfDate: 2, failed: 1, runsRemaining: 6, autoRunAllowed: false }'
    },
    suggest: {
      head: 'Suggested by agent',
      code: 'From "2 products", click "Clear filter", then see "3 products".'
    }
  };
  const mcpChips = Array.from(document.querySelectorAll('[data-mcp]'));
  const mcpHead = document.getElementById('mcpHeadLabel');
  const mcpPreview = document.getElementById('mcpPreview');
  mcpChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const info = mcpData[chip.dataset.mcp];
      if (!info) return;
      mcpChips.forEach(c => c.classList.toggle('is-on', c === chip));
      if (mcpHead) mcpHead.textContent = info.head;
      if (mcpPreview) mcpPreview.textContent = info.code;
    });
  });

  // 6c. Runner mode toggle
  const runnerBtns = Array.from(document.querySelectorAll('[data-runner]'));
  const runnerLabel = document.getElementById('runnerLabel');
  runnerBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      runnerBtns.forEach(b => b.classList.toggle('is-on', b === btn));
      if (runnerLabel) {
        runnerLabel.textContent = btn.dataset.runner === 'docker'
          ? 'Your private network · Docker container'
          : 'Your private network · GitHub Actions';
      }
    });
  });

  // 6d. Live ticking 6-digit TOTP authenticator preview
  const totpBtn = document.getElementById('totpCodeBtn');
  const totpTimer = document.getElementById('totpTimer');
  const totpFill = document.getElementById('totpFill');
  if (totpBtn && totpTimer && totpFill) {
    const codes = ['482 910', '719 304', '205 841', '638 192', '940 527'];
    let codeIdx = 0;
    let remaining = 24;

    const renderTotp = () => {
      totpBtn.textContent = codes[codeIdx];
      totpTimer.textContent = remaining + 's';
      totpFill.style.width = ((remaining / 30) * 100).toFixed(1) + '%';
    };
    const rotateCode = () => {
      codeIdx = (codeIdx + 1) % codes.length;
      remaining = 30;
      renderTotp();
    };
    totpBtn.addEventListener('click', rotateCode);
    renderTotp();
    if (!reducedMotion) {
      setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) rotateCode();
        else renderTotp();
      }, 1000);
    }
  }

  /* ----------------------------------------------------------------------
     7. Privacy Data Boundary Interactive Mode Switcher (#privacy)
     ---------------------------------------------------------------------- */
  const schematic = document.getElementById('boundarySchematic');
  const flowBtns = Array.from(document.querySelectorAll('[data-flow-mode]'));
  flowBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.flowMode;
      flowBtns.forEach(b => b.classList.toggle('is-on', b === btn));
      if (schematic) schematic.dataset.mode = mode;
    });
  });

  /* ----------------------------------------------------------------------
     8. Persistent 9-Step Setup Checklist (#install)
     ---------------------------------------------------------------------- */
  const steps = Array.from(document.querySelectorAll('.qs-step'));
  const progressEl = document.getElementById('qsProgress');
  const barFill = document.getElementById('qsBarFill');
  const resetBtn = document.getElementById('qsReset');
  const STORAGE_KEY = 'readycheck_setup_steps_v1';

  if (steps.length) {
    const syncChecklist = () => {
      const doneSteps = steps.filter(s => s.classList.contains('done')).map(s => s.dataset.step);
      const count = doneSteps.length;
      if (progressEl) {
        progressEl.textContent = count === steps.length ? `${count} of ${steps.length} done · Ready!` : `${count} of ${steps.length} done`;
      }
      if (barFill) barFill.style.width = `${(count / steps.length) * 100}%`;
      if (resetBtn) resetBtn.hidden = count === 0;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneSteps)); } catch {}
    };

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) {
        steps.forEach(step => {
          if (saved.includes(step.dataset.step)) {
            step.classList.add('done');
            const btn = step.querySelector('.qs-check');
            btn.setAttribute('aria-pressed', 'true');
            btn.textContent = '✓';
          }
        });
      }
    } catch {}
    syncChecklist();

    steps.forEach(step => {
      step.querySelector('.qs-check').addEventListener('click', () => {
        const done = step.classList.toggle('done');
        const btn = step.querySelector('.qs-check');
        btn.setAttribute('aria-pressed', String(done));
        btn.textContent = done ? '✓' : step.dataset.step;
        syncChecklist();
      });
    });

    resetBtn?.addEventListener('click', () => {
      steps.forEach(step => {
        step.classList.remove('done');
        const btn = step.querySelector('.qs-check');
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = step.dataset.step;
      });
      syncChecklist();
    });
  }

  /* ----------------------------------------------------------------------
     9. Scroll Reveal Observer
     ---------------------------------------------------------------------- */
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  if (reducedMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );
    reveals.forEach(el => io.observe(el));
  }
})();

// Practice uses fictional examples only. Answers stay in memory for this visit.
(() => {
  const lessons = [
    {
      title: 'Find ReadyCheck', context: 'Your team installed ReadyCheck. A teammate sends you a Jira ticket about a missing product. ReadyCheck opens inside Jira.',
      question: 'Where would you look for the checks on this ticket?',
      options: ['Install the app again', 'View app actions → ReadyCheck'],
      answer: 1, hint: 'A site admin already installed it for the team. Look inside the ticket.',
      why: 'The ticket panel shows checks for one task. ReadyCheck Board shows results across the project.',
      link: '#team', action: 'Find the board'
    },
    {
      title: 'Catch a missing requirement', context: 'The ticket now says that clearing a filter must restore Camp Mug. Three checks passed, but they only counted products.',
      question: 'Which result would prove the new requirement?',
      options: ['Camp Mug appears after clearing the filter', 'The page shows three products'],
      answer: 0, hint: 'Three products could include the wrong item. Which item must return?',
      why: 'Counting items cannot establish which ones returned. The original pass is out of date.',
      link: '#walkthrough', action: 'Try the five-step demo'
    },
    {
      title: 'Write a browser check', context: 'The empty cart has a “Browse catalogue” link. Clicking it should show “3 products”. Complete the check with the exact visible text.',
      question: 'What should the browser see after the click?',
      expected: '3 products', hint: 'Use the number and the word exactly as shown in the ticket, without quotation marks.',
      why: 'The check connects a starting state, an action and an observable result.',
      link: '#checks', action: 'Build a check of your own'
    },
    {
      title: 'Read a failed result', context: 'SHOP-148 · The shopper enters SAVE10. The browser expects “Code SAVE10 applied” but sees “Invalid coupon”. Three other checks passed.',
      question: 'What should you report?',
      options: ['The checkout is ready because most checks passed', 'SAVE10 was rejected. Share the expected and observed messages.'],
      answer: 1, hint: 'One failed requirement still matters. Look at the message the shopper saw.',
      why: 'The result shows exactly what failed. The cause still needs investigation.',
      link: '#samples', action: 'Explore sample sites'
    },
    {
      title: 'Review an AI suggestion', context: 'An assistant proposes a check through Atlassian MCP, a connection between an assistant and Jira. It suggests checking only the product count again.',
      question: 'The ticket names Camp Mug. What do you do?',
      options: ['Reject the duplicate and review a check for Camp Mug', 'Approve the suggestion because the assistant wrote it'],
      answer: 0, hint: 'Compare the suggestion with the requirement. It still misses the product name.',
      why: 'A person chooses what to save and approve. Running the browser is a separate decision.',
      link: '#how-it-works', action: 'See the Jira panel'
    },
    {
      title: 'Set up a first run', context: 'Your site admin installed ReadyCheck. You want to practise with the team before using any hosted runs.',
      question: 'Which board action uses recorded evidence?',
      options: ['Run browser check → Start the check', 'Replay the missing mug'],
      answer: 1, hint: 'Starting a live check uses a run. Look for the recorded replay.',
      why: 'For live setup, an admin connects the browser and selects a QA status. Your first live test uses the repaired shop.',
      link: '#try-it', action: 'Open the setup checklist'
    }
  ];
  const menu = document.getElementById('lessons');
  const card = document.getElementById('exercise');
  const count = document.getElementById('learn-count');
  const done = new Set();
  let current = 0;
  function progress() {
    count.textContent = done.size + ' of ' + lessons.length + ' completed this visit';
    menu.innerHTML = lessons.map((l,i) =>
      `<button type="button" data-lesson="${i}" aria-pressed="${current === i}"><span>${done.has(i) ? '✓' : '0'+(i+1)}</span>${l.title}</button>`).join('');
  }
  function show(i, focus = true) {
    current = i;
    progress();
    const l = lessons[i];
    card.innerHTML = `<span class="eyebrow">Lesson 0${i+1} / 06</span>
      <p>${l.context}</p><h3 id="question" class="h3">${l.question}</h3>
      <form>${l.expected ?
        '<label>From “Your cart is empty”, click “Browse catalogue”, then see <input required maxlength="40" autocomplete="off" aria-label="Expected text" placeholder="Visible text"></label><button class="btn btn--primary">Check answer</button>' :
        l.options.map((text,n) => `<button class="answer" type="button" data-answer="${n}">${text}</button>`).join('')}</form>
      <p role="status"></p><div class="follow"><a href="${l.link}">${l.action} →</a></div>`;
    const form = card.querySelector('form');
    const feedback = card.querySelector('[role=status]');
    function check(ok) {
      feedback.textContent = ok ? 'Correct. ' + l.why : l.hint;
      feedback.dataset.correct = String(ok);
      if (!ok) { feedback.scrollIntoView({block:'nearest'}); return; }
      done.add(i);
      progress();
      const next = lessons.findIndex((_,j) => !done.has(j));
      form.hidden = true;
      const button = document.createElement('button');
      button.className = 'btn btn--primary';
      button.textContent = next < 0 ? 'Finish practice' : 'Next · ' + lessons[next].title;
      button.onclick = () => next < 0 ? finish() : show(next);
      card.querySelector('.follow').prepend(button);
      button.focus({preventScroll:true});
      button.scrollIntoView({block:'nearest'});
    }
    form.onsubmit = e => {
      e.preventDefault();
      check(form.querySelector('input').value.trim() === l.expected);
    };
    form.querySelectorAll('[data-answer]').forEach(b => {
      b.onclick = () => check(Number(b.dataset.answer) === l.answer);
    });
    if (focus) position();
  }
  function position() {
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'nearest'});
  }
  function finish() {
    current = -1;
    progress();
    card.innerHTML = `<span class="eyebrow">6 of 6 complete</span><h3 id="question" class="h3">Try a fresh ticket in Jira</h3>
      <p>Open ReadyCheck Board → Replay the missing mug → Juniper delivery threshold. Double the quantity. Can you identify both outcomes that need checking?</p>
      <div class="follow"><a href="#team">Find ReadyCheck in Jira →</a><a href="#walkthrough">Practise without Jira →</a><button type="button">Reset lessons</button></div>`;
    card.querySelector('button').onclick = () => { done.clear(); show(0); };
    position();
  }
  menu.onclick = e => {
    const b = e.target.closest('[data-lesson]');
    if (b) show(Number(b.dataset.lesson));
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-practice]');
    if (link) show(Number(link.dataset.practice), false);
  });
  show(0, false);
})();
