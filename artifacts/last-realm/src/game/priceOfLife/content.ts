import type { DialogueChoice, DialogueChoiceId, FamilyMember, FamilyMemberId, FoodId, NarrativeLine, SkillId, StoryStage, ZerafAgeProfile, ZerafAgeStageId } from "./types";

export const SHOP_ITEMS: Record<FoodId, { name: string; price: number; hunger: number; energy: number; fatigue: number; description: string }> = {
  apple: { name: "Яблоко", price: 10, hunger: 28, energy: 3, fatigue: 0, description: "Небольшой перекус: утоляет голод." },
  sandwich: { name: "Бутерброд", price: 18, hunger: 42, energy: 10, fatigue: 2, description: "Сытный перекус: возвращает немного сил." },
};

export const SKILLS: Record<SkillId, { name: string; description: string; experienceRequired: number }> = {
  "steady-breath": { name: "Спокойное дыхание", description: "В бою немного снижает рост усталости.", experienceRequired: 6 },
};

export const NIGHT_INTRUDERS = [
  { number: 1, heightCm: 180, weightKg: 80, background: "бывший боец" },
  { number: 2, heightCm: 175, weightKg: 75, background: "бывший боец" },
  { number: 3, heightCm: 190, weightKg: 100, background: "бывший боец" },
  { number: 4, heightCm: 185, weightKg: 90, background: "бывший боец" },
  { number: 5, heightCm: 188, weightKg: 85, background: "бывший боец" },
] as const;

export const ZERAF_AGE_STAGES: Record<ZerafAgeStageId, ZerafAgeProfile> = {
  "age-9": {
    ageYears: 9,
    heightCm: 140,
    weightKg: 30,
    silhouette: "thin-child",
    spriteId: "zeraf-child-9",
    baselineStats: { strength: 1, endurance: 1, speed: 1, technique: 0 },
  },
};

export const FAMILY: Record<FamilyMemberId, FamilyMember> = {
  zeraf: {
    id: "zeraf",
    name: "Зераф",
    age: ZERAF_AGE_STAGES["age-9"].ageYears,
    heightCm: ZERAF_AGE_STAGES["age-9"].heightCm,
    weightKg: ZERAF_AGE_STAGES["age-9"].weightKg,
    description: "Слабый худощавый мальчик. Любит видеоигры и только мечтает стать сильнее.",
  },
  kim: {
    id: "kim",
    name: "Ким",
    heightCm: 185,
    weightKg: 85,
    description: "Светлокожий офисный работник: 1,85 м, 85 кг, обычная стрижка, очки, спортивное телосложение и хромота. На работе носит смокинг; на шее и теле — многочисленные старые ножевые и огнестрельные шрамы. В домашней сцене драки — без рубашки, в шортах.",
  },
  michelle: {
    id: "michelle",
    name: "Мишель",
    age: 38,
    heightCm: 165,
    description: "Привлекательная женщина около 38 лет: блондинка с каре, в мягкой домашней одежде.",
  },
  ronda: {
    id: "ronda",
    name: "Ронда",
    age: 14,
    heightCm: 150,
    description: "Худощавая четырнадцатилетняя отличница-ботаник, 1,50 м: носит очки и две косички.",
  },
};

