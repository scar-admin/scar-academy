(() => {
  const stories = window.SCAR_STORIES;
  const count = stories.length;
  const byId = id => document.getElementById(id);
  const deck = byId('deck');
  const wrap = i => (i + count) % count;
  let current = 0, drag = null;
  const reader = byId('recordReader');
  const pane = byId('recordPane');
  function loadRecord() {
    const story = stories[current];
    byId('recordTitle').textContent = `${story.title} · 行动记录`;
    const frame = document.createElement('iframe');
    frame.title = byId('recordTitle').textContent;
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
    frame.src = `https://docs.qq.com/doc/${story.recordId}`;
    byId('recordExternal').href = frame.src;
    pane.replaceChildren(frame);
  }
  byId('openRecord').onclick = () => { loadRecord(); reader.showModal(); };
  byId('closeRecord').onclick = () => reader.close();
  reader.onclick = e => { if (e.target === reader) reader.close(); };
  reader.onclose = () => { if (!reader.open) pane.replaceChildren(); };

  const cards = stories.map(story => {
    const card = document.createElement('article');
    card.style.setProperty('--tone', story.color);
    card.innerHTML = `<div class="scene" role="img"></div>
      <div class="brief">
        <div class="meta">FILE ${story.id}<span></span><b>◆ 已完结</b></div>
        <h2></h2><p></p>
      </div>`;
    card.querySelector('.scene').setAttribute('aria-label', story.alt);
    card.querySelector('span').textContent = story.location;
    card.querySelector('h2').textContent = story.title;
    card.querySelector('p').textContent = story.summary;
    deck.append(card);
    return card;
  });
  const buttons = stories.map(({title,id}, i) => {
    const button = document.createElement('button');
    button.textContent = id;
    button.title = title;
    button.setAttribute('aria-label', `${id} ${title}`);
    button.onclick = () => show(i);
    byId('timeline').append(button);
    return button;
  });

  // 取最短环形距离。拖动时保留小数部分，让两侧卡片连续缩放并跟随指针。
  function layout(offset = 0) {
    cards.forEach((card, i) => {
      let delta = wrap(i - current);
      if (delta > count / 2) delta -= count;
      delta += offset;
      const distance = Math.abs(delta);
      const near = Math.min(distance, 1);
      const far = Math.min(Math.max(distance - 1, 0), 1);
      const x = Math.sign(delta) * (near * 59 + far * 24);
      const scale = 1 - near * .27 - far * .15;
      const visible = distance < 2.5;
      const scene = card.firstElementChild;
      if (visible && !scene.firstChild) scene.innerHTML = window.storyArt(stories[i].id);
      card.style.transform = `translateX(${x}%) perspective(1200px) rotateY(${Math.sign(delta)*near*22}deg) scale(${scale})`;
      card.style.zIndex = Math.round(100 - distance * 20);
      card.style.setProperty('--dim', near * .43 + far * .22);
      card.style.opacity = visible ? 1 : 0;
      card.style.pointerEvents = visible ? '' : 'none';
    });
  }
  function show(index) {
    drag = null;
    deck.classList.remove('dragging');
    current = wrap(index);
    const story = stories[current];
    cards[current].append(byId('openRecord'));
    byId('openRecord').hidden = !story.recordId;
    if (reader.open) reader.close();
    document.body.style.setProperty('--ink',story.color);
    document.title = `${story.title} · 斯卡尔学院大事记`;
    byId('position').textContent = `${story.title}　${story.id} / ${String(count).padStart(2,'0')}`;
    buttons.forEach((button,i) => {
      cards[i].setAttribute('aria-hidden', i !== current);
      if (i === current) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    layout();
    if (location.hash !== `#${story.id}`) location.replace(new URL(`#${story.id}`, location.href));
  }
  function fromHash() {
    const i = stories.findIndex(s => `#${s.id}` === location.hash);
    if (i !== current) show(Math.max(0,i));
  }
  window.addEventListener('hashchange',fromHash);
  byId('prev').onclick = () => show(current - 1);
  byId('next').onclick = () => show(current + 1);
  document.addEventListener('keydown', e => {
    if (reader.open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  deck.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, target:cards.indexOf(e.target.closest('article')), width:cards[current].offsetWidth };
    deck.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) < 5 && !deck.classList.contains('dragging')) return;
    deck.classList.add('dragging');
    layout(Math.max(-1,Math.min(1,dx / (drag.width * .59))));
  });
  deck.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > Math.min(70, drag.width * .16) && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
      show(current - Math.sign(dx));
    } else if (drag.target >= 0 && Math.hypot(dx, e.clientY - drag.y) < 6) {
      show(drag.target);
    } else show(current);
  });
  deck.addEventListener('lostpointercapture', e => {
    if (drag?.id === e.pointerId) show(current);
  });
  show(Math.max(0,stories.findIndex(s => `#${s.id}` === location.hash)));
})();
