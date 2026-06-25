export const CYCLUS_SHAPE_RESULTS_HUB_PHASE_ID =
  'CB_05_C_RESULTS_HUB_SHAPE_PROGRESSION';

const SHAPES = Object.freeze([
  { id: 3, family: 'star_cluster_family', familyLabel: 'Star Cluster', colorGroup: 'violet', color: '#8f63ff', partner: 10, multiplier: '×0.85' },
  { id: 4, family: 'star_cluster_family', familyLabel: 'Star Cluster', colorGroup: 'sky', color: '#53c7ff', partner: 9, multiplier: '×1.00' },
  { id: 5, family: 'star_cluster_family', familyLabel: 'Star Cluster', colorGroup: 'silver', color: '#d7e1ea', partner: 8, multiplier: '×1.15' },
  { id: 6, family: 'star_cluster_family', familyLabel: 'Star Cluster', colorGroup: 'parchment', color: '#dcc38b', partner: 7, multiplier: '×1.30' },
  { id: 7, family: 'segmented_star_family', familyLabel: 'Segmented Star', colorGroup: 'parchment', color: '#dcc38b', partner: 6, multiplier: '×1.45' },
  { id: 8, family: 'segmented_star_family', familyLabel: 'Segmented Star', colorGroup: 'silver', color: '#d7e1ea', partner: 5, multiplier: '×1.60' },
  { id: 9, family: 'segmented_star_family', familyLabel: 'Segmented Star', colorGroup: 'sky', color: '#53c7ff', partner: 4, multiplier: '×1.75' },
  { id: 10, family: 'segmented_star_family', familyLabel: 'Segmented Star', colorGroup: 'violet', color: '#8f63ff', partner: 3, multiplier: '×1.90' }
]);

