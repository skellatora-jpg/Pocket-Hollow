import type { MissionDef } from '../types/game'

export const MISSIONS: MissionDef[] = [
  {
    id: 1, name: 'Ashes of Dawn', faction: 'vanguard', biome: 'sakura',
    briefing: 'Establish an outpost in the Sakura Highlands, gather 500 Aetherium, and defend the pass against Syndicate raiders.',
    dialogue: [
      { speaker: 'High Arbiter Kael', color: '#9ec7ff', text: 'The Meridian is shattered, Valen. If the Syndicate takes the Highlands, the dawn dies with it.' },
      { speaker: 'Commander Valen', color: '#ffd75e', text: 'Then we build, we hold, and we do not yield a single stone. Squire Drones — to the crystals!' },
      { speaker: 'Captain Vex', color: '#b8e986', text: 'Ha! Look at the little paladins digging in. Boys — strip that pass bare!' },
    ],
    objectives: [
      { id: 'gather', text: 'Gather 500 Aetherium', target: 500 },
      { id: 'kill', text: 'Defeat 12 raiders', target: 12 },
    ],
  },
  {
    id: 2, name: 'Whispers in the Mist', faction: 'shrine', biome: 'sakura',
    briefing: 'Use forest stealth to ambush supply convoys and rescue the captured shrine maidens.',
    dialogue: [
      { speaker: 'Kitsune Miko Kaede', color: '#ff9ec7', text: 'The forest remembers every footstep, Vex. Your convoys walk into my mist.' },
      { speaker: 'Captain Vex', color: '#b8e986', text: 'Mist, foxes, magic — I\'ve heard it all. Keep your hands off my scrap!' },
    ],
    objectives: [
      { id: 'kill', text: 'Ambush and defeat 15 convoy guards', target: 15 },
      { id: 'sanctum', text: 'Capture 2 Relic Sanctums', target: 2 },
    ],
  },
  {
    id: 3, name: 'Rust & Ruin', faction: 'syndicate', biome: 'wastes',
    briefing: 'Strip-mine the Crimson Wastes while surviving two massive Aether Storms and capturing 3 Relic Sanctums.',
    dialogue: [
      { speaker: 'Captain Vex', color: '#b8e986', text: 'Storms, crystals, relics — the Wastes pay out if you\'re fast enough to take it.' },
      { speaker: 'High Arbiter Kael', color: '#9ec7ff', text: 'Greed will bury you in that dust, Vex. The storms do not negotiate.' },
    ],
    objectives: [
      { id: 'storm', text: 'Survive 2 Aether Storms', target: 2 },
      { id: 'sanctum', text: 'Capture 3 Relic Sanctums', target: 3 },
      { id: 'gather', text: 'Gather 800 Aetherium', target: 800 },
    ],
  },
  {
    id: 4, name: 'Convergence at Kyoto-9', faction: 'vanguard', biome: 'ruins',
    briefing: 'Defend a joint citadel for 15 minutes against a two-front siege while escorting a Relic convoy.',
    dialogue: [
      { speaker: 'Commander Valen', color: '#ffd75e', text: 'Kaede, your shrine and my Vanguard hold this citadel together — or not at all.' },
      { speaker: 'Kitsune Miko Kaede', color: '#ff9ec7', text: 'Two fronts, one dawn. The spirits are with us, Valen. Hold.' },
    ],
    objectives: [
      { id: 'survive', text: 'Defend the citadel for 15 minutes', target: 900 },
      { id: 'kill', text: 'Defeat 30 attackers', target: 30 },
    ],
    duration: 900,
  },
  {
    id: 5, name: 'The Shattered Meridian', faction: 'shrine', biome: 'caldera',
    briefing: 'Full three-way war: destroy the Corrupted Meridian Core before the countdown expires.',
    dialogue: [
      { speaker: 'High Arbiter Kael', color: '#9ec7ff', text: 'The Core drinks the Meridian itself. End it — whatever it costs.' },
      { speaker: 'Commander Valen', color: '#ffd75e', text: 'All three banners, one final push. For the Meridian!' },
      { speaker: 'Kitsune Miko Kaede', color: '#ff9ec7', text: 'Foxfire, steel and scrap — together. Let\'s finish this.' },
    ],
    objectives: [
      { id: 'kill', text: 'Destroy the Corrupted Core’s guardians (40 kills)', target: 40 },
      { id: 'sanctum', text: 'Capture 3 Relic Sanctums', target: 3 },
    ],
  },
]