export const STORY: Record<StoryStage, NarrativeLine[]> = {
  family: [
    { speaker: "Рассказчик", text: "Зерафу девять. Он худощавый, любит игры и всё чаще думает о том, как стать сильнее.", portrait: "narrator" },
    { speaker: "Ким", text: "Рабочий день Кима закончен. Он кладёт бумаги рядом, а воротник рубашки прикрывает старый шрам на шее.", portrait: "kim" },
    { speaker: "Мишель", text: "Дом наполняется привычными голосами. Мишель поправляет светлое каре и зовёт всех к столу.", portrait: "michelle" },
    { speaker: "Ронда", text: "Ронда заканчивает школьное задание. Косы спадают на плечи, очки съезжают по носу.", portrait: "ronda" },
  ],
  "school-arrival": [
    { speaker: "Рассказчик", text: "В школе Зераф снова сталкивается с насмешками и вызовом одноклассника.", portrait: "narrator" },
    { speaker: "Одноклассник", text: "Ты всё ещё думаешь, что сможешь стать сильнее?", portrait: "bully" },
  ],
  "school-fight": [
    { speaker: "Рассказчик", text: "Начинается короткая стычка. Зераф пытается закрыться, но ему не хватает сил и опыта.", portrait: "narrator" },
    { speaker: "Рассказчик", text: "Стычка заканчивается поражением. Зераф не побеждает задиру; он только понимает, как мало пока умеет.", portrait: "narrator" },
  ],
  dinner: [
    { speaker: "Рассказчик", text: "Вечером семья ужинает вместе. Разговор заходит о переводе Зерафа в другую школу.", portrait: "narrator" },
    { speaker: "Ким", text: "Если Зераф хочет стать сильнее, можно попробовать бокс. Не ради драки, а чтобы научиться держаться.", portrait: "kim" },
    { speaker: "Мишель", text: "Ему девять. Я не хочу торопить его или подвергать опасности.", portrait: "michelle" },
    { speaker: "Ронда", text: "Ронда слушает родителей, не перебивая.", portrait: "ronda" },
  ],
  pushup: [
    { speaker: "Рассказчик", text: "Зераф пробует отжаться. Тело слушается с трудом: один повтор даётся ему с усилием.", portrait: "narrator" },
    { speaker: "Рассказчик", text: "На следующем движении руки подкашиваются. Зераф неуклюже падает на ковёр и переводит дыхание.", portrait: "narrator" },
  ],
  "parent-conversation": [
    { speaker: "Рассказчик", text: "Позже родители тихо разговаривают, пока Зераф отдыхает в своей комнате.", portrait: "narrator" },
    { speaker: "Ким", text: "Он так хочет стать сильнее. Я не хочу, чтобы он оставался один на один с этим страхом.", portrait: "kim" },
    { speaker: "Мишель", text: "Он ещё ребёнок. Давай будем рядом и не станем торопить его.", portrait: "michelle" },
  ],
  "ronda-tv": [
    { speaker: "Рассказчик", text: "Когда дом затихает, Ронда тайком выходит из комнаты посмотреть телевизор.", portrait: "narrator" },
    { speaker: "Ронда", text: "Только одну передачу. Никого не разбужу.", portrait: "ronda" },
  ],
  "night-entry": [
    { speaker: "Рассказчик", text: "В темноте открывается входная дверь. В дом входят пятеро вооружённых людей в масках и тёмной спортивной одежде.", portrait: "narrator" },
  ],
  "ronda-crisis": [
    { speaker: "Рассказчик", text: "Всё происходит слишком быстро. Зераф слышит крик Ронды, затем — тишину.", portrait: "narrator" },
    { speaker: "Рассказчик", text: "Он зовёт сестру, но ответа нет. Подробности случившегося остаются вне его понимания.", portrait: "narrator" },
  ],
  "kim-fight": [
    { speaker: "Рассказчик", text: "Шум будит Кима. В шортах и без рубашки он бросается к семье.", portrait: "narrator" },
    { speaker: "Рассказчик", text: "Ким отчаянно вступает в схватку с грабителями. Зераф напуган и слишком слаб, чтобы вмешаться.", portrait: "narrator" },
  ],
  "kim-wounded": [
    { speaker: "Рассказчик", text: "Ким получает ранение. Он пытается удержаться на ногах и продолжить защищать семью.", portrait: "narrator" },
  ],
  "family-crisis": [
    { speaker: "Рассказчик", text: "В суматохе Зераф видит Мишель на полу. Он не понимает, что произошло и в каком она состоянии.", portrait: "narrator" },
  ],
  "michelle-death": [
    { speaker: "Рассказчик", text: "В суматохе Зераф видит Мишель на полу. Он не понимает, что произошло и в каком она состоянии.", portrait: "narrator" },
  ],
  sirens: [
    { speaker: "Рассказчик", text: "Снаружи приближаются сирены. Грабители бросают схватку и бегут из дома.", portrait: "narrator" },
    { speaker: "Рассказчик", text: "Кто вызвал помощь, Зераф не знает.", portrait: "narrator" },
  ],
  "zeraf-collapse": [
    { speaker: "Рассказчик", text: "Зераф потрясён. Звуки теряют чёткость, силы оставляют его, и он теряет сознание.", portrait: "narrator" },
  ],
  "hospital-wake": [
    { speaker: "Рассказчик", text: "Зераф открывает глаза в больнице. Белый свет. Негромкие звуки за дверью. Он пытается понять, где его семья.", portrait: "narrator" },
    { speaker: "Зераф", text: "Мама?.. Папа?.. Ронда?..", portrait: "zeraf" },
  ],
  "hospital-doctor": [
    { speaker: "Врач", text: "Тебя нашли после происшествия. Ты пережил сильный шок. Сейчас тебе нужно отдыхать.", portrait: "doctor" },
    { speaker: "Рассказчик", text: "Зераф старается удержать взгляд на враче, но веки тяжелеют.", portrait: "narrator" },
  ],
  "hospital-denial": [
    { speaker: "Зераф", text: "Это был только кошмар?..", portrait: "zeraf" },
  ],
  "hospital-recollapse": [
    { speaker: "Рассказчик", text: "Слова врача затихают. Зераф снова теряет сознание.", portrait: "narrator" },
  ],
  "hospital-next-day": [
    { speaker: "Рассказчик", text: "На следующий день Зераф снова просыпается в больничной палате.", portrait: "narrator" },
    { speaker: "Зераф", text: "Это правда случилось?..", portrait: "zeraf" },
  ],
  "chapter-one-end": [
    { speaker: "Рассказчик", text: "Ответа пока нет. Первая глава заканчивается на пробуждении Зерафа в больнице на следующий день.", portrait: "narrator" },
  ],
  "prologue-end": [
    { speaker: "Рассказчик", text: "На этом игровой пролог останавливается. Последствия вторжения и дальнейшая судьба семьи здесь не раскрываются.", portrait: "narrator" },
  ],
};

