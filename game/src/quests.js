// The delivery chain: six parcels carried across the whole vale, so finishing
// the story means crossing it on foot, by buggy and cart, over Stonebridge,
// and out to the lighthouse and back.

export const QUEST_NPCS = {
  mira: { name: 'Mira', role: 'Post keeper', x: 1292, y: 1018, tunic: '#c0392b', hat: '#f2d06b' },
  tomas: { name: 'Tomas', role: 'Miller', x: 676, y: 668, tunic: '#8c5a2b', hat: '#e8dcc0' },
  sana: { name: 'Sana', role: 'Farmer', x: 946, y: 1812, tunic: '#3d7a44', hat: '#f6d365' },
  fen: { name: 'Old Fen', role: 'Watchman', x: 2626, y: 712, tunic: '#2456a6', hat: '#5b6b7a' },
  lina: { name: 'Lina', role: 'Lamp keeper', x: 3164, y: 540, tunic: '#7a4a8c', hat: '#2f6f6a' },
  bram: { name: 'Bram', role: 'Moth keeper', x: 2546, y: 1846, tunic: '#2f6f6a', hat: '#d9c9a8' },
};

export const QUESTS = [
  {
    title: 'A Letter for the Miller',
    item: 'Sealed letter',
    from: 'mira', to: 'tomas', fromPlace: 'Bramble Market', toPlace: 'Embermill',
    reward: 40,
    pickupLine: 'Wren! Perfect timing. This letter must reach Tomas at Embermill before the mill wheel stops for lunch. The north-west road is kindest — or take my buggy by the inn.',
    deliverLine: 'Mira\'s seal, still warm from the road. You crossed the vale faster than my own pigeons, Wren. Take this flour for Sana at Sunpetal Farm while you are at it.',
  },
  {
    title: 'Flour for Sunpetals',
    item: 'Sack of ember flour',
    from: 'tomas', to: 'sana', fromPlace: 'Embermill', toPlace: 'Sunpetal Farm',
    reward: 55,
    pickupLine: 'Mind the sack, it puffs if you bounce it. Sana bakes for the whole south vale — follow the road back through the market, then south past the wheat.',
    deliverLine: 'Ember flour! Tonight the farmhouse smells of honey bread. One favour more: a jar of sunpetal honey for Old Fen, up in his watchtower east of the river.',
  },
  {
    title: 'Honey over Stonebridge',
    item: 'Jar of sunpetal honey',
    from: 'sana', to: 'fen', fromPlace: 'Sunpetal Farm', toPlace: 'Old Watchtower',
    reward: 85,
    pickupLine: 'Fen has watched the vale for fifty years and sweetens his tea like a child. Cross Stonebridge — the Glasswater is too deep to wade, and the bridge lamps are lit by day now.',
    deliverLine: 'Honey from Sana, and not a drop spilled over the bridge. From up here I saw you coming for miles. Carry this lens cloth to Lina at the lighthouse, east past the lake road.',
  },
  {
    title: 'Cloth for the Lighthouse',
    item: 'Watchtower lens cloth',
    from: 'fen', to: 'lina', fromPlace: 'Old Watchtower', toPlace: 'Tideglass Lighthouse',
    reward: 95,
    pickupLine: 'Lina polishes the great lamp with cloth woven here. The lake road runs east; there is a boat at the boathouse if your legs are tired of roads.',
    deliverLine: 'Fen\'s cloth — the lamp will shine like bottled daylight tonight. In return, take this bottle of tideglass light to Bram in Mothwood Grove. The moths miss it.',
  },
  {
    title: 'Light for the Mothwood',
    item: 'Bottle of tideglass light',
    from: 'lina', to: 'bram', fromPlace: 'Tideglass Lighthouse', toPlace: 'Mothwood Grove',
    reward: 115,
    pickupLine: 'It glows brighter near shards of tideglass, so keep an eye out on the way south. Bram waits among the pale trees where the moths drift.',
    deliverLine: 'Ah, the grove breathes again — look at them gather. Last errand, courier: my star-map of the vale, back to Mira at Bramble Market. She started this; let her finish it.',
  },
  {
    title: 'The Star-Map Comes Home',
    item: 'Mothwood star-map',
    from: 'bram', to: 'mira', fromPlace: 'Mothwood Grove', toPlace: 'Bramble Market',
    reward: 160,
    pickupLine: 'Every road you have walked is drawn here, Wren — mill, farm, bridge, tower, lighthouse, grove. Take it home to Mira, and the vale is yours.',
    deliverLine: 'The whole vale in one map, carried by one courier. Mill to lighthouse and home again — you are Tideglass Vale\'s own road now, Wren. The market bell rings for you!',
  },
];

export const WANDERERS = [
  { name: 'Pip', x: 1010, y: 1080, home: [1080, 1060], r: 190, tunic: '#d98a2b', hat: '#7a4a2b' },
  { name: 'Ada', x: 1120, y: 1130, home: [1080, 1060], r: 170, tunic: '#2456a6', hat: '#f2d06b' },
  { name: 'Rook', x: 660, y: 560, home: [620, 600], r: 160, tunic: '#5b6b7a', hat: '#333f4a' },
  { name: 'June', x: 840, y: 1900, home: [880, 1860], r: 200, tunic: '#ef7aa0', hat: '#f6d365' },
  { name: 'Silas', x: 1900, y: 1120, home: [1850, 1150], r: 150, tunic: '#6b4a9e', hat: '#e8dcc0' },
  { name: 'Noor', x: 2500, y: 720, home: [2560, 640], r: 170, tunic: '#c96f3b', hat: '#2f6f6a' },
  { name: 'Ezra', x: 2400, y: 1720, home: [2480, 1780], r: 210, tunic: '#3d7a44', hat: '#d9c9a8' },
  { name: 'Willa', x: 3120, y: 640, home: [3220, 460], r: 190, tunic: '#2f6f6a', hat: '#c0392b' },
  { name: 'Hob', x: 1320, y: 1000, home: [1280, 980], r: 150, tunic: '#8c5a2b', hat: '#5b7f3a' },
  { name: 'Tess', x: 980, y: 1240, home: [1080, 1180], r: 180, tunic: '#b5502f', hat: '#f2e3c2' },
];

export const ANIMALS = [
  { kind: 'sheep', x: 760, y: 1980, home: [820, 1980], r: 130 },
  { kind: 'sheep', x: 900, y: 2030, home: [860, 2000], r: 130 },
  { kind: 'sheep', x: 690, y: 1900, home: [740, 1940], r: 120 },
  { kind: 'goat', x: 560, y: 700, home: [600, 700], r: 110 },
  { kind: 'duck', x: 1960, y: 900, home: [1930, 900], r: 90 },
  { kind: 'duck', x: 1750, y: 1400, home: [1780, 1400], r: 90 },
  { kind: 'chicken', x: 1020, y: 1180, home: [1040, 1160], r: 90 },
  { kind: 'chicken', x: 1160, y: 920, home: [1140, 960], r: 90 },
  { kind: 'cat', x: 940, y: 980, home: [960, 1000], r: 120 },
];

export function currentObjective(state) {
  if (state.questIdx >= QUESTS.length) return null;
  const quest = QUESTS[state.questIdx];
  const npcKey = state.phase === 'pickup' ? quest.from : quest.to;
  const npc = QUEST_NPCS[npcKey];
  return {
    quest, npcKey, npc,
    place: state.phase === 'pickup' ? quest.fromPlace : quest.toPlace,
    verb: state.phase === 'pickup' ? `Talk to ${npc.name}` : `Deliver the ${quest.item.toLowerCase()} to ${npc.name}`,
  };
}
