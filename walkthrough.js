// In-memory shop simulation. No Jira writes, network calls to a runner or saved decisions.
(() => {
  const panel = document.querySelector('#walkthrough');
  const stage = panel.querySelector('[data-stage]');
  const heading = document.querySelector('.hero-header h1');
  const intro = document.querySelector('.hero-sub');
  const steps = [
    ['Three checks passed.', 'Would you ship?', intro.textContent],
    ['The count is right.', 'Is the shop?', 'Compare the items before and after clearing the filter. The test counted three products both times.'],
    ['One requirement changed.', 'What’s missing?', 'The ticket now says Camp Mug must return. ReadyCheck flags the old approval and lets you review a proposed check.'],
    ['One check failed.', 'Now you know why.', 'The same shop update failed the new check. A developer can see what was expected and what appeared instead.'],
    ['Four checks passed.', 'The mug is back.', 'The same four checks passed on the repaired shop. In Jira, your team can compare the results before making a release decision.']
  ];
  const original = ['Trail Backpack', 'Camp Mug', 'Rain Jacket'];
  const filtered = original.filter(item => item !== 'Camp Mug');
  const swapped = [original[0], 'Hiking Flask', original[2]];
  const photos = {'Trail Backpack':'pack','Rain Jacket':'coat','Camp Mug':'mug','Hiking Flask':'flask'};
  const button = (action,text,secondary=false) =>
    `<button type="button" class="btn btn-${secondary?'secondary':'primary'}" data-choice="${action}">${text}</button>`;

  function products(items, caption, highlight='') {
    return `<div class="rc-caption">${caption}<span>${items.length} products</span></div>
      <div class="rc-products">${items.map(item =>
        `<div class="${highlight && item === items[1] ? highlight : ''}"><div class="rc-photo ${photos[item]}"></div>${item}</div>`
      ).join('')}</div>`;
  }

  function results(items, includeMug=false) {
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

  function show(step,title,subtitle,content,actions,focus=true) {
    const [lead,accent,description] = steps[step-1];
    const span = document.createElement('span');
    span.textContent = accent;
    heading.replaceChildren(lead,' ',span);
    intro.textContent = description;
    panel.querySelector('progress').value = step;
    panel.querySelector('[data-position]').textContent = 'Step ' + step + ' of 5';
    stage.innerHTML = `<h2 tabindex="-1">${title}</h2><p class="rc-lead">${subtitle}</p>
      ${content}<div class="rc-actions">${actions}</div>`;
    if (focus) {
      stage.querySelector('h2').focus({preventScroll:true});
      const r = panel.getBoundingClientRect();
      if (r.top < 68 || r.bottom > window.innerHeight) panel.scrollIntoView({block:'start'});
    }
  }

  function start(focus) {
    show(1,'Release review · Field Supply','A shopper filters for available items, then clears the filter. Would you release this update?',
      products(original,'Before filtering') + results(swapped),
      button('inspect','Inspect evidence →') + button('ship','I’d ship it',true),focus);
  }

  const frames = [
    ['Before',original,'Original catalogue','Camp Mug is sold out. All three products are listed.'],
    ['Filtered',filtered,'Available only','The filter hides the sold-out mug. Two products remain.'],
    ['Cleared',swapped,'After clearing','Hiking Flask appeared in place of Camp Mug. The count still passed.']
  ];
  function selectFrame(index) {
    const [,items,caption,explanation] = frames[index];
    stage.querySelector('.rc-frame').innerHTML = products(items,caption,index===2?'wrong':index===0?'right':'');
    stage.querySelectorAll('[data-frame]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    stage.querySelector('.rc-observation').textContent = explanation;
  }
  function evidence(shipped) {
    show(2,shipped?'A swap slipped through.':'The count hid a product swap.',
      'Review the three moments in the test. Watch what happens to the middle product.',
      '<div class="rc-frame"></div><div class="rc-switch" role="group" aria-label="Shop snapshots">' +
      frames.map(([name],i)=>`<button type="button" data-frame="${i}">${name}</button>`).join('') +
      '</div><div class="rc-observation" role="status"></div>',
      button('review','Review missing check →'));
    selectFrame(2);
  }

  function review(included=false) {
    show(3,'Review the fourth check','The ticket now requires Camp Mug to return. The previous approval is out of date.',
      products(swapped,'Last result after clearing','wrong') +
      '<label class="rc-proposal"><input type="checkbox"><span><b>Include the suggested check</b>After “Clear filter”, verify that Camp Mug is visible.</span></label>' +
      '<p role="status"></p>',button('approve','Approve 4 checks') + button('skip','Keep 3 checks',true));
    const toggle = stage.querySelector('input');
    function refresh() {
      stage.querySelector('[data-choice="approve"]').disabled = !toggle.checked;
      stage.querySelector('[role=status]').textContent = toggle.checked ?
        '4 checks selected · Ready for approval' : 'MCP suggestion · 1 requirement still untested';
      stage.querySelector('[data-choice="skip"]').hidden = toggle.checked;
    }
    toggle.checked = included;
    toggle.addEventListener('change',refresh);
    refresh();
  }

  panel.addEventListener('click',e=>{
    const target = e.target.closest('button');
    if (!target) return;
    if (target.hasAttribute('data-frame')) return selectFrame(Number(target.dataset.frame));
    switch(target.dataset.choice) {
      case 'reset': start(true); break;
      case 'inspect': case 'ship': evidence(target.dataset.choice==='ship'); break;
      case 'review': review(); break;
      case 'edit': review(true); break;
      case 'skip':
        show(3,'Three passes. One gap.','Without the fourth check, the test accepts the flask. The new requirement stays uncovered.',
          products(swapped,'After clearing','wrong') + results(swapped),button('review','Reconsider the proposal')); break;
      case 'approve':
        show(3,'Four checks approved','Approval records the decision. The shop is unchanged and the new check hasn’t run yet.',
          products(swapped,'Last result after clearing','wrong') +
          '<div class="rc-plan"><b>Approved plan</b><span>Repeat the three count checks.</span><span>Then check for Camp Mug after clearing.</span></div>',
          button('run','Run simulated test →') + button('edit','Edit checks',true)); break;
      case 'run':
        show(4,'3 of 4 passed · Hold the release','Expected Camp Mug. Found Hiking Flask instead.',
          products(swapped,'Original build · Filter cleared','wrong') + results(swapped,true),button('fix','Test the repair →')); break;
      case 'fix':
        show(5,'4 of 4 passed · Repair verified','Same checks, repaired build. Camp Mug is back.',
          products(original,'Repaired build · Filter cleared','right') + results(original,true),
          '<a class="btn btn-primary" href="#start">Use ReadyCheck in Jira →</a>' + button('reset','Try again',true)); break;
    }
  });
  start(false);
})();