const COPY = Object.freeze({
  ar: Object.freeze({
    dir: 'rtl',
    title: 'اختر الشكل التالي',
    subtitle: 'الأشكال المفتوحة تحدد أرضية الجولة القادمة وإيقاع الضغط.',
    primaryFamily: 'عائلة تجمع النجوم',
    segmentedFamily: 'عائلة النجم المجزأ',
    lockedFamily: 'العائلة الثانية تظهر بعد أول انتصار في المرحلة الأولى.',
    unlockedFamily: 'انفتحت عائلة النجم المجزأ.',
    tutorialHint: '',
    reportTitle: 'بيانات الجولة',
    close: 'إغلاق',
    returnCyclus: 'العودة إلى CYCLUS',
    replay: 'إعادة نفس الشكل',
    shape: 'الشكل',
    family: 'العائلة',
    player: 'اللاعب',
    nyar: 'n’yar',
    margin: 'الفارق',
    winner: 'الحالة',
    lastElement: 'آخر عنصر',
    pressure: 'الضغط',
    stability: 'الاستقرار',
    unlock: 'الفتح',
    win: 'انتصار اللاعب',
    pressureWin: 'ضغط n’yar',
    hybrid: 'توازن هجين',
    none: '—',
    nextChooserLabel: 'صاحب اختيار الشكل التالي',
    nextStarterLabel: 'بادئ الجولة التالية',
    delegateChoice: 'تفويض الاختيار إلى n’yar',
    nyarChooses: 'n’yar يختار تلقائيًا',
    chosenShape: 'اختار الشكل',
    startingNextRound: 'بداية الجولة التالية',
    tutorialTitle: 'كيف تتابع بعد الجولة؟',
    tutorialBody: [
      'اختر شكلًا من الشريط العلوي لبدء جولة جديدة.',
      'في البداية تظهر الأشكال 3 و4 و5 و6 فقط، وهي عائلة تجمع النجوم.',
      'عند أول انتصار في هذه العائلة، يظهر الشريط الثاني: الأشكال 7 و8 و9 و10.',
      'لون الزر هو لون أرضية الشكل، والنجم داخل الزر يحمل عدد رؤوس الشكل.',
      'راقب نتيجة اللاعب و n’yar: الفوز يفتح مسارات أعمق، والضغط يكشف مخاطر الانهيار.'
    ]
  }),

  en: Object.freeze({
    dir: 'ltr',
    title: 'Choose the next shape',
    subtitle: 'Unlocked shapes define the next floor and pressure rhythm.',
    primaryFamily: 'Star Cluster Family',
    segmentedFamily: 'Segmented Star Family',
    lockedFamily: 'The second family appears after the first stage-one victory.',
    unlockedFamily: 'The segmented star family has opened.',
    tutorialHint: '',
    reportTitle: 'Round Report',
    close: 'Close',
    returnCyclus: 'Return to CYCLUS',
    replay: 'Replay same shape',
    shape: 'Shape',
    family: 'Family',
    player: 'Player',
    nyar: 'n’yar',
    margin: 'Margin',
    winner: 'State',
    lastElement: 'Last element',
    pressure: 'Pressure',
    stability: 'Stability',
    unlock: 'Unlock',
    win: 'Player imprint',
    pressureWin: 'n’yar pressure',
    hybrid: 'Hybrid balance',
    none: '—',
    nextChooserLabel: 'Next chooser',
    nextStarterLabel: 'Next starter',
    delegateChoice: 'Delegate choice to n’yar',
    nyarChooses: 'n’yar chooses automatically',
    chosenShape: 'chose Shape',
    startingNextRound: 'Starting next round',
    tutorialTitle: 'How to continue after a round',
    tutorialBody: [
      'Choose a shape from the upper strip to start a new round.',
      'At first, only shapes 3, 4, 5, and 6 are visible: the star cluster family.',
      'After the first victory in this family, the second strip opens: shapes 7, 8, 9, and 10.',
      'The button color is the shape floor color, and the star inside has the same number of points as the shape.',
      'Watch the Player and n’yar scores: victory opens deeper paths, pressure reveals collapse risk.'
    ]
  }),

  fr: Object.freeze({
    dir: 'ltr',
    title: 'Choisir la forme suivante',
    subtitle: 'Les formes ouvertes définissent le sol et le rythme de pression.',
    primaryFamily: 'Famille des étoiles groupées',
    segmentedFamily: 'Famille de l’étoile segmentée',
    lockedFamily: 'La deuxième famille apparaît après la première victoire du niveau initial.',
    unlockedFamily: 'La famille de l’étoile segmentée est ouverte.',
    tutorialHint: '',
    reportTitle: 'Rapport de manche',
    close: 'Fermer',
    returnCyclus: 'Retour à CYCLUS',
    replay: 'Rejouer la même forme',
    shape: 'Forme',
    family: 'Famille',
    player: 'Joueur',
    nyar: 'n’yar',
    margin: 'Écart',
    winner: 'État',
    lastElement: 'Dernier élément',
    pressure: 'Pression',
    stability: 'Stabilité',
    unlock: 'Déblocage',
    win: 'Empreinte du joueur',
    pressureWin: 'Pression de n’yar',
    hybrid: 'Équilibre hybride',
    none: '—',
    nextChooserLabel: 'Prochain choix',
    nextStarterLabel: 'Prochain départ',
    delegateChoice: 'Déléguer le choix à n’yar',
    nyarChooses: 'n’yar choisit automatiquement',
    chosenShape: 'a choisi la forme',
    startingNextRound: 'Départ de la prochaine manche',
    tutorialTitle: 'Comment continuer après une manche',
    tutorialBody: [
      'Choisissez une forme dans la bande supérieure pour lancer une nouvelle manche.',
      'Au début, seules les formes 3, 4, 5 et 6 sont visibles : la famille des étoiles groupées.',
      'Après la première victoire dans cette famille, la seconde bande s’ouvre : formes 7, 8, 9 et 10.',
      'La couleur du bouton correspond au sol de la forme, et l’étoile contient le même nombre de pointes.',
      'Observez les scores Joueur et n’yar : la victoire ouvre des chemins, la pression révèle le risque d’effondrement.'
    ]
  }),

  zh: Object.freeze({
    dir: 'ltr',
    title: '选择下一个形状',
    subtitle: '已开启的形状决定下一轮的地面与压力节奏。',
    primaryFamily: '星群家族',
    segmentedFamily: '分段星家族',
    lockedFamily: '第二家族会在第一阶段首次胜利后出现。',
    unlockedFamily: '分段星家族已开启。',
    tutorialHint: '',
    reportTitle: '回合报告',
    close: '关闭',
    returnCyclus: '返回 CYCLUS',
    replay: '重玩当前形状',
    shape: '形状',
    family: '家族',
    player: '玩家',
    nyar: 'n’yar',
    margin: '差值',
    winner: '状态',
    lastElement: '最后元素',
    pressure: '压力',
    stability: '稳定',
    unlock: '解锁',
    win: '玩家印记',
    pressureWin: 'n’yar 压力',
    hybrid: '混合平衡',
    none: '—',
    nextChooserLabel: '下一形状选择者',
    nextStarterLabel: '下一轮先手',
    delegateChoice: '交给 n’yar 选择',
    nyarChooses: 'n’yar 自动选择',
    chosenShape: '选择了形状',
    startingNextRound: '下一轮开始者',
    tutorialTitle: '回合结束后如何继续',
    tutorialBody: [
      '从上方形状条选择一个形状，开始新一轮。',
      '开始时只显示 3、4、5、6：星群家族。',
      '在这个家族中首次胜利后，第二条会开启：7、8、9、10。',
      '按钮颜色对应形状地面颜色，按钮里的星有与形状相同的尖角数量。',
      '观察玩家与 n’yar 的分数：胜利开启更深路径，压力揭示崩塌风险。'
    ]
  })
});

