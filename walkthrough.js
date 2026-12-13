// This tour only changes local presentation. All results are recorded examples.
(() => {
  const tour = document.querySelector('#walkthrough');
  if (!tour) return;
  const find = selector => tour.querySelector(selector);
  const paths = {
    panel: 'M2 3h16v14H2z M8 3v14 M5 7v6',
    apps: 'M3 3h5v5H3z M12 3h5v5h-5z M3 12h5v5H3z M12 12h5v5h-5z',
    search: 'M14 14l4 4M16 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
    user: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M13 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M5 16q5-8 10 0',
    recent: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M10 5v5l4 2',
    star: 'M10 2l2.5 5 5.5 1-4 4 1 6-5-3-5 3 1-6-4-4 5.5-1z',
    layers: 'M2 6l8-4 8 4-8 4z M2 10l8 4 8-4 M2 14l8 4 8-4',
    space: 'M5 13a6 6 0 1 1 10 0M6 9q-10 9 4 3t5-6',
    bag: 'M3 6h14l1 12H2z M7 8V5a3 3 0 0 1 6 0v3',
    filter: 'M2 5h16M5 10h10M8 15h4',
    dash: 'M2 3h16v14H2z M8 3v14 M8 10h10',
    bell: 'M4 8a6 6 0 1 1 12 0v4l2 3H2l2-3z M9 18h2',
    help: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M8 7a2 2 0 1 1 3 2l-1 2M10 14v.2',
    task: 'M2 2h16v16H2z M5 10l4 4 6-8'
  };
  tour.querySelectorAll('[data-icon]').forEach(icon => {
    icon.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${paths[icon.dataset.icon]}"/></svg>`;
  });

  const review = find('#review');
  const frames = find('#frames');
  const dialog = find('dialog');
  const stepper = find('#simStepper');
  const captureTag = find('#captureTag');

  const captures = {
    Before: { caption: 'Before filtering · Camp Mug is in the catalogue.', tag: 'FRAME · 3 products', alert: '' },
    Available: { caption: 'Available only · Two products remain.', tag: 'FILTERED · 2 products', alert: '' },
    Swapped: { caption: 'Filter cleared · Hiking Flask replaced Camp Mug.', tag: 'BUG · Hiking Flask', alert: 'bug' },
    Repaired: { caption: 'Filter cleared · Camp Mug is back.', tag: 'VERIFIED · Camp Mug', alert: '' }
  };

  const stepLabels = ['1. Gap', '2. Suggest', '3. Approve', '4. Fail', '5. Pass'];
  const states = [
    ['Out of date', 'Ticket edited — review checks', 'The last run passed all 3 checks. They verified the count, but none checked which products returned.', 'Review 1 agent suggestion'],
    ['Pending review', 'Include the missing check?', 'An AI assistant suggested a check. Select it if it verifies the new requirement. In Jira you save, review and approve separately.', 'Approve 4 checks'],
    ['Approved', '4 checks approved', 'Approval saved in this demo. Replay the original build to test the new requirement.', 'Replay original build'],
    ['1 failed', '3 of 4 checks passed', 'The count was correct. The browser found Hiking Flask in place of Camp Mug.', 'Replay repaired build'],
    ['Passed', '4 of 4 checks passed', 'The count stayed at three even when a flask replaced the mug. Checking the product name caught the bug and verified the fix.', 'Restart demo']
  ];
  const tests = ['Open catalogue → 3 products', 'Available only → 2 products', 'Clear filter → 3 products', 'Clear filter → Camp Mug is visible'];

  let step = 0;

  function showFrame(key) {
    const meta = captures[key];
    const shot = find('#shot');
    shot.src = '/docs/images/web/sim-field' + key + '.webp';
    shot.dataset.full = '/forge/static/example/field' + key + '.jpg';
    shot.alt = find('#caption').textContent = meta.caption;
    if (captureTag) {
      captureTag.textContent = meta.tag;
      captureTag.dataset.alert = meta.alert;
    }
    frames.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.frame === key)));
  }

  frames.addEventListener('click', e => {
    if (e.target.dataset.frame) showFrame(e.target.dataset.frame);
  });

  find('#expand').onclick = () => {
    find('#photoTitle').textContent = find('#caption').textContent;
    const photo = find('dialog img');
    const zoom = find('.zoom');
    photo.onload = () => {
      zoom.scrollLeft = zoom.scrollWidth * 0.59 - zoom.clientWidth / 2;
      zoom.scrollTop = 0;
    };
    photo.src = find('#shot').dataset.full || find('#shot').src;
    dialog.showModal();
  };

  function renderStepper() {
    if (!stepper) return;
    stepper.innerHTML = stepLabels
      .map((label, i) => {
        const cls = i === step ? 'is-now' : i < step ? 'is-done' : '';
        return `<button type="button" class="sim-step-pill ${cls}" data-jump-step="${i}" ${i > step ? 'disabled' : ''} aria-current="${i === step ? 'step' : 'false'}">${label}</button>`;
      })
      .join('');
  }

  stepper?.addEventListener('click', e => {
    const btn = e.target.closest('[data-jump-step]');
    if (!btn) return;
    render(Number(btn.dataset.jumpStep));
  });

  function render(index, focus = true) {
    step = index;
    const [badge, title, text, action] = states[step];
    const checks = tests.slice(0, step < 2 ? 3 : 4);
    const status = i => (step === 2 ? 'Approved' : i === 3 && step === 3 ? 'Failed' : 'Passed');
    find('#progress').innerHTML = 'Step ' + (step + 1) + ' of 5 <progress max="5" value="' + (step + 1) + '"></progress>';
    renderStepper();

    review.dataset.step = step;
    review.innerHTML = `
      <span class="badge">${badge}</span>
      <p class="rv-title">${title}</p>
      <p>${text}</p>
      ${step === 0 ? '<div class="gap"><b>1 requirement gap</b>Camp Mug must return <strong>No matching check</strong></div>' : ''}
      ${step === 1 ? '<label class="proposal"><input type="checkbox">After “Clear filter”, verify that “Camp Mug” is visible.</label>' : ''}
      <details ${step >= 2 ? 'open' : ''}>
        <summary>${step < 2 ? 'Previous checks · 3 passed' : step === 2 ? 'Approved checks' : 'Browser results'}</summary>
        ${checks.map((check, i) => `<div class="result">${check}<b data-status="${status(i)}">${status(i)}</b></div>`).join('')}
      </details>
      ${step === 4 ? '<div class="recap"><b>Try another task</b><a href="#exercise" data-practice="3">Investigate SAVE10 →</a><a href="#exercise" data-practice="2">Write a cart check →</a><a href="#start">Get started in Jira →</a></div>' : ''}
      <div class="actions"><button id="next" ${step === 1 ? 'disabled' : ''}>${action}</button>
      ${step ? '<button id="back">Back</button>' : ''}</div>`;

    if (step === 1) {
      find('input').onchange = e => { find('#next').disabled = !e.target.checked; };
    }
    const last = step === 4 ? 'Repaired' : 'Swapped';
    frames.innerHTML = ['Before', 'Available', last]
      .map((key, i) => `<button data-frame="${key}">${['Before', 'Filtered', 'Cleared'][i]}</button>`)
      .join('');
    showFrame(last);

    if (focus) {
      review.focus({ preventScroll: true });
      review.scrollIntoView({ block: 'nearest' });
    }
  }

  review.onclick = e => {
    if (e.target.id === 'next') render((step + 1) % states.length);
    if (e.target.id === 'back') render(step - 1);
  };
  document.getElementById('heroAction').addEventListener('click', e => {
    if (e.currentTarget.hash === '#walkthrough') render(0, false);
  });
  find('#restart').onclick = () => render(0);
  render(0, false);
})();
