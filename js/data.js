// All the content for Hushwood Hollow: map, pieces, villagers, gifts.

export const SIZE = 10;

// x runs west→east, y runs north→south.
// . grass   S spring   O Great Owl Tree   Q Town Square   R rock   h hill
export const MAP = [
  '......S...',
  '...OO.....',
  '.R.OO.....',
  '..........',
  '....Q....R',
  '..........',
  '......hhh.',
  'R.....hhh.',
  '......hhh.',
  '..........',
];

// Door / facing directions: 0 north, 1 east, 2 south, 3 west.
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export const TAGS = {
  flower: { label: 'Flower', color: '#e58fb5' },
  shade: { label: 'Shade', color: '#5f9a5a' },
  food: { label: 'Food', color: '#e0943a' },
  water: { label: 'Water', color: '#4d9fd6' },
  flowing: { label: 'Flowing', color: '#2f7fc0' },
  light: { label: 'Light', color: '#e8c33a' },
  noisy: { label: 'Noisy', color: '#c75b4a' },
  power: { label: 'Power', color: '#8a6bc2' },
  tall: { label: 'Tall', color: '#6b7a8a' },
  high: { label: 'High', color: '#9a7b56' },
  path: { label: 'Path', color: '#b9a27a' },
};

// cat: homes | nature | water | village | keepsake
// tags: always-on tags. Dynamic ones (flowing, power) are explained in `note`.
// net: which auto-joining network the tile belongs to.
export const PIECES = {
  mushroom: { name: 'Mushroom Cottage', icon: '🍄', cat: 'homes', home: true, tags: [] },
  cabin: { name: 'Log Cabin', icon: '🛖', cat: 'homes', home: true, tags: [] },
  treehouse: { name: 'Treehouse', icon: '🌳', cat: 'homes', home: true, tags: ['high', 'tall', 'shade'] },
  burrow: { name: 'Burrow', icon: '🕳️', cat: 'homes', home: true, tags: ['shade'] },
  lilyhut: { name: 'Lily Hut', icon: '🪷', cat: 'homes', home: true, tags: [], note: 'Counts as 1 wet side for whoever lives here.' },

  pine: { name: 'Pine Tree', icon: '🌲', cat: 'nature', tags: ['shade', 'tall'] },
  oak: { name: 'Oak Tree', icon: '🌳', cat: 'nature', tags: ['shade'] },
  apple: { name: 'Apple Tree', icon: '🍎', cat: 'nature', tags: ['shade', 'food', 'flower'] },
  berry: { name: 'Berry Bush', icon: '🫐', cat: 'nature', tags: ['food'] },
  flowers: { name: 'Flower Bed', icon: '🌷', cat: 'nature', tags: ['flower'] },
  beehive: { name: 'Beehive', icon: '🐝', cat: 'nature', tags: ['food', 'noisy'] },
  glowshroom: { name: 'Glow-shrooms', icon: '✨', cat: 'nature', tags: ['light'] },

  stream: { name: 'Stream', icon: '〰️', cat: 'water', tags: ['water'], net: ['water'], noHill: true, note: 'Flowing only if joined to the Spring.' },
  pond: { name: 'Pond', icon: '💧', cat: 'water', tags: ['water'], noHill: true, note: 'Still water.' },
  lilypond: { name: 'Lily Pond', icon: '🌸', cat: 'water', tags: ['water', 'flower'], noHill: true, note: 'Still water.' },
  firefly: { name: 'Firefly Pool', icon: '🪲', cat: 'water', tags: ['water', 'light'], noHill: true, note: 'Still water.' },
  well: { name: 'Well', icon: '🪣', cat: 'water', tags: ['water'], note: 'Still water.' },
  waterwheel: { name: 'Waterwheel', icon: '⚙️', cat: 'water', tags: ['water', 'noisy'], net: ['water'], noHill: true, note: 'A stream piece. Makes Power only while its stream is joined to the Spring.' },
  bridge: { name: 'Bridge', icon: '🌉', cat: 'water', tags: ['water'], net: ['water', 'path'], noHill: true, note: 'Joins both streams and paths.' },

  windmill: { name: 'Windmill', icon: '🌬️', cat: 'village', tags: ['tall', 'noisy'], note: 'Makes Power only if nothing Tall is right next to it.' },
  lantern: { name: 'Lantern', icon: '🏮', cat: 'village', tags: ['light'] },
  path: { name: 'Path', icon: '🟫', cat: 'village', tags: ['path'], net: ['path'], note: 'Joins up with the Town Square.' },
};

