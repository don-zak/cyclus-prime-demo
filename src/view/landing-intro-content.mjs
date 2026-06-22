export const CYCLUS_LANDING_INTRO_PHASE_ID = 'CB_05_B_LANDING_INTRO_FLOW';

export const CYCLUS_LANDING_SPLASH_DURATION_MS = 3000;

export const CYCLUS_INTRO_LANGUAGES = Object.freeze([
  { key: 'ar', code: 'AR', label: 'العربية', dir: 'rtl' },
  { key: 'en', code: 'EN', label: 'English', dir: 'ltr' },
  { key: 'fr', code: 'FR', label: 'Français', dir: 'ltr' },
  { key: 'zh', code: 'ZH', label: '中文', dir: 'ltr' }
]);

export const CYCLUS_INTRO_COPY = Object.freeze({
  ar: {
    title: 'ما هي CYCLUS؟',
    subtitle:
      'لعبة هندسية عن الجينوم، التوازن، الضغط، والانهيار. كل اختيار يغيّر شكل النظام ويختبر قدرته على البقاء مستقرًا.',
    sections: [
      {
        title: 'الفكرة',
        text:
          'CYCLUS لا تعرض معركة عادية، بل تعرض نظامًا حيًا مصغرًا. الشكل فوق الكانافا يمثل بنية جينية/هندسية، واللاعب لا يحرّك قطعة فقط، بل يختبر علاقة الاختيار بالاستقرار.'
      },
      {
        title: 'الجينوم',
        text:
          'الجينوم هنا ليس نصًا بيولوجيًا مباشرًا، بل خريطة تنظيم. كل شكل يفتح نمطًا مختلفًا من الاحتمالات، وكل خانة تفعيل تمثل موضعًا يمكن أن يدعم النظام أو يضغط عليه.'
      },
      {
        title: 'الاستقرار والانهيار',
        text:
          'الهدف ليس الفوز السريع، بل فهم متى يبقى النظام متوازنًا ومتى يبدأ في الانهيار. الاختيارات المتناسقة تحفظ الانسجام، أما الاختيارات العنيفة أو غير المناسبة فتزيد الضغط.'
      },
      {
        title: 'دور اللاعب',
        text:
          'يبدأ اللاعب أولًا، ثم يتلقى النظام أثر الاختيار. بعد كل جولة تنتقل اللعبة إلى شكل جديد، وكأن الجينوم يعيد ترتيب نفسه في دورة جديدة من الاختبار.'
      },
      {
        title: 'الأرضية والأشكال',
        text:
          'الكانافا السداسية ليست خلفية فقط. لونها يتبع مجموعة الشكل النشط، لذلك لا تظهر مساحة اللعب أبدًا بلا شكل محدد. الشكل هو مفتاح المرحلة، والأرضية هي مجال تأثيره.'
      },
      {
        title: 'n’yar',
        text:
          'n’yar هو الخصم الذي يضغط على البذرة ويستجيب تلقائيًا لاختيارات اللاعب. لا يقدم النصائح، بل ينافس على السيطرة ويدفع النظام نحو التحول أو الانهيار.'
      }
    ],
    footer: 'اختر لغة لقراءة هذا العرض، أو اضغط SKIP للدخول مباشرة إلى مساحة اللعب.'
  },

  en: {
    title: 'What is CYCLUS?',
    subtitle:
      'A geometric game about genome, balance, pressure, and collapse. Every choice reshapes the system and tests its ability to remain stable.',
    sections: [
      {
        title: 'The Idea',
        text:
          'CYCLUS is not a regular battle. It presents a small living system. The shape above the canvas represents a genetic/geometric structure, and the player tests how each choice affects stability.'
      },
      {
        title: 'Genome',
        text:
          'The genome is not literal biology here. It is an order map. Each shape opens a different field of possibilities, and each activation slot can support the system or increase pressure.'
      },
      {
        title: 'Stability and Collapse',
        text:
          'The goal is not only to win quickly, but to understand when a system remains balanced and when it begins to break. Coherent choices preserve harmony; reckless choices raise pressure.'
      },
      {
        title: 'The Player',
        text:
          'The player acts first. The system then responds to that action. After each round, the game moves toward a new shape, as if the genome reorganizes itself for another test cycle.'
      },
      {
        title: 'Canvas and Shapes',
        text:
          'The hex canvas is not just a background. Its color belongs to the active shape group, so the play space is never shown without a defined shape. The shape is the key; the floor is its field.'
      },
      {
        title: 'n’yar',
        text:
          'n’yar is the opponent: it pressures the seed and responds automatically to the player’s choices. It does not advise; it competes for control and pushes the system toward transformation or collapse.'
      }
    ],
    footer: 'Choose a language to read this introduction, or press SKIP to enter the play space.'
  },

  fr: {
    title: 'Qu’est-ce que CYCLUS ?',
    subtitle:
      'Un jeu géométrique sur le génome, l’équilibre, la pression et l’effondrement. Chaque choix transforme le système et teste sa stabilité.',
    sections: [
      {
        title: 'L’idée',
        text:
          'CYCLUS n’est pas un combat ordinaire. Le jeu présente un petit système vivant. La forme au-dessus de la toile représente une structure génétique et géométrique.'
      },
      {
        title: 'Le génome',
        text:
          'Le génome n’est pas ici une biologie littérale. C’est une carte d’organisation. Chaque forme ouvre un champ différent de possibilités et chaque zone activée influence le système.'
      },
      {
        title: 'Stabilité et effondrement',
        text:
          'Le but n’est pas seulement de gagner vite, mais de comprendre quand un système reste stable et quand il commence à se rompre. Les choix cohérents préservent l’harmonie.'
      },
      {
        title: 'Le joueur',
        text:
          'Le joueur agit en premier. Le système répond ensuite à cette action. Après chaque manche, le jeu passe vers une nouvelle forme, comme si le génome se réorganisait.'
      },
      {
        title: 'Toile et formes',
        text:
          'La toile hexagonale n’est pas un simple fond. Sa couleur dépend du groupe de la forme active. L’espace de jeu n’apparaît donc jamais sans une forme définie.'
      },
      {
        title: 'n’yar',
        text:
          'n’yar est l’adversaire : il met la graine sous pression et répond automatiquement aux choix du joueur. Il ne conseille pas ; il lutte pour le contrôle.'
      }
    ],
    footer: 'Choisissez une langue pour lire cette introduction, ou appuyez sur SKIP pour entrer dans le jeu.'
  },

  zh: {
    title: '什么是 CYCLUS？',
    subtitle:
      '一款关于基因组、平衡、压力与崩塌的几何游戏。每一次选择都会改变系统，并测试它是否还能保持稳定。',
    sections: [
      {
        title: '核心概念',
        text:
          'CYCLUS 不是普通的战斗游戏。它展示的是一个微型生命系统。画布上的形状代表一种基因式的几何结构，玩家的选择会影响系统的稳定。'
      },
      {
        title: '基因组',
        text:
          '这里的基因组不是直接的生物学文本，而是一种秩序地图。每个形状打开不同的可能性，每个激活区域都可能支撑系统或增加压力。'
      },
      {
        title: '稳定与崩塌',
        text:
          '目标不只是快速获胜，而是理解系统什么时候保持平衡，什么时候开始崩塌。协调的选择带来稳定，激烈或错误的选择会增加压力。'
      },
      {
        title: '玩家的角色',
        text:
          '玩家先行动，然后系统回应这个选择。每一回合结束后，游戏进入新的形状，好像基因组正在为下一次循环重新排列。'
      },
      {
        title: '画布与形状',
        text:
          '六边形画布不只是背景。它的颜色属于当前形状组，因此游戏空间不会在没有活动形状时出现。形状是钥匙，地面是它的影响场。'
      },
      {
        title: 'n’yar',
        text:
          'n’yar 是对手：它压迫种子，并自动回应玩家的选择。它不提供建议，而是争夺控制并推动系统走向变化或崩塌。'
      }
    ],
    footer: ''
  }
});