const TUTORIAL_LANGUAGE_LABELS = Object.freeze({
  ar: 'تيتوريال AR',
  en: 'Tutorial EN',
  fr: 'Tutoriel FR',
  zh: '教程 ZH'
});

const state = {
  lang: 'ar',
  currentShapeId: 3,
  playerScore: 0,
  nyarScore: 0,
  lastElement: '',
  unlockSegmented: false,
  matchWin: false,
  tutorialOpen: false,
  reportOpen: false,
  winner: 'hybrid',
  loser: 'player',
  nextChooser: 'player',
  nextStarter: 'player',
  lastRoundEndedBy: 'player',
  roundIndex: 1,
  turns: 0,
  duration: 0,
  firstMoveTime: '',
  genome: '0.500',
  seed: '1.000',
  delegatedToNyar: false,
  chosenShapeId: null,
  choiceCardOpen: false,
  choiceActor: 'player',
  shapeHistory: [],
  resultFrozen: false
};

function createNode(tagName, className, textContent) {
  const node = document.createElement(tagName);

  if (className) {
    node.className = className;
  }

  if (typeof textContent === 'string') {
    node.textContent = textContent;
  }

  return node;
}

function getParams() {
  return new URLSearchParams(window.location.search);
}

function supportedLang(lang) {
  return Object.hasOwn(COPY, lang) ? lang : 'ar';
}

function getCopy() {
  return COPY[state.lang] || COPY.ar;
}

