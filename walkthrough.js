// A local exercise using the two synthetic catalogue states. No bridge, tokens or storage.
(() => {
  const panel = document.querySelector('#walkthrough');
  const stage = panel.querySelector('[data-stage]');
  const progress = panel.querySelector('progress');
  const label = panel.querySelector('[data-position]');
  const original = ['Trail Backpack', 'Camp Mug', 'Rain Jacket'];
  const filtered = original.filter(product => product !== 'Camp Mug');
  const swapped = [original[0], 'Hiking Flask', original[2]];
  const photos = {'Trail Backpack':'pack','Rain Jacket':'coat','Camp Mug':'mug','Hiking Flask':'flask'};
  let decision;
  function products(items, highlight = false) {
    return '<div class="rc-products">' + items.map(item =>
      `<div class="${highlight && item === items[1] ? 'rc-highlight' : ''}"><div class="rc-photo ${photos[item]}"></div>${item}</div>`
    ).join('') + '</div>';
  }
  function results(items, includeMug) {
    const checks = [
      ['Shop opens with 3 products', original.length === 3],
      ['“Available only” shows 2', filtered.length === 2],
      ['Clearing the filter restores 3', items.length === 3]
    ];
    if (includeMug) checks.push(['Camp Mug returns after clearing', items.includes('Camp Mug')]);
    return '<ul class="rc-tests">' + checks.map(([name,pass]) =>
      `<li>${name}<strong class="${pass?'':'rc-fail'}">${pass?'✓ Pass':'× Fail'}</strong></li>`
    ).join('') + '</ul>';
  }
  const button = (action,text,secondary=false) =>
    `<button type="button" class="btn btn-${secondary?'secondary':'primary'}" data-choice="${action}">${text}</button>`;
  function show(next, title, content, actions, focus=true) {
    progress.value = next;
    label.textContent = 'Step ' + next + ' of 5';
    stage.innerHTML = `<h2 tabindex="-1">${title}</h2>${content}<div class="rc-actions">${actions}</div>`;
    if (focus) {
      stage.querySelector('h2').focus({preventScroll:true});
      const r = panel.getBoundingClientRect();
      if (r.top < 68 || r.bottom > window.innerHeight) panel.scrollIntoView({block:'start'});
    }
  }
  function start(focus) {
    decision = '';
    show(1,'Release review · Field Supply',
      '<p>Customers filter the shop, then clear the filter. Here’s what the test checked.</p>' +
      products(original) + '<small>Original catalogue · before filtering</small>' + results(swapped,false),
      button('inspect','Inspect evidence →') + button('ship','I’d ship it',true),focus);
  }
  function evidence(view) {
    const compare = view === 'before';
    show(2,decision === 'ship'?'A swap slipped through.':'The count hid a product swap.',
      '<p>Three products came back, but Hiking Flask replaced Camp Mug. The passing checks only counted products.</p>' +
      products(compare ? original : swapped,true) +
      `<div class="rc-switch"><button data-choice="before" aria-pressed="${compare}">Before filtering</button><button data-choice="after" aria-pressed="${!compare}">After clearing</button></div>` +
      '<div class="rc-notice"><b>Ticket changed · Approval out of date</b>Clearing the filter must also restore Camp Mug. The earlier approval no longer applies.</div>',
      button('review','Review missing check →'),!['before','after'].includes(view));
    if (['before','after'].includes(view)) stage.querySelector('[data-choice="'+view+'"]').focus({preventScroll:true});
  }
  function review() {
    show(3,'What should the test prove?',
      '<p>An assistant suggests one more check through Atlassian MCP. It needs your approval before it can run.</p>' +
      '<label class="rc-proposal"><input type="checkbox"><span><b>Check for Camp Mug</b>After the same “Clear filter” click, verify that Camp Mug is visible.</span></label>' +
      '<p role="status">3 checks · 1 requirement still untested</p>',
      button('approve','Approve 4 checks') + button('skip','Keep 3 checks',true));
    const approve = stage.querySelector('[data-choice="approve"]');
    approve.disabled = true;
    stage.querySelector('input').onchange = e => {
      approve.disabled = !e.target.checked;
      stage.querySelector('[role=status]').textContent = e.target.checked ?
        '4 checks · ready for your approval' : '3 checks · 1 requirement still untested';
      stage.querySelector('[data-choice="skip"]').hidden = e.target.checked;
    };
  }
  panel.addEventListener('click', e => {
    const action = e.target.closest('[data-choice]')?.dataset.choice;
    switch(action) {
      case 'reset': start(true); break;
      case 'inspect': case 'ship': decision = action; evidence(action); break;
      case 'before': case 'after': evidence(action); break;
      case 'review': review(); break;
      case 'skip':
        show(3,'Three passes. One gap.',results(swapped,false) +
          '<p>Without the proposed check, the test still accepts the flask. The new requirement remains uncovered.</p>',
          button('review','Reconsider the proposal')); break;
      case 'approve':
        show(3,'Four checks approved.',
          '<p>In Jira, approving a version records who signed off. You still choose when to run the test.</p>' + products(original) +
          '<div class="rc-notice"><b>Ready to test the same shop</b>Check the count and confirm Camp Mug returns.</div>',
          button('run','Run simulated test →') + button('review','Edit checks',true)); break;
      case 'run':
        show(4,'3 of 4 passed. Hold the release.',products(swapped,true) + results(swapped,true) +
          '<p>Expected Camp Mug. Found Hiking Flask instead. Try the repaired shop with the same four checks.</p>',
          button('fix','Test the repair →')); break;
      case 'fix':
        show(5,'4 of 4 passed. The mug is back.',products(original,true) + results(original,true) +
          '<p>The count and product now match. In Jira, your team can compare both runs before deciding to ship.</p>',
          '<a class="btn btn-primary" href="#start">Use ReadyCheck in Jira →</a>' + button('reset','Try again',true)); break;
    }
  });
  start(false);
})();
