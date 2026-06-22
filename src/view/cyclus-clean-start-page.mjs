import { mountCyclusSharedFullPlayCanvasBackground } from './cyclus-shared-full-play-canvas-background.mjs';
import {
  CYCLUS_INTRO_LANGUAGES,
  getIntroCopy,
  getIntroLanguage
} from './landing-intro-content.mjs';

export const CYCLUS_CLEAN_START_PAGE_PHASE_ID =
  'CB_05_C_CLEAN_START_PAGE_REPLACES_LEGACY_RUNTIME';

const COPY = Object.freeze({
  ar: Object.freeze({
    dir: 'rtl',
    title: 'CYCLUS',
    subtitle: 'Clean Runtime',
    line: 'بطاقة → شكل → تفاعل → نتيجة → أرضية حيّة',
    start: 'ابدأ اللعب',
    results: 'الأشكال والنتائج',
    languages: 'اللغة',
    meaning: 'معنى البرنامج',
    skip: 'SKIP'
  }),
  en: Object.freeze({
    dir: 'ltr',
    title: 'CYCLUS',
    subtitle: 'Clean Runtime',
    line: 'card → shape → interaction → outcome → living floor',
    start: 'Start play',
    results: 'Shapes & Results',
    languages: 'Language',
    meaning: 'Program meaning',
    skip: 'SKIP'
  }),
  fr: Object.freeze({
    dir: 'ltr',
    title: 'CYCLUS',
    subtitle: 'Clean Runtime',
    line: 'carte → forme → interaction → résultat → sol vivant',
    start: 'Jouer',
    results: 'Formes et résultats',
    languages: 'Langue',
    meaning: 'Sens du programme',
    skip: 'SKIP'
  }),
  zh: Object.freeze({
    dir: 'ltr',
    title: 'CYCLUS',
    subtitle: 'Clean Runtime',
    line: '卡牌 → 形状 → 互动 → 结果 → 活性地面',
    start: '开始',
    results: '形状与结果',
    languages: '语言',
    meaning: '程序含义',
    skip: 'SKIP'
  })
});

let state = {
  lang: 'ar',
  conceptOpen: false
};

function createNode(tagName, className, textContent) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (typeof textContent === 'string') node.textContent = textContent;
  return node;
}

function getLang() {
  const params = new URLSearchParams(window.location.search);
  const lang = params.get('lang') || 'ar';
  return Object.hasOwn(COPY, lang) ? lang : 'ar';
}

function getCopy() {
  return COPY[state.lang] || COPY.ar;
}

// legacy retirement literal route contract: hex-play-canvas.html?shape=3&lang=${state.lang}&g05_layout_r2=1
function goToPlay() {
  const target = new URLSearchParams({
    shape: '3',
    slot: '1',
    round: '1',
    starter: 'player',
    lang: state.lang,
    g05_layout_r2: '1'
  });
  window.location.href = './hex-play-canvas.html?' + target.toString();
}

function goToResults() {
  const target = new URLSearchParams({
    shape: '3',
    lang: state.lang,
    g05_layout_r2: '1'
  });
  window.location.href = './shape-results-hub.html?' + target.toString();
}

function setLang(lang) {
  state.lang = Object.hasOwn(COPY, lang) ? lang : 'ar';
  render();
}

function openConcept() {
  state.conceptOpen = true;
  render();
}

function closeConcept() {
  state.conceptOpen = false;
  render();
}

function createLanguageBar() {
  const bar = createNode('nav', 'cyclus-clean-start-languages');
  bar.setAttribute('aria-label', getCopy().languages);

  for (const lang of ['ar', 'en', 'fr', 'zh']) {
    const button = createNode('button', null, lang.toUpperCase());
    button.type = 'button';
    button.dataset.active = String(lang === state.lang);
    button.addEventListener('click', () => setLang(lang));
    bar.appendChild(button);
  }

  return bar;
}

function createConceptLanguageBar() {
  const bar = createNode('nav', 'cyclus-clean-concept-languages');

  for (const language of CYCLUS_INTRO_LANGUAGES) {
    const button = createNode('button', null, language.code);
    button.type = 'button';
    button.dataset.active = String(language.key === state.lang);
    button.setAttribute('aria-label', language.label);
    button.addEventListener('click', () => setLang(language.key));
    bar.appendChild(button);
  }

  return bar;
}


