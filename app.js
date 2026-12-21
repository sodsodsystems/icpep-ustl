(async () => {
  const agents = await fetch('assets/agents.json', { headers: { Accept: 'application/json' } }).then(response => {
    if (!response.ok) throw new Error('Could not load officer roster');
    return response.json();
  });
  const grid = document.querySelector('#agent-grid');
  const announcement = document.querySelector('#agent-announcement');
  const buttons = [];

  function selectAgent(agent, focusButton = false) {
    document.querySelector('#agent-number').textContent = agent.id;
    document.querySelector('#agent-unit').textContent = agent.unit.toUpperCase();
    document.querySelector('#agent-official-name').textContent = agent.officialName || agent.name;
    document.querySelector('#agent-role').textContent = agent.role;
    document.querySelector('#agent-name').textContent = agent.name;
    document.querySelector('#agent-description').textContent = agent.description;
    const stageImg = document.querySelector('#agent-stage-img');
    if (stageImg) {
      stageImg.src = agent.pose || agent.portrait || '';
      stageImg.alt = 'Pose of ' + (agent.officialName || agent.name) + ', ' + agent.role;
    }
    buttons.forEach(button => {
      const selected = button.dataset.id === agent.id;
      button.setAttribute('aria-pressed', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected && focusButton) button.focus();
    });
    announcement.textContent = (agent.officialName || agent.name) + ', ' + agent.role + ' selected';
  }

  agents.forEach(agent => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'agent-tile fg-tile';
    button.dataset.id = agent.id;
    button.setAttribute('aria-label', (agent.officialName || agent.name) + ', ' + agent.role);
    button.setAttribute('aria-pressed', 'false');
    button.tabIndex = -1;
    const thumbSrc = agent.portrait || agent.pose;
    const thumbHtml = thumbSrc
      ? '<div class="wireframe-thumb-wrap"><img class="tile-thumb" src="' + thumbSrc + '" alt="" loading="lazy"></div>'
      : '<b>' + agent.name.slice(0, 2) + '</b>';
    const tileLabel = agent.shortName || (agent.officialName ? agent.officialName.split(' ')[0] : agent.name);
    button.innerHTML = thumbHtml + '<span class="wireframe-tile-name">' + tileLabel + '</span><div class="wireframe-tile-bracket"></div>';
    button.addEventListener('click', () => selectAgent(agent));
    button.addEventListener('keydown', event => {
      const current = buttons.indexOf(button);
      let next = current;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (current + 1) % buttons.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault();
      selectAgent(agents[next], true);
    });
    buttons.push(button);
    grid.append(button);
  });
  selectAgent(agents.find(agent => agent.name === 'APEX') || agents[0]);

  const overlay = document.querySelector('#nav-transition-overlay');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isTransitioning = false;
  function goTo(target, hash, updateHistory = true) {
    const moveFocus = () => {
      target.scrollIntoView({ behavior: 'auto' });
      target.focus({ preventScroll: true });
      if (updateHistory && window.location.hash !== hash) history.pushState(null, '', hash);
    };
    if (reduceMotion.matches || !overlay || isTransitioning) {
      moveFocus();
      return;
    }
    isTransitioning = true;
    overlay.classList.remove('swipe-out');
    overlay.classList.add('active', 'swipe-in');
    setTimeout(() => {
      moveFocus();
      overlay.classList.remove('swipe-in');
      overlay.classList.add('swipe-out');
      setTimeout(() => {
        overlay.classList.remove('active', 'swipe-out');
        isTransitioning = false;
      }, 350);
    }, 250);
  }
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const hash = anchor.getAttribute('href');
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target) return;
    event.preventDefault();
    goTo(target, hash);
  });
  window.addEventListener('popstate', () => {
    const hash = window.location.hash || '#home';
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) goTo(target, hash, false);
  });
})().catch(error => console.error(error));