export function getIntroLanguage(key) {
  return CYCLUS_INTRO_LANGUAGES.find((language) => language.key === key) || CYCLUS_INTRO_LANGUAGES[0];
}

export function getIntroCopy(key) {
  return CYCLUS_INTRO_COPY[key] || CYCLUS_INTRO_COPY.ar;
}

export function getLandingIntroContract() {
  return {
    phaseId: CYCLUS_LANDING_INTRO_PHASE_ID,
    splashDurationMs: CYCLUS_LANDING_SPLASH_DURATION_MS,
    languages: CYCLUS_INTRO_LANGUAGES.map((language) => language.key),
    languageCodes: CYCLUS_INTRO_LANGUAGES.map((language) => language.code),
    hasArabic: Boolean(CYCLUS_INTRO_COPY.ar),
    hasEnglish: Boolean(CYCLUS_INTRO_COPY.en),
    hasFrench: Boolean(CYCLUS_INTRO_COPY.fr),
    hasChinese: Boolean(CYCLUS_INTRO_COPY.zh),
    sectionCountPerLanguage: Object.fromEntries(
      Object.entries(CYCLUS_INTRO_COPY).map(([key, copy]) => [key, copy.sections.length])
    ),
    explainsGenome: true,
    explainsStability: true,
    explainsCollapse: true,
    explainsCanvasShapeBinding: true,
    explainsNyar: true,
    skipEntersPlay: true,
    localOnly: true,
    noStorage: true,
    noNetwork: true
  };
}