function createConceptCard() {
  const copy = getCopy();
  const intro = getIntroCopy(state.lang);
  const language = getIntroLanguage(state.lang);
  const overlay = createNode('section', 'cyclus-clean-concept-overlay');
  overlay.hidden = !state.conceptOpen;

  if (!state.conceptOpen) {
    return overlay;
  }

  const card = createNode('article', 'cyclus-clean-concept-card');
  card.lang = language.key;
  card.dir = language.dir;

  const close = createNode('button', 'cyclus-clean-concept-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', copy.meaning);
  close.addEventListener('click', closeConcept);
  card.appendChild(close);

  const header = createNode('header', 'cyclus-clean-concept-header');
  header.appendChild(createNode('h1', null, intro.title));
  header.appendChild(createNode('p', null, intro.subtitle));
  card.appendChild(header);

  const grid = createNode('div', 'cyclus-clean-concept-grid');
  for (const section of intro.sections) {
    const item = createNode('section', 'cyclus-clean-concept-section');
    item.appendChild(createNode('h2', null, section.title));
    item.appendChild(createNode('p', null, section.text));
    grid.appendChild(item);
  }
  card.appendChild(grid);

  const footer = createNode('footer', 'cyclus-clean-concept-footer');
  footer.appendChild(createConceptLanguageBar());
  const skip = createNode('button', 'cyclus-clean-concept-skip', copy.skip);
  skip.type = 'button';
  skip.addEventListener('click', goToPlay);
  footer.appendChild(skip);
  card.appendChild(footer);

  overlay.appendChild(card);
  return overlay;
}

function render() {
  mountCyclusSharedFullPlayCanvasBackground();
  const app = document.getElementById('cyclusCleanStartApp');
  if (!app) throw new Error('Missing #cyclusCleanStartApp');

  const copy = getCopy();
  document.documentElement.lang = state.lang;
  document.documentElement.dir = copy.dir;
  app.innerHTML = '';
  const shell = createNode('section', 'cyclus-clean-start-shell');
  const brand = createNode('article', 'cyclus-clean-start-card cyclus-shared-entry-exit-card');
  brand.appendChild(createNode('h1', 'cyclus-shared-cyclus-wordmark', copy.title));
  brand.appendChild(createNode('h2', null, copy.subtitle));
  brand.appendChild(createNode('p', null, copy.line));

  const actions = createNode('div', 'cyclus-clean-start-actions');
  const start = createNode('button', 'cyclus-clean-start-primary', copy.start);
  start.type = 'button';
  start.addEventListener('click', openConcept);
  const results = createNode('button', 'cyclus-clean-start-secondary', copy.results);
  results.type = 'button';
  results.addEventListener('click', goToResults);
  const meaning = createNode('button', 'cyclus-clean-start-secondary', copy.meaning);
  meaning.type = 'button';
  meaning.addEventListener('click', openConcept);
  actions.appendChild(start);
  actions.appendChild(results);
  actions.appendChild(meaning);

  brand.appendChild(actions);
  brand.appendChild(createLanguageBar());
  shell.appendChild(brand);
  app.appendChild(shell);
  app.appendChild(createConceptCard());

  window.CYCLUS_CLEAN_START_PAGE_RECEIPT = Object.freeze({
    phaseId: CYCLUS_CLEAN_START_PAGE_PHASE_ID,
    mounted: true,
    language: state.lang,
    replacesLegacyRuntimeReturn: true,
    routesToHexPlayCanvas: true,
    routesToShapeResultsHub: true,
    restoresProgramMeaningIntroCard: true,
    programMeaningLanguages: ['ar', 'en', 'fr', 'zh'],
    skipEntersShape3Play: true,
    startsAtLandingBeforeConcept: true,
    noLegacyRuntimeRoute: true,
    noStorage: true,
    noNetwork: true,
    localOnly: true,
    sharedEntryExitCard: true,
    sharedCyclusWordmark: true,
    playCanvasBackgroundShell: true
  });

  return window.CYCLUS_CLEAN_START_PAGE_RECEIPT;
}

export function mountCyclusCleanStartPage() {
  state = { lang: getLang(), conceptOpen: false };
  return render();
}

if (typeof window !== 'undefined') {
  window.CYCLUS_MOUNT_CLEAN_START_PAGE = mountCyclusCleanStartPage;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', mountCyclusCleanStartPage);
  } else {
    mountCyclusCleanStartPage();
  }
}
