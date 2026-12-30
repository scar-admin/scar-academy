(() => {
  const { url: SUPABASE_URL, key: SUPABASE_KEY } = window.SCAR_DB;

  const ALL_SQUAD_ID = '__ALL__';
  const FACULTY_SQUAD_ID = 'sq-faculty';
  const UNASSIGNED_SQUAD_ID = 'sq-unassigned';
  const FIXED_SQUAD_IDS = [FACULTY_SQUAD_ID, UNASSIGNED_SQUAD_ID];

  const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

  const ACADEMIES = {
    '攻坚': {
      fullName: '作战与攻坚',
      color: '#ef4444',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>'
    },
    '辅助': {
      fullName: '辅助与战术',
      color: '#f59e0b',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2"/></svg>'
    },
    '侦查': {
      fullName: '侦查与通讯',
      color: '#06b6d4',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>'
    },
    '医疗': {
      fullName: '医疗与支援',
      color: '#10b981',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 7v10M7 12h10"/></svg>'
    },
    '工程': {
      fullName: '工程与后勤',
      color: '#f97316',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
    },
    '研究': {
      fullName: '研究与开发',
      color: '#a855f7',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6.5L4.5 19a1.5 1.5 0 0 0 1.3 2.25h12.4A1.5 1.5 0 0 0 19.5 19L14 9.5V3"/><path d="M7.5 15h9"/></svg>'
    }
  };

  const RANKS = {
    RS: { name: '预备愈痕者', label: 'RS · 预备愈痕者' },
    BE: { name: '新人愈痕者', label: 'BE · 新人愈痕者' },
    RE: { name: '正式愈痕者', label: 'RE · 正式愈痕者' },
    NE: { name: '中坚愈痕者', label: 'NE · 中坚愈痕者' },
    SE: { name: '资深愈痕者', label: 'SE · 资深愈痕者' },
    SS: { name: '高级资深愈痕者', label: 'SS · 高级资深愈痕者' }
  };

  const STUDENT_GRADES = ['一年级', '二年级', '三年级', '四年级'];
  const FACULTY_ROLES = ['院长', '教师'];
  const RANK_WEIGHT = { RS: 1, BE: 2, RE: 3, NE: 4, SE: 5, SS: 6 };
  const GRADE_WEIGHT = { '一年级': 1, '二年级': 2, '三年级': 3, '四年级': 4 };

  // 全体人员排序规则：按级别从低到高 -> 先学生后院长后教师 -> 先低年级后高年级
  function sortCharactersForAllView(list) {
    const getRoleWeight = (ch) => {
      if (isFacultySquad(ch.squadId)) {
        return ch.grade === '院长' ? 2 : 3;
      }
      return 1;
    };
    return [...list].sort((a, b) => {
      const rDiff = (RANK_WEIGHT[a.rank] || 99) - (RANK_WEIGHT[b.rank] || 99);
      if (rDiff !== 0) return rDiff;

      const roleA = getRoleWeight(a);
      const roleB = getRoleWeight(b);
      if (roleA !== roleB) return roleA - roleB;

      if (roleA === 1) {
        const gDiff = (GRADE_WEIGHT[a.grade] || 99) - (GRADE_WEIGHT[b.grade] || 99);
        if (gDiff !== 0) return gDiff;
      }
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    });
  }

  const TAG_COLORS = {
    '一年级': '#38bdf8',
    '二年级': '#34d399',
    '三年级': '#fbbf24',
    '四年级': '#f472b6',
    '院长': '#f59e0b',
    '教师': '#a78bfa'
  };

  const CAPTAIN_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16L3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5v-2z"/></svg>';

  function makeGenderSilhouette(gender) {
    const isFemale = gender === '女';
    const figureSvg = isFemale
      ? `<path d="M264 134 C214 134, 184 172, 182 232 C178 286, 166 336, 152 384 L196 376 C192 418, 164 470, 146 566 L132 704 L396 704 L382 566 C364 470, 336 418, 332 376 L376 384 C362 336, 350 286, 346 232 C344 172, 314 134, 264 134 Z" fill="#05070c" stroke="rgba(148,163,184,0.28)" stroke-width="2"/>
         <path d="M216 340 C232 356, 296 356, 312 340" fill="none" stroke="rgba(103,232,249,0.2)" stroke-width="2"/>`
      : `<path d="M264 134 C224 134, 202 162, 202 204 C202 234, 214 260, 232 272 L232 308 C176 322, 134 364, 118 446 L94 704 L434 704 L410 446 C394 364, 352 322, 296 308 L296 272 C314 260, 326 234, 326 204 C326 162, 304 134, 264 134 Z" fill="#05070c" stroke="rgba(148,163,184,0.28)" stroke-width="2"/>
         <path d="M198 332 L264 388 L330 332" fill="none" stroke="rgba(103,232,249,0.2)" stroke-width="2"/>`;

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
        <text x="264" y="634" text-anchor="middle" fill="rgba(203,213,225,0.48)" font-family="Consolas,monospace" font-size="15" letter-spacing="3">NO PORTRAIT · ${isFemale ? 'FEMALE' : 'MALE'}</text>
      </svg>
    `.trim();
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  function getCharacterImage(ch) {
    if (ch.image && ch.image.trim()) return ch.image;
    return makeGenderSilhouette(ch.gender || '男');
  }

  function isFixedSquad(id) {
    return FIXED_SQUAD_IDS.includes(id);
  }

  function isFacultySquad(id) {
    return id === FACULTY_SQUAD_ID;
  }

  function isUnassignedSquad(id) {
    return id === UNASSIGNED_SQUAD_ID;
  }

  function getCustomSquads() {
    return state.squads.filter(s => !isFixedSquad(s.id));
  }

  let state = { squads: [], characters: [] };
  let activeSquadId = ALL_SQUAD_ID;
  let isAdmin = false;
  let sidebarCollapsed = true;
  let currentImageUrl = '';
  let pendingImageFile = null;
  let previewObjectUrl = '';
  let suppressClick = false;
  let loadingMessage = '正在连接云端档案库...';
  let parsedBatchRows = [];
  let matchedBatchImages = [];
  let parsedBatchDocs = [];
  let hasExtendedCols = true;
  let hasDocCols = true;
  let hasAvatarColumn = false;
  let hasInitialRank = false;
  const rankUpgrade = '请先在 Supabase 执行 initial-rank.sql 并刷新档案，再保存等级。';
  const avatarUpgrade = '尚未读取到头像字段，请先运行 avatar-upgrade.sql 并刷新档案。';
  const avatarEditor = createAvatarEditor({
    academies: ACADEMIES,
    silhouette: makeGenderSilhouette,
    async saveCrop(ch, crop) {
      if (!isAdmin || !sb) throw new Error('请先登录档案维护');
      if (!hasAvatarColumn) throw new Error(avatarUpgrade);
      const { data, error } = await sb.from('characters')
        .update({avatar_crop: crop ? {...crop,source:ch.image} : null})
        .eq('id',ch.id).eq('image_url',ch.image).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('立绘已更新或无写入权限，请刷新档案');
    }
  });
  let hasDocRegistryTable = true;
  let autoPresetSyncedOnce = false;
  let activeRankFilter = '';
  const LOCAL_DOC_REGISTRY_KEY = 'scar_doc_registry_cache_v1';
  const DEMO_DOC_URL = 'https://docs.qq.com/doc/DZER0VFJVekxBWHdq?nlc=1';
  const DEMO_DOC_LABEL = '芙兰朵·艾莉薇安（控光的幻术师）';
  const BUILTIN_DOC_PRESETS = {
    '无不想': { realName: '柯林', docUrl: 'https://docs.qq.com/doc/DZHBrVUpGdk9ySXFQ' },
    '□': { realName: '羽塚来斗', docUrl: 'https://docs.qq.com/doc/DZE9TRmZvRUVrVVh3' },
    '冻狱': { realName: '欧斯玛·法·特莱莎', docUrl: 'https://docs.qq.com/doc/DZFVjQk9GWWJtSHZu' },
    '钻石花': { realName: '黎明玫', docUrl: 'https://docs.qq.com/doc/DZEp6WkdxZUN6WkR2' },
    '梦游': { realName: '伊万诺夫·齐诺威·奇拉达维奇', docUrl: 'https://docs.qq.com/doc/DZHR1eUxVY0duaG93' },
    '肢体催化剂': { realName: '艾洛蒂.蒙彼利埃', docUrl: 'https://docs.qq.com/doc/DZGhsanVpUWdQcXBK' },
    '风弦': { realName: '沈霜迟', docUrl: 'https://docs.qq.com/doc/DZEJ6bWJxVUxrcWNi' },
    '心剑': { realName: '天城一心', docUrl: 'https://docs.qq.com/doc/DZGZHVUxObWR0RnB5' },
    '止戈': { realName: '君鸣心', docUrl: 'https://docs.qq.com/doc/DZFFmcnFJTXp5eXJk' },
    '胡桃夹子': { realName: '艾玛·霍夫曼', docUrl: 'https://docs.qq.com/doc/DZFJMamZVV1pWa1dE' },
    '蜘蛛忍者': { realName: '陈江明', docUrl: 'https://docs.qq.com/doc/DZEFGb2RucU9TTVhT' },
    '暗黑大魔姬': { realName: '李沐晴', docUrl: 'https://docs.qq.com/doc/DZEJHQWtGYndmckJI' },
    '闪金狮卫': { realName: '塞拉菲娜·莱恩诺拉', docUrl: 'https://docs.qq.com/doc/DZHpzbHZzeURJZEhU' },
    '耀金狮卫': { realName: '斯卡娅·布列尼塔', docUrl: 'https://docs.qq.com/doc/DZFFRY25FV2tpbUds' },
    '萨凡纳': { realName: '商九音', docUrl: 'https://docs.qq.com/doc/DZGdKcUdrRVNPSHhj' },
    '晨光先锋': { realName: '荻原中山', docUrl: 'https://docs.qq.com/doc/DZHNwS0FJTEhiaEFF' },
    '灵狸': { realName: '猫西 晓兰', docUrl: 'https://docs.qq.com/doc/DZFV3eEVZSGh0SWVP' },
    '超越天空钢铁毁灭者·再现传奇之人': { realName: '乔瑟夫·乔托·阿维罗·多斯桑托斯', docUrl: 'https://docs.qq.com/doc/DZFB0Q2FsWUpvT2RZ' },
    '白玫瑰': { realName: '江瑟瑟', docUrl: 'https://docs.qq.com/doc/DZG9GcEtSWWJGYndm' },
    '弧星': { realName: '卡门', docUrl: 'https://docs.qq.com/doc/DZEp5aExOU09RQnR5' },
    '哒咕': { realName: '白鸟透羽', docUrl: 'https://docs.qq.com/doc/DZFhQc3B5bWRsSFhn' },
    '黯星': { realName: '艾蕾西亚·科尔特斯', docUrl: 'https://docs.qq.com/doc/DZHpnRHJraXZuR2d2' },
    '差雅': { realName: '李凌凌', docUrl: 'https://docs.qq.com/doc/DZGpzUERYRkZwcFdi' },
    '金棘': { realName: '克里姆·特格罗姆洛夫斯基', docUrl: 'https://docs.qq.com/doc/DZE5jZXd6THRndWx1' },
    '天使羽翼': { realName: '珞丝丽娜·薇诺娜·伊芙瓦尔德', docUrl: 'https://docs.qq.com/doc/DZFZrbXhNS21OaUdF' },
    '动画师': { realName: '宫崎 绫雫', docUrl: 'https://docs.qq.com/doc/DZEhDQ2pIdnN3TWFD' },
    '卫城女神': { realName: '罗曼·门罗', docUrl: 'https://docs.qq.com/doc/DZG1EWUxPcHVIa3J6' },
    '黄金瞳': { realName: '艾莲娜·尤克希拉尔', docUrl: 'https://docs.qq.com/doc/DZFpFUXVFZ2pTdnhG' },
    '碎芒星': { realName: '约瑟夫·勒福', docUrl: 'https://docs.qq.com/doc/DZGdybG1VZHR6ZUJU' },
    '海蓝苹果': { realName: '齐莅珺', docUrl: 'https://docs.qq.com/doc/DZFVpaXZvTFVoUXN0' },
    '超深渊带': { realName: '黑江星咲', docUrl: 'https://docs.qq.com/doc/DZERuZXFyZU1CZ2ds' },
    '鵺': { realName: '艾莉莎·梅郎', docUrl: 'https://docs.qq.com/doc/DZHh4WmJXeVFERG9t' },
    '岩脉之灵': { realName: '鎏拓', docUrl: 'https://docs.qq.com/doc/DZGxRZXpZanhtakRm' },
    '欢笑的月牙': { realName: '神乐 狼牙奈', docUrl: 'https://docs.qq.com/doc/DZHd5amRmRVROV01q' },
    '二淼': { realName: '淼无量', docUrl: 'https://docs.qq.com/doc/DZEpOUVNMVkpvZEFZ' },
    '西瓜01': { realName: '汉娜·里维斯', docUrl: 'https://docs.qq.com/doc/DZFhnUWh0TFdJVFhk' },
    '叶子': { realName: '云梦', docUrl: 'https://docs.qq.com/doc/DZE9HQWRjU25zZVdi' },
    '流星': { realName: '格萝斯·梅尔·克里斯蒂', docUrl: 'https://docs.qq.com/doc/DZFZOSmF2aVVicndJ' },
    '月桂': { realName: '卡珊德拉·宾特·拉阿哈德', docUrl: 'https://docs.qq.com/doc/DZGZyRE1CbVRqdEJ5' },
    '碧水剑': { realName: '顾水清', docUrl: 'https://docs.qq.com/doc/DZE9weUVqeFJHb0hU' },
    '剑涟': { realName: '江苡昕', docUrl: 'https://docs.qq.com/doc/DZHpCaHRRSm1BYVJK' },
    '剑宗': { realName: '翳己荫', docUrl: 'https://docs.qq.com/doc/DZG55Y29BdG51emdE' },
    '鎏金织凝': { realName: '刻洛默斯.劳雷尔', docUrl: 'https://docs.qq.com/doc/DZEtHaUdRU1hIaWFv' },
    '令羽': { realName: '诸葛翎', docUrl: 'https://docs.qq.com/doc/DZGJGT0xPZWh5WUx5' },
    '垂耳兔': { realName: '宋春归', docUrl: 'https://docs.qq.com/doc/DZG91SkdMU0NNaWRs' },
    '吉祥物': { realName: '神崎瑠花', docUrl: 'https://docs.qq.com/doc/DZHJxUkxWdE52V3BI' },
    '待机蓝牙丧尸': { realName: '商时予', docUrl: 'https://docs.qq.com/doc/DZG1wVHVRcVpzd3NR' },
    '旋风': { realName: '宫崎雪', docUrl: 'https://docs.qq.com/doc/DZGZYT09Cc09xYUtI' },
    '控光的幻术师': { realName: '芙兰朵·艾莉薇安', docUrl: 'https://docs.qq.com/doc/DZER0VFJVekxBWHdq' },
    '马赫': { realName: '陈心', docUrl: 'https://docs.qq.com/doc/DZEZyWXdFT0pnWERv' },
    '扼火': { realName: '艾蕾莎·斯芬特', docUrl: 'https://docs.qq.com/doc/DZFBFcVRxU21wQXBn' },
    '灰土': { realName: '卡梅伦·贝克', docUrl: 'https://docs.qq.com/doc/DZHRrakpKWGhIR3do' },
    '流霄': { realName: '江云欣', docUrl: 'https://docs.qq.com/doc/DZHVqV0d0QkhFWmFa' },
    '黑桃A': { realName: '科尔莫菲·克莱蒙特-陈/陈元', docUrl: 'https://docs.qq.com/doc/DZEx0UmxrZEFZZmVY' },
    '雪爪云': { realName: '苏酥雪', docUrl: 'https://docs.qq.com/doc/DZEVoaE5MZ3pnZ3F4' },
    '皈虚': { realName: '林溪', docUrl: 'https://docs.qq.com/doc/DZGFEQVZFRmZWVndD' },
    '煌炎': { realName: '龙燚', docUrl: 'https://docs.qq.com/doc/DZHJHeWRWbEdmc014' },
    '怪兽电池': { realName: '卡莉·夏兰', docUrl: 'https://docs.qq.com/doc/DZExLU1RQd1NYSHBF' },
    '绛': { realName: '百鬼喰', docUrl: 'https://docs.qq.com/doc/DZFVQWGV3Y3R6ckti' },
    '汤火': { realName: '伊冯·凯文', docUrl: 'https://docs.qq.com/doc/DZHhCWXhxRExRWmJU' },
    '哈勃琼斯': { realName: '日暮朱和', docUrl: 'https://docs.qq.com/doc/DZHVCS21xSE9JVkJv' },
    '恶狼': { realName: '夜沁', docUrl: 'https://docs.qq.com/doc/DZGRBQ1JOS2dyTVNy' },
    '勾指': { realName: '吉里安诺.希门尼斯', docUrl: 'https://docs.qq.com/doc/DZEJhZ2pWRHZzQnpE' },
    '特急骑士·黎明': { realName: '朝仓宝乃', docUrl: 'https://docs.qq.com/doc/DZHdVQkRMZXpKdGpJ' },
    '血肉诗': { realName: '花泽 晓', docUrl: 'https://docs.qq.com/doc/DZEhnc2RjRUtycEts' },
    '血腥女王': { realName: '伊莎贝拉·卡文迪许·格罗夫纳', docUrl: 'https://docs.qq.com/doc/DZEdWQ3VtZEFBVnB5' },
    '耀光': { realName: '柳德米拉 佛拉基米罗夫娜 罗曼诺娃', docUrl: 'https://docs.qq.com/doc/DZFBzc3VSaVdrTmNF' },
    '坠龙': { realName: '龙雪宁', docUrl: 'https://docs.qq.com/doc/DZFFWZ1FxbGV4c3B3' },
    '花神信徒': { realName: '洛嫣', docUrl: 'https://docs.qq.com/doc/DZHh0YkttU0dEc3Jx' },
    '灾狼': { realName: '克伦·莱茵斯', docUrl: 'https://docs.qq.com/doc/DZEtoVEF2dnBqeUdo' },
    '银河至尊': { realName: '欧文·劳徳·乌尔蒂梅特', docUrl: 'https://docs.qq.com/doc/DZENhbHZQS2VYTHRi' },
    '永恒辉煌': { realName: '清水谷昭平', docUrl: 'https://docs.qq.com/doc/DZGpSc3ZqZkt2ekNF' },
    '湖心': { realName: '季兰诺', docUrl: 'https://docs.qq.com/doc/DZFBoS3VDQkhSbmFq' },
    '洪炉之主': { realName: '朱晓鸢', docUrl: 'https://docs.qq.com/doc/DZGxuU3pVTk9VTVFZ' },
    '樱之梦': { realName: '林星雅', docUrl: 'https://docs.qq.com/doc/DZG1sTXFEQnh2a0du' },
    'Time': { realName: '樱时遥', docUrl: 'https://docs.qq.com/doc/DZFFLbmF0SHdidXVr' },
    '雪玫瑰': { realName: '罗莎·阿尔诺·格里森', docUrl: 'https://docs.qq.com/doc/DZHhRdEdSR2JySUhK' },
    '机师': { realName: '娜塔莉娅·阿列克谢耶芙娜·奥克佳布斯卡娅', docUrl: 'https://docs.qq.com/doc/DZGhvREZvcmpScFJK' },
    '仓鼠症': { realName: '铃木影', docUrl: 'https://docs.qq.com/doc/DZHJEZG1ZaVRtTVNW' },
    '菟丝子': { realName: '早苗琉花', docUrl: 'https://docs.qq.com/doc/DZE5teU9keWVSdnht' },
    '雪女': { realName: '云筱月', docUrl: 'https://docs.qq.com/doc/DZHNvdUhWaHNXV1BU' },
    '神恩': { realName: '玛丽安·盖勒德', docUrl: 'https://docs.qq.com/doc/DZHNYakNkdnFBVGRD' },
    '狂风煞': { realName: '卢卡·文托', docUrl: 'https://docs.qq.com/doc/DZG5iV2F3VWRLcFNS' },
    '风痕': { realName: '林枫', docUrl: 'https://docs.qq.com/doc/DZFBaQmVXR1FiS0J4' },
    '皇家战锤': { realName: '菲奥娜 · 纽特', docUrl: 'https://docs.qq.com/doc/DZGxTSFJ0RVpEQVFR' },
    '荷鲁斯之子': { realName: '法里斯·哈桑·纳赛尔·阿拉法特', docUrl: 'https://docs.qq.com/doc/DZG51SkFsanhSYk9H' },
    '军械师': { realName: '若叶团子', docUrl: 'https://docs.qq.com/doc/DZE16dVFGZHVMaGpT' },
    '日令': { realName: '卡拉瑞涅·幽尔希卡•奥特斯', docUrl: 'https://docs.qq.com/doc/DZGZLbkRSSUZsYUxJ' },
    '灿阳': { realName: '桑妮娅·布莱特', docUrl: 'https://docs.qq.com/doc/DZFVOZmZ2dFBSWm5i' },
    '伪信之翼': { realName: '米迦伊·亚历山德罗夫娜·拉祖莫夫娃', docUrl: 'https://docs.qq.com/doc/DZGFaV3VEaVB4S2xj' },
    '无懈可击': { realName: '格蕾丝·爱丽克丝', docUrl: 'https://docs.qq.com/doc/DZEpFTEJNZW5oTWNp' },
    '小鱼王': { realName: '闻人愿', docUrl: 'https://docs.qq.com/doc/DZGZxWXRxY0NxQURD' },
    '枫林': { realName: '艾琳娜·加西娅', docUrl: 'https://docs.qq.com/doc/DZEFGcGxFUUxYTHFj' },
    'Era': { realName: '礼符奈', docUrl: 'https://docs.qq.com/doc/DZEx4SGNCUHp6QmZk' },
    '异化心脏': { realName: '折原雾枝', docUrl: 'https://docs.qq.com/doc/DZEFCeWh0cFdseUFK' },
    '阿奈什卡': { realName: '梅伊达尼亚·斯维塔那·赫维斯卡', docUrl: 'https://docs.qq.com/doc/DZHN6Z21DTVFycGhy' }
  };

  // 云端预存链接池（合并内置 96 人目录 + localStorage 缓存 + Supabase doc_registry 云端表）
  let cloudDocRegistry = {};

  function readLocalDocRegistry() {
    try {
      const raw = localStorage.getItem(LOCAL_DOC_REGISTRY_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_e) {
      return {};
    }
  }

  function writeLocalDocRegistry(mapObj) {
    try {
      localStorage.setItem(LOCAL_DOC_REGISTRY_KEY, JSON.stringify(mapObj));
    } catch (_e) {
      // ignore storage quota errors
    }
  }

  function getMergedDocRegistry() {
    return { ...BUILTIN_DOC_PRESETS, ...readLocalDocRegistry(), ...cloudDocRegistry };
  }

  function findDocPreset(codename) {
    if (!codename) return {};
    const trimmed = String(codename).trim();
    const registry = getMergedDocRegistry();
    if (registry[trimmed]) return registry[trimmed];
    const shortCode = trimmed.slice(0, 6);
    if (registry[shortCode]) return registry[shortCode];
    const foundKey = Object.keys(registry).find(k => k.slice(0, 6) === shortCode);
    return foundKey ? registry[foundKey] : {};
  }

  // 拖拽排序状态
  let dragSquadId = null;
  let dragCharId = null;
  let dragCharGroupKey = null;

  const els = {
    landscapePrompt: document.getElementById('landscapePrompt'),
    dismissLandscapeBtn: document.getElementById('dismissLandscapeBtn'),
    sidebar: document.getElementById('sidebar'),
    sidebarTrigger: document.getElementById('sidebarTrigger'),
    closeSidebarBtn: document.getElementById('closeSidebarBtn'),
    squadBanner: document.getElementById('squadBanner'),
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
    legendBar: document.getElementById('legendBar'),
    legendTitle: document.getElementById('legendTitle'),
    stage: document.getElementById('stage'),
    hudSearch: document.getElementById('hudSearch'),
    searchInput: document.getElementById('searchInput'),
    searchClearBtn: document.getElementById('searchClearBtn'),
    searchDropdown: document.getElementById('searchDropdown'),
    adminTotalBadge: document.getElementById('adminTotalBadge'),
    adminTotalCount: document.getElementById('adminTotalCount'),
    adminBtn: document.getElementById('adminBtn'),
    adminBtnText: document.getElementById('adminBtnText'),
    modeBadge: document.getElementById('modeBadge'),
    adminBar: document.getElementById('adminBar'),
    addCharBtn: document.getElementById('addCharBtn'),
    batchImportBtn: document.getElementById('batchImportBtn'),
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
    charRealName: document.getElementById('charRealName'),
    charRank: document.getElementById('charRank'),
    charInitialRank: document.getElementById('charInitialRank'),
    charGender: document.getElementById('charGender'),
    charSquad: document.getElementById('charSquad'),
    charGradeLabel: document.getElementById('charGradeLabel'),
    charGrade: document.getElementById('charGrade'),
    captainField: document.getElementById('captainField'),
    charIsCaptain: document.getElementById('charIsCaptain'),
    charMajorAcademyLabel: document.getElementById('charMajorAcademyLabel'),
    charMajorAcademy: document.getElementById('charMajorAcademy'),
    minorAcademyField: document.getElementById('minorAcademyField'),
    charMinorAcademy: document.getElementById('charMinorAcademy'),
    charDocUrl: document.getElementById('charDocUrl'),
    charImageFile: document.getElementById('charImageFile'),
    clearImageBtn: document.getElementById('clearImageBtn'),
    charImagePreview: document.getElementById('charImagePreview'),
    saveCharBtn: document.getElementById('saveCharBtn'),
    batchModal: document.getElementById('batchModal'),
    batchPaneRoster: document.getElementById('batchPaneRoster'),
    batchPaneImages: document.getElementById('batchPaneImages'),
    batchPaneDocs: document.getElementById('batchPaneDocs'),
    fillBatchSampleBtn: document.getElementById('fillBatchSampleBtn'),
    downloadTemplateBtn: document.getElementById('downloadTemplateBtn'),
    batchOverwriteDup: document.getElementById('batchOverwriteDup'),
    batchTextInput: document.getElementById('batchTextInput'),
    batchRosterSummary: document.getElementById('batchRosterSummary'),
    batchRosterPreviewWrap: document.getElementById('batchRosterPreviewWrap'),
    batchRosterPreviewBody: document.getElementById('batchRosterPreviewBody'),
    runBatchRosterBtn: document.getElementById('runBatchRosterBtn'),
    batchImageFiles: document.getElementById('batchImageFiles'),
    batchImageSummary: document.getElementById('batchImageSummary'),
    batchImagePreviewWrap: document.getElementById('batchImagePreviewWrap'),
    batchImagePreviewBody: document.getElementById('batchImagePreviewBody'),
    runBatchImagesBtn: document.getElementById('runBatchImagesBtn'),
    docxImportFile: document.getElementById('docxImportFile'),
    loadPresetDocsBtn: document.getElementById('loadPresetDocsBtn'),
    clearDocPasteBtn: document.getElementById('clearDocPasteBtn'),
    docPasteZone: document.getElementById('docPasteZone'),
    batchDocSummary: document.getElementById('batchDocSummary'),
    batchDocPreviewWrap: document.getElementById('batchDocPreviewWrap'),
    batchDocPreviewBody: document.getElementById('batchDocPreviewBody'),
    runBatchDocsBtn: document.getElementById('runBatchDocsBtn')
  };

  function setSidebarCollapsed(collapsed) {
    sidebarCollapsed = collapsed;
    els.sidebar.classList.toggle('collapsed', collapsed);
    els.sidebarTrigger.classList.toggle('visible', collapsed);
    document.body.classList.toggle('sidebar-open', !collapsed);
    requestAnimationFrame(updateResponsiveCardSizing);
    setTimeout(updateResponsiveCardSizing, 380);
  }

  // 根据当前视图中卡片的实际宽度，按比例下发卡片底部/顶部 Tag 尺寸变量，彻底杜绝跨分辨率重叠
  function applyHudTagVariables(vp, cardW) {
    const scale = Math.max(0.62, Math.min(1.02, cardW / 228));
    const inset = Math.round(Math.max(4, Math.min(10, cardW * 0.044)));
    const tagFs = Number(Math.max(8.5, Math.min(12, 12 * scale)).toFixed(1));
    const minorFs = Number(Math.max(8, Math.min(11, 11 * scale)).toFixed(1));
    const roleFs = Number(Math.max(7.5, Math.min(9, 9 * scale)).toFixed(1));
    const gradeFs = Number(Math.max(8.5, Math.min(12, 12 * scale)).toFixed(1));
    const padY = Number(Math.max(2, Math.min(4.5, 4.2 * scale)).toFixed(1));
    const padX = Number(Math.max(4.5, Math.min(9, 8.5 * scale)).toFixed(1));
    const gradePadY = Number(Math.max(2, Math.min(5, 4.6 * scale)).toFixed(1));
    const gradePadX = Number(Math.max(5, Math.min(10, 9.2 * scale)).toFixed(1));
    const iconSize = Number(Math.max(9.5, Math.min(14, 13.5 * scale)).toFixed(1));
    const dotSize = Number(Math.max(4, Math.min(6, 5.8 * scale)).toFixed(1));
    const stackGap = Number(Math.max(3, Math.min(6, 5.5 * scale)).toFixed(1));
    const innerGap = Number(Math.max(2.5, Math.min(5, 4.6 * scale)).toFixed(1));
    const capFs = Number(Math.max(8.5, Math.min(11, 11 * scale)).toFixed(1));
    const capPadY = Number(Math.max(2, Math.min(4, 3.8 * scale)).toFixed(1));
    const capPadX = Number(Math.max(5, Math.min(10, 9.5 * scale)).toFixed(1));
    const capIcon = Number(Math.max(9, Math.min(12, 12 * scale)).toFixed(1));
    const letterSp = cardW < 175 ? '0px' : '0.6px';
    const borderL = cardW < 155 ? '2px' : '3px';
    // 当卡片宽度较窄（如展开左侧目录或低分辨率屏幕）时，隐藏「主修/辅修」后缀文字（保留上下主辅顺序与颜色图标），释放横向空间防止碰撞
    const roleDisplay = cardW < 172 ? 'none' : 'inline-block';

    vp.style.setProperty('--tag-inset', `${inset}px`);
    vp.style.setProperty('--tag-fs', `${tagFs}px`);
    vp.style.setProperty('--tag-minor-fs', `${minorFs}px`);
    vp.style.setProperty('--tag-role-fs', `${roleFs}px`);
    vp.style.setProperty('--grade-fs', `${gradeFs}px`);
    vp.style.setProperty('--tag-pad-y', `${padY}px`);
    vp.style.setProperty('--tag-pad-x', `${padX}px`);
    vp.style.setProperty('--grade-pad-y', `${gradePadY}px`);
    vp.style.setProperty('--grade-pad-x', `${gradePadX}px`);
    vp.style.setProperty('--tag-icon', `${iconSize}px`);
    vp.style.setProperty('--grade-dot', `${dotSize}px`);
    vp.style.setProperty('--tag-stack-gap', `${stackGap}px`);
    vp.style.setProperty('--tag-inner-gap', `${innerGap}px`);
    vp.style.setProperty('--cap-fs', `${capFs}px`);
    vp.style.setProperty('--cap-pad-y', `${capPadY}px`);
    vp.style.setProperty('--cap-pad-x', `${capPadX}px`);
    vp.style.setProperty('--cap-icon', `${capIcon}px`);
    vp.style.setProperty('--tag-ls', letterSp);
    vp.style.setProperty('--tag-border-l', borderL);
    vp.style.setProperty('--role-display', roleDisplay);
  }

  // 动态分辨率自适应计算：确保不同分辨率与系统缩放（125%/150%）下，6 人小队都能在一屏内完整展示且高度不溢出，同时同步所有视图的 Tag 缩放
  function updateResponsiveCardSizing() {
    const vp = els.rosterViewport;
    if (!vp) return;

    // 全体成员（双行）与暂无小队（四行）：清理单排专用布局变量，但实时测量实际卡片宽度下发 Tag 防重叠变量
    if (activeSquadId === ALL_SQUAD_ID || isUnassignedSquad(activeSquadId) || matchMedia('(max-width:680px),(max-width:960px) and (orientation:portrait),(max-height:540px)').matches) {
      ['--card-w', '--side-w', '--side-gap', '--slot-gap', '--vp-pad-x', '--rank-fs', '--code-fs', '--code-min-h']
        .forEach(k => vp.style.removeProperty(k));
      const sampleCard = vp.querySelector('.char-frame-wrap');
      const measuredW = sampleCard ? sampleCard.getBoundingClientRect().width : (activeSquadId === ALL_SQUAD_ID ? 176 : 196);
      applyHudTagVariables(vp, measuredW || 180);
      return;
    }

    const vw = window.innerWidth;
    const sidebarReserve = (!sidebarCollapsed && vw > 960) ? 276 : 0;
    const availW = Math.max(320, vw - sidebarReserve);
    const availH = Math.max(240, vp.clientHeight || (window.innerHeight - 130));

    const padX = Math.round(Math.max(14, Math.min(38, availW * 0.022)));
    const slotGap = Math.round(Math.max(10, Math.min(24, availW * 0.013)));
    const sideGap = availW < 1280 ? 5 : 7;
    const sideW = Math.round(Math.max(28, Math.min(48, availW * 0.027)));

    // 6 人一屏总宽度公式：6 * (sideW + sideGap + cardW) + 5 * slotGap + 2 * padX + 20 <= availW
    const maxCardByWidth = Math.floor((availW - 2 * padX - 20 - 5 * slotGap) / 6 - sideW - sideGap);
    // 3:4 比例高度约束（预留顶部破框出画空间）
    const maxCardByHeight = Math.floor((availH - 58) * (1056 / 1408));

    const cardW = Math.max(92, Math.min(276, maxCardByWidth, maxCardByHeight));
    const finalSideW = Math.max(26, Math.min(sideW, Math.round(cardW * 0.21)));
    const rankFs = Math.max(12, Math.min(21, Math.round(finalSideW * 0.44)));
    const codeFs = Math.max(12, Math.min(18, Math.round(finalSideW * 0.39)));
    const codeMinH = Math.max(66, Math.min(122, Math.round(cardW * 0.48)));

    vp.style.setProperty('--vp-pad-x', `${padX}px`);
    vp.style.setProperty('--slot-gap', `${slotGap}px`);
    vp.style.setProperty('--side-gap', `${sideGap}px`);
    vp.style.setProperty('--side-w', `${finalSideW}px`);
    vp.style.setProperty('--card-w', `${cardW}px`);
    vp.style.setProperty('--rank-fs', `${rankFs}px`);
    vp.style.setProperty('--code-fs', `${codeFs}px`);
    vp.style.setProperty('--code-min-h', `${codeMinH}px`);
    applyHudTagVariables(vp, cardW);
  }

  async function ensureFixedSquadsInDb() {
    if (!sb || !isAdmin) return;
    const existingIds = new Set(state.squads.map(s => s.id));
    const missing = [];
    if (!existingIds.has(FACULTY_SQUAD_ID)) {
      missing.push({ id: FACULTY_SQUAD_ID, name: '教职工', sort_order: -20 });
    }
    if (!existingIds.has(UNASSIGNED_SQUAD_ID)) {
      missing.push({ id: UNASSIGNED_SQUAD_ID, name: '暂无小队', sort_order: -10 });
    }
    if (missing.length > 0) {
      await sb.from('squads').upsert(missing, { onConflict: 'id' });
    }
  }

  // 免 SDK 原生 REST 直连兜底（当部分手机运营商屏蔽所有外部 CDN 时，访客依然可直接浏览全部档案）
  async function fetchRestTable(queryPath) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${queryPath}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      }
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async function autoSyncPresetsToCloud(rawChRows) {
    if (!sb || !isAdmin || autoPresetSyncedOnce) return;
    autoPresetSyncedOnce = true;
    try {
      const merged = getMergedDocRegistry();
      if (hasDocRegistryTable) {
        const regRows = Object.entries(merged)
          .filter(([code, v]) => code && (v.docUrl || v.realName))
          .map(([codename, v]) => ({
            codename,
            real_name: v.realName || '',
            doc_url: v.docUrl || '',
            updated_at: new Date().toISOString()
          }));
        if (regRows.length > 0) {
          const { error: regErr } = await sb.from('doc_registry').upsert(regRows, { onConflict: 'codename' });
          if (regErr) hasDocRegistryTable = false;
        }
      }
      if (hasDocCols && Array.isArray(rawChRows)) {
        const missingUpdates = rawChRows.filter(row => {
          const preset = findDocPreset(row.codename);
          if (!preset.docUrl && !preset.realName) return false;
          return (!row.doc_url && preset.docUrl) || (!row.real_name && preset.realName);
        });
        for (const row of missingUpdates) {
          const preset = findDocPreset(row.codename);
          const payload = {};
          if (!row.doc_url && preset.docUrl) payload.doc_url = preset.docUrl;
          if (!row.real_name && preset.realName) payload.real_name = preset.realName;
          if (Object.keys(payload).length > 0) {
            await sb.from('characters').update(payload).eq('id', row.id);
          }
        }
      }
    } catch (err) {
      console.warn('自动同步预置文档目录至云端跳过：', err);
    }
  }

  async function loadCloudData() {
    loadingMessage = '正在同步云端档案数据...';
    renderRoster();

    let sqData = [];
    let chData = [];

    if (!sb) {
      try {
        sqData = await fetchRestTable('squads?select=id,name,sort_order&order=sort_order.asc,created_at.asc');
        try {
          const regData = await fetchRestTable('doc_registry?select=codename,real_name,doc_url');
          hasDocRegistryTable = true;
          cloudDocRegistry = {};
          (regData || []).forEach(r => {
            if (r.codename) cloudDocRegistry[r.codename] = { realName: r.real_name || '', docUrl: r.doc_url || '' };
          });
        } catch (_regErr) {
          hasDocRegistryTable = false;
        }
        try {
          chData = await fetchRestTable('characters?select=id,squad_id,codename,rank,gender,major_academy,minor_academy,grade,real_name,doc_url,image_url,sort_order,is_captain&order=sort_order.asc,created_at.asc');
          hasExtendedCols = true;
          hasDocCols = true;
        } catch (_docColErr) {
          hasDocCols = false;
          try {
            chData = await fetchRestTable('characters?select=id,squad_id,codename,rank,gender,major_academy,minor_academy,grade,image_url,sort_order,is_captain&order=sort_order.asc,created_at.asc');
            hasExtendedCols = true;
          } catch (_colErr) {
            hasExtendedCols = false;
            chData = await fetchRestTable('characters?select=id,squad_id,codename,rank,gender,major_academy,minor_academy,grade,image_url&order=created_at.asc');
          }
        }
      } catch (err) {
        loadingMessage = `云端数据连接超时：${err.message || err}（建议切换 Wi-Fi / 移动数据，或使用系统自带浏览器打开）`;
        renderAll();
        return;
      }
    } else {
      const sqRes = await sb
        .from('squads')
        .select('id, name, sort_order')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      const readCharacters = fields => sb.from('characters').select(fields)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      const fields = 'id, squad_id, codename, rank, gender, major_academy, minor_academy, grade, real_name, doc_url, image_url, sort_order, is_captain';
      let chRes = await readCharacters(fields + ', avatar_crop');
      hasAvatarColumn = !chRes.error;
      if (chRes.error && chRes.error.message.includes('avatar_crop')) {
        chRes = await readCharacters(fields);
      }

      if (chRes.error && String(chRes.error.message || '').includes('column')) {
        hasDocCols = false;
        chRes = await sb
          .from('characters')
          .select('id, squad_id, codename, rank, gender, major_academy, minor_academy, grade, image_url, sort_order, is_captain')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true });
        if (chRes.error && String(chRes.error.message || '').includes('column')) {
          hasExtendedCols = false;
          chRes = await sb
            .from('characters')
            .select('id, squad_id, codename, rank, gender, major_academy, minor_academy, grade, image_url')
            .order('created_at', { ascending: true });
        } else if (!chRes.error) {
          hasExtendedCols = true;
        }
      } else if (!chRes.error) {
        hasExtendedCols = true;
        hasDocCols = true;
      }

      if (sqRes.error || chRes.error) {
        const errMsg = (sqRes.error || chRes.error).message;
        loadingMessage = `云端数据读取失败：${errMsg}`;
        renderAll();
        return;
      }
      sqData = sqRes.data || [];
      chData = chRes.data || [];

      const regRes = await sb.from('doc_registry').select('codename, real_name, doc_url');
      if (!regRes.error && Array.isArray(regRes.data)) {
        hasDocRegistryTable = true;
        cloudDocRegistry = {};
        regRes.data.forEach(r => {
          if (r.codename) cloudDocRegistry[r.codename] = { realName: r.real_name || '', docUrl: r.doc_url || '' };
        });
      } else if (regRes.error) {
        hasDocRegistryTable = false;
      }
    }

    hasInitialRank = false;
    try {
      const rows = sb ? (await sb.from('characters').select('id,initial_rank').throwOnError()).data
                      : await fetchRestTable('characters?select=id,initial_rank');
      const initials = new Map(rows.map(row => [row.id,row.initial_rank]));
      hasInitialRank = chData.every(row => initials.has(row.id));
      chData.forEach(row => { row.initial_rank = initials.get(row.id); });
    } catch (err) { console.warn(rankUpgrade, err); }
    if (sb && hasAvatarColumn === false && isAdmin && (!hasDocCols || !hasExtendedCols)) {
      const extra = await sb.from('characters').select('id, avatar_crop');
      hasAvatarColumn = !extra.error;
      const crops = new Map((extra.data || []).map(row => [row.id,row.avatar_crop]));
      chData.forEach(row => { row.avatar_crop = crops.get(row.id); });
    }
    state.squads = sqData;
    state.characters = chData.map((row, idx) => {
      const preset = findDocPreset(row.codename);
      return {
        id: row.id,
        squadId: row.squad_id,
        codename: row.codename,
        realName: row.real_name || preset.realName || '',
        docUrl: row.doc_url || preset.docUrl || '',
        rank: row.rank,
        initialRank: row.initial_rank || row.rank,
        gender: row.gender || '男',
        majorAcademy: row.major_academy,
        minorAcademy: row.minor_academy || '',
        grade: row.grade || (row.squad_id === FACULTY_SQUAD_ID ? '教师' : '一年级'),
        image: row.image_url || '',
        avatarCrop: ScarAvatar.stored(row.avatar_crop,row.image_url),
        sortOrder: typeof row.sort_order === 'number' ? row.sort_order : idx,
        isCaptain: Boolean(row.is_captain)
      };
    });

    if (isAdmin) {
      await ensureFixedSquadsInDb();
      autoSyncPresetsToCloud(chData);
    }

    if (
      activeSquadId !== ALL_SQUAD_ID &&
      !isFixedSquad(activeSquadId) &&
      !state.squads.some(s => s.id === activeSquadId)
    ) {
      activeSquadId = ALL_SQUAD_ID;
    }

    loadingMessage = '';
    renderAll();

    // 支持从学院地图点击成员头像携带 ?char=ID 跨页直达定位并打开个人档案
    if (!window.__SCAR_DEEP_LINK_HANDLED__) {
      window.__SCAR_DEEP_LINK_HANDLED__ = true;
      const targetCharId = new URLSearchParams(window.location.search).get('char');
      if (targetCharId) {
        const matched = state.characters.find(c => c.id === targetCharId);
        if (matched) {
          jumpToCharacter(matched);
          setTimeout(() => openDetailModal(matched), 260);
        }
      }
    }
  }

  function selectTab(tabId) {
    if (tabId !== ALL_SQUAD_ID) {
      activeRankFilter = '';
    }
    activeSquadId = tabId;
    renderAll();
    els.rosterViewport.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
    if (window.innerWidth <= 960) {
      setSidebarCollapsed(true);
    }
  }

  function createFixedNavBtn(id, label, count) {
    const btn = document.createElement('button');
    btn.className = 'squad-btn all-btn' + (activeSquadId === id ? ' active' : '');
    btn.innerHTML = `
      <span class="squad-btn-name">${escapeHtml(label)}</span>
      <span class="squad-btn-right"><span class="squad-btn-meta">${String(count).padStart(2, '0')}</span></span>
    `;
    btn.addEventListener('click', () => selectTab(id));
    return btn;
  }

  async function persistSquadOrder(orderedIds) {
    const idMap = new Map(state.squads.map(s => [s.id, s]));
    const fixed = state.squads.filter(s => isFixedSquad(s.id));
    const reordered = orderedIds.map((id, i) => ({ ...idMap.get(id), sort_order: i + 1 }));
    state.squads = [...fixed, ...reordered];
    renderSquadList();
    await Promise.all(
      reordered.map(s => sb.from('squads').update({ sort_order: s.sort_order }).eq('id', s.id))
    );
  }

  async function persistCharOrder(orderedIds) {
    if (!hasExtendedCols) {
      alert('请先在 Supabase SQL Editor 运行最新的升级 SQL 脚本，以启用云端排序保存功能。');
      return;
    }
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
    state.characters.forEach(c => {
      if (orderMap.has(c.id)) c.sortOrder = orderMap.get(c.id);
    });
    state.characters.sort((a, b) => a.sortOrder - b.sortOrder);
    renderRoster();
    await Promise.all(
      orderedIds.map((id, idx) => sb.from('characters').update({ sort_order: idx + 1 }).eq('id', id))
    );
  }

  function renderSquadList() {
    els.squadList.innerHTML = '';
    els.totalStudents.textContent = String(state.characters.length);

    const facultyCount = state.characters.filter(c => c.squadId === FACULTY_SQUAD_ID).length;
    const unassignedCount = state.characters.filter(c => c.squadId === UNASSIGNED_SQUAD_ID).length;

    els.squadList.appendChild(createFixedNavBtn(ALL_SQUAD_ID, '全体成员', state.characters.length));
    els.squadList.appendChild(createFixedNavBtn(FACULTY_SQUAD_ID, '教职工', facultyCount));
    els.squadList.appendChild(createFixedNavBtn(UNASSIGNED_SQUAD_ID, '暂无小队', unassignedCount));

    const divider = document.createElement('div');
    divider.className = 'squad-divider';
    els.squadList.appendChild(divider);

    const customSquads = getCustomSquads();
    customSquads.forEach(sq => {
      const count = state.characters.filter(c => c.squadId === sq.id).length;
      const item = document.createElement('div');
      item.className = 'squad-btn' + (sq.id === activeSquadId ? ' active' : '');
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.dataset.squadId = sq.id;
      if (isAdmin) item.draggable = true;

      const dragHandleHtml = isAdmin ? '<span class="drag-handle" title="按住拖拽调整小队顺序">⋮⋮</span>' : '';
      const opsHtml = isAdmin ? `
        <button type="button" class="squad-op-btn" data-rename-squad="${sq.id}" title="重命名小队">改名</button>
        <button type="button" class="squad-op-btn del" data-del-squad="${sq.id}" title="删除小队">删</button>
      ` : '';

      item.innerHTML = `
        ${dragHandleHtml}
        <span class="squad-btn-name" title="${escapeHtml(sq.name)}">${escapeHtml(sq.name)}</span>
        <span class="squad-btn-right">
          ${opsHtml}
          <span class="squad-btn-meta">${String(count).padStart(2, '0')}</span>
        </span>
      `;

      if (isAdmin) {
        item.addEventListener('dragstart', (e) => {
          if (e.target.closest('button')) {
            e.preventDefault();
            return;
          }
          dragSquadId = sq.id;
          item.classList.add('sort-dragging');
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', sq.id);
        });
        item.addEventListener('dragend', () => {
          dragSquadId = null;
          item.classList.remove('sort-dragging');
          els.squadList.querySelectorAll('.sort-over').forEach(el => el.classList.remove('sort-over'));
        });
        item.addEventListener('dragover', (e) => {
          if (!dragSquadId || dragSquadId === sq.id) return;
          e.preventDefault();
          item.classList.add('sort-over');
        });
        item.addEventListener('dragleave', () => item.classList.remove('sort-over'));
        item.addEventListener('drop', async (e) => {
          e.preventDefault();
          item.classList.remove('sort-over');
          if (!dragSquadId || dragSquadId === sq.id) return;
          const ids = getCustomSquads().map(s => s.id);
          const from = ids.indexOf(dragSquadId);
          const to = ids.indexOf(sq.id);
          if (from === -1 || to === -1) return;
          ids.splice(from, 1);
          ids.splice(to, 0, dragSquadId);
          await persistSquadOrder(ids);
        });
      }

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
        selectTab(sq.id);
      });

      els.squadList.appendChild(item);
    });
  }

  function renderBanner() {
    const isAllView = activeSquadId === ALL_SQUAD_ID;
    const showHighRanks = activeSquadId === FACULTY_SQUAD_ID || isAllView;
    document.querySelectorAll('.legend-high').forEach(el => {
      el.classList.toggle('hidden', !showHighRanks);
    });
    if (els.legendBar) {
      els.legendBar.classList.toggle('filterable', isAllView);
      els.legendBar.classList.toggle('has-filter', isAllView && Boolean(activeRankFilter));
      els.legendBar.querySelectorAll('.legend-rank[data-rank]').forEach(el => {
        const r = el.dataset.rank;
        const isSelected = isAllView && activeRankFilter === r;
        el.classList.toggle('active-filter', isSelected);
        el.title = isAllView
          ? (isSelected ? `当前筛选：${r}（再次点击显示全部）` : `点击仅筛选 ${r} 等级成员`)
          : (RANKS[r]?.label || r);
      });
    }
    if (els.legendTitle) {
      els.legendTitle.textContent = (isAllView && activeRankFilter)
        ? `筛选:${activeRankFilter} (点此重置)`
        : '等级序列';
      els.legendTitle.title = isAllView ? '点击右侧等级图标可按等级筛选成员' : '';
    }
    if (isAllView) {
      els.squadBannerTitle.textContent = activeRankFilter ? `全体成员 · ${activeRankFilter}` : '全体成员';
      return;
    }
    if (activeSquadId === FACULTY_SQUAD_ID) {
      els.squadBannerTitle.textContent = '教职工';
      return;
    }
    if (activeSquadId === UNASSIGNED_SQUAD_ID) {
      els.squadBannerTitle.textContent = '暂无小队';
      return;
    }
    const squad = state.squads.find(s => s.id === activeSquadId);
    els.squadBannerTitle.textContent = squad ? squad.name : '斯卡尔学院';
  }

  function renderAcademyChip(acName, roleLabel = '', isMinor = false) {
    const ac = ACADEMIES[acName];
    if (!ac) return '';
    const roleHtml = roleLabel ? `<span class="academy-role">${escapeHtml(roleLabel)}</span>` : '';
    return `
      <span class="academy-chip ${isMinor ? 'minor' : 'major'}" style="--ac-color:${ac.color}">
        ${ac.icon}
        <span>${escapeHtml(acName)}</span>
        ${roleHtml}
      </span>
    `;
  }

  function buildCharacterCard(ch, groupChars, groupKey, allowSort) {
    const slot = document.createElement('article');
    slot.className = 'char-slot' + (allowSort ? ' sortable' : '');
    slot.dataset.rank = ch.rank;
    slot.dataset.charId = ch.id;
    if (allowSort) slot.draggable = true;

    const isFaculty = isFacultySquad(ch.squadId);
    const rankMeta = RANKS[ch.rank] || RANKS.RS;
    const tagColor = TAG_COLORS[ch.grade] || '#38bdf8';
    const majorAc = ACADEMIES[ch.majorAcademy];
    const acGlow = majorAc ? majorAc.color : '#00e5ff';
    const majorHtml = ch.majorAcademy
      ? renderAcademyChip(ch.majorAcademy, isFaculty ? '' : '主修', false)
      : '';
    const minorHtml = (!isFaculty && ch.minorAcademy)
      ? renderAcademyChip(ch.minorAcademy, '辅修', true)
      : '';
    const showCaptain = ch.isCaptain && !isFixedSquad(ch.squadId);
    const captainHtml = showCaptain ? `<div class="captain-badge">${CAPTAIN_ICON}<span>队长</span></div>` : '';

    const adminOpsHtml = isAdmin ? `
      <div class="card-admin-ops">
        <button class="card-op-btn" data-edit="${ch.id}">编辑</button>
        <button class="card-op-btn del" data-del="${ch.id}">删除</button>
      </div>
    ` : '';

    const hasCustomImg = Boolean(ch.image && ch.image.trim());
    const imgSrc = getCharacterImage(ch);
    const innerPortraitHtml = hasCustomImg
      ? ''
      : `<img class="char-portrait" src="${imgSrc}" alt="${escapeHtml(ch.codename)}" />`;
    const popoutPortraitHtml = hasCustomImg
      ? `<div class="char-popout-layer"><img class="char-portrait-cutout" src="${imgSrc}" alt="${escapeHtml(ch.codename)}" /></div>`
      : '';
    const watermarkHtml = hasCustomImg && majorAc
      ? `<div class="char-bg-rank-wm">${escapeHtml(ch.rank)}</div><div class="char-bg-watermark">${majorAc.icon}</div>`
      : '';

    slot.innerHTML = `
      <div class="char-side-plate">
        <div class="rank-badge rank-${ch.rank}" title="${rankMeta.label}">${ch.rank}</div>
        <div class="codename-box">
          <span class="codename-text">${escapeHtml(ch.codename)}</span>
        </div>
      </div>
      <div class="char-frame-wrap" style="--ac-glow:${acGlow}">
        <div class="char-frame">
          <div class="char-frame-inner">
            <div class="char-frame-techbg"></div>
            ${watermarkHtml}
            ${innerPortraitHtml}
            <div class="char-overlay-grad"></div>
            <div class="char-frame-sheen"></div>
            <div class="char-scan-beam"></div>
          </div>
        </div>
        ${popoutPortraitHtml}
        <div class="char-hud-layer">
          ${adminOpsHtml}
          ${captainHtml}
          <div class="academy-tags">${majorHtml}${minorHtml}</div>
          <div class="grade-tag" style="--grade-color:${tagColor}">
            <span class="grade-dot"></span>
            <span>${escapeHtml(ch.grade)}</span>
          </div>
        </div>
      </div>
    `;

    // 四层裸眼 3D 视差：鼠标移动时框体倾斜、背景反偏、透明立绘正偏
    const frameWrap = slot.querySelector('.char-frame-wrap');
    slot.addEventListener('mousemove', (e) => {
      if (isDragging) return;
      const rect = frameWrap.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      frameWrap.style.setProperty('--tilt-x', `${(-ny * 13).toFixed(2)}deg`);
      frameWrap.style.setProperty('--tilt-y', `${(nx * 13).toFixed(2)}deg`);
      frameWrap.style.setProperty('--px', `${(nx * 14).toFixed(1)}px`);
      frameWrap.style.setProperty('--py', `${(ny * 8).toFixed(1)}px`);
      frameWrap.style.setProperty('--bg-px', `${(-nx * 10).toFixed(1)}px`);
      frameWrap.style.setProperty('--bg-py', `${(-ny * 8).toFixed(1)}px`);
    });
    slot.addEventListener('mouseleave', () => {
      frameWrap.style.setProperty('--tilt-x', '0deg');
      frameWrap.style.setProperty('--tilt-y', '0deg');
      frameWrap.style.setProperty('--px', '0px');
      frameWrap.style.setProperty('--py', '0px');
      frameWrap.style.setProperty('--bg-px', '0px');
      frameWrap.style.setProperty('--bg-py', '0px');
    });

    if (allowSort) {
      slot.addEventListener('dragstart', (e) => {
        if (e.target.closest('button')) {
          e.preventDefault();
          return;
        }
        dragCharId = ch.id;
        dragCharGroupKey = groupKey;
        slot.classList.add('sort-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', ch.id);
      });
      slot.addEventListener('dragend', () => {
        dragCharId = null;
        dragCharGroupKey = null;
        slot.classList.remove('sort-dragging');
        document.querySelectorAll('.char-slot.sort-over').forEach(el => el.classList.remove('sort-over'));
      });
      slot.addEventListener('dragover', (e) => {
        if (!dragCharId || dragCharId === ch.id || dragCharGroupKey !== groupKey) return;
        e.preventDefault();
        slot.classList.add('sort-over');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('sort-over'));
      slot.addEventListener('drop', async (e) => {
        e.preventDefault();
        slot.classList.remove('sort-over');
        if (!dragCharId || dragCharId === ch.id || dragCharGroupKey !== groupKey) return;
        const ids = groupChars.map(c => c.id);
        const from = ids.indexOf(dragCharId);
        const to = ids.indexOf(ch.id);
        if (from === -1 || to === -1) return;
        ids.splice(from, 1);
        ids.splice(to, 0, dragCharId);
        await persistCharOrder(ids);
      });
    }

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

    return slot;
  }

  function renderRoster() {
    renderBanner();
    els.rosterViewport.classList.remove('vertical-mode', 'two-row-mode', 'can-drag');

    if (loadingMessage) {
      els.rosterTrack.className = 'roster-track centered';
      els.navPrev.classList.add('hidden');
      els.navNext.classList.add('hidden');
      els.scrollHint.classList.add('hidden');
      els.rosterTrack.innerHTML = `<div style="color:#94a3b8;font-size:15px;letter-spacing:1.5px;max-width:680px;text-align:center;line-height:1.8;">${escapeHtml(loadingMessage)}</div>`;
      return;
    }

    // 特殊视图：未分组学员（按一至四年级分四行展示）
    if (isUnassignedSquad(activeSquadId)) {
      els.rosterViewport.classList.add('vertical-mode');
      els.rosterTrack.className = 'roster-track vertical-stack';
      els.navPrev.classList.add('hidden');
      els.navNext.classList.add('hidden');
      els.scrollHint.classList.add('hidden');
      els.rosterTrack.innerHTML = '';

      const unassignedChars = state.characters.filter(c => c.squadId === UNASSIGNED_SQUAD_ID);
      STUDENT_GRADES.forEach(grade => {
        const rowChars = unassignedChars.filter(c => c.grade === grade);
        const section = document.createElement('section');
        section.className = 'grade-row-section';
        section.style.setProperty('--row-color', TAG_COLORS[grade] || '#38bdf8');

        const header = document.createElement('div');
        header.className = 'grade-row-header';
        header.innerHTML = `
          <div class="grade-row-title"><span class="grade-dot" style="--grade-color:${TAG_COLORS[grade]}"></span><span>${grade}</span></div>
          <div class="grade-row-count">${rowChars.length} 人</div>
        `;
        section.appendChild(header);

        const rowScroll = document.createElement('div');
        rowScroll.className = 'grade-row-scroll';
        if (rowChars.length === 0) {
          rowScroll.innerHTML = `<div class="grade-row-empty">${grade}暂无无小队学员</div>`;
        } else {
          rowChars.forEach(ch => {
            rowScroll.appendChild(buildCharacterCard(ch, rowChars, `unassigned-${grade}`, isAdmin));
          });
        }
        section.appendChild(rowScroll);
        els.rosterTrack.appendChild(section);
      });
      requestAnimationFrame(updateResponsiveCardSizing);
      return;
    }

    const isAllView = activeSquadId === ALL_SQUAD_ID;
    const baseChars = isAllView
      ? sortCharactersForAllView(state.characters)
      : state.characters.filter(c => c.squadId === activeSquadId);
    const chars = (isAllView && activeRankFilter)
      ? baseChars.filter(c => c.rank === activeRankFilter)
      : baseChars;

    const maxPerScreen = isAllView ? 12 : 6;
    const isOverflow = chars.length > maxPerScreen;
    if (isAllView) {
      els.rosterViewport.classList.add('two-row-mode');
    }
    els.rosterTrack.className = 'roster-track' +
      (isAllView ? ' two-rows' : '') +
      (isOverflow ? ' scrollable' : ' centered');
    els.rosterViewport.classList.toggle('can-drag', isOverflow && (!isAdmin || isAllView));
    els.navPrev.classList.toggle('hidden', !isOverflow);
    els.navNext.classList.toggle('hidden', !isOverflow);
    els.scrollHint.classList.toggle('hidden', !isOverflow);
    els.rosterTrack.innerHTML = '';

    if (chars.length === 0) {
      const emptyMsg = (isAllView && activeRankFilter)
        ? `当前暂无 ${activeRankFilter} 等级成员（再次点击右下角等级图标可取消筛选）`
        : '该分组暂未录入档案（管理员登录后可点击右上角录入）';
      els.rosterTrack.innerHTML = `<div style="color:#64748b;font-size:15px;letter-spacing:2px;">${escapeHtml(emptyMsg)}</div>`;
      return;
    }

    const allowSort = isAdmin && activeSquadId !== ALL_SQUAD_ID;
    chars.forEach(ch => {
      els.rosterTrack.appendChild(buildCharacterCard(ch, chars, activeSquadId, allowSort));
    });

    updateResponsiveCardSizing();
    updateScrollProgress();
  }

  function getAcademyFullName(shortName) {
    if (!shortName) return '';
    return ACADEMIES[shortName]?.fullName || shortName;
  }

  function openDetailModal(ch) {
    els.detailBody.closest('.detail-panel').scrollTop=0;
    const isFaculty = isFacultySquad(ch.squadId);
    const squadName = isFaculty
      ? '教职工'
      : isUnassignedSquad(ch.squadId)
        ? '暂无'
        : (state.squads.find(s => s.id === ch.squadId)?.name || '暂无');
    const rankMeta = RANKS[ch.rank] || RANKS.RS;
    const imgSrc = getCharacterImage(ch);
    const majorFull = ch.majorAcademy ? getAcademyFullName(ch.majorAcademy) : '未设置';
    const minorFull = ch.minorAcademy ? getAcademyFullName(ch.minorAcademy) : '无';
    const realNameHtml = ch.realName
      ? `<div><strong>姓　　名：</strong>${escapeHtml(ch.realName)}</div>`
      : '';
    const academyRowsHtml = (isFaculty || !ch.minorAcademy)
      ? `<div><strong>所属学院：</strong>${escapeHtml(majorFull)}</div>`
      : `
            <div><strong>主修学院：</strong>${escapeHtml(majorFull)}</div>
            <div><strong>辅修学院：</strong>${escapeHtml(minorFull)}</div>
        `;

    const activeDocUrl = (ch.docUrl || '').trim();
    const statusText = activeDocUrl
      ? `CLOUD ARCHIVE LINKED // ${ch.realName || ch.codename}`
      : 'CLOUD ARCHIVE // 该成员的档案未公开';

    const adminEditBtnHtml = isAdmin
      ? `<button type="button" class="cyber-btn" id="detailQuickEditBtn">编辑姓名 / 绑定文档</button>`
      : '';

    const docToolsHtml = activeDocUrl
      ? `
        <a class="doc-tool-btn" href="${escapeHtml(activeDocUrl)}" target="_blank" rel="noopener noreferrer">新窗口打开 ↗</a>
      `
      : '';

    const docContentHtml = activeDocUrl
      ? `<iframe class="doc-iframe" id="detailDocIframe" src="${escapeHtml(activeDocUrl)}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`
      : `
        <div class="doc-empty-state">
          <div class="doc-empty-title">该成员的档案未公开</div>
        </div>
      `;

    els.detailBody.innerHTML = `
      <div class="detail-terminal">
        <div class="detail-left">
          <div class="detail-portrait-wrap">
            <img class="detail-portrait" src="${imgSrc}" alt="${escapeHtml(ch.codename)}" />
          </div>
          <div class="modal-tag">${rankMeta.label}</div>
          <h3 class="modal-title">${escapeHtml(ch.codename)}</h3>
          ${ch.realName ? `<div class="detail-realname">${escapeHtml(ch.realName)}</div>` : ''}
          <div class="detail-meta-list">
            ${realNameHtml}
            <div><strong>初始等级：</strong>${escapeHtml(ch.initialRank)}</div>
            <div><strong>当前评级：</strong>${escapeHtml(rankMeta.name)}（${escapeHtml(ch.rank)}）</div>
            <div><strong>性　　别：</strong>${escapeHtml(ch.gender || '男')}</div>
            <div><strong>小　　队：</strong>${escapeHtml(squadName)}</div>
            <div><strong>${isFaculty ? '教职身份' : '当前年级'}：</strong>${escapeHtml(ch.grade)}</div>
            ${academyRowsHtml}
          </div>
          <div class="detail-left-actions">
            ${adminEditBtnHtml}
          </div>
        </div>

        <div class="detail-doc-pane">
          <div class="doc-terminal-bar">
            <div class="doc-terminal-status">
              <span class="doc-status-dot ${activeDocUrl ? '' : 'idle'}"></span>
              <span>${escapeHtml(statusText)}</span>
            </div>
            <div class="doc-terminal-tools">
              ${docToolsHtml}
            </div>
          </div>
          <div class="doc-iframe-wrap">
            ${docContentHtml}
          </div>
        </div>
      </div>
    `;

    const quickEditBtn = document.getElementById('detailQuickEditBtn');
    if (quickEditBtn) {
      quickEditBtn.addEventListener('click', () => {
        closeDetailModal();
        openEditor(ch.id);
      });
    }

    els.detailModal.classList.remove('hidden');
  }

  function closeDetailModal() {
    els.detailModal.classList.add('hidden');
    els.detailBody.innerHTML = '';
  }

  function renderAdminUI() {
    els.adminBar.classList.toggle('hidden', !isAdmin);
    els.addSquadBtn.classList.toggle('hidden', !isAdmin);
    if (els.adminTotalBadge && els.adminTotalCount) {
      els.adminTotalBadge.classList.toggle('hidden', !isAdmin);
      els.adminTotalCount.textContent = String(state.characters.length);
    }
    els.modeBadge.textContent = isAdmin ? '管理员维护模式' : '只读访问模式';
    els.modeBadge.parentElement.classList.toggle('admin-active', isAdmin);
    els.adminBtnText.textContent = isAdmin ? '已登录维护' : '档案维护';
  }

  function populateSquadSelect(selectedId) {
    const targetId = selectedId === ALL_SQUAD_ID ? UNASSIGNED_SQUAD_ID : selectedId;
    const fixedOpts = `
      <option value="${FACULTY_SQUAD_ID}" ${targetId === FACULTY_SQUAD_ID ? 'selected' : ''}>教职工（固定页签）</option>
      <option value="${UNASSIGNED_SQUAD_ID}" ${targetId === UNASSIGNED_SQUAD_ID ? 'selected' : ''}>暂无小队（固定页签）</option>
    `;
    const customOpts = getCustomSquads().map(s =>
      `<option value="${s.id}" ${s.id === targetId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`
    ).join('');
    els.charSquad.innerHTML = fixedOpts + customOpts;
  }

  function syncGradeAndCaptainField(selectedVal) {
    const squadId = els.charSquad.value;
    const isFaculty = isFacultySquad(squadId);
    const isFixed = isFixedSquad(squadId);

    els.charGradeLabel.textContent = isFaculty ? '身份 *' : '年级 *';
    const options = isFaculty ? FACULTY_ROLES : STUDENT_GRADES;
    const current = options.includes(selectedVal) ? selectedVal : options[0];
    els.charGrade.innerHTML = options.map(opt =>
      `<option value="${opt}" ${opt === current ? 'selected' : ''}>${opt}</option>`
    ).join('');

    els.captainField.classList.toggle('hidden', isFixed);
    if (isFixed) els.charIsCaptain.checked = false;

    if (els.charMajorAcademyLabel) {
      els.charMajorAcademyLabel.textContent = isFaculty ? '所属学院 *' : '主修学院（上方展示）*';
    }
    if (els.minorAcademyField) {
      els.minorAcademyField.classList.toggle('hidden', isFaculty);
    }
    if (isFaculty && els.charMinorAcademy) {
      els.charMinorAcademy.value = '';
    }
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
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = '';
    }
    if (pendingImageFile) {
      previewObjectUrl = URL.createObjectURL(pendingImageFile);
    }
    const url = previewObjectUrl || currentImageUrl;
    els.charImagePreview.src = url || makeGenderSilhouette(els.charGender.value || '男');
    avatarEditor.preview(url,els.charGender.value);
  }

  els.charInitialRank.innerHTML = '<option value="">请选择初始等级</option>' + els.charRank.innerHTML;
  els.charInitialRank.addEventListener('change', () => {
    if (!els.charId.value) els.charRank.value = els.charInitialRank.value;
  });
  function openEditor(charId = null) {
    const editing = charId ? state.characters.find(c => c.id === charId) : null;
    els.editorTitle.textContent = editing ? `编辑档案 · ${editing.codename}` : '录入新成员';
    els.charId.value = editing ? editing.id : '';
    els.charCodename.value = editing ? editing.codename : '';
    if (els.charRealName) els.charRealName.value = editing ? (editing.realName || '') : '';
    if (els.charDocUrl) els.charDocUrl.value = editing ? (editing.docUrl || '') : '';
    els.charInitialRank.value = editing ? editing.initialRank : '';
    els.charRank.value = editing ? editing.rank : '';
    els.charGender.value = editing ? (editing.gender || '男') : '男';
    els.charImageFile.value = '';
    populateSquadSelect(editing ? editing.squadId : activeSquadId);
    syncGradeAndCaptainField(editing ? editing.grade : '');
    els.charIsCaptain.checked = editing ? Boolean(editing.isCaptain && !isFixedSquad(editing.squadId)) : false;
    populateAcademySelects(editing ? editing.majorAcademy : '攻坚', editing ? (editing.minorAcademy || '') : '');

    currentImageUrl = editing ? (editing.image || '') : '';
    avatarEditor.reset(editing?.avatarCrop);
    pendingImageFile = null;
    updateEditorPreview();
    els.editorModal.classList.remove('hidden');
  }

  // 保留完整透明通道的高画质 WebP 压缩（不动透明像素，最大限制 1056x1408）
  async function compressPortraitFile(file) {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('图片读取失败'));
        el.src = imgUrl;
      });

      const maxW = 1056;
      const maxH = 1408;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      const scale = Math.min(1, maxW / w, maxH / h);
      w = Math.max(1, Math.round(w * scale));
      h = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92));
      if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) {
        return file;
      }
      const baseName = file.name.replace(/\.[^.]+$/, '');
      return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
    } catch (err) {
      console.warn('透明 WebP 压缩失败，已回退上传原图', err);
      return file;
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  async function uploadPortraitFile(file, charId) {
    const optimizedFile = await compressPortraitFile(file);
    const ext = (optimizedFile.name.split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp';
    const filePath = `${charId}_${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('portraits').upload(filePath, optimizedFile, { upsert: true });
    if (error) throw error;
    const { data } = sb.storage.from('portraits').getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function renameSquad(squadId) {
    if (isFixedSquad(squadId)) return;
    const target = state.squads.find(s => s.id === squadId);
    if (!target) return;
    const newName = prompt('请输入新的小队名称：', target.name);
    if (!newName || !newName.trim() || newName.trim() === target.name) return;
    const { error } = await sb.from('squads').update({ name: newName.trim() }).eq('id', squadId);
    if (error) {
      alert('重命名小队失败：' + error.message);
      return;
    }
    await loadCloudData();
  }

  async function deleteSquad(squadId) {
    if (isFixedSquad(squadId)) return;
    const target = state.squads.find(s => s.id === squadId);
    if (!target) return;
    const memberCount = state.characters.filter(c => c.squadId === squadId).length;
    const msg = memberCount > 0
      ? `小队「${target.name}」下还有 ${memberCount} 名成员，删除小队会同时删除这些成员的档案！\n如需保留成员，请先点「取消」，将他们编辑转移到其他小队或「暂无小队」后再删。\n\n确定仍要删除吗？`
      : `确定要删除小队「${target.name}」吗？`;
    if (!confirm(msg)) return;
    const { error } = await sb.from('squads').delete().eq('id', squadId);
    if (error) {
      alert('删除小队失败：' + error.message);
      return;
    }
    if (activeSquadId === squadId) activeSquadId = ALL_SQUAD_ID;
    await loadCloudData();
  }

  async function deleteCharacter(charId) {
    const target = state.characters.find(c => c.id === charId);
    if (!target) return;
    if (!confirm(`确定要从云端删除「${target.codename}」的档案吗？`)) return;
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
  if (els.dismissLandscapeBtn && els.landscapePrompt) {
    els.dismissLandscapeBtn.addEventListener('click', () => {
      els.landscapePrompt.classList.add('dismissed');
    });
  }

  // ===== 事件绑定：侧边栏改为纯点击开关，展开时主界面联动缩放 =====
  els.sidebarTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setSidebarCollapsed(false);
  });
  if (els.closeSidebarBtn) {
    els.closeSidebarBtn.addEventListener('click', () => setSidebarCollapsed(true));
  }
  if (els.squadBanner) {
    els.squadBanner.addEventListener('click', (e) => {
      e.stopPropagation();
      setSidebarCollapsed(!sidebarCollapsed);
    });
  }
  // 侧边栏展开时，点击右侧主舞台空白/非侧边栏区域也可顺手收起
  els.stage.addEventListener('click', () => {
    if (!sidebarCollapsed && !suppressClick) {
      setSidebarCollapsed(true);
    }
  });

  window.addEventListener('resize', () => {
    updateResponsiveCardSizing();
    updateScrollProgress();
  });

  els.navPrev.addEventListener('click', () => els.rosterViewport.scrollBy({ left: -620, behavior: 'smooth' }));
  els.navNext.addEventListener('click', () => els.rosterViewport.scrollBy({ left: 620, behavior: 'smooth' }));
  els.rosterViewport.addEventListener('scroll', updateScrollProgress);
  els.rosterViewport.addEventListener('wheel', (e) => {
    if (isUnassignedSquad(activeSquadId)) return;
    if (els.rosterViewport.scrollWidth > els.rosterViewport.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      els.rosterViewport.scrollLeft += e.deltaY * 1.35;
    }
  }, { passive: false });

  // 非管理员状态下支持鼠标按住拖拽横向滑动（管理员状态下保留给卡片拖拽排序）
  let isDragging = false;
  let dragStartX = 0;
  let dragStartScrollLeft = 0;
  let dragMoved = false;

  els.rosterViewport.addEventListener('mousedown', (e) => {
    if ((isAdmin && activeSquadId !== ALL_SQUAD_ID) || isUnassignedSquad(activeSquadId)) return;
    if (e.button !== 0 || e.target.closest('button')) return;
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

  // 管理员登录与登出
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
    await ensureFixedSquadsInDb();
    await loadCloudData();
  });

  els.logoutBtn.addEventListener('click', async () => {
    if (sb) await sb.auth.signOut();
    isAdmin = false;
    renderAll();
  });

  els.addCharBtn.addEventListener('click', () => openEditor(null));
  els.batchImportBtn.addEventListener('click', () => openBatchModal('roster'));
  els.refreshBtn.addEventListener('click', () => loadCloudData());

  els.addSquadBtn.addEventListener('click', async () => {
    const name = prompt('请输入新小队名称：');
    if (!name || !name.trim()) return;
    const id = 'sq-' + Date.now();
    const sortOrder = getCustomSquads().length + 1;
    const { error } = await sb.from('squads').insert({ id, name: name.trim(), sort_order: sortOrder });
    if (error) {
      alert('新增小队失败：' + error.message);
      return;
    }
    activeSquadId = id;
    await loadCloudData();
  });

  // 全体成员视图：点击右下角等级序列图标直接筛选对应等级（再次点击或点标题取消筛选）
  if (els.legendBar) {
    els.legendBar.addEventListener('click', (e) => {
      if (activeSquadId !== ALL_SQUAD_ID) return;
      const rankEl = e.target.closest('.legend-rank[data-rank]');
      if (rankEl) {
        e.stopPropagation();
        const clickedRank = rankEl.dataset.rank;
        activeRankFilter = (activeRankFilter === clickedRank) ? '' : clickedRank;
        renderRoster();
        els.rosterViewport.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
        return;
      }
      if (e.target.closest('#legendTitle') && activeRankFilter) {
        e.stopPropagation();
        activeRankFilter = '';
        renderRoster();
        els.rosterViewport.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
      }
    });
  }

  els.charSquad.addEventListener('change', () => syncGradeAndCaptainField(els.charGrade.value));
  els.charGender.addEventListener('change', updateEditorPreview);

  // 录入/编辑成员时：输入代号后若姓名或文档链接为空，自动从云端预存池匹配带出
  if (els.charCodename) {
    const autoFillFromRegistry = () => {
      const code = (els.charCodename.value || '').trim();
      if (!code) return;
      const preset = findDocPreset(code);
      if (preset.realName && els.charRealName && !els.charRealName.value.trim()) {
        els.charRealName.value = preset.realName;
      }
      if (preset.docUrl && els.charDocUrl && !els.charDocUrl.value.trim()) {
        els.charDocUrl.value = preset.docUrl;
      }
    };
    els.charCodename.addEventListener('blur', autoFillFromRegistry);
    els.charCodename.addEventListener('change', autoFillFromRegistry);
  }

  els.charImageFile.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    pendingImageFile = file;
    avatarEditor.reset();
    updateEditorPreview();
  });

  els.clearImageBtn.addEventListener('click', () => {
    avatarEditor.reset();
    pendingImageFile = null;
    currentImageUrl = '';
    els.charImageFile.value = '';
    updateEditorPreview();
  });

  els.charForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin || !sb || els.saveCharBtn.disabled) return;
    if (!hasInitialRank) return alert(rankUpgrade);
    if (RANK_WEIGHT[els.charInitialRank.value] > RANK_WEIGHT[els.charRank.value]) return alert('当前等级不能低于初始等级。');
    if (avatarEditor.dirty && !hasAvatarColumn) return alert(avatarUpgrade);
    const crop = avatarEditor.crop;
    const cropChanged = avatarEditor.dirty;
    const squadId = els.charSquad.value;
    const isFaculty = isFacultySquad(squadId);
    const major = els.charMajorAcademy.value;
    const minor = isFaculty ? '' : els.charMinorAcademy.value;
    if (!isFaculty && minor && minor === major) {
      alert('辅修学院不能与主修学院相同，请重新选择或设为「无辅修」。');
      return;
    }

    els.saveCharBtn.disabled = true;
    els.saveCharBtn.textContent = '上传保存中...';
    try {
      await ensureFixedSquadsInDb();
      const existingId = els.charId.value;
      const id = existingId || ('c-' + Date.now());
      const setCaptain = !isFixedSquad(squadId) && els.charIsCaptain.checked;
      let finalImageUrl = currentImageUrl;

      if (pendingImageFile) {
        finalImageUrl = await uploadPortraitFile(pendingImageFile, id);
      }

      const existing = existingId ? state.characters.find(c => c.id === existingId) : null;
      const sameGroupCount = state.characters.filter(c => c.squadId === squadId).length;
      const cleanCodename = els.charCodename.value.trim().slice(0, 6);
      const preset = findDocPreset(cleanCodename);
      const realNameVal = (els.charRealName?.value || '').trim() || (!existingId ? (preset.realName || '') : '');
      const docUrlVal = (els.charDocUrl?.value || '').trim() || (!existingId ? (preset.docUrl || '') : '');
      const row = {
        id,
        squad_id: squadId,
        codename: cleanCodename,
        rank: els.charRank.value,
        initial_rank: els.charInitialRank.value,
        gender: els.charGender.value,
        grade: els.charGrade.value,
        major_academy: major,
        minor_academy: minor,
        serial: '',
        image_url: finalImageUrl
      };
      if (hasAvatarColumn && (cropChanged || finalImageUrl !== (existing?.image || ''))) {
        row.avatar_crop = crop && finalImageUrl ? {...crop,source:finalImageUrl} : null;
      }
      if (hasExtendedCols) {
        row.sort_order = existing ? existing.sortOrder : (sameGroupCount + 1);
        row.is_captain = setCaptain;
      }
      if (hasDocCols || realNameVal || docUrlVal) {
        row.real_name = realNameVal;
        row.doc_url = docUrlVal;
      }

      // 如果设为队长，先清除该小队其他人的队长标记（每队仅 1 名队长）
      if (setCaptain && hasExtendedCols) {
        await sb.from('characters').update({ is_captain: false }).eq('squad_id', squadId);
      }

      let { error } = existingId
        ? await sb.from('characters').update(row).eq('id', id)
        : await sb.from('characters').insert(row);

      if (error && String(error.message || '').includes('column') && ('real_name' in row || 'doc_url' in row)) {
        if (realNameVal || docUrlVal) {
          throw new Error('数据库尚未添加姓名与文档链接字段，请先在 Supabase SQL Editor 运行两行升级语句：\nalter table public.characters add column if not exists real_name text not null default \'\';\nalter table public.characters add column if not exists doc_url text not null default \'\';');
        }
        delete row.real_name;
        delete row.doc_url;
        const retry = existingId
          ? await sb.from('characters').update(row).eq('id', id)
          : await sb.from('characters').insert(row);
        error = retry.error;
      }
      if (error) throw error;

      if (activeSquadId !== ALL_SQUAD_ID) activeSquadId = squadId;
      els.editorModal.classList.add('hidden');
      await loadCloudData();
    } catch (err) {
      alert('保存失败：' + (err.message || err));
    } finally {
      els.saveCharBtn.disabled = false;
      els.saveCharBtn.textContent = '保存档案';
    }
  });

  // ===== 批量导入小队与人员 + 批量传图 =====
  function switchBatchTab(tab) {
    document.querySelectorAll('[data-batch-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.batchTab === tab);
    });
    els.batchPaneRoster.classList.toggle('hidden', tab !== 'roster');
    els.batchPaneImages.classList.toggle('hidden', tab !== 'images');
    document.getElementById('batchPaneAvatars').classList.toggle('hidden',tab !== 'avatars');
    if (tab === 'avatars') avatarEditor.list(state.characters);
    if (els.batchPaneDocs) {
      els.batchPaneDocs.classList.toggle('hidden', tab !== 'docs');
    }
  }

  function openBatchModal(tab = 'roster') {
    switchBatchTab(tab);
    els.batchModal.classList.remove('hidden');
    parseBatchRosterText();
  }

  document.querySelectorAll('[data-batch-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchBatchTab(btn.dataset.batchTab));
  });

  function normalizeRank(val) {
    const s = String(val || '').trim().toUpperCase();
    if (['RS', 'BE', 'RE', 'NE', 'SE', 'SS'].includes(s)) return s;
    if (s.includes('预备')) return 'RS';
    if (s.includes('新人')) return 'BE';
    if (s.includes('正式')) return 'RE';
    if (s.includes('中坚')) return 'NE';
    if (s.includes('高级资深')) return 'SS';
    if (s.includes('资深')) return 'SE';
    return '';
  }

  function normalizeGradeOrRole(val, isFaculty) {
    const s = String(val || '').trim();
    if (isFaculty) {
      if (s.includes('院长')) return '院长';
      return '教师';
    }
    if (STUDENT_GRADES.includes(s)) return s;
    if (s === '1' || s === '一') return '一年级';
    if (s === '2' || s === '二') return '二年级';
    if (s === '3' || s === '三') return '三年级';
    if (s === '4' || s === '四') return '四年级';
    return '一年级';
  }

  function normalizeAcademy(val) {
    const s = String(val || '').trim().replace(/学院$/, '');
    if (!s || s === '无' || s === '-' || s === '无辅修') return '';
    if (ACADEMIES[s]) return s;
    const found = Object.entries(ACADEMIES).find(([, meta]) => meta.fullName === s);
    return found ? found[0] : '';
  }

  function parseBatchRosterText() {
    const raw = (els.batchTextInput.value || '').trim();
    parsedBatchRows = [];
    if (!raw) {
      els.batchRosterSummary.textContent = '等待输入数据...';
      els.batchRosterPreviewWrap.classList.add('hidden');
      els.runBatchRosterBtn.disabled = true;
      return;
    }

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const validAcademies = Object.keys(ACADEMIES);
    const overwrite = els.batchOverwriteDup.checked;

    lines.forEach((line, idx) => {
      const cols = line.includes('\t')
        ? line.split('\t').map(c => c.trim())
        : line.split(/[,，]/).map(c => c.trim());

      if (idx === 0 && (cols[1] === '代号' || cols[2]?.includes('等级'))) return;

      const rawSquad = cols[0] || '';
      const isFaculty = rawSquad === '教职工';
      const isUnassigned = ['暂无小队', '暂无', '未分组学员', '未分组'].includes(rawSquad);
      const squadName = isUnassigned ? '暂无小队' : rawSquad;
      const codename = (cols[1] || '').slice(0, 6);
      const existing = state.characters.find(c => c.codename === codename);
      const rank = normalizeRank(cols[2] || cols[7]);
      const initialRank = cols[7] ? normalizeRank(cols[7]) : existing?.initialRank || rank;
      const gender = (cols[3] || '').includes('女') ? '女' : '男';
      const grade = normalizeGradeOrRole(cols[4], isFaculty);
      const major = normalizeAcademy(cols[5]);
      const minorRaw = normalizeAcademy(cols[6]);
      const minor = (!isFaculty && minorRaw && minorRaw !== major) ? minorRaw : '';

      let error = '';
      if (!squadName) error = '缺少小队/分组';
      else if (!codename) error = '缺少代号';
      else if (!rank) error = '等级需为 RS/BE/RE/NE/SE/SS';
      else if (!initialRank || RANK_WEIGHT[initialRank] > RANK_WEIGHT[rank]) error = '初始等级无效或高于当前等级';
      else if (!major) error = `主修需为 ${validAcademies.join('/')}`;

      let status = 'ok';
      let statusText = '新增';
      if (error) {
        status = 'err';
        statusText = error;
      } else if (existing) {
        status = overwrite ? 'warn' : 'err';
        statusText = overwrite ? '覆盖更新' : '代号重复(跳过)';
      }

      parsedBatchRows.push({
        squadName, isFaculty, isUnassigned, codename, initialRank, rank: rank || cols[2] || '', gender, grade,
        major: major || cols[5] || '', minor, status, statusText,
        existingId: existing ? existing.id : null
      });
    });

    const okRows = parsedBatchRows.filter(r => r.status !== 'err');
    const newSquads = [...new Set(okRows.filter(r => !r.isFaculty && !r.isUnassigned).map(r => r.squadName))]
      .filter(name => !state.squads.some(s => s.name === name));

    els.batchRosterSummary.textContent =
      `共识别 ${parsedBatchRows.length} 行：可导入 ${okRows.length} 人` +
      (newSquads.length ? `（将自动新建 ${newSquads.length} 个小队：${newSquads.join('、')}）` : '');

    els.batchRosterPreviewBody.innerHTML = parsedBatchRows.map(r => `
      <tr>
        <td class="tag-${r.status}">${escapeHtml(r.statusText)}</td>
        <td>${escapeHtml(r.squadName)}</td>
        <td>${escapeHtml(r.codename)}</td>
        <td>${escapeHtml(r.initialRank || '—')} → ${escapeHtml(r.rank)}</td>
        <td>${escapeHtml(r.gender)}</td>
        <td>${escapeHtml(r.grade)}</td>
        <td>${escapeHtml(r.major)}</td>
        <td>${escapeHtml(r.minor || '无')}</td>
      </tr>
    `).join('');

    els.batchRosterPreviewWrap.classList.toggle('hidden', parsedBatchRows.length === 0);
    els.runBatchRosterBtn.disabled = okRows.length === 0;
  }

  els.batchTextInput.addEventListener('input', parseBatchRosterText);
  els.batchOverwriteDup.addEventListener('change', parseBatchRosterText);

  els.fillBatchSampleBtn.addEventListener('click', () => {
    els.batchTextInput.value = [
      '小队/分组\t代号\t当前等级\t性别\t年级/身份\t主修学院\t辅修学院\t初始等级',
      '教职工\t苍穹院长\tSS\t男\t院长\t研究\t',
      '教职工\t夜枭导师\tSE\t女\t教师\t攻坚\t',
      '苍穹先遣队\t白鸦\tNE\t男\t四年级\t攻坚\t侦查\tRE',
      '暂无小队\t千纸鹤\tBE\t女\t一年级\t辅助\t医疗'
    ].join('\n');
    parseBatchRosterText();
  });

  els.downloadTemplateBtn.addEventListener('click', () => {
    const csv = '\uFEFF小队/分组,代号,当前等级(RS/BE/RE/NE/SE/SS),性别(男/女),年级(一~四年级)或教职身份(院长/教师),主修学院,辅修学院(可空),初始等级(可空)\n' +
      '教职工,苍穹院长,SS,男,院长,研究,\n' +
      '教职工,夜枭导师,SE,女,教师,攻坚,\n' +
      '苍穹先遣队,白鸦,NE,男,四年级,攻坚,侦查,RE\n' +
      '暂无小队,青铃,RS,女,一年级,医疗,\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SCAR人员批量导入模板.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  els.runBatchRosterBtn.addEventListener('click', async () => {
    if (!hasInitialRank) return alert(rankUpgrade);
    const validRows = parsedBatchRows.filter(r => r.status !== 'err');
    if (validRows.length === 0) return;
    els.runBatchRosterBtn.disabled = true;
    els.runBatchRosterBtn.textContent = '正在写入云端...';

    try {
      await ensureFixedSquadsInDb();
      const squadMap = new Map(state.squads.map(s => [s.name, s.id]));
      squadMap.set('教职工', FACULTY_SQUAD_ID);
      squadMap.set('暂无小队', UNASSIGNED_SQUAD_ID);
      squadMap.set('未分组学员', UNASSIGNED_SQUAD_ID);

      const missingSquadNames = [...new Set(validRows.filter(r => !r.isFaculty && !r.isUnassigned).map(r => r.squadName))]
        .filter(n => !squadMap.has(n));
      if (missingSquadNames.length > 0) {
        const baseOrder = getCustomSquads().length + 1;
        const newSquadRows = missingSquadNames.map((name, i) => {
          const id = `sq-${Date.now()}-${i}`;
          squadMap.set(name, id);
          return { id, name, sort_order: baseOrder + i };
        });
        const { error: sqErr } = await sb.from('squads').insert(newSquadRows);
        if (sqErr) throw sqErr;
      }

      const toInsert = [];
      const toUpdate = [];
      validRows.forEach((r, i) => {
        const squad_id = r.isFaculty ? FACULTY_SQUAD_ID : r.isUnassigned ? UNASSIGNED_SQUAD_ID : squadMap.get(r.squadName);
        const preset = findDocPreset(r.codename);
        if (r.existingId) {
          const existingChar = state.characters.find(c => c.id === r.existingId);
          const upd = {
            id: r.existingId,
            squad_id,
            codename: r.codename,
            rank: r.rank,
            initial_rank: r.initialRank,
            gender: r.gender,
            grade: r.grade,
            major_academy: r.major,
            minor_academy: r.minor
          };
          if (hasDocCols) {
            if (!existingChar?.realName && preset.realName) upd.real_name = preset.realName;
            if (!existingChar?.docUrl && preset.docUrl) upd.doc_url = preset.docUrl;
          }
          toUpdate.push(upd);
        } else {
          const item = {
            id: `c-${Date.now()}-${i}`,
            squad_id,
            codename: r.codename,
            rank: r.rank,
            initial_rank: r.initialRank,
            gender: r.gender,
            grade: r.grade,
            major_academy: r.major,
            minor_academy: r.minor,
            serial: '',
            image_url: ''
          };
          if (hasExtendedCols) {
            item.sort_order = state.characters.length + i + 1;
            item.is_captain = false;
          }
          if (hasDocCols) {
            item.real_name = preset.realName || '';
            item.doc_url = preset.docUrl || '';
          }
          toInsert.push(item);
        }
      });

      if (toInsert.length > 0) {
        const { error } = await sb.from('characters').insert(toInsert);
        if (error) throw error;
      }
      for (const u of toUpdate) {
        const { id, ...fields } = u;
        const { error } = await sb.from('characters').update(fields).eq('id', id);
        if (error) throw error;
      }

      await loadCloudData();
      els.batchTextInput.value = '';
      parseBatchRosterText();
      alert(`批量导入完成！新增 ${toInsert.length} 人，更新 ${toUpdate.length} 人。\n接下来可以切换到「2. 批量上传人物立绘」按代号批量传图。`);
      switchBatchTab('images');
    } catch (err) {
      alert('批量导入失败：' + (err.message || err));
    } finally {
      els.runBatchRosterBtn.disabled = false;
      els.runBatchRosterBtn.textContent = '确认批量导入';
    }
  });

  els.batchImageFiles.addEventListener('change', () => {
    const files = Array.from(els.batchImageFiles.files || []);
    matchedBatchImages = files.map(file => {
      const baseName = file.name.replace(/\.[^.]+$/, '').trim();
      const ch = state.characters.find(c => c.codename === baseName);
      return { file, baseName, char: ch || null };
    });

    const okCount = matchedBatchImages.filter(m => m.char).length;
    els.batchImageSummary.textContent = files.length
      ? `共选择 ${files.length} 张图片：成功匹配 ${okCount} 人，未匹配 ${files.length - okCount} 张（请确保文件名与代号一致，如「白鸦.png」）`
      : '尚未选择图片文件';

    els.batchImagePreviewBody.innerHTML = matchedBatchImages.map(m => `
      <tr>
        <td>${escapeHtml(m.file.name)}</td>
        <td class="${m.char ? 'tag-ok' : 'tag-err'}">${m.char ? '已匹配' : '未找到该代号'}</td>
        <td>${m.char ? escapeHtml(m.char.codename + '（' + m.char.rank + '）') : '—'}</td>
      </tr>
    `).join('');

    els.batchImagePreviewWrap.classList.toggle('hidden', files.length === 0);
    els.runBatchImagesBtn.disabled = okCount === 0;
  });

  els.runBatchImagesBtn.addEventListener('click', async () => {
    const tasks = matchedBatchImages.filter(m => m.char);
    if (tasks.length === 0) return;
    els.runBatchImagesBtn.disabled = true;
    let done = 0;
    const failed = [];

    for (const t of tasks) {
      els.runBatchImagesBtn.textContent = `上传中 (${done + 1}/${tasks.length})...`;
      try {
        const url = await uploadPortraitFile(t.file, t.char.id);
        const update = { image_url: url };
        if (hasAvatarColumn) update.avatar_crop = null;
        const { error } = await sb.from('characters').update(update).eq('id', t.char.id);
        if (error) throw error;
        done++;
      } catch (err) {
        failed.push(`${t.file.name}: ${err.message || err}`);
      }
    }

    await loadCloudData();
    els.runBatchImagesBtn.disabled = false;
    els.runBatchImagesBtn.textContent = '开始批量上传';
    els.batchImageFiles.value = '';
    matchedBatchImages = [];
    els.batchImagePreviewWrap.classList.add('hidden');
    els.batchImageSummary.textContent = `已完成上传：成功 ${done} 张` + (failed.length ? `，失败 ${failed.length} 张` : '');

    if (failed.length) {
      alert(`成功 ${done} 张，失败 ${failed.length} 张：\n` + failed.join('\n'));
    } else {
      alert(`全部 ${done} 张立绘已上传完成！`);
      els.batchModal.classList.add('hidden');
    }
  });

  // ===== 标签页 3：从腾讯文档总目录一键解析超链接与姓名 =====
  function extractCodeAndRealName(rawLabel) {
    const cleaned = String(rawLabel || '').replace(/\\([\[\]])/g, '$1').replace(/\s+/g, ' ').trim();
    const m = cleaned.match(/^[\[【]([^\]】]+)[\]】]\s*(.*)$/);
    if (!m) return null;
    const codename = m[1].trim();
    // 剥离末尾可能连带复制进来的剧情标签与括号备注，例如 [除蛇行动] 或 （二年级RE）
    const realName = (m[2] || '')
      .replace(/(\s*[\[【][^\]】]+[\]】])+\s*$/, '')
      .replace(/\s*[（(][^）)]*(RS|BE|RE|NE|SE|SS|年级)[^）)]*[）)]\s*$/i, '')
      .trim();
    if (!codename) return null;
    return { codename, realName };
  }

  // 浏览器端免依赖直接解压并解析腾讯文档导出的 .docx（提取 Word HYPERLINK 域代码与关系超链接）
  async function extractLinksFromDocxFile(file) {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const view = new DataView(buf);
    const decoder = new TextDecoder('utf-8');

    // 从末尾定位 ZIP EOCD 记录，兼容带 data descriptor (size=0) 的 docx
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) throw new Error('不是有效的 .docx 文件');

    const cdEntries = view.getUint16(eocdOffset + 10, true);
    let cdPos = view.getUint32(eocdOffset + 16, true);
    const zipFiles = new Map();

    for (let e = 0; e < cdEntries; e++) {
      if (view.getUint32(cdPos, true) !== 0x02014b50) break;
      const method = view.getUint16(cdPos + 10, true);
      const compSize = view.getUint32(cdPos + 20, true);
      const nameLen = view.getUint16(cdPos + 28, true);
      const extraLen = view.getUint16(cdPos + 30, true);
      const commentLen = view.getUint16(cdPos + 32, true);
      const localOffset = view.getUint32(cdPos + 42, true);
      const name = decoder.decode(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen));
      cdPos += 46 + nameLen + extraLen + commentLen;

      if (name === 'word/document.xml' || name === 'word/_rels/document.xml.rels') {
        const lNameLen = view.getUint16(localOffset + 26, true);
        const lExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + lNameLen + lExtraLen;
        const slice = bytes.subarray(dataStart, dataStart + compSize);
        if (method === 0) {
          zipFiles.set(name, decoder.decode(slice));
        } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
          const ds = new DecompressionStream('deflate-raw');
          const stream = new Blob([slice]).stream().pipeThrough(ds);
          const text = await new Response(stream).text();
          zipFiles.set(name, text);
        }
      }
    }

    const docXmlStr = zipFiles.get('word/document.xml');
    if (!docXmlStr) throw new Error('未能读取 .docx 内部文档结构');

    const parser = new DOMParser();
    const relMap = new Map();
    const relXmlStr = zipFiles.get('word/_rels/document.xml.rels');
    if (relXmlStr) {
      const relDoc = parser.parseFromString(relXmlStr, 'application/xml');
      Array.from(relDoc.getElementsByTagName('Relationship')).forEach(rel => {
        const id = rel.getAttribute('Id');
        const target = rel.getAttribute('Target');
        if (id && target && /^https?:\/\//i.test(target)) relMap.set(id, target);
      });
    }

    const xmlDoc = parser.parseFromString(docXmlStr, 'application/xml');
    const results = [];
    const seen = new Set();

    // A. 提取腾讯文档导出的 Word 域代码：HYPERLINK https://docs.qq.com/doc/...
    const paras = Array.from(xmlDoc.getElementsByTagName('w:p'));
    paras.forEach(p => {
      let inField = false;
      let inResult = false;
      let instr = '';
      let disp = '';
      Array.from(p.getElementsByTagName('w:r')).forEach(r => {
        const fc = r.getElementsByTagName('w:fldChar')[0];
        if (fc) {
          const t = fc.getAttribute('w:fldCharType') || fc.getAttribute('fldCharType');
          if (t === 'begin') {
            inField = true;
            inResult = false;
            instr = '';
            disp = '';
          } else if (t === 'separate') {
            inResult = true;
          } else if (t === 'end') {
            const urlMatch = instr.match(/HYPERLINK\s+"?(https?:\/\/[^"\s]+)"?/i);
            const parsed = extractCodeAndRealName(disp);
            if (urlMatch && parsed && !seen.has(parsed.codename)) {
              seen.add(parsed.codename);
              results.push({ ...parsed, docUrl: urlMatch[1].trim() });
            }
            inField = false;
            inResult = false;
          }
        } else if (inField) {
          if (!inResult) {
            Array.from(r.getElementsByTagName('w:instrText')).forEach(n => { instr += n.textContent || ''; });
          } else {
            Array.from(r.getElementsByTagName('w:t')).forEach(n => { disp += n.textContent || ''; });
          }
        }
      });
    });

    // B. 兼容标准 Word <w:hyperlink r:id="..."> 超链接节点
    Array.from(xmlDoc.getElementsByTagName('w:hyperlink')).forEach(hl => {
      const rId = hl.getAttribute('r:id') || hl.getAttribute('id');
      const url = rId ? relMap.get(rId) : '';
      if (!url) return;
      const text = Array.from(hl.getElementsByTagName('w:t')).map(n => n.textContent || '').join('');
      const parsed = extractCodeAndRealName(text);
      if (parsed && !seen.has(parsed.codename)) {
        seen.add(parsed.codename);
        results.push({ ...parsed, docUrl: url });
      }
    });

    return results;
  }

  function renderDocSyncItems(items, emptyTip = '等待选择 .docx 文件或粘贴总目录内容...') {
    parsedBatchDocs = items.map(it => {
      const target = state.characters.find(c =>
        c.codename === it.codename || c.codename === it.codename.slice(0, 6)
      );
      return { ...it, char: target || null };
    });

    if (parsedBatchDocs.length === 0) {
      els.batchDocSummary.textContent = emptyTip;
      els.batchDocPreviewWrap.classList.add('hidden');
      els.runBatchDocsBtn.disabled = true;
      return;
    }

    const okCount = parsedBatchDocs.filter(d => d.char).length;
    const prestoreCount = parsedBatchDocs.length - okCount;
    els.batchDocSummary.textContent = `共提取 ${parsedBatchDocs.length} 条档案链接：已匹配现有成员 ${okCount} 人，暂未录入网站 ${prestoreCount} 人（将一并预存云端，后续新增同代号成员自动绑定）`;
    els.batchDocPreviewBody.innerHTML = parsedBatchDocs.map(d => `
      <tr>
        <td class="${d.char ? 'tag-ok' : 'tag-warn'}">${d.char ? '已匹配成员' : '预存云端待绑定'}</td>
        <td>${escapeHtml(d.codename)}</td>
        <td>${escapeHtml(d.realName || '—')}</td>
        <td style="max-width:280px;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(d.docUrl)}</td>
      </tr>
    `).join('');
    els.batchDocPreviewWrap.classList.remove('hidden');
    els.runBatchDocsBtn.disabled = parsedBatchDocs.length === 0;
  }

  function parseDocPasteContent() {
    if (!els.docPasteZone) return;
    const items = [];
    const seenCodes = new Set();

    els.docPasteZone.querySelectorAll('a[href]').forEach(a => {
      const href = (a.getAttribute('href') || '').trim();
      if (!/^https?:\/\//i.test(href)) return;
      const parsed = extractCodeAndRealName(a.textContent || '');
      if (!parsed || seenCodes.has(parsed.codename)) return;
      seenCodes.add(parsed.codename);
      items.push({ ...parsed, docUrl: href });
    });

    const plain = (els.docPasteZone.innerText || els.docPasteZone.textContent || '').trim();
    if (plain) {
      const mdRegex = /\[(\\?[\[【][^\]】]+\\?[\]】][^\]\n]*)\]\((https?:\/\/[^)\s]+)\)/g;
      let match;
      while ((match = mdRegex.exec(plain)) !== null) {
        const parsed = extractCodeAndRealName(match[1]);
        if (!parsed || seenCodes.has(parsed.codename)) continue;
        seenCodes.add(parsed.codename);
        items.push({ ...parsed, docUrl: match[2].trim() });
      }
      plain.split(/\r?\n/).forEach(line => {
        const lineMatch = line.trim().match(/^([\[【][^\]】]+[\]】][^\t ]*)\s+(https?:\/\/\S+)/);
        if (!lineMatch) return;
        const parsed = extractCodeAndRealName(lineMatch[1]);
        if (!parsed || seenCodes.has(parsed.codename)) return;
        seenCodes.add(parsed.codename);
        items.push({ ...parsed, docUrl: lineMatch[2].trim() });
      });
    }

    renderDocSyncItems(
      items,
      plain ? '未识别到超链接条目（建议直接点击上方「选择总目录 .docx 文件」导入）' : '等待选择 .docx 文件或粘贴总目录内容...'
    );
  }

  if (els.docPasteZone) {
    els.docPasteZone.addEventListener('input', () => parseDocPasteContent());
    els.docPasteZone.addEventListener('paste', () => {
      setTimeout(parseDocPasteContent, 40);
    });
  }

  if (els.docxImportFile) {
    els.docxImportFile.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const items = await extractLinksFromDocxFile(file);
        renderDocSyncItems(items, '该 .docx 文件中未检测到 [代号]姓名 格式的超链接');
      } catch (err) {
        alert('解析 .docx 失败：' + (err.message || err));
      } finally {
        els.docxImportFile.value = '';
      }
    });
  }

  if (els.loadPresetDocsBtn) {
    els.loadPresetDocsBtn.addEventListener('click', () => {
      const merged = getMergedDocRegistry();
      const items = Object.entries(merged).map(([codename, v]) => ({
        codename,
        realName: v.realName,
        docUrl: v.docUrl
      }));
      renderDocSyncItems(items);
    });
  }

  if (els.clearDocPasteBtn) {
    els.clearDocPasteBtn.addEventListener('click', () => {
      els.docPasteZone.innerHTML = '';
      renderDocSyncItems([]);
    });
  }

  if (els.runBatchDocsBtn) {
    els.runBatchDocsBtn.addEventListener('click', async () => {
      if (parsedBatchDocs.length === 0) return;
      const tasks = parsedBatchDocs.filter(d => d.char);
      const prestoreCount = parsedBatchDocs.length - tasks.length;
      els.runBatchDocsBtn.disabled = true;
      els.runBatchDocsBtn.textContent = '正在同步到云端...';
      try {
        // 1. 写入本地缓存 + 云端 doc_registry 预存表（包括暂未录入网站的成员，供后续新增同代号角色自动绑定）
        const localCache = readLocalDocRegistry();
        const registryRows = [];
        parsedBatchDocs.forEach(item => {
          localCache[item.codename] = { realName: item.realName || '', docUrl: item.docUrl || '' };
          cloudDocRegistry[item.codename] = { realName: item.realName || '', docUrl: item.docUrl || '' };
          registryRows.push({
            codename: item.codename,
            real_name: item.realName || '',
            doc_url: item.docUrl || '',
            updated_at: new Date().toISOString()
          });
        });
        writeLocalDocRegistry(localCache);

        let cloudRegistrySaved = false;
        if (sb && registryRows.length > 0) {
          const { error: regErr } = await sb.from('doc_registry').upsert(registryRows, { onConflict: 'codename' });
          if (!regErr) {
            hasDocRegistryTable = true;
            cloudRegistrySaved = true;
          } else {
            hasDocRegistryTable = false;
          }
        }

        // 2. 更新当前已匹配到的现有成员
        let done = 0;
        for (const t of tasks) {
          const payload = { doc_url: t.docUrl };
          if (t.realName) payload.real_name = t.realName;
          const { error } = await sb.from('characters').update(payload).eq('id', t.char.id);
          if (error) {
            if (String(error.message || '').includes('column')) {
              throw new Error('数据库尚未添加姓名与文档链接字段，请先在 Supabase SQL Editor 运行升级语句：\nalter table public.characters add column if not exists real_name text not null default \'\';\nalter table public.characters add column if not exists doc_url text not null default \'\';');
            }
            throw error;
          }
          done++;
        }
        await loadCloudData();
        els.docPasteZone.innerHTML = '';
        parseDocPasteContent();
        const prestoreNote = prestoreCount > 0
          ? (cloudRegistrySaved
            ? `\n另有 ${prestoreCount} 名暂未录入成员的链接已预存至云端，后续新增同代号角色将自动绑定！`
            : `\n另有 ${prestoreCount} 名暂未录入成员的链接已预存，后续新增同代号角色将自动绑定！（如需跨设备云端预存表，可在 Supabase 运行最新升级 SQL）`)
          : '';
        alert(`同步完成！已为 ${done} 名现有成员批量绑定腾讯文档链接与姓名。${prestoreNote}`);
        els.batchModal.classList.add('hidden');
      } catch (err) {
        alert('同步失败：' + (err.message || err));
      } finally {
        els.runBatchDocsBtn.disabled = false;
        els.runBatchDocsBtn.textContent = '一键同步姓名与文档链接';
      }
    });
  }

  // ===== 全局角色搜索与跨页签跳转定位 =====
  function getCharacterTargetTab(ch) {
    if (isFacultySquad(ch.squadId)) return FACULTY_SQUAD_ID;
    if (isUnassignedSquad(ch.squadId)) return UNASSIGNED_SQUAD_ID;
    if (state.squads.some(s => s.id === ch.squadId)) return ch.squadId;
    return UNASSIGNED_SQUAD_ID;
  }

  function getCharacterGroupName(ch) {
    if (isFacultySquad(ch.squadId)) return '教职工';
    if (isUnassignedSquad(ch.squadId)) return `暂无小队 · ${ch.grade}`;
    return state.squads.find(s => s.id === ch.squadId)?.name || '暂无小队';
  }

  function jumpToCharacter(ch) {
    if (!ch) return;
    const targetTab = getCharacterTargetTab(ch);
    activeSquadId = targetTab;
    renderAll();

    els.searchDropdown.classList.add('hidden');
    if (window.innerWidth <= 960) {
      setSidebarCollapsed(true);
    }

    requestAnimationFrame(() => {
      const card = els.rosterTrack.querySelector(`.char-slot[data-char-id="${CSS.escape(ch.id)}"]`);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      card.classList.remove('search-target');
      void card.offsetWidth;
      card.classList.add('search-target');
      setTimeout(() => card.classList.remove('search-target'), 2800);
    });
  }

  let searchMatches = [];
  let searchActiveIndex = 0;

  function updateSearchDropdown() {
    const q = (els.searchInput.value || '').trim().toLowerCase();
    els.searchClearBtn.classList.toggle('hidden', !q);
    if (!q) {
      searchMatches = [];
      els.searchDropdown.classList.add('hidden');
      return;
    }

    searchMatches = state.characters.filter(ch =>
      ch.codename.toLowerCase().includes(q) ||
      (ch.realName && ch.realName.toLowerCase().includes(q))
    );
    searchActiveIndex = 0;

    if (searchMatches.length === 0) {
      els.searchDropdown.innerHTML = '<div class="search-empty">未找到匹配代号或姓名的人员</div>';
      els.searchDropdown.classList.remove('hidden');
      return;
    }

    els.searchDropdown.innerHTML = searchMatches.map((ch, idx) => `
      <button type="button" class="search-item ${idx === 0 ? 'active' : ''}" data-search-id="${escapeHtml(ch.id)}">
        <span class="search-item-name">${escapeHtml(ch.codename)}${ch.realName ? ` · ${escapeHtml(ch.realName)}` : ''} <small style="opacity:0.7;">(${escapeHtml(ch.rank)})</small></span>
        <span class="search-item-group">${escapeHtml(getCharacterGroupName(ch))}</span>
      </button>
    `).join('');
    els.searchDropdown.classList.remove('hidden');
  }

  if (els.searchInput) {
    els.searchInput.addEventListener('input', updateSearchDropdown);
    els.searchInput.addEventListener('focus', () => {
      if ((els.searchInput.value || '').trim()) updateSearchDropdown();
    });
    els.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && searchMatches.length > 0) {
        e.preventDefault();
        searchActiveIndex = (searchActiveIndex + 1) % searchMatches.length;
        els.searchDropdown.querySelectorAll('.search-item').forEach((el, i) => el.classList.toggle('active', i === searchActiveIndex));
      } else if (e.key === 'ArrowUp' && searchMatches.length > 0) {
        e.preventDefault();
        searchActiveIndex = (searchActiveIndex - 1 + searchMatches.length) % searchMatches.length;
        els.searchDropdown.querySelectorAll('.search-item').forEach((el, i) => el.classList.toggle('active', i === searchActiveIndex));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (searchMatches.length > 0) {
          jumpToCharacter(searchMatches[searchActiveIndex] || searchMatches[0]);
        }
      } else if (e.key === 'Escape') {
        els.searchDropdown.classList.add('hidden');
      }
    });

    els.searchDropdown.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-search-id]');
      if (!btn) return;
      const target = state.characters.find(c => c.id === btn.dataset.searchId);
      if (target) jumpToCharacter(target);
    });

    els.searchClearBtn.addEventListener('click', () => {
      els.searchInput.value = '';
      updateSearchDropdown();
      els.searchInput.focus();
    });

    document.addEventListener('click', (e) => {
      if (!els.hudSearch.contains(e.target)) {
        els.searchDropdown.classList.add('hidden');
      }
    });
  }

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
      if (btn.dataset.close === 'detailModal') {
        closeDetailModal();
      } else {
        document.getElementById(btn.dataset.close)?.classList.add('hidden');
      }
    });
  });

  els.detailModal.addEventListener('click', (e) => {
    if (e.target === els.detailModal) closeDetailModal();
  });

  async function init() {
    setSidebarCollapsed(true);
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