export const DIALOGUE_CHOICES: Partial<Record<StoryStage, DialogueChoice[]>> = {
  "school-arrival": [
    { id: "school-speak", label: "Сказать, что ты всё равно станешь сильнее" },
    { id: "school-silent", label: "Промолчать и попытаться пройти мимо" },
  ],
  dinner: [
    { id: "dinner-ask-boxing", label: "Спросить Кима, как начинают заниматься боксом" },
    { id: "dinner-listen", label: "Пока послушать родителей молча" },
  ],
};

export const DIALOGUE_CHOICE_RESPONSES: Record<DialogueChoiceId, NarrativeLine[]> = {
  "school-speak": [
    { speaker: "Зераф", text: "Я всё равно хочу стать сильнее.", portrait: "zeraf" },
    { speaker: "Рассказчик", text: "Зераф говорит тихо. Насмешки не прекращаются.", portrait: "narrator" },
  ],
  "school-silent": [
    { speaker: "Рассказчик", text: "Зераф не отвечает и старается пройти мимо.", portrait: "narrator" },
  ],
  "dinner-ask-boxing": [
    { speaker: "Зераф", text: "А как начинают заниматься боксом?", portrait: "zeraf" },
    { speaker: "Ким", text: "Постепенно. Сначала учатся самым основам.", portrait: "kim" },
  ],
  "dinner-listen": [
    { speaker: "Рассказчик", text: "Зераф молча слушает Кима и Мишель. Разговор продолжается.", portrait: "narrator" },
  ],
};

export const SCHOOL_MOVES = [
  { id: "guard", title: "Закрыться", description: "Сберечь силы и переждать натиск." },
  { id: "jab", title: "Попробовать ударить", description: "Неуверенное движение; одноклассник легко его читает." },
  { id: "step-back", title: "Отступить", description: "Попытаться увеличить дистанцию." },
] as const;

export const ROUTINE_COPY = {
  eat: "Перекусить",
  rest: "Отдохнуть",
  play: "Поиграть",
  school: "Пойти в школу",
  train: "Попробовать отжаться",
} as const;
