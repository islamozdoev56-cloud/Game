export const WORLD = {
  id: "ashwood",
  name: "Пепельная чаща",
  subtitle: "Там, где корни помнят имена",
  bounds: { width: 2600, height: 1900 },
  spawn: { x: 420, y: 980 },
  boss: { x: 2130, y: 520, name: "Корневой Страж" }
};

export const ITEMS = {
  ashblade: { id:"ashblade", name:"Клинок дозорного", type:"weapon", rarity:"uncommon", attack:5, description:"Старый меч, чьё лезвие хранит тепло костра." },
  mosscoat: { id:"mosscoat", name:"Плащ мшистого следопыта", type:"armor", defense:3, description:"Лёгкая ткань, пропитанная запахом дождя." },
  sunshard: { id:"sunshard", name:"Осколок тихого солнца", type:"relic", magic:4, description:"Реликвия, усиливающая свет внутри владельца." },
  redherb: { id:"redherb", name:"Алый лист", type:"consumable", heal:35, description:"Восстанавливает 35 здоровья." },
  rootkey: { id:"rootkey", name:"Корневой ключ", type:"quest", description:"Ключ, сплетённый из живого дерева." },
tideheart: { id:"tideheart", name:"Сердце глубины", type:"relic", rarity:"epic", magic:8, description:"Реликвия затонувших королей. Усиливает магический урон." },
};

export const ENEMIES = {
  lurker: { name:"Пепельный охотник", hp:42, damage:8, speed:66, xp:18, gold:[4,9], color:0x9b8064, range:42, style:"melee" },
  archer: { name:"Туманный стрелок", hp:30, damage:7, speed:48, xp:22, gold:[5,11], color:0x78918b, range:220, style:"ranged" },
  wisp: { name:"Блуждающий огонёк", hp:24, damage:10, speed:82, xp:24, gold:[6,12], color:0x80d6bd, range:110, style:"caster" },
  elite: { name:"Сломанный страж", hp:105, damage:14, speed:52, xp:65, gold:[18,28], color:0xb68b53, range:52, style:"elite" }
};

export const QUESTS = [
  { id:"first-light", title:"Первый огонь", text:"Поговорите с Мирой у старого костра.", target:"mira", reward:{ xp:35, gold:20 } },
  { id:"quiet-roots", title:"Тишина под корнями", text:"Очистите чащу от трёх пепельных охотников.", target:"hunters", count:3, reward:{ xp:65, emeralds:1 } },
  { id:"old-song", title:"Песня камня", text:"Найдите рунический обелиск к востоку от ручья.", target:"obelisk", reward:{ xp:55, item:"sunshard" } }
];
