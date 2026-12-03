import { cost, type FactionDef } from '../types/game'

export const FACTIONS: FactionDef[] = [
  {
    id: 'vanguard', name: 'Solar Vanguard', subtitle: 'Mecha-Knight Empire', color: 0xd8a928, colorCss: '#d8a928', accent: '#ffd75e',
    playstyle: 'High armour, defensive fortifications, aura synergies, slow but unstoppable siege.',
    hero: {
      id: 'valen', name: 'Commander Valen', title: 'The Dawn Paladin', color: '#ffd75e',
      abilities: [
        { id: 'aegis', name: 'Aegis Dome', key: 'Q', cooldown: 45, manaCost: 40, desc: 'Blocks ranged projectiles in a radius for 8s.', radius: 6 },
        { id: 'cleave', name: 'Solar Cleave', key: 'W', cooldown: 12, manaCost: 25, desc: 'Cone fire slash dealing 60 damage.', radius: 4 },
        { id: 'lance', name: 'Orbital Lance', key: 'E', cooldown: 90, manaCost: 70, desc: 'Massive delayed sky-beam dealing 220 damage.', radius: 3 },
      ],
      voice: ['For the dawn!', 'Hold the line!', 'By solar light, attack!', 'The Meridian will stand.'],
    },
    units: [
      { id: 'drone', name: 'Squire Drone', kind: 'worker', cost: cost(0, 50), buildTime: 12, hp: 60, damage: 5, range: 1, speed: 3.2, sight: 6, supply: 1, desc: 'Worker. Harvests Aetherium and Timber, builds structures.', tier: 1, hotkey: 'Q' },
      { id: 'blade', name: 'Vow-Blade Infantry', kind: 'infantry', cost: cost(40, 60), buildTime: 14, hp: 140, damage: 14, range: 1.2, speed: 2.6, sight: 7, supply: 1, desc: 'Anti-infantry sword line with heavy plate.', tier: 1, hotkey: 'W' },
      { id: 'crossbow', name: 'Arc-Crossbowman', kind: 'ranged', cost: cost(50, 70), buildTime: 16, hp: 90, damage: 12, range: 7, speed: 2.4, sight: 8, supply: 1, desc: 'Ranged crossbow volleys, strong vs light units.', tier: 1, hotkey: 'E' },
      { id: 'lancer', name: 'Lancer Cav-Mech', kind: 'cavalry', cost: cost(110, 90), buildTime: 20, hp: 220, damage: 26, range: 1.5, speed: 4.2, sight: 8, supply: 2, desc: 'Anti-armour charge mech. Devastating on the charge.', tier: 2, hotkey: 'R' },
      { id: 'bastion', name: 'Bastion Shield-Walker', kind: 'infantry', cost: cost(90, 120), buildTime: 22, hp: 380, damage: 10, range: 1.2, speed: 2.0, sight: 6, supply: 2, desc: 'Taunting frontline wall. Absorbs damage for allies.', tier: 2, hotkey: 'T' },
      { id: 'bombard', name: 'Sunfire Bombard', kind: 'siege', cost: cost(200, 180), buildTime: 30, hp: 180, damage: 70, range: 11, speed: 1.6, sight: 9, supply: 3, desc: 'Long-range siege artillery. Shatters buildings.', tier: 3, hotkey: 'Y' },
    ],
    buildings: [
      { id: 'hq', name: 'Command Citadel', kind: 'hq', cost: cost(0, 0), buildTime: 0, hp: 1800, footprint: 3, desc: 'Command centre. Trains workers, deposits resources.', tier: 1, hotkey: 'Q', trains: ['drone'] },
      { id: 'relay', name: 'Solar Relay', kind: 'supply', cost: cost(0, 100), buildTime: 14, hp: 400, footprint: 2, desc: '+8 Command Supply.', tier: 1, hotkey: 'W', supplyProvided: 8 },
      { id: 'barracks', name: 'Barracks', kind: 'barracks', cost: cost(60, 150), buildTime: 22, hp: 800, footprint: 3, desc: 'Trains infantry and crossbowmen.', tier: 1, hotkey: 'E', trains: ['blade', 'crossbow'] },
      { id: 'foundry', name: 'Mecha Foundry', kind: 'factory', cost: cost(150, 200), buildTime: 30, hp: 900, footprint: 3, desc: 'Trains Lancers, Bastions and Bombards.', tier: 2, hotkey: 'R', trains: ['lancer', 'bastion', 'bombard'] },
      { id: 'turret', name: 'Aegis Turret', kind: 'turret', cost: cost(80, 80), buildTime: 18, hp: 600, footprint: 2, desc: 'Automatic defence turret, range 8.', tier: 1, hotkey: 'T' },
      { id: 'sanctum', name: 'Sanctum of Light', kind: 'upgrade', cost: cost(120, 120), buildTime: 26, hp: 700, footprint: 2, desc: 'Researches faction upgrades and tier advances.', tier: 1, hotkey: 'Y' },
    ],
    researches: [
      { id: 'plate', name: 'Blessed Plate', cost: cost(100, 100), desc: '+2 armour for all infantry.', tier: 1, effect: 'armor+2' },
      { id: 'sunforge', name: 'Sunforge Blades', cost: cost(120, 80), desc: '+4 damage for melee units.', tier: 1, effect: 'dmg+4' },
      { id: 'aegis2', name: 'Aegis Plating', cost: cost(150, 150), desc: '+80 HP for all units.', tier: 2, effect: 'hp+80' },
      { id: 'lance2', name: 'Lance Charges', cost: cost(180, 120), desc: 'Lancers deal +50% charge damage.', tier: 2, effect: 'charge' },
      { id: 'solar', name: 'Solar Overcharge', cost: cost(220, 180), desc: 'Turrets fire 40% faster.', tier: 3, effect: 'turret' },
      { id: 'ascend', name: 'Ascendant Dawn', cost: cost(300, 250), desc: '+15% damage and speed for the whole army.', tier: 3, effect: 'aura' },
    ],
  },
  {
    id: 'shrine', name: 'Whispering Shrine', subtitle: 'Onmyoji & Kitsune Clan', color: 0xc65a8a, colorCss: '#c65a8a', accent: '#ff9ec7',
    playstyle: 'Hit-and-run mobility, forest stealth, spirit illusions, teleporting structures.',
    hero: {
      id: 'kaede', name: 'Kitsune Miko Kaede', title: 'The Nine-Tailed Miko', color: '#ff9ec7',
      abilities: [
        { id: 'foxfire', name: 'Foxfire Barrage', key: 'Q', cooldown: 10, manaCost: 25, desc: 'Homing spirit orbs dealing 45 damage each.', radius: 7 },
        { id: 'mirage', name: 'Mirage Decoys', key: 'W', cooldown: 40, manaCost: 50, desc: 'Spawns 2 controllable clones for 20s.', radius: 0 },
        { id: 'step', name: 'Spirit Step', key: 'E', cooldown: 18, manaCost: 35, desc: 'Blink teleport + AoE stun on arrival.', radius: 3 },
      ],
      voice: ['The spirits guide me.', 'Swift as foxfire!', 'You cannot catch the wind.', 'For the shrine!'],
    },
    units: [
      { id: 'acolyte', name: 'Shrine Acolyte', kind: 'worker', cost: cost(0, 50), buildTime: 12, hp: 55, damage: 5, range: 1, speed: 3.4, sight: 6, supply: 1, desc: 'Worker. Harvests and builds, slightly faster.', tier: 1, hotkey: 'Q' },
      { id: 'tengu', name: 'Tengu Bladedancer', kind: 'infantry', cost: cost(50, 55), buildTime: 13, hp: 110, damage: 16, range: 1.2, speed: 3.6, sight: 7, supply: 1, desc: 'Fast melee, stealth in forest tiles.', tier: 1, hotkey: 'W' },
      { id: 'talisman', name: 'Onmyoji Talismancer', kind: 'ranged', cost: cost(70, 60), buildTime: 17, hp: 85, damage: 14, range: 7, speed: 2.5, sight: 8, supply: 1, desc: 'Ranged magic + slows enemies hit.', tier: 1, hotkey: 'E' },
      { id: 'oni', name: 'Oni Juggernaut', kind: 'infantry', cost: cost(130, 110), buildTime: 22, hp: 340, damage: 30, range: 1.4, speed: 2.7, sight: 6, supply: 2, desc: 'Heavy melee berserker, cleaves nearby foes.', tier: 2, hotkey: 'R' },
      { id: 'weaver', name: 'Kitsune Weaver', kind: 'support', cost: cost(90, 70), buildTime: 18, hp: 95, damage: 8, range: 6, speed: 3.0, sight: 8, supply: 1, desc: 'Heals allies and grants a speed buff.', tier: 2, hotkey: 'T' },
      { id: 'torii', name: 'Torii Cannon', kind: 'siege', cost: cost(190, 170), buildTime: 30, hp: 170, damage: 65, range: 10, speed: 1.7, sight: 9, supply: 3, desc: 'Spirit-beam siege cannon.', tier: 3, hotkey: 'Y' },
    ],
    buildings: [
      { id: 'hq', name: 'Grand Torii', kind: 'hq', cost: cost(0, 0), buildTime: 0, hp: 1700, footprint: 3, desc: 'Command centre. Trains acolytes, deposits resources.', tier: 1, hotkey: 'Q', trains: ['acolyte'] },
      { id: 'lantern', name: 'Spirit Lantern', kind: 'supply', cost: cost(0, 100), buildTime: 14, hp: 380, footprint: 2, desc: '+8 Supply and bonus vision.', tier: 1, hotkey: 'W', supplyProvided: 8 },
      { id: 'dojo', name: 'Dojo', kind: 'barracks', cost: cost(60, 150), buildTime: 22, hp: 750, footprint: 3, desc: 'Trains Tengu, Talismancers and Weavers.', tier: 1, hotkey: 'E', trains: ['tengu', 'talisman', 'weaver'] },
      { id: 'altar', name: 'Yokai Altar', kind: 'factory', cost: cost(150, 200), buildTime: 30, hp: 850, footprint: 3, desc: 'Trains Oni Juggernauts and Torii Cannons.', tier: 2, hotkey: 'R', trains: ['oni', 'torii'] },
      { id: 'obelisk', name: 'Ward Obelisk', kind: 'turret', cost: cost(80, 80), buildTime: 18, hp: 550, footprint: 2, desc: 'Automatic spirit defence, range 8.', tier: 1, hotkey: 'T' },
      { id: 'pagoda', name: 'Astral Pagoda', kind: 'upgrade', cost: cost(120, 120), buildTime: 26, hp: 650, footprint: 2, desc: 'Researches upgrades; phase-teleports buildings.', tier: 1, hotkey: 'Y' },
    ],
    researches: [
      { id: 'swift', name: 'Swift Winds', cost: cost(100, 80), desc: '+15% move speed for all units.', tier: 1, effect: 'speed' },
      { id: 'foxfire2', name: 'Foxfire Infusion', cost: cost(120, 100), desc: '+4 damage for ranged units.', tier: 1, effect: 'dmg+4' },
      { id: 'veil', name: 'Forest Veil', cost: cost(150, 120), desc: 'Units heal slowly in forests.', tier: 2, effect: 'regen' },
      { id: 'oni2', name: 'Oni Rage', cost: cost(170, 130), desc: 'Oni gain cleave damage.', tier: 2, effect: 'cleave' },
      { id: 'spirit', name: 'Spirit Channel', cost: cost(200, 180), desc: 'Hero abilities cost 30% less mana.', tier: 3, effect: 'mana' },
      { id: 'ascend2', name: 'Ascendant Moon', cost: cost(300, 250), desc: '+15% damage and speed for the whole army.', tier: 3, effect: 'aura' },
    ],
  },
  {
    id: 'syndicate', name: 'Iron Syndicate', subtitle: 'Dieselpunk Sky-Pirates', color: 0x7fb069, colorCss: '#7fb069', accent: '#b8e986',
    playstyle: 'Aggressive strip-mining economy, swarming firepower, flamethrowers, overdrive boosts.',
    hero: {
      id: 'vex', name: 'Captain Vex', title: 'The Scrap Admiral', color: '#b8e986',
      abilities: [
        { id: 'pod', name: 'Drop-Pod Turret', key: 'Q', cooldown: 35, manaCost: 40, desc: 'Drops a temporary gatling turret for 25s.', radius: 0 },
        { id: 'overdrive', name: 'Overdrive Stim', key: 'W', cooldown: 25, manaCost: 30, desc: '+40% attack/move speed nearby for 8s, small HP cost.', radius: 5 },
        { id: 'carpet', name: 'Carpet Barrage', key: 'E', cooldown: 90, manaCost: 70, desc: 'Airship bomb run dealing 180 damage over an area.', radius: 5 },
      ],
      voice: ['Ha! Scrap ’em all!', 'Full speed ahead!', 'Overdrive, now!', 'The skies are mine!'],
    },
    units: [
      { id: 'monkey', name: 'Grease-Monkey', kind: 'worker', cost: cost(0, 50), buildTime: 11, hp: 65, damage: 6, range: 1, speed: 3.3, sight: 6, supply: 1, desc: 'Worker + fast repair of buildings.', tier: 1, hotkey: 'Q' },
      { id: 'gunner', name: 'Scrap-Gunner', kind: 'ranged', cost: cost(35, 45), buildTime: 11, hp: 75, damage: 10, range: 6, speed: 2.8, sight: 7, supply: 1, desc: 'Cheap ranged swarm unit.', tier: 1, hotkey: 'W' },
      { id: 'pyro', name: 'Pyro-Trooper', kind: 'infantry', cost: cost(60, 70), buildTime: 15, hp: 120, damage: 18, range: 2.5, speed: 2.6, sight: 7, supply: 1, desc: 'Close-range AoE flamethrower.', tier: 1, hotkey: 'E' },
      { id: 'walker', name: 'Rust-Walker', kind: 'cavalry', cost: cost(100, 90), buildTime: 19, hp: 200, damage: 16, range: 5, speed: 3.8, sight: 8, supply: 2, desc: 'Fast twin-autocannon mech.', tier: 2, hotkey: 'R' },
      { id: 'buggy', name: 'Harpoon Buggy', kind: 'cavalry', cost: cost(110, 100), buildTime: 20, hp: 160, damage: 14, range: 6, speed: 4.4, sight: 8, supply: 2, desc: 'Pulls high-value enemy targets toward it.', tier: 2, hotkey: 'T' },
      { id: 'mortar', name: 'Dreadnought Mortar', kind: 'siege', cost: cost(190, 180), buildTime: 30, hp: 190, damage: 80, range: 10, speed: 1.5, sight: 9, supply: 3, desc: 'Heavy splash siege mortar.', tier: 3, hotkey: 'Y' },
    ],
    buildings: [
      { id: 'hq', name: 'Sky-Dock HQ', kind: 'hq', cost: cost(0, 0), buildTime: 0, hp: 1750, footprint: 3, desc: 'Command centre. Trains Grease-Monkeys.', tier: 1, hotkey: 'Q', trains: ['monkey'] },
      { id: 'silo', name: 'Fuel Silo', kind: 'supply', cost: cost(0, 100), buildTime: 14, hp: 420, footprint: 2, desc: '+8 Supply.', tier: 1, hotkey: 'W', supplyProvided: 8 },
      { id: 'smelter', name: 'Smelter Pit', kind: 'barracks', cost: cost(60, 150), buildTime: 22, hp: 780, footprint: 3, desc: 'Trains Gunners and Pyro-Troopers.', tier: 1, hotkey: 'E', trains: ['gunner', 'pyro'] },
      { id: 'chopshop', name: 'Chop-Shop', kind: 'factory', cost: cost(150, 200), buildTime: 30, hp: 880, footprint: 3, desc: 'Trains Rust-Walkers, Buggies and Mortars.', tier: 2, hotkey: 'R', trains: ['walker', 'buggy', 'mortar'] },
      { id: 'flak', name: 'Flak Tower', kind: 'turret', cost: cost(80, 80), buildTime: 18, hp: 620, footprint: 2, desc: 'Automatic flak defence, range 8.', tier: 1, hotkey: 'T' },
      { id: 'lab', name: 'Black-Market Lab', kind: 'upgrade', cost: cost(120, 120), buildTime: 26, hp: 680, footprint: 2, desc: 'Researches faction upgrades.', tier: 1, hotkey: 'Y' },
    ],
    researches: [
      { id: 'scrap', name: 'Scrap Economy', cost: cost(90, 90), desc: 'Workers gather 15% faster.', tier: 1, effect: 'gather' },
      { id: 'ammo', name: 'Hot Ammo', cost: cost(120, 90), desc: '+4 damage for ranged units.', tier: 1, effect: 'dmg+4' },
      { id: 'plate2', name: 'Riveted Plate', cost: cost(150, 140), desc: '+80 HP for all units.', tier: 2, effect: 'hp+80' },
      { id: 'over', name: 'Overdrive Gears', cost: cost(170, 130), desc: '+10% attack speed army-wide.', tier: 2, effect: 'speed' },
      { id: 'napalm', name: 'Napalm Mix', cost: cost(200, 170), desc: 'Pyro flames burn for 3s after impact.', tier: 3, effect: 'burn' },
      { id: 'ascend3', name: 'Ascendant Scrap', cost: cost(300, 250), desc: '+15% damage and speed for the whole army.', tier: 3, effect: 'aura' },
    ],
  },
]

export function factionById(id: string): FactionDef {
  return FACTIONS.find((f) => f.id === id) ?? FACTIONS[0]
}
export const AUGMENTS = [
  { id: 'armor', name: 'Aetherplate', desc: '+25% armour for all units.', apply: 'armor' },
  { id: 'chain', name: 'Chain Lightning', desc: 'Attacks chain lightning to a nearby enemy.', apply: 'chain' },
  { id: 'yield', name: 'Double Aether Yield', desc: 'Aetherium deposits give double.', apply: 'yield' },
  { id: 'speed', name: 'Swift Boots', desc: '+20% move speed for all units.', apply: 'speed' },
  { id: 'regen', name: 'Spirit Mend', desc: 'All units slowly regenerate HP.', apply: 'regen' },
  { id: 'siege', name: 'Siege Rounds', desc: '+40% damage vs buildings.', apply: 'siege' },
]
