// 斯卡尔大学城 3D 沙盘地标与设定数据
// 坐标系：X 轴东正西负，Z 轴南正北负，Y 轴垂直向上（地面 y = 0）
window.SCAR_MAP_DATA = [
  {
    id: 'scar-plaza',
    name: '斯卡尔广场',
    en: 'SCAR PLAZA & COMMISSION WALL',
    cat: 'landmark',
    catLabel: '核心地标',
    dir: '大学城西部',
    color: '#00e5ff',
    pos: [-46, 0, -6],
    labelY: 13,
    camOffset: [-22, 26, 30],
    model: 'plaza',
    summary: '位于大学城西部、占地超 20 万平方米的巨型集会广场，可容纳数十万人同时集会。',
    details: [
      '广场边缘投射着“校园委托墙”的巨大全息屏幕本体，与全息通讯手环实时互联，并设有大容量任务发布与接取办理处。',
      '广场中心矗立着一座宏伟的纪念碑，上面以愈痕者各自的母语镌刻着每一位牺牲愈痕者的等级与名字。'
    ],
    tags: ['20万㎡', '全息委托墙', '牺牲者纪念碑', '大型集会']
  },
  {
    id: 'hanging-garden',
    name: '空中花园',
    en: 'HANGING GARDEN FLOATING ISLAND',
    cat: 'landmark',
    catLabel: '核心地标',
    dir: '斯卡尔广场北方 · 悬浮',
    color: '#34d399',
    pos: [-44, 0, -34],
    labelY: 27,
    camOffset: [-20, 32, 28],
    model: 'garden',
    summary: '字面意义上的“空中”花园，悬浮于斯卡尔广场北方的小型浮岛，绿植与水系环绕，栖息着奇特植物与奇异走兽。',
    details: [
      '下方由透明高速观光电梯与光束通道连接地面，学员也可凭借自身能力直接飞抵。'
    ],
    note: '警告：岛上生态是后勤保障专业学长学姐含辛茹苦培育的成果，若是踩坏了，哪怕是 SE 级资深愈痕者前辈也会被围殴！',
    tags: ['悬浮浮岛', '奇珍动植物', '垂直光梯']
  },
  {
    id: 'training-ground',
    name: '北部大型训练场',
    en: 'NORTHERN BARRIER TRAINING GROUND',
    cat: 'landmark',
    catLabel: '核心地标',
    dir: '大学城北部',
    color: '#38bdf8',
    pos: [0, 0, -48],
    labelY: 16,
    camOffset: [22, 30, 36],
    model: 'training',
    summary: '位于大学城北部的广阔演训区，外围覆盖大型能量结界，是导师与学员“友好交流”及开学小组考核的主场地。',
    details: [
      '内部细分为无数专项场地：常规靶场、荒野战地、深水训练池、人造雪地等一应俱全。',
      '内置研究与开发学院倾情出品的实体化全息投影场所，可高保真模拟各类世界伤痕环境。'
    ],
    tags: ['六边形结界穹顶', '深水池 / 雪地 / 靶场', '实体化全息模拟', '小组考核']
  },
  {
    id: 'tokyo-dome',
    name: '东京巨蛋体育馆',
    en: 'TOKYO DOME ARENA',
    cat: 'landmark',
    catLabel: '核心地标',
    dir: '大学城中央',
    color: '#e2e8f0',
    pos: [-4, 0, -6],
    labelY: 12,
    camOffset: [20, 22, 26],
    model: 'dome',
    summary: '在原东京遗址保存较为良好的巨蛋基础上翻修扩建而成，座位数已扩充至 60,000 个。',
    details: [
      '作为大学城核心集会与文体地标，常用于举办各类全校大型活动，以及校方关键事项的宣传演讲。'
    ],
    tags: ['6万座位', '原东京遗址翻修', '大型活动与演讲']
  },
  {
    id: 'academy-combat',
    academyKey: '攻坚',
    name: '作战与攻坚学区',
    en: 'COMBAT & ASSAULT ACADEMY',
    cat: 'academy',
    catLabel: '六大学院',
    dir: '中北部',
    color: '#ef4444',
    pos: [-12, 0, -28],
    labelY: 14,
    camOffset: [18, 22, 26],
    model: 'combat',
    summary: '负责培育正面作战类型的愈痕者，建筑群紧邻北部训练场以方便高强度实战演练。',
    majors: ['进抵攻坚专业', '火力打击专业'],
    details: [
      '每个专业均配有独立教学楼，每位授课老师拥有可个性化改造的专属阶梯教室，讲台与座位间留有充足的现场演武示范空间。'
    ],
    tags: ['正面作战', '进抵攻坚', '火力打击']
  },
  {
    id: 'academy-recon',
    academyKey: '侦查',
    name: '侦查与通讯学区',
    en: 'RECON & COMM ACADEMY',
    cat: 'academy',
    catLabel: '六大学院',
    dir: '中部偏北',
    color: '#06b6d4',
    pos: [14, 0, -20],
    labelY: 17,
    camOffset: [20, 22, 24],
    model: 'recon',
    summary: '负责培育侦查与情报类型的愈痕者，楼顶布设高精度卫星通讯阵列。',
    majors: ['侦察勘测专业', '通讯情报专业'],
    details: [
      '深度对接校用世界伤痕监测系统，与外层空间观测卫星实时链路相连，监测全球世界伤痕动态并向愈痕者小队派发任务。'
    ],
    tags: ['侦察勘测', '通讯情报', '卫星监测链路']
  },
  {
    id: 'academy-support',
    academyKey: '辅助',
    name: '辅助与战术学区',
    en: 'SUPPORT & TACTICS ACADEMY',
    cat: 'academy',
    catLabel: '六大学院',
    dir: '中部偏西南',
    color: '#f59e0b',
    pos: [-16, 0, 12],
    labelY: 14,
    camOffset: [-18, 22, 26],
    model: 'support',
    summary: '负责培育辅助与控场类型的愈痕者，擅长战局推演、状态增益与协同指挥。',
    majors: ['强化支援专业', '局势掌控专业'],
    details: [
      '学院允许跨院多修，许多小队指挥官会选择在此主修或辅修战术课程。'
    ],
    tags: ['强化支援', '局势掌控', '战术指挥']
  },
  {
    id: 'academy-medical',
    academyKey: '医疗',
    name: '医疗与支援学区 · 中心医院',
    en: 'MEDICAL ACADEMY & SCAR CENTRAL HOSPITAL',
    cat: 'academy',
    catLabel: '六大学院',
    dir: '中南部',
    color: '#10b981',
    pos: [4, 0, 20],
    labelY: 15,
    camOffset: [20, 22, 26],
    model: 'hospital',
    summary: '负责培育急救与医疗类型的愈痕者，院区核心为专为愈痕者提供救治的“斯卡尔中心医院”。',
    majors: ['战场急救专业', '病症治疗专业'],
    details: [
      '斯卡尔中心医院同时也是本院学员的临床实践基地；大学城各处另设有多家常规医院用于治疗普通伤势。'
    ],
    note: '拥有异能的医疗学员虽不必像普通人那样漫长苦学才能入门，但也依然需要（抓小白鼠）勤加练习医术。',
    tags: ['斯卡尔中心医院', '战场急救', '病症治疗']
  },
  {
    id: 'academy-research',
    academyKey: '研究',
    name: '研究与开发学区 · 斯卡尔研究所',
    en: 'R&D ACADEMY & SCAR INSTITUTE',
    cat: 'academy',
    catLabel: '六大学院',
    dir: '大学城东部',
    color: '#a855f7',
    pos: [40, 0, -14],
    labelY: 24,
    camOffset: [24, 28, 30],
    model: 'research',
    summary: '负责培育研究与发明方向的愈痕者。中心矗立着三栋颇具机能风的高大建筑——斯卡尔研究所，研究院院长常驻于此。',
    majors: ['原理科研专业', '技术创新专业'],
    details: [
      '全息通讯手环、电能飞梭、实体化全息训练场等核心装备皆出自本院，无数世界伤痕研究论文由此发往全球。'
    ],
    note: '这里的研究人员完全不用发愁怎么水论文——因为世界伤痕太过复杂，课题根本做不完！',
    tags: ['三栋机能风高塔', '原理科研', '技术创新', '全息手环出品']
  },
  {
    id: 'containment',
    name: '异化事物收容管理所',
    en: 'ANOMALY CONTAINMENT FACILITY',
    cat: 'landmark',
    catLabel: '核心地标',
    dir: '研发学区中心',
    color: '#d946ef',
    pos: [40, 0, 2],
    labelY: 11,
    camOffset: [22, 20, 26],
    model: 'containment',
    hasXray: true,
    summary: '坐落于研究与开发学院中心，地表仅是一座不起眼的三层小楼，但主体结构深埋于地下二十余层。',
    details: [
      '全球由“异化类世界伤痕”产生的奇特事物有相当一部分被收容于此，平日由研发院负责研究。',
      '在必要情况下，经严格审批可将部分确认安全的异化事物调拨给前线愈痕者小队使用。'
    ],
    tags: ['地上3层 / 地下20+层', '异化事物收容']
  },
  {
    id: 'great-library',
    name: '大图书馆',
    en: 'THE GREAT LIBRARY (20F)',
    cat: 'landmark',
    catLabel: '核心地标',
    dir: '研发学区边缘',
    color: '#818cf8',
    pos: [56, 0, -28],
    labelY: 21,
    camOffset: [24, 26, 28],
    model: 'library',
    summary: '位于研究与开发学院区边缘的 20 层巨型知识塔楼，收集了迄今为止全球所有关于世界伤痕的书籍与期刊论文。',
    details: [
      '共 20 层玻璃与金属复合结构，每一层都密布无数书架与安静宽敞的自习区域。'
    ],
    tags: ['高20层', '全收录世界伤痕文献', '自习圣地']
  },
  {
    id: 'academy-engineering',
    academyKey: '工程',
    name: '工程与后勤学区 · 工程部',
    en: 'ENGINEERING ACADEMY & FORGE HQ',
    cat: 'academy',
    catLabel: '六大学院',
    dir: '大学城东南部',
    color: '#f97316',
    pos: [34, 0, 22],
    labelY: 14,
    camOffset: [22, 22, 26],
    model: 'engineering',
    summary: '负责培育工程后勤方向的愈痕者。中心为“工程部”，是每逢开学季全城最热闹的区域之一。',
    majors: ['装备铸造专业', '后勤保障专业'],
    details: [
      '每位新生都要来此定制人生第一把专属愈痕武器，老生、毕业生与导师也常来改造维护各类工程器械。'
    ],
    tags: ['专属武器定制', '装备铸造', '后勤保障']
  },
  {
    id: 'logistics-hq',
    name: '仓储物流总部',
    en: 'LOGISTICS & WAREHOUSE HQ',
    cat: 'living',
    catLabel: '生活交通',
    dir: '工程与后勤学区边缘',
    color: '#fb923c',
    pos: [54, 0, 28],
    labelY: 11,
    camOffset: [22, 20, 26],
    model: 'logistics',
    summary: '位于工程与后勤学院区边缘的超大型吞吐中心，如同大学城的心脏一般源源不断地吞吐名为“物流”的血液。',
    details: [
      '直接衔接南部航空枢纽与全域高架运输网络，保障全城教学物资、军备耗材与生活补给。'
    ],
    tags: ['大学城物流心脏', '超大型仓储', '全域物资吞吐']
  },
  {
    id: 'airport',
    name: '南部巨型飞机场',
    en: 'SOUTHERN TACTICAL AIRPORT',
    cat: 'living',
    catLabel: '生活交通',
    dir: '大学城南部',
    color: '#38bdf8',
    pos: [0, 0, 48],
    labelY: 12,
    camOffset: [28, 28, 38],
    model: 'airport',
    summary: '位于大学城南部的超大型军民两用航空枢纽，保障愈痕者小队快速奔赴世界各地的紧急任务。',
    details: [
      '武装直升机、垂直起降喷气式飞机与大型客机在此比比皆是，并有多条电能飞梭干线直达航站楼。'
    ],
    tags: ['武装直升机', '垂直起降喷气机', '全球紧急投送']
  },
  {
    id: 'commercial-district',
    name: '西部商业街 & 家属安置区',
    en: 'COMMERCIAL STREET & FAMILY ZONE',
    cat: 'living',
    catLabel: '生活交通',
    dir: '大学城西部',
    color: '#f472b6',
    pos: [-46, 0, 18],
    labelY: 13,
    camOffset: [-24, 24, 28],
    model: 'commercial',
    summary: '引入大量外资打造的繁华商业街，吃喝玩乐一应俱全；周边环绕着大片的愈痕者家属安置小区。',
    details: [
      '商业街中大部分从业人员正是居住在周边的愈痕者家属，校园范围内消费统一使用“学分”（1 学分 ≈ 10 元人民币购买力）。'
    ],
    note: '彩蛋：因为校长有较严重的强迫症，校园里所有商品定价严禁出现“998”。',
    tags: ['繁华商业街', '家属安置小区', '学分经济圈']
  },
  {
    id: 'dorm-single',
    name: '单间宿舍塔楼 & 小队独栋社区',
    en: 'DORMITORIES & CANTEENS',
    cat: 'living',
    catLabel: '生活交通',
    dir: '两处19F单间区 + 全域独栋',
    color: '#60a5fa',
    pos: [-28, 0, 32],
    labelY: 19,
    camOffset: [-22, 24, 28],
    model: 'dorm',
    summary: '学员常规以 3~6 人小队入住 3~6 层独栋宿舍（一梯两户三室二厅，楼上下带花园与充电站）；不愿同住者可申请两处集中分布的 19 层单间宿舍。',
    details: [
      '所有宿舍均紧邻电能飞梭站点，15 分钟可达全城任意教学楼。',
      '周边遍布三层制多国风味食堂（甚至有正宗大不列颠仰望星空派）与步行 5 分钟必达的小卖部（凭 RS 级以上手环认证可登记购置军火弹药）。'
    ],
    tags: ['19F单间塔楼', '3~6F小队独栋', '三层多国食堂', '5分钟小卖部']
  },
  {
    id: 'scar-farm',
    name: '斯卡尔农牧场',
    en: 'SCAR BIO-FARM & PASTURE',
    cat: 'living',
    catLabel: '生活交通',
    dir: '大学城西北/北外围',
    color: '#84cc16',
    pos: [-52, 0, -56],
    labelY: 11,
    camOffset: [-20, 26, 30],
    model: 'farm',
    summary: '位于大学城范围之外的广袤农牧带，种植粮食、经济作物与牧草，饲养着寻常禽畜与奇珍异兽。',
    details: [
      '由研究与开发学院与工程与后勤学院共同管辖。',
      '无数生物科研成果以及大批赈灾粮、储备粮均从这里源源不断发往世界各地。'
    ],
    tags: ['城外生态带', '研发 & 工程共管', '奇珍异兽', '全球赈灾粮仓']
  }
];