function parseNumber(value, fallback = 0) {
  const parsed = Number.parseInt(String(value || ''), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readFirstParam(params, names, fallback = '') {
  for (const name of names) {
    const value = params.get(name);
    if (value !== null && value !== '') return value;
  }
  return fallback;
}

function normalizeMatchScoresForResultsHub(params) {
  const player = parseNumber(readFirstParam(params, ['playerMatchScore', 'playerScore', 'score'], '50'), 50);
  const nyar = parseNumber(readFirstParam(params, ['nyarMatchScore', 'nyarScore'], '50'), 50);

  if (player <= 0 && nyar <= 0) {
    return { player: 50, nyar: 50, zeroZeroRecovered: true };
  }

  return { player, nyar, zeroZeroRecovered: false };
}

function isPlayerSegmentedUnlockAuthorized(params, scores) {
  return (
    params.get('matchWin') === '1' &&
    params.get('unlockSegmented') === '1' &&
    (scores.player >= 100 || scores.nyar <= 0) &&
    !(scores.player <= 0 && scores.nyar <= 0)
  );
}

function getShape(id) {
  return SHAPES.find((shape) => shape.id === id) || SHAPES[0];
}

function isStageOneShape(id) {
  return [3, 4, 5, 6].includes(id);
}

function computeWinner() {
  if (state.playerScore > state.nyarScore) {
    return 'win';
  }

  if (state.nyarScore > state.playerScore) {
    return 'pressureWin';
  }

  return 'hybrid';
}

function getFrozenWinnerKey() {
  if (!state.resultFrozen) return computeWinner();
  if (state.winner === 'player') return 'win';
  if (state.winner === 'nyar') return 'pressureWin';
  return 'hybrid';
}

function computeStability() {
  const total = Math.max(1, state.playerScore + state.nyarScore);
  const playerRatio = state.playerScore / total;

  if (playerRatio >= 0.66) {
    return 'high';
  }

  if (playerRatio >= 0.46) {
    return 'medium';
  }

  return 'low';
}

function computePressure() {
  const total = Math.max(1, state.playerScore + state.nyarScore);
  const pressure = state.nyarScore / total;

  if (pressure >= 0.56) {
    return 'high';
  }

  if (pressure >= 0.34) {
    return 'medium';
  }

  return 'low';
}

function getPlayUrl(shapeId) {
  const params = new URLSearchParams({
    shape: String(shapeId),
    lang: state.lang,
    round: String(state.roundIndex),
    starter: state.nextStarter,
    slot: '1',
    chosenBy: state.choiceActor,
    playerMatchScore: String(state.playerScore),
    nyarMatchScore: String(state.nyarScore),
    score: String(state.playerScore),
    playerScore: String(state.playerScore),
    nyarScore: String(state.nyarScore),
    fromResultsHub: '1',
    previousShape: String(state.currentShapeId),
    previousWinner: state.winner,
    previousLoser: state.loser,
    previousGenome: String(state.genome),
    previousSeed: String(state.seed),
    previousRoundFrozen: state.resultFrozen ? '1' : '0'
  });

  if (state.matchWin && state.unlockSegmented) {
    params.set('matchWin', '1');
    params.set('unlockSegmented', '1');
  }
  const sourceParams = getParams();
  if (sourceParams.get('g05_layout_r2') === '1') {
    params.set('g05_layout_r2', '1');
  }
  if (state.shapeHistory.length) {
    params.set('history', state.shapeHistory.join(','));
  }

  return `./hex-play-canvas.html?${params.toString()}`;
}

function openChosenShape(shapeId, actor = 'player') {
  const requestedShapeId = parseNumber(shapeId, 3);
  const safeShapeId = requestedShapeId >= 7 && !state.unlockSegmented ? 6 : requestedShapeId;
  state.chosenShapeId = safeShapeId;
  state.choiceActor = actor;
  state.choiceCardOpen = true;
  render();

  window.setTimeout(() => {
    window.location.href = getPlayUrl(safeShapeId);
  }, 80);
}

function goToShape(shapeId) {
  const actor = state.nextChooser === 'nyar' || state.delegatedToNyar ? 'nyar' : 'player';
  openChosenShape(shapeId, actor);
}

function pickNyarShape() {
  const excluded = new Set(state.shapeHistory);
  excluded.add(state.currentShapeId);
  const available = (state.unlockSegmented ? SHAPES : SHAPES.filter((shape) => shape.family === 'star_cluster_family'))
    .filter((shape) => !excluded.has(shape.id));
  const pool = available.length ? available : (state.unlockSegmented ? SHAPES : SHAPES.filter((shape) => shape.family === 'star_cluster_family')).filter((shape) => shape.id !== state.currentShapeId);
  const seed = (state.roundIndex * 3) + state.nyarScore + state.playerScore + state.turns + Number.parseInt(String(state.genome).replace('.', ''), 10);
  const index = Math.abs(seed) % pool.length;
  return pool[index]?.id || 3;
}

function delegateChoiceToNyar() {
  state.delegatedToNyar = true;
  openChosenShape(pickNyarShape(), 'nyar');
}

function returnToCyclus() {
  const target = new URLSearchParams({
    lang: state.lang
  });

  window.location.href = `./cyclus-clean-start.html?${target.toString()}`;
}

function starPoints(pointCount, cx = 50, cy = 50, outer = 34, inner = 15) {
  const points = [];
  const total = pointCount * 2;
  const start = -Math.PI / 2;

  for (let index = 0; index < total; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = start + (index * Math.PI) / pointCount;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return points.join(' ');
}

function createStarIcon(shape) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'cyclus-shape-star-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  polygon.setAttribute('points', starPoints(shape.id));
  polygon.setAttribute('class', 'cyclus-shape-star-polygon');

  const center = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  center.setAttribute('cx', '50');
  center.setAttribute('cy', '50');
  center.setAttribute('r', shape.id >= 7 ? '11' : '8');
  center.setAttribute('class', 'cyclus-shape-star-center');

  svg.appendChild(polygon);
  svg.appendChild(center);

  return svg;
}

function createShapeButton(shape) {
  const button = createNode('button', 'cyclus-shape-choice-button');
  button.type = 'button';
  button.style.setProperty('--shape-color', shape.color);
  button.dataset.shapeId = String(shape.id);
  button.dataset.shapeFamily = shape.family;
  button.dataset.colorGroup = shape.colorGroup;
  button.setAttribute('aria-label', `Shape ${shape.id}`);

  const number = createNode('span', 'cyclus-shape-choice-number', String(shape.id));
  const mult = createNode('small', 'cyclus-shape-choice-multiplier', shape.multiplier);

  button.appendChild(number);
  button.appendChild(createStarIcon(shape));
  button.appendChild(mult);

  button.addEventListener('click', () => {
    goToShape(shape.id);
  });

  return button;
}

function createShapeStrip(title, shapes, className) {
  const section = createNode('section', `cyclus-shape-strip ${className}`);
  const label = createNode('h2', null, title);
  const row = createNode('div', 'cyclus-shape-strip-row');

  for (const shape of shapes) {
    row.appendChild(createShapeButton(shape));
  }

  section.appendChild(label);
  section.appendChild(row);

  return section;
}

function createLanguageButton(lang) {
  const label = TUTORIAL_LANGUAGE_LABELS[lang] || lang.toUpperCase();
  const button = createNode('button', 'cyclus-results-language-button', label);
  button.type = 'button';
  button.dataset.lang = lang;
  button.dataset.tutorialButton = 'true';

  if (lang === state.lang && state.tutorialOpen) {
    button.dataset.active = 'true';
  }

  button.addEventListener('click', () => {
    state.lang = lang;
    state.tutorialOpen = true;
    render();
  });

  return button;
}

function createTutorialCard(copy) {
  const card = createNode('article', 'cyclus-results-tutorial-card');
  card.hidden = !state.tutorialOpen;

  if (!state.tutorialOpen) {
    return card;
  }

  const header = createNode('header', 'cyclus-results-tutorial-header');
  header.appendChild(createNode('h2', null, copy.tutorialTitle));

  const close = createNode('button', 'cyclus-results-tutorial-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', copy.close);
  close.addEventListener('click', () => {
    state.tutorialOpen = false;
    render();
  });
  header.appendChild(close);

  const list = createNode('ol', null);

  for (const item of copy.tutorialBody) {
    list.appendChild(createNode('li', null, item));
  }

  card.appendChild(header);
  card.appendChild(list);

  return card;
}

function createLanguageBar() {
  const bar = createNode('nav', 'cyclus-results-language-bar');
  bar.setAttribute('aria-label', 'Tutorial languages');

  for (const lang of ['ar', 'en', 'fr', 'zh']) {
    bar.appendChild(createLanguageButton(lang));
  }

  return bar;
}

function createReportMetric(label, value) {
  const item = createNode('div', 'cyclus-results-report-metric');
  item.appendChild(createNode('span', null, label));
  item.appendChild(createNode('strong', null, String(value)));
  return item;
}

function closeReport() {
  state.reportOpen = false;
  render();
}

function openReport() {
  state.reportOpen = true;
  render();
}

function createReportPanel(copy) {
  const overlay = createNode('section', 'cyclus-results-report-overlay');
  overlay.hidden = !state.reportOpen;

  const currentShape = getShape(state.currentShapeId);
  const margin = state.playerScore - state.nyarScore;
  const winnerKey = getFrozenWinnerKey();

  const card = createNode('article', 'cyclus-results-report-card');

  const header = createNode('header', 'cyclus-results-report-header');
  header.appendChild(createNode('h2', null, copy.reportTitle));

  const close = createNode('button', 'cyclus-results-report-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', copy.close);
  close.addEventListener('click', closeReport);
  header.appendChild(close);

  const grid = createNode('div', 'cyclus-results-report-grid');

  grid.appendChild(createReportMetric(copy.shape, state.currentShapeId));
  grid.appendChild(createReportMetric(copy.family, currentShape.familyLabel));
  grid.appendChild(createReportMetric(copy.player, state.playerScore));
  grid.appendChild(createReportMetric(copy.nyar, state.nyarScore));
  grid.appendChild(createReportMetric(copy.margin, margin >= 0 ? `+${margin}` : margin));
  grid.appendChild(createReportMetric(copy.winner, copy[winnerKey]));
  grid.appendChild(createReportMetric(copy.lastElement, state.lastElement || copy.none));
  grid.appendChild(createReportMetric(copy.pressure, computePressure()));
  grid.appendChild(createReportMetric(copy.stability, computeStability()));
  grid.appendChild(createReportMetric(copy.unlock, state.unlockSegmented ? copy.unlockedFamily : copy.lockedFamily));
  grid.appendChild(createReportMetric('Genome', state.genome));
  grid.appendChild(createReportMetric('Seed', state.seed));
  grid.appendChild(createReportMetric('Turns', state.turns));
  grid.appendChild(createReportMetric('Duration', `${state.duration}s`));
  grid.appendChild(createReportMetric('First move', state.firstMoveTime === '' ? copy.none : `${state.firstMoveTime}s`));
  grid.appendChild(createReportMetric(copy.nextChooserLabel, state.nextChooser));
  grid.appendChild(createReportMetric(copy.nextStarterLabel, state.nextStarter));

  const actions = createNode('div', 'cyclus-results-report-actions');

  const replay = createNode('button', 'cyclus-results-report-action', copy.replay);
  replay.type = 'button';
  replay.addEventListener('click', () => goToShape(state.currentShapeId));

  const returnButton = createNode('button', 'cyclus-results-report-action cyclus-results-report-action-muted', copy.returnCyclus);
  returnButton.type = 'button';
  returnButton.addEventListener('click', returnToCyclus);

  actions.appendChild(replay);
  actions.appendChild(returnButton);

  card.appendChild(header);
  card.appendChild(grid);
  card.appendChild(actions);
  overlay.appendChild(card);

  return overlay;
}

function createTopReportButton(copy) {
  const button = createNode('button', 'cyclus-results-info-button', 'ⓘ');
  button.type = 'button';
  button.setAttribute('aria-label', copy.reportTitle);
  button.addEventListener('click', openReport);
  return button;
}


function createChoiceStatus(copy) {
  const card = createNode('section', 'cyclus-results-choice-status');
  const chooserLabel = state.nextChooser === 'nyar' ? 'n’yar' : copy.player;
  const starterLabel = state.nextStarter === 'nyar' ? 'n’yar' : copy.player;
  card.dataset.nextChooser = state.nextChooser;
  card.dataset.nextStarter = state.nextStarter;
  card.appendChild(createNode('strong', null, `${copy.nextChooserLabel}: ${chooserLabel}`));
  card.appendChild(createNode('span', null, `${copy.nextStarterLabel}: ${starterLabel}`));

  if (state.nextChooser === 'player') {
    const delegate = createNode('button', 'cyclus-results-delegate-button', copy.delegateChoice);
    delegate.type = 'button';
    delegate.addEventListener('click', delegateChoiceToNyar);
    card.appendChild(delegate);
  } else {
    const auto = createNode('button', 'cyclus-results-delegate-button', copy.nyarChooses);
    auto.type = 'button';
    auto.addEventListener('click', delegateChoiceToNyar);
    card.appendChild(auto);
  }

  return card;
}

function createChoiceCard(copy) {
  const card = createNode('section', 'cyclus-results-choice-card');
  card.hidden = !state.choiceCardOpen;

  if (!state.choiceCardOpen) {
    return card;
  }

  const actor = state.choiceActor === 'nyar' ? 'n’yar' : copy.player;
  card.appendChild(createNode('strong', null, `${actor} ${copy.chosenShape} ${state.chosenShapeId}`));
  card.appendChild(createNode('span', null, `${copy.startingNextRound}: ${state.nextStarter}`));
  return card;
}

function render() {
  const app = document.getElementById('shapeResultsHubApp');

  if (!app) {
    throw new Error('Missing #shapeResultsHubApp');
  }

  const copy = getCopy();
  const primaryShapes = SHAPES.filter((shape) => shape.family === 'star_cluster_family');
  const segmentedShapes = SHAPES.filter((shape) => shape.family === 'segmented_star_family');

  document.documentElement.lang = state.lang;
  document.documentElement.dir = copy.dir;

  app.innerHTML = '';

  const root = createNode('main', 'cyclus-shape-results-hub');
  root.dataset.lang = state.lang;
  root.dataset.segmentedUnlocked = String(state.unlockSegmented);

  root.appendChild(createTopReportButton(copy));

  const header = createNode('header', 'cyclus-results-title-block');
  header.appendChild(createNode('h1', null, copy.title));
  header.appendChild(createNode('p', null, copy.subtitle));
  root.appendChild(header);

  const stage = createNode('section', 'cyclus-shape-choice-stage');
  stage.appendChild(createChoiceStatus(copy));
  stage.appendChild(createChoiceCard(copy));
  stage.appendChild(createShapeStrip(copy.primaryFamily, primaryShapes, 'cyclus-shape-primary-strip'));

  if (state.unlockSegmented) {
    stage.appendChild(createShapeStrip(copy.segmentedFamily, segmentedShapes, 'cyclus-shape-segmented-strip'));
    stage.appendChild(createNode('p', 'cyclus-results-unlock-note', copy.unlockedFamily));
  } else {
    const hidden = createNode('section', 'cyclus-shape-strip cyclus-shape-segmented-strip cyclus-shape-segmented-hidden');
    hidden.setAttribute('aria-hidden', 'true');
    stage.appendChild(hidden);
    stage.appendChild(createNode('p', 'cyclus-results-unlock-note', copy.lockedFamily));
  }

  stage.appendChild(createLanguageBar());
  stage.appendChild(createTutorialCard(copy));

  root.appendChild(stage);
  root.appendChild(createReportPanel(copy));

  app.appendChild(root);

  window.CYCLUS_SHAPE_RESULTS_HUB_RECEIPT = Object.freeze({
    phaseId: CYCLUS_SHAPE_RESULTS_HUB_PHASE_ID,
    mounted: true,
    currentShapeId: state.currentShapeId,
    language: state.lang,
    primaryShapeIds: primaryShapes.map((shape) => shape.id),
    segmentedShapeIds: state.unlockSegmented ? segmentedShapes.map((shape) => shape.id) : [],
    primaryOnlyAtStart: !state.unlockSegmented,
    segmentedHiddenUntilUnlock: true,
    matchScoreZeroZeroRecovered: Boolean(state.scoreHandoffRecoveredFromZero),
    matchScoreStartsAtFiftyWhenMissing: true,
    segmentedUnlockRequiresAuthorizedPlayerMatchWin: true,
    starButtonsUseShapePointCount: true,
    topCenteredShapeButtons: true,
    languageTutorialButtons: true,
    reportButtonTopRight: true,
    reportCardAvailable: true,
    compactResultsLayout: true,
    compactShapeButtons: true,
    compactTutorialCard: true,
    tutorialHintRemoved: true,
    tutorialCloseButton: true,
    compactReportCard: true,
    performanceMetricsInReport: true,
    loserChoosesNextShape: true,
    nyarCanChooseShape: true,
    playerCanDelegateShapeChoiceToNyar: true,
    roundStarterTurnoverFromRound3: true,
    nyarShapeChoiceAvoidsImmediateRepeat: true,
    shapeButtonsRemainUsableForReview: true,
    compactScrollableReportCard: true,
    tutorialActivationLabels: true,
    replacesOldGreenResultsRuntime: true,
    routesBackToHexPlayCanvas: true,
    resultFrozenNoRecalculation: true,
    nextShapeHandoffCarriesPreviousResult: true,
    staticWatercolorShell: true,
    usesIframeBackground: false,
    noStorage: true,
    noNetwork: true,
    localOnly: true
  });

  return window.CYCLUS_SHAPE_RESULTS_HUB_RECEIPT;
}

export function mountShapeResultsHubPage() {
  installCyclusSingleMatchReportDataFlow();
const params = getParams();

  state.lang = supportedLang(params.get('lang') || 'ar');
  state.currentShapeId = parseNumber(params.get('shape'), 3);
  const carriedScores = normalizeMatchScoresForResultsHub(params);
  state.playerScore = carriedScores.player;
  state.nyarScore = carriedScores.nyar;
  state.scoreHandoffRecoveredFromZero = carriedScores.zeroZeroRecovered;
  state.lastElement = params.get('element') || '';
  state.tutorialOpen = false;
  state.reportOpen = false;
  state.winner = params.get('winner') || computeWinner();
  state.loser = params.get('loser') || (state.winner === 'player' ? 'nyar' : 'player');
  state.nextChooser = params.get('nextChooser') === 'nyar' ? 'nyar' : 'player';
  state.nextStarter = params.get('nextStarter') === 'nyar' ? 'nyar' : 'player';
  state.lastRoundEndedBy = params.get('lastRoundEndedBy') || state.winner;
  state.roundIndex = parseNumber(params.get('round'), 1);
  state.turns = parseNumber(params.get('turns'), 0);
  state.duration = parseNumber(params.get('duration'), 0);
  state.firstMoveTime = params.get('firstMoveTime') || '';
  state.genome = params.get('genome') || '0.500';
  state.seed = params.get('seed') || '1.000';
  state.delegatedToNyar = params.get('delegate') === 'nyar';
  state.resultFrozen = params.get('resultFrozen') === '1' || params.get('roundComplete') === '1';
  state.matchWin = isPlayerSegmentedUnlockAuthorized(params, carriedScores);
  state.unlockSegmented = state.matchWin;
  state.shapeHistory = (params.get('history') || '')
    .split(',')
    .map((id) => parseNumber(id, 0))
    .filter((id) => id > 0);
  state.chosenShapeId = null;
  state.choiceCardOpen = false;
  state.choiceActor = 'player';

  const genomeValue = Number.parseFloat(state.genome);
  const stageOneWin =
    isStageOneShape(state.currentShapeId) &&
    state.winner === 'player' &&
    Number.isFinite(genomeValue) &&
    genomeValue >= 0.95;


  return render();
}

if (typeof window !== 'undefined') {
  window.CYCLUS_MOUNT_SHAPE_RESULTS_HUB_PAGE = mountShapeResultsHubPage;

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', mountShapeResultsHubPage);
  } else {
    mountShapeResultsHubPage();
  }
}

/* CB-06-H-04 single match report data flow */
function readCyclusReportParam(params, keys, fallback = '') {
  for (const key of keys) {
    const value = params.get(key);
    if (value !== null && value !== '') return value;
  }
  return fallback;
}

function normalizeCyclusReportNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function buildCyclusSingleMatchReport() {
  const params = new URLSearchParams(window.location.search);
  const player = normalizeCyclusReportNumber(readCyclusReportParam(params, ['playerMatchScore', 'playerScore', 'score'], '50'), 50);
  const nyar = normalizeCyclusReportNumber(readCyclusReportParam(params, ['nyarMatchScore', 'nyarScore'], '50'), 50);
  const round = normalizeCyclusReportNumber(readCyclusReportParam(params, ['round', 'matchRound'], '1'), 1);
  const shape = readCyclusReportParam(params, ['shape'], '3');
  const turns = normalizeCyclusReportNumber(readCyclusReportParam(params, ['turns', 'moveCount'], '0'), 0);
  const duration = normalizeCyclusReportNumber(readCyclusReportParam(params, ['duration', 'secondsElapsed'], '0'), 0);
  const genome = readCyclusReportParam(params, ['genome'], '0.500');
  const seed = readCyclusReportParam(params, ['seed', 'seedIntegrity'], '1.000');
  const winner = readCyclusReportParam(params, ['winner', 'previousWinner', 'matchWinner'], '-');
  const loserFallback = winner === 'player' ? 'nyar' : winner === 'nyar' ? 'player' : '-';
  const loser = readCyclusReportParam(params, ['loser'], loserFallback);
  const nextStarter = readCyclusReportParam(params, ['nextStarter', 'starter'], 'player');
  const nextChooser = readCyclusReportParam(params, ['nextChooser', 'chosenBy'], loser || 'player');
  const reason = readCyclusReportParam(params, ['reason'], 'roundComplete');
  const history = readCyclusReportParam(params, ['history'], shape);
  const fullMatch = params.get('fullMatch') === '1' || params.get('matchWin') === '1' || params.get('nyarMatchWin') === '1';
  const segmentedUnlocked = params.get('unlockSegmented') === '1' && params.get('matchWin') === '1';
  const seedDestroyed = params.get('seedDestroyed') === '1' || params.get('nyarMatchWin') === '1';
  const scoreGap = Math.abs(player - nyar);
  const leader = player > nyar ? 'player' : nyar > player ? 'nyar' : 'balanced';

  return Object.freeze({
    phaseId: 'CB-06-H-04-single-match-report',
    singleMatchOnly: true,
    memoryOnly: true,
    noStorage: true,
    noNetwork: true,
    shape: shape,
    round: round,
    playerMatchScore: player,
    nyarMatchScore: nyar,
    scoreGap: scoreGap,
    leader: leader,
    winner: winner,
    loser: loser,
    nextStarter: nextStarter,
    nextChooser: nextChooser,
    turns: turns,
    duration: duration,
    genome: genome,
    seed: seed,
    reason: reason,
    history: history,
    fullMatch: fullMatch,
    segmentedUnlocked: segmentedUnlocked,
    seedDestroyed: seedDestroyed
  });
}

function formatCyclusReportDuration(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return minutes > 0 ? String(minutes) + ':' + String(rest).padStart(2, '0') : String(safe) + 's';
}

function createCyclusReportFlowItem(label, value) {
  const item = document.createElement('article');
  item.className = 'cyclus-results-report-flow-item';
  const small = document.createElement('small');
  small.textContent = label;
  const strong = document.createElement('strong');
  strong.textContent = String(value);
  item.appendChild(small);
  item.appendChild(strong);
  return item;
}

function enrichCyclusResultsReportCard() {
  const card = document.querySelector('.cyclus-results-report-card');
  if (!card) return null;

  const report = buildCyclusSingleMatchReport();
  window.CYCLUS_RESULTS_SINGLE_MATCH_REPORT = report;

  let flow = document.getElementById('cyclusResultsSingleMatchReportFlow');
  if (!flow) {
    flow = document.createElement('section');
    flow.id = 'cyclusResultsSingleMatchReportFlow';
    flow.className = 'cyclus-results-report-flow';
    flow.setAttribute('aria-label', 'CYCLUS single match report data flow');
    const actions = card.querySelector('.cyclus-results-report-actions') || card.querySelector('nav:last-child');
    if (actions) card.insertBefore(flow, actions);
    else card.appendChild(flow);
  }

  if (flow.dataset.cyclusReportRendered === '1') return report;
  flow.dataset.cyclusReportRendered = '1';

  flow.replaceChildren(
    createCyclusReportFlowItem('Match', String(report.playerMatchScore) + ' / ' + String(report.nyarMatchScore)),
    createCyclusReportFlowItem('Leader', report.leader),
    createCyclusReportFlowItem('Gap', report.scoreGap),
    createCyclusReportFlowItem('Winner', report.winner),
    createCyclusReportFlowItem('Loser', report.loser),
    createCyclusReportFlowItem('Next starter', report.nextStarter),
    createCyclusReportFlowItem('Next chooser', report.nextChooser),
    createCyclusReportFlowItem('Turns', report.turns),
    createCyclusReportFlowItem('Duration', formatCyclusReportDuration(report.duration)),
    createCyclusReportFlowItem('Reason', report.reason),
    createCyclusReportFlowItem('History', report.history),
    createCyclusReportFlowItem('One match memory', 'active')
  );

  card.dataset.cyclusSingleMatchReport = '1';
  card.dataset.cyclusSingleMatchOnly = 'true';
  return report;
}

function installCyclusSingleMatchReportDataFlow() {
  if (window.CYCLUS_RESULTS_SINGLE_MATCH_REPORT_INSTALLED === true) return;
  window.CYCLUS_RESULTS_SINGLE_MATCH_REPORT_INSTALLED = true;
  window.CYCLUS_RESULTS_ENRICH_REPORT_CARD = enrichCyclusResultsReportCard;
  window.setTimeout(enrichCyclusResultsReportCard, 0);
  document.addEventListener('click', () => {
    window.setTimeout(enrichCyclusResultsReportCard, 0);
  }, true);
}
/* END CB-06-H-04 single match report data flow */
