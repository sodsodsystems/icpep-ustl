(async () => {
  const agents = await fetch('assets/agents.json', { headers: { Accept: 'application/json' } }).then(response => {
    if (!response.ok) throw new Error('Could not load officer roster');
    return response.json();
  });
  const grid = document.querySelector('#agent-grid');
  const announcement = document.querySelector('#agent-announcement');
  const buttons = [];
  const descriptions = document.createElement('div');
  descriptions.className = 'visually-hidden';
  grid.after(descriptions);
  const posePrefetches = new Set();

  function prefetchPose(agent) {
    const src = agent.poseOptimized || agent.pose;
    if (!src || posePrefetches.has(src)) return;
    posePrefetches.add(src);
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
  }

  function selectAgent(agent, focusButton = false) {
    document.querySelector('#agent-number').textContent = agent.id;
    document.querySelector('#agent-unit-label').textContent = agent.unit.toUpperCase();
    const officialName = agent.officialName || agent.name;
    const officialNameElement = document.querySelector('#agent-official-name');
    officialNameElement.replaceChildren(...officialName.split(/([ñÑ])/).map(part => {
      if (part !== 'ñ' && part !== 'Ñ') return document.createTextNode(part);
      const character = document.createElement('span');
      character.className = 'wireframe-name-fallback';
      character.textContent = part;
      return character;
    }));
    document.querySelector('#agent-role-label').textContent = agent.role;
    document.querySelector('#agent-codename-label').textContent = agent.name;
    document.querySelector('#agent-description').textContent = agent.description;
    const detailsPanel = document.querySelector('.wireframe-details');
    detailsPanel.classList.remove('agent-selecting');
    void detailsPanel.offsetWidth;
    detailsPanel.classList.add('agent-selecting');
    const stageImg = document.querySelector('#agent-stage-img');
    if (stageImg) {
      const poseSrc = agent.poseOptimized || agent.pose || '';
      stageImg.alt = 'Pose of ' + (agent.officialName || agent.name) + ', ' + agent.role;
      stageImg.width = agent.poseWidth || 960;
      stageImg.height = agent.poseHeight || 1280;
      stageImg.decoding = 'async';
      stageImg.loading = 'eager';
      if (stageImg.dataset.src !== poseSrc) {
        stageImg.classList.remove('is-loaded');
        stageImg.onload = () => stageImg.classList.add('is-loaded');
        stageImg.onerror = () => stageImg.classList.remove('is-loaded');
        stageImg.dataset.src = poseSrc;
        stageImg.src = poseSrc;
        if (stageImg.complete && stageImg.naturalWidth > 0) stageImg.classList.add('is-loaded');
      }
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
    const card = document.createElement('div');
    card.className = 'wireframe-agent-card';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'agent-tile fg-tile';
    button.dataset.id = agent.id;
    button.setAttribute('aria-pressed', 'false');
    button.tabIndex = -1;
    const tileIndex = buttons.length;
    const detailsId = 'agent-details-' + tileIndex;
    button.setAttribute('aria-describedby', detailsId);
    const tileLabel = agent.shortName || (agent.officialName ? agent.officialName.split(' ')[0] : agent.name);
    const thumbSrc = agent.thumbnail || agent.portrait;
    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'wireframe-thumb-wrap';
    const initials = document.createElement('b');
    initials.className = 'wireframe-thumb-fallback';
    initials.textContent = agent.name.slice(0, 2);
    thumbWrap.append(initials);
    if (thumbSrc) {
      const thumb = document.createElement('img');
      thumb.className = 'tile-thumb';
      thumb.alt = '';
      thumb.width = 240;
      thumb.height = 320;
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.addEventListener('load', () => thumb.classList.add('is-loaded'), { once: true });
      if (agent.thumbnail2x) {
        thumb.srcset = thumbSrc + ' 240w, ' + agent.thumbnail2x + ' 480w';
        thumb.sizes = '(max-width: 639px) 28vw, (max-width: 1023px) 20vw, 120px';
      }
      thumb.src = thumbSrc;
      if (thumb.complete && thumb.naturalWidth > 0) thumb.classList.add('is-loaded');
      thumbWrap.append(thumb);
    }
    button.append(thumbWrap);
    const label = document.createElement('span');
    label.className = 'wireframe-tile-name';
    label.textContent = tileLabel.toUpperCase();
    button.append(label);
    const bracket = document.createElement('div');
    bracket.className = 'wireframe-tile-bracket';
    const details = document.createElement('span');
    details.id = detailsId;
    details.className = 'visually-hidden';
    details.textContent = (agent.officialName || agent.name) + ', ' + agent.role;
    descriptions.append(details);
    button.addEventListener('click', () => selectAgent(agent));
    button.addEventListener('pointerenter', () => prefetchPose(agent));
    button.addEventListener('focus', () => prefetchPose(agent));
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
    card.append(button, bracket);
    grid.append(card);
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
