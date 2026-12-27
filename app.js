(() => {
  const SUPABASE_URL = 'https://frfkfjlugcblmjxrjxmq.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_QLif4fZ1ibzCibRLgj_IEg_i7hIY754';
  const ALL_SQUAD_ID = '__ALL__';

  const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

  const ACADEMIES = {
    '攻坚': {
      color: '#ef4444',
      en: 'ASSAULT',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>'
    },
    '辅助': {
      color: '#f59e0b',
      en: 'SUPPORT',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2"/></svg>'
    },
    '侦查': {
      color: '#06b6d4',
      en: 'RECON',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>'
    },
    '医疗': {
      color: '#10b981',
      en: 'MEDIC',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 7v10M7 12h10"/></svg>'
    },
    '工程': {
      color: '#f97316',
      en: 'ENGINEER',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
    },
    '研究': {
      color: '#a855f7',
      en: 'RESEARCH',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6.5L4.5 19a1.5 1.5 0 0 0 1.3 2.25h12.4A1.5 1.5 0 0 0 19.5 19L14 9.5V3"/><path d="M7.5 15h9"/></svg>'
    }
  };

  const RANKS = {
    RS: { name: '预备愈痕者', label: 'RS · 预备愈痕者' },
    BE: { name: '新人愈痕者', label: 'BE · 新人愈痕者' },
    RE: { name: '正式愈痕者', label: 'RE · 正式愈痕者' },
    NE: { name: '中坚愈痕者', label: 'NE · 中坚愈痕者' }
  };

  const GRADES = {
    '一年级': { color: '#38bdf8' },
    '二年级': { color: '#34d399' },
    '三年级': { color: '#fbbf24' },
    '特招生': { color: '#f472b6' }
  };

  function makeGenderSilhouette(gender, serial = 'SC-000') {
    const isFemale = gender === '女';
    const figureSvg = isFemale
      ? `
        <path d="M264 134 C214 134, 184 172, 182 232 C178 286, 166 336, 152 384 L196 376 C192 418, 164 470, 146 566 L132 704 L396 704 L382 566 C364 470, 336 418, 332 376 L376 384 C362 336, 350 286, 346 232 C344 172, 314 134, 264 134 Z" fill="#05070c" stroke="rgba(148,163,184,0.28)" stroke-width="2"/>
        <path d="M216 340 C232 356, 296 356, 312 340" fill="none" stroke="rgba(103,232,249,0.2)" stroke-width="2"/>
      `
      : `
        <path d="M264 134 C224 134, 202 162, 202 204 C202 234, 214 260, 232 272 L232 308 C176 322, 134 364, 118 446 L94 704 L434 704 L410 446 C394 364, 352 322, 296 308 L296 272 C314 260, 326 234, 326 204 C326 162, 304 134, 264 134 Z" fill="#05070c" stroke="rgba(148,163,184,0.28)" stroke-width="2"/>
        <path d="M198 332 L264 388 L330 332" fill="none" stroke="rgba(103,232,249,0.2)" stroke-width="2"/>
      `;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 528 704">
        <defs>
          <linearGradient id="sbg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="55%" stop-color="#131c2e"/>
            <stop offset="100%" stop-color="#0b1120"/>
          </linearGradient>
          <radialGradient id="srim" cx="50%" cy="38%" r="48%">
            <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="528" height="704" fill="url(#sbg)"/>
        <circle cx="264" cy="270" r="220" fill="url(#srim)"/>
        <g stroke="rgba(148,163,184,0.1)" stroke-width="1">
          <line x1="0" y1="176" x2="528" y2="176"/>
          <line x1="0" y1="352" x2="528" y2="352"/>
          <line x1="0" y1="528" x2="528" y2="528"/>
          <line x1="176" y1="0" x2="176" y2="704"/>
          <line x1="352" y1="0" x2="352" y2="704"/>
        </g>
        ${figureSvg}
        <text x="26" y="48" fill="rgba(203,213,225,0.45)" font-family="Consolas,monospace" font-size="15" letter-spacing="3">SCAR // ${serial}</text>
        <text x="264" y="634" text-anchor="middle" fill="rgba(203,213,225,0.48)" font-family="Consolas,monospace" font-size="15" letter-spacing="3">NO PORTRAIT · ${isFemale ? 'FEMALE' : 'MALE'}</text>
      </svg>
    `.trim();
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function getCharacterImage(ch) {
    if (ch.image && ch.image.trim()) return ch.image;
    return makeGenderSilhouette(ch.gender || '男', ch.serial || 'SC-000');
  }

  let state = { squads: [], characters: [] };
  let activeSquadId = ALL_SQUAD_ID;
  let isAdmin = false;
  let sidebarPinned = false;
  let currentImageUrl = '';
  let pendingImageFile = null;
  let suppressClick = false;
  let loadingMessage = '正在连接云端档案库...';

  const els = {
    sidebar: document.getElementById('sidebar'),
    sidebarTrigger: document.getElementById('sidebarTrigger'),
    pinBtn: document.getElementById('pinBtn'),
    squadList: document.getElementById('squadList'),
    totalStudents: document.getElementById('totalStudents'),
    addSquadBtn: document.getElementById('addSquadBtn'),
    squadBannerTitle: document.getElementById('squadBannerTitle'),
    rosterViewport: document.getElementById('rosterViewport'),
    rosterTrack: document.getElementById('rosterTrack'),
    navPrev: document.getElementById('navPrev'),
    navNext: document.getElementById('navNext'),
    scrollHint: document.getElementById('scrollHint'),
    scrollProgressFill: document.getElementById('scrollProgressFill'),
    stage: document.getElementById('stage'),
    adminBtn: document.getElementById('adminBtn'),
    adminBtnText: document.getElementById('adminBtnText'),
    modeBadge: document.getElementById('modeBadge'),
    adminBar: document.getElementById('adminBar'),
    addCharBtn: document.getElementById('addCharBtn'),
    exportBtn: document.getElementById('exportBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    loginModal: document.getElementById('loginModal'),
    loginForm: document.getElementById('loginForm'),
    adminEmail: document.getElementById('adminEmail'),
    adminPwd: document.getElementById('adminPwd'),
    loginError: document.getElementById('loginError'),
    loginSubmitBtn: document.getElementById('loginSubmitBtn'),
    detailModal: document.getElementById('detailModal'),
    detailBody: document.getElementById('detailBody'),
    editorModal: document.getElementById('editorModal'),
    editorTitle: document.getElementById('editorTitle'),
    charForm: document.getElementById('charForm'),
    charId: document.getElementById('charId'),
    charCodename: document.getElementById('charCodename'),
    charRank: document.getElementById('charRank'),
    charGender: document.getElementById('charGender'),
    charSquad: document.getElementById('charSquad'),
    charGrade: document.getElementById('charGrade'),
    charMajorAcademy: document.getElementById('charMajorAcademy'),
    charMinorAcademy: document.getElementById('charMinorAcademy'),
    charImageFile: document.getElementById('charImageFile'),
    clearImageBtn: document.getElementById('clearImageBtn'),
    charImagePreview: document.getElementById('charImagePreview'),
    saveCharBtn: document.getElementById('saveCharBtn')
  };

  function setSidebarCollapsed(collapsed) {
    if (sidebarPinned && collapsed) return;
    els.sidebar.classList.toggle('collapsed', collapsed);
    els.sidebarTrigger.classList.toggle('visible', collapsed);
  }

  async function loadCloudData() {
    if (!sb) {
      loadingMessage = '未能加载 Supabase SDK，请检查网络连接后刷新页面。';
      renderAll();
      return;
    }
    loadingMessage = '正在同步云端档案数据...';
    renderRoster();

    const [sqRes, chRes] = await Promise.all([
      sb.from('squads').select('id, name, sort_order').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      sb.from('characters').select('id, squad_id, codename, rank, gender, major_academy, minor_academy, grade, serial, image_url').order('created_at', { ascending: true })
    ]);

    if (sqRes.error || chRes.error) {
      const errMsg = (sqRes.error || chRes.error).message;
      loadingMessage = `云端数据读取失败：${errMsg}（如尚未执行建表脚本，请先在 Supabase SQL Editor 运行 supabase-init.sql）`;
      renderAll();
      return;
    }

    state.squads = sqRes.data || [];
    state.characters = (chRes.data || []).map(row => ({
      id: row.id,
      squadId: row.squad_id,
      codename: row.codename,
      rank: row.rank,
      gender: row.gender || '男',
      majorAcademy: row.major_academy,
      minorAcademy: row.minor_academy || '',
      grade: row.grade || '一年级',
      serial: row.serial || 'SC-101',
      image: row.image_url || ''
    }));

    if (activeSquadId !== ALL_SQUAD_ID && !state.squads.some(s => s.id === activeSquadId)) {
      activeSquadId = state.squads[0]?.id || ALL_SQUAD_ID;
    }
    loadingMessage = '';
    renderAll();
  }

  function renderSquadList() {
    els.squadList.innerHTML = '';
    els.totalStudents.textContent = String(state.characters.length);

    const allBtn = document.createElement('button');
    allBtn.className = 'squad-btn all-btn' + (activeSquadId === ALL_SQUAD_ID ? ' active' : '');
    allBtn.innerHTML = `
      <span class="squad-btn-name">全体学员</span>
      <span class="squad-btn-meta">${String(state.characters.length).padStart(2, '0')}</span>
    `;
    allBtn.addEventListener('click', () => {
      activeSquadId = ALL_SQUAD_ID;
      renderAll();
      els.rosterViewport.scrollTo({ left: 0, behavior: 'smooth' });
    });
    els.squadList.appendChild(allBtn);

    const divider = document.createElement('div');
    divider.className = 'squad-divider';
    els.squadList.appendChild(divider);

    state.squads.forEach(sq => {
      const count = state.characters.filter(c => c.squadId === sq.id).length;
      const item = document.createElement('div');
      item.className = 'squad-btn' + (sq.id === activeSquadId ? ' active' : '');
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      const opsHtml = isAdmin ? `
        <button type="button" class="squad-op-btn" data-rename-squad="${sq.id}" title="重命名小队">改名</button>
        <button type="button" class="squad-op-btn del" data-del-squad="${sq.id}" title="删除小队">删</button>
      ` : '';
      item.innerHTML = `
        <span class="squad-btn-name" title="${escapeHtml(sq.name)}">${escapeHtml(sq.name)}</span>
        <span class="squad-btn-right">
          ${opsHtml}
          <span class="squad-btn-meta">${String(count).padStart(2, '0')}</span>
        </span>
      `;
      item.addEventListener('click', (e) => {
        const renameBtn = e.target.closest('[data-rename-squad]');
        const delBtn = e.target.closest('[data-del-squad]');
        if (renameBtn) {
          e.stopPropagation();
          renameSquad(renameBtn.dataset.renameSquad);
          return;
        }
        if (delBtn) {
          e.stopPropagation();
          deleteSquad(delBtn.dataset.delSquad);
          return;
        }
        activeSquadId = sq.id;
        renderAll();
        els.rosterViewport.scrollTo({ left: 0, behavior: 'smooth' });
      });
      els.squadList.appendChild(item);
    });
  }

  function renderBanner() {
    if (activeSquadId === ALL_SQUAD_ID) {
      els.squadBannerTitle.textContent = '全体学员';
      return;
    }
    const squad = state.squads.find(s => s.id === activeSquadId);
    els.squadBannerTitle.textContent = squad ? squad.name : '斯卡尔学院';
  }

  function renderAcademyChip(acName, roleLabel, isMinor = false) {
    const ac = ACADEMIES[acName];
    if (!ac) return '';
    return `
      <span class="academy-chip ${isMinor ? 'minor' : 'major'}" style="--ac-color:${ac.color}">
        ${ac.icon}
        <span>${escapeHtml(acName)}</span>
        <span class="academy-role">${roleLabel}</span>
      </span>
    `;
  }

  function renderRoster() {
    renderBanner();
    if (loadingMessage) {
      els.rosterTrack.className = 'roster-track centered';
      els.rosterViewport.classList.remove('can-drag');
      els.navPrev.classList.add('hidden');
      els.navNext.classList.add('hidden');
      els.scrollHint.classList.add('hidden');
      els.rosterTrack.innerHTML = `<div style="color:#94a3b8;font-size:15px;letter-spacing:1.5px;max-width:680px;text-align:center;line-height:1.8;">${escapeHtml(loadingMessage)}</div>`;
      return;
    }

    const chars = activeSquadId === ALL_SQUAD_ID
      ? state.characters
      : state.characters.filter(c => c.squadId === activeSquadId);

    const isOverflow = chars.length > 6;
    els.rosterTrack.className = 'roster-track ' + (isOverflow ? 'scrollable' : 'centered');
    els.rosterViewport.classList.toggle('can-drag', isOverflow);
    els.navPrev.classList.toggle('hidden', !isOverflow);
    els.navNext.classList.toggle('hidden', !isOverflow);
    els.scrollHint.classList.toggle('hidden', !isOverflow);
    els.rosterTrack.innerHTML = '';

    if (chars.length === 0) {
      els.rosterTrack.innerHTML = '<div style="color:#64748b;font-size:15px;letter-spacing:2px;">该分组暂未录入学员档案（管理员登录后可点击右上角录入）</div>';
      return;
    }

    chars.forEach(ch => {
      const slot = document.createElement('article');
      slot.className = 'char-slot';
      const rankMeta = RANKS[ch.rank] || RANKS.RS;
      const gradeMeta = GRADES[ch.grade] || GRADES['一年级'];

      const majorHtml = ch.majorAcademy ? renderAcademyChip(ch.majorAcademy, '主修', false) : '';
      const minorHtml = ch.minorAcademy ? renderAcademyChip(ch.minorAcademy, '辅修', true) : '';

      const adminOpsHtml = isAdmin ? `
        <div class="card-admin-ops">
          <button class="card-op-btn" data-edit="${ch.id}">编辑</button>
          <button class="card-op-btn del" data-del="${ch.id}">删除</button>
        </div>
      ` : '';

      const imgSrc = getCharacterImage(ch);

      slot.innerHTML = `
        <div class="char-side-plate">
          <div class="rank-badge rank-${ch.rank}" title="${rankMeta.label}">${ch.rank}</div>
          <div class="codename-box">
            <span class="codename-text">${escapeHtml(ch.codename)}</span>
          </div>
        </div>
        <div class="char-frame-wrap">
          <div class="char-frame">
            <div class="char-frame-inner">
              <img class="char-portrait" src="${imgSrc}" alt="${escapeHtml(ch.codename)}" />
              <div class="char-overlay-grad"></div>
              ${adminOpsHtml}
              <div class="char-serial">${escapeHtml(ch.serial || 'SC-000')}</div>
              <div class="academy-tags">${majorHtml}${minorHtml}</div>
              <div class="grade-tag" style="--grade-color:${gradeMeta.color}">
                <span class="grade-dot"></span>
                <span>${escapeHtml(ch.grade)}</span>
              </div>
            </div>
          </div>
        </div>
      `;

      slot.addEventListener('click', (e) => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        const editBtn = e.target.closest('[data-edit]');
        const delBtn = e.target.closest('[data-del]');
        if (editBtn) {
          e.stopPropagation();
          openEditor(editBtn.dataset.edit);
          return;
        }
        if (delBtn) {
          e.stopPropagation();
          deleteCharacter(delBtn.dataset.del);
          return;
        }
        openDetailModal(ch);
      });

      els.rosterTrack.appendChild(slot);
    });

    updateScrollProgress();
  }

  function openDetailModal(ch) {
    const squad = state.squads.find(s => s.id === ch.squadId);
    const rankMeta = RANKS[ch.rank] || RANKS.RS;
    const imgSrc = getCharacterImage(ch);
    const minorRow = ch.minorAcademy
      ? `<div><strong>辅修学院：</strong>${escapeHtml(ch.minorAcademy)}</div>`
      : `<div><strong>辅修学院：</strong>无</div>`;

    els.detailBody.innerHTML = `
      <div class="detail-layout">
        <img class="detail-portrait" src="${imgSrc}" alt="${escapeHtml(ch.codename)}" />
        <div>
          <div class="modal-tag">${escapeHtml(ch.serial || 'SC-ARCHIVE')} // ${rankMeta.label}</div>
          <h3 class="modal-title">${escapeHtml(ch.codename)}</h3>
          <div class="detail-meta-list">
            <div><strong>等级称谓：</strong>${escapeHtml(rankMeta.name)}（${escapeHtml(ch.rank)}）</div>
            <div><strong>性　　别：</strong>${escapeHtml(ch.gender || '男')}</div>
            <div><strong>所属小队：</strong>${escapeHtml(squad ? squad.name : '未分配')}</div>
            <div><strong>当前年级：</strong>${escapeHtml(ch.grade)}</div>
            <div><strong>主修学院：</strong>${escapeHtml(ch.majorAcademy || '未设置')}</div>
            ${minorRow}
          </div>
        </div>
      </div>
    `;
    els.detailModal.classList.remove('hidden');
  }

  function renderAdminUI() {
    els.adminBar.classList.toggle('hidden', !isAdmin);
    els.addSquadBtn.classList.toggle('hidden', !isAdmin);
    els.modeBadge.textContent = isAdmin ? '管理员维护模式' : '只读访问模式';
    els.modeBadge.parentElement.classList.toggle('admin-active', isAdmin);
    els.adminBtnText.textContent = isAdmin ? '已登录维护' : '档案维护';
  }

  function populateSquadSelect(selectedId) {
    const targetId = selectedId === ALL_SQUAD_ID ? (state.squads[0]?.id || '') : selectedId;
    els.charSquad.innerHTML = state.squads.map(s =>
      `<option value="${s.id}" ${s.id === targetId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
    ).join('');
  }

  function populateAcademySelects(major, minor) {
    const names = Object.keys(ACADEMIES);
    els.charMajorAcademy.innerHTML = names.map(n =>
      `<option value="${n}" ${n === major ? 'selected' : ''}>${n}</option>`
    ).join('');
    els.charMinorAcademy.innerHTML = '<option value="">无辅修</option>' + names.map(n =>
      `<option value="${n}" ${n === minor ? 'selected' : ''}>${n}</option>`
    ).join('');
  }

  function updateEditorPreview() {
    if (pendingImageFile) {
      const url = URL.createObjectURL(pendingImageFile);
      els.charImagePreview.src = url;
      return;
    }
    if (currentImageUrl) {
      els.charImagePreview.src = currentImageUrl;
    } else {
      els.charImagePreview.src = makeGenderSilhouette(els.charGender.value || '男', 'SC-NEW');
    }
  }

  function openEditor(charId = null) {
    if (state.squads.length === 0) {
      alert('请先在左侧小队目录点击「+ 新增小队」创建至少一个小队。');
      return;
    }
    const editing = charId ? state.characters.find(c => c.id === charId) : null;
    els.editorTitle.textContent = editing ? `编辑学员档案 · ${editing.codename}` : '录入新学员';
    els.charId.value = editing ? editing.id : '';
    els.charCodename.value = editing ? editing.codename : '';
    els.charRank.value = editing ? editing.rank : 'RS';
    els.charGender.value = editing ? (editing.gender || '男') : '男';
    els.charGrade.value = editing ? editing.grade : '一年级';
    els.charImageFile.value = '';
    populateSquadSelect(editing ? editing.squadId : activeSquadId);
    populateAcademySelects(editing ? editing.majorAcademy : '攻坚', editing ? (editing.minorAcademy || '') : '');

    currentImageUrl = editing ? (editing.image || '') : '';
    pendingImageFile = null;
    updateEditorPreview();
    els.editorModal.classList.remove('hidden');
  }

  async function uploadPortraitFile(file, charId) {
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const filePath = `${charId}_${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('portraits').upload(filePath, file, { upsert: true });
    if (error) throw error;
    const { data } = sb.storage.from('portraits').getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function renameSquad(squadId) {
    const target = state.squads.find(s => s.id === squadId);
    if (!target) return;
    const newName = prompt('请输入新的小队 / 分组名称：', target.name);
    if (!newName || !newName.trim() || newName.trim() === target.name) return;
    const { error } = await sb.from('squads').update({ name: newName.trim() }).eq('id', squadId);
    if (error) {
      alert('重命名小队失败：' + error.message);
      return;
    }
    await loadCloudData();
  }

  async function deleteSquad(squadId) {
    const target = state.squads.find(s => s.id === squadId);
    if (!target) return;
    const memberCount = state.characters.filter(c => c.squadId === squadId).length;
    const msg = memberCount > 0
      ? `小队「${target.name}」下还有 ${memberCount} 名学员，删除小队会同时删除这些学员的档案！\n如需保留学员，请先点「取消」，将他们编辑转移到其他小队后再删。\n\n确定仍要删除吗？`
      : `确定要删除小队「${target.name}」吗？`;
    if (!confirm(msg)) return;
    const { error } = await sb.from('squads').delete().eq('id', squadId);
    if (error) {
      alert('删除小队失败：' + error.message);
      return;
    }
    if (activeSquadId === squadId) {
      activeSquadId = ALL_SQUAD_ID;
    }
    await loadCloudData();
  }

  async function deleteCharacter(charId) {
    const target = state.characters.find(c => c.id === charId);
    if (!target) return;
    if (!confirm(`确定要从云端删除学员「${target.codename}」的档案吗？`)) return;
    const { error } = await sb.from('characters').delete().eq('id', charId);
    if (error) {
      alert('删除失败：' + error.message);
      return;
    }
    await loadCloudData();
  }

  function updateScrollProgress() {
    const vp = els.rosterViewport;
    const maxScroll = vp.scrollWidth - vp.clientWidth;
    if (maxScroll <= 0) {
      els.scrollProgressFill.style.width = '100%';
      return;
    }
    const ratio = (vp.scrollLeft / maxScroll) * 100;
    els.scrollProgressFill.style.width = `${Math.max(15, ratio)}%`;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function renderAll() {
    renderAdminUI();
    renderSquadList();
    renderRoster();
  }

  // ===== 事件绑定 =====
  els.stage.addEventListener('mouseenter', () => setSidebarCollapsed(true));
  els.rosterViewport.addEventListener('mouseenter', () => setSidebarCollapsed(true));
  els.sidebarTrigger.addEventListener('mouseenter', () => setSidebarCollapsed(false));
  els.sidebarTrigger.addEventListener('click', () => setSidebarCollapsed(false));

  els.pinBtn.addEventListener('click', () => {
    sidebarPinned = !sidebarPinned;
    els.pinBtn.classList.toggle('pinned', sidebarPinned);
    if (sidebarPinned) setSidebarCollapsed(false);
  });

  els.navPrev.addEventListener('click', () => els.rosterViewport.scrollBy({ left: -620, behavior: 'smooth' }));
  els.navNext.addEventListener('click', () => els.rosterViewport.scrollBy({ left: 620, behavior: 'smooth' }));
  els.rosterViewport.addEventListener('scroll', updateScrollProgress);
  els.rosterViewport.addEventListener('wheel', (e) => {
    if (els.rosterViewport.scrollWidth > els.rosterViewport.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      els.rosterViewport.scrollLeft += e.deltaY * 1.35;
    }
  }, { passive: false });

  // 鼠标按住拖拽横向滑动
  let isDragging = false;
  let dragStartX = 0;
  let dragStartScrollLeft = 0;
  let dragMoved = false;

  els.rosterViewport.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button')) return;
    if (els.rosterViewport.scrollWidth <= els.rosterViewport.clientWidth) return;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartScrollLeft = els.rosterViewport.scrollLeft;
    els.rosterViewport.classList.add('dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 6) dragMoved = true;
    els.rosterViewport.scrollLeft = dragStartScrollLeft - dx * 1.25;
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    els.rosterViewport.classList.remove('dragging');
    if (dragMoved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
  });

  // 管理员登录与登出（Supabase Auth）
  els.adminBtn.addEventListener('click', () => {
    if (isAdmin) {
      openEditor(null);
      return;
    }
    els.loginError.classList.add('hidden');
    els.loginModal.classList.remove('hidden');
    setTimeout(() => els.adminEmail.focus(), 50);
  });

  els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!sb) return;
    els.loginError.classList.add('hidden');
    els.loginSubmitBtn.disabled = true;
    els.loginSubmitBtn.textContent = '验证中...';
    const { error } = await sb.auth.signInWithPassword({
      email: els.adminEmail.value.trim(),
      password: els.adminPwd.value
    });
    els.loginSubmitBtn.disabled = false;
    els.loginSubmitBtn.textContent = '验证并进入';
    if (error) {
      els.loginError.textContent = '登录失败：' + error.message;
      els.loginError.classList.remove('hidden');
      return;
    }
    isAdmin = true;
    els.adminPwd.value = '';
    els.loginModal.classList.add('hidden');
    renderAll();
  });

  els.logoutBtn.addEventListener('click', async () => {
    if (sb) await sb.auth.signOut();
    isAdmin = false;
    renderAll();
  });

  els.addCharBtn.addEventListener('click', () => openEditor(null));
  els.refreshBtn.addEventListener('click', () => loadCloudData());

  els.addSquadBtn.addEventListener('click', async () => {
    const name = prompt('请输入新小队 / 分组名称（例如：一年级暂无小队）：');
    if (!name || !name.trim()) return;
    const id = 'sq-' + Date.now();
    const sortOrder = state.squads.length + 1;
    const { error } = await sb.from('squads').insert({ id, name: name.trim(), sort_order: sortOrder });
    if (error) {
      alert('新增小队失败：' + error.message);
      return;
    }
    activeSquadId = id;
    await loadCloudData();
  });

  els.charGender.addEventListener('change', updateEditorPreview);

  els.charImageFile.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    pendingImageFile = file;
    updateEditorPreview();
  });

  els.clearImageBtn.addEventListener('click', () => {
    pendingImageFile = null;
    currentImageUrl = '';
    els.charImageFile.value = '';
    updateEditorPreview();
  });

  els.charForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const major = els.charMajorAcademy.value;
    const minor = els.charMinorAcademy.value;
    if (minor && minor === major) {
      alert('辅修学院不能与主修学院相同，请重新选择或设为「无辅修」。');
      return;
    }

    els.saveCharBtn.disabled = true;
    els.saveCharBtn.textContent = '上传保存中...';
    try {
      const existingId = els.charId.value;
      const id = existingId || ('c-' + Date.now());
      let finalImageUrl = currentImageUrl;

      if (pendingImageFile) {
        finalImageUrl = await uploadPortraitFile(pendingImageFile, id);
      }

      const existing = existingId ? state.characters.find(c => c.id === existingId) : null;
      const row = {
        id,
        squad_id: els.charSquad.value,
        codename: els.charCodename.value.trim().slice(0, 6),
        rank: els.charRank.value,
        gender: els.charGender.value,
        grade: els.charGrade.value,
        major_academy: major,
        minor_academy: minor,
        serial: existing ? existing.serial : ('SC-' + String(state.characters.length + 101)),
        image_url: finalImageUrl
      };

      const { error } = existingId
        ? await sb.from('characters').update(row).eq('id', id)
        : await sb.from('characters').insert(row);

      if (error) throw error;

      if (activeSquadId !== ALL_SQUAD_ID) {
        activeSquadId = row.squad_id;
      }
      els.editorModal.classList.add('hidden');
      await loadCloudData();
    } catch (err) {
      alert('保存失败：' + (err.message || err));
    } finally {
      els.saveCharBtn.disabled = false;
      els.saveCharBtn.textContent = '保存档案';
    }
  });

  els.exportBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scar-archive-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close)?.classList.add('hidden');
    });
  });

  async function init() {
    if (sb) {
      const { data } = await sb.auth.getSession();
      isAdmin = Boolean(data?.session);
      sb.auth.onAuthStateChange((_event, session) => {
        isAdmin = Boolean(session);
        renderAll();
      });
    }
    await loadCloudData();
  }

  init();
})();