// Keepsakes: gifts from happy villagers. Decoration only, no tags.
export const KEEPSAKES = {
  k_chime: { name: 'Acorn Wind Chime', icon: '🎐' },
  k_cart: { name: 'Bread Cart', icon: '🥖' },
  k_arch: { name: 'Rose Arch', icon: '🌹' },
  k_hammock: { name: 'Hammock', icon: '🧺' },
  k_stump: { name: 'Music Stump', icon: '🎵' },
  k_lamp: { name: 'Lily Lamp', icon: '🪷' },
  k_sacks: { name: 'Flour Sacks', icon: '🌾' },
  k_lanterns: { name: 'Paper Lanterns', icon: '🏮' },
  k_stool: { name: 'Stump Stool', icon: '🪵' },
  k_trinkets: { name: 'Trinket Pile', icon: '💎' },
};
for (const [id, k] of Object.entries(KEEPSAKES)) {
  PIECES[id] = { ...k, cat: 'keepsake', tags: [], note: 'A gift. Just for looks.' };
}

export const VILLAGERS = [
  {
    id: 'pip', name: 'Pip', animal: 'squirrel', emoji: '🐿️', color: '#c9783f',
    says: "Up high, where foxes can't reach me! And keep that fox away.",
    rule: 'Home is High (Treehouse, or any home on the Hill), and Rusty does not live within 2.',
    zone: 2,
    hint: 'I could eat apples all day...',
    secret: 'An Apple Tree next to my home.',
    keepsake: 'k_chime',
    story: 'The storm came at night. I hid in a log till dawn.',
    thanks: 'So safe up here!',
    delight: 'Apples AND a view? Best home ever!',
    gift: { apple: 1, mushroom: 1 },
  },
  {
    id: 'rusty', name: 'Rusty', animal: 'fox', emoji: '🦊', color: '#d9622b',
    says: 'I bake at sunrise. I need the morning sun on my door.',
    rule: 'Door faces east, with nothing Tall in the 3 tiles in front. From the Hill he can see over Tall things.',
    zone: 0,
    hint: 'Berry pie would be lovely.',
    secret: 'A Berry Bush within 2.',
    keepsake: 'k_cart',
    story: 'Old Hoot woke us all with a great hoot before the wind hit.',
    thanks: 'Ahh, warm sun!',
    delight: 'Berries for pies! You think of everything.',
    gift: { berry: 2, cabin: 1 },
  },
  {
    id: 'marigold', name: 'Marigold', animal: 'hedgehog', emoji: '🦔', color: '#b98a5e',
    says: 'Surround me with blooms!',
    rule: '3 or more Flower things next to her home.',
    zone: 1,
    hint: 'My flowers miss their buzzing friends.',
    secret: 'A Beehive within 2.',
    keepsake: 'k_arch',
    story: 'Hoot spread his wings over my seedlings to shield them.',
    thanks: 'Blooms everywhere!',
    delight: "The bees are back! Everything's buzzing!",
    gift: { flowers: 1, beehive: 1, mushroom: 1 },
  },
  {
    id: 'bramble', name: 'Bramble', animal: 'bear', emoji: '🐻', color: '#8a5a3b',
    says: 'Just a shady, quiet spot for my naps.',
    rule: 'Shade next to his home (or a shady home), and nothing Noisy within 2.',
    zone: 2,
    hint: 'I can smell honey from far away...',
    secret: 'A Beehive exactly 3 away. Close enough to smell, too far to hear.',
    keepsake: 'k_hammock',
    story: 'I slept through most of it. I did hear Hoot calling, though.',
    thanks: 'Zzz... perfect.',
    delight: 'Mmm, honey on the breeze... and still so quiet.',
    gift: { oak: 2, burrow: 1 },
  },
  {
    id: 'wren', name: 'Wren', animal: 'wren', emoji: '🐦', color: '#a0785a',
    says: 'I write my songs to the sound of running water.',
    rule: 'Flowing water within 2 (the Spring, or a stream joined to it).',
    zone: 2,
    hint: "I'd love to sing to Old Hoot's tree.",
    secret: 'Her door faces the Great Owl Tree.',
    keepsake: 'k_stump',
    story: 'I saw Hoot fly north, chasing the storm away from us.',
    thanks: 'La-la-lovely!',
    delight: "I can sing right to Old Hoot's tree!",
    gift: { stream: 6 },
  },
  {
    id: 'lily', name: 'Lily', animal: 'frog', emoji: '🐸', color: '#5aa35a',
    says: 'Wet feet, always!',
    rule: 'Water touching 2 or more straight sides of her home (corners don\'t count).',
    zone: 0,
    hint: 'Fireflies are my favourite night-lights.',
    secret: 'A Firefly Pool touching her home.',
    keepsake: 'k_lamp',
    story: 'The Spring nearly overflowed. Hoot was carrying something shiny.',
    thanks: 'Splish splash!',
    delight: 'Fireflies at my door! Ribbit!',
    gift: { lilypond: 1, firefly: 1, lilyhut: 1 },
  },
  {
    id: 'tobias', name: 'Tobias', animal: 'badger', emoji: '🦡', color: '#6d6d6d',
    says: 'My millstones need power, and I deliver flour to the Square.',
    rule: 'Power within 2 (a working Windmill or Waterwheel), and a path from his door to the Town Square.',
    zone: 2,
    hint: 'My best customer is the baker.',
    secret: 'Rusty lives next door.',
    keepsake: 'k_sacks',
    story: 'Hoot took the old mill bell with him. To warn other forests, I think.',
    thanks: 'Grinding away!',
    delight: 'Flour straight to the baker next door!',
    gift: { lantern: 2, pine: 2, mushroom: 1 },
  },
  {
    id: 'dot', name: 'Dot', animal: 'mouse', emoji: '🐭', color: '#a8a0a8',
    says: 'No dark corners near my home, please.',
    rule: '2 or more Light things next to her home.',
    zone: 1,
    hint: "I don't like walking on wet grass.",
    secret: 'A path from her door to the Town Square.',
    keepsake: 'k_lanterns',
    story: "I was so scared. Hoot said he'd come back when the hollow was home again.",
    thanks: 'Not scared at all!',
    delight: 'A dry path all the way home. Thank you!',
    gift: { glowshroom: 2, waterwheel: 1, treehouse: 1 },
  },
  {
    id: 'bristle', name: 'Bristle', animal: 'boar', emoji: '🐗', color: '#6b4a35',
    says: 'Leave me be! No neighbours near me. But I still want my post.',
    rule: 'No other home within 2, and a path from his door to the Town Square.',
    zone: 2,
    hint: "I don't mind the little mouse, I suppose.",
    secret: "Dot's home is the closest home to his.",
    keepsake: 'k_stool',
    story: "Hmph. The owl told me to look after you lot. So I'm... looking.",
    thanks: 'Hmph. Fine. Good.',
    delight: 'The little mouse is my nearest neighbour. ...Good.',
    gift: { path: 8, bridge: 1 },
  },
  {
    id: 'sable', name: 'Sable', animal: 'raccoon', emoji: '🦝', color: '#7d7f8a',
    says: 'Snacks close by, a light to forage by, and keep me dry!',
    rule: '2 or more Food things next to her home, a Light within 2, and no Water next to her home.',
    zone: 2,
    hint: 'I dream of raiding a beehive one day...',
    secret: 'A Beehive next to her home.',
    keepsake: 'k_trinkets',
    story: 'The shiny thing? His lantern. He follows lights home.',
    thanks: 'Snack time!',
    delight: 'A whole beehive, right there! Hehehe.',
    gift: { windmill: 1, cabin: 1 },
  },
];

export const VILLAGER = Object.fromEntries(VILLAGERS.map((v) => [v.id, v]));

// Pieces you have at the very start. Everything else comes as gifts.
export const START = { mushroom: 1, cabin: 1, treehouse: 1, flowers: 2, lantern: 1, path: 3 };

export const INTRO = [
  'Old Hoot the owl watched over Hushwood Hollow from the great tree.',
  'Then a storm blew the village apart, and Hoot flew away.',
  "The villagers are back, but there's hardly anything left to build with.",
  'Make a villager happy and they\'ll give you pieces they saved from the storm.',
];
