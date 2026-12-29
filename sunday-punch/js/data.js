/* Sunday Punch: all game content. Punch codes: hand (L/R) + type (S straight, H hook, U uppercut).
   Combos are written in lead/rear terms (l/r) and mirrored for southpaws. "b" on the end = to the body. */
const STAT_KEYS = ['pow', 'spd', 'chin', 'sta', 'def'];
const STAT_NAMES = { pow: 'Power', spd: 'Speed', chin: 'Chin', sta: 'Engine', def: 'Defence' };
const STAT_HELP = {
  pow: 'Harder punches', spd: 'Faster hands and feet', chin: 'More health, harder to rock',
  sta: 'Bigger tank, quicker recovery', def: 'Stronger guard, wider dodge timing'
};

const STYLES = {
  outboxer: {
    name: 'Out-boxer', tag: 'Hit and don\u2019t be hit',
    blurb: 'Lives at the end of a long jab. Moves well, scores from range, hates a phone booth.',
    pros: ['Longest reach on straights', 'Fastest feet', 'Jabs cost half stamina'], con: 'Hooks and uppercuts hit softer',
    mods: { pow: -4, spd: 8, chin: -2, sta: 4, def: 2 },
    reach: .2, foot: 1.22, jabDmg: 1.45, jabCost: .5, power: 1.02, guard: 'long', rhythm: 2.5, dist: 1.8,
    special: { name: 'Piston', desc: 'Six straights in under two seconds, from way outside.', steps: ['lS', 'lS', 'rS', 'lS', 'lS', 'rS'], mult: 1.35, speed: .62, reach: .45 },
    combos: [{ n: 'Double up', s: ['lS', 'lS', 'rS'], x: 1.5 }, { n: 'Textbook', s: ['lS', 'rS', 'lH'], x: 1.6 }, { n: 'Range finder', s: ['lS', 'rSb', 'lS'], x: 1.7 }],
    ai: [['lS'], ['lS', 'lS'], ['lS', 'rS'], ['lS', 'lS', 'rS'], ['lS', 'rS', 'lH'], ['lSb', 'rS'], ['rS']]
  },
  slugger: {
    name: 'Slugger', tag: 'One is enough',
    blurb: 'Trades speed for thunder. Every hook asks the question, and the guard bends under them.',
    pros: ['Heaviest power shots', 'Breaks guards quickly', 'Walks through light punches'], con: 'Slow hands, slow feet',
    mods: { pow: 10, spd: -6, chin: 6, sta: -2, def: -4 },
    reach: 0, foot: .86, power: 1.14, speed: 1.08, gbreak: 1.7, poise: 1, guard: 'low', rhythm: 1.5, dist: 1.4,
    special: { name: 'The Sunday Punch', desc: 'One overhand right, loaded from the floor. Nothing interrupts it.', steps: ['rS'], mult: 6, speed: 2.1, armour: 1, reach: .3 },
    combos: [{ n: 'Hammer and tongs', s: ['lH', 'rH'], x: 1.4 }, { n: 'Cellar door', s: ['lHb', 'rU'], x: 1.6 }, { n: 'Lights out', s: ['lS', 'rH', 'lU'], x: 1.8 }],
    ai: [['rS'], ['lH'], ['rH'], ['lH', 'rH'], ['lS', 'rH'], ['lHb', 'rU'], ['rU']]
  },
  swarmer: {
    name: 'Swarmer', tag: 'Smother everything',
    blurb: 'Peek-a-boo guard, chin down, always coming forward. Digs to the body until legs go.',
    pros: ['Body shots drain far more', 'Ducking surges you forward', 'Combos flow faster'], con: 'Shorter reach',
    mods: { pow: 2, spd: 4, chin: 4, sta: 6, def: -4 },
    reach: -.08, foot: 1.06, power: 1.02, flow: .82, bodyMul: 1.3, duckIn: 1, guard: 'peek', rhythm: 3.1, dist: 1.22,
    special: { name: 'Thresher', desc: 'Seven hooks, body to head, with no gap between them.', steps: ['lHb', 'rHb', 'lH', 'rH', 'lHb', 'rU', 'lH'], mult: 1.1, speed: .66, reach: .3 },
    combos: [{ n: 'Up the ladder', s: ['lHb', 'lH'], x: 1.5 }, { n: 'Rib roast', s: ['lHb', 'rHb', 'lU'], x: 1.7 }, { n: 'Woodchipper', s: ['lH', 'rH', 'lH'], x: 1.5 }],
    ai: [['lH'], ['rHb'], ['lHb', 'rHb'], ['lH', 'rH'], ['lHb', 'lH'], ['lS', 'rHb', 'lH'], ['rHb', 'lU'], ['lH', 'rH', 'lH', 'rU'], ['lS', 'rS']]
  },
  counter: {
    name: 'Counter-puncher', tag: 'Make them pay',
    blurb: 'Shoulder roll, lazy lead hand, a trap in every mistake. Perfect slips turn into perfect answers.',
    pros: ['Counters hit 40% harder', 'Wider perfect-dodge timing', 'Longer counter window'], con: 'Weaker when leading',
    mods: { pow: 0, spd: 4, chin: -2, sta: 0, def: 8 },
    reach: .04, foot: 1, power: 1, ctr: 1.4, window: 1.4, ctrTime: 1.5, guard: 'shell', rhythm: 2, dist: 1.55,
    special: { name: 'Matador', desc: 'Five seconds of clairvoyance: they slow down and every punch counts as a counter.', read: 5, steps: ['rS', 'lH', 'rS'], mult: 1.5, speed: .75, reach: .2 },
    combos: [{ n: 'Receipt', s: ['rS', 'lH'], x: 1.5 }, { n: 'Check hook', s: ['lH', 'rS'], x: 1.5 }, { n: 'Paid in full', s: ['rU', 'lH', 'rS'], x: 1.8 }],
    ai: [['rS'], ['lS'], ['rS', 'lH'], ['lH', 'rS'], ['lSb'], ['rU', 'lH']]
  },
  showman: {
    name: 'Showman', tag: 'Give them a show',
    blurb: 'Hands down, hips loose, throws from angles nobody teaches. The crowd is a third fist.',
    pros: ['Signature meter fills 40% faster', 'Uppercuts reach further', 'Harder for rivals to read'], con: 'Guard blocks less',
    mods: { pow: 2, spd: 6, chin: 0, sta: 2, def: -2 },
    reach: .04, foot: 1.12, power: 1, hype: 1.4, upReach: .25, unread: .5, guardK: .85, guard: 'loose', rhythm: 2.8, dist: 1.6,
    special: { name: 'Bolo', desc: 'Windmill the right, then let it go. A guaranteed rocking shot, plus change.', steps: ['rU', 'lH'], mult: 2.3, speed: 1.35, stun: 1, reach: .4 },
    combos: [{ n: 'Shuffle', s: ['lS', 'rU'], x: 1.5 }, { n: 'Curtain call', s: ['lU', 'rU', 'lH'], x: 1.7 }, { n: 'Wrong way round', s: ['rS', 'lS', 'rH'], x: 1.8 }],
    ai: [['lU'], ['rU', 'lH'], ['lS', 'rU'], ['rS', 'lS'], ['lH'], ['lU', 'rU', 'lH'], ['lSb', 'rH']]
  },
  puncher: {
    name: 'Boxer-puncher', tag: 'No weak spots',
    blurb: 'Boxes when it pays to box, bangs when it pays to bang. Nothing flashy, nothing missing.',
    pros: ['Named combos hit hardest of all', 'Good at every range', 'Smooth, quick combinations'], con: 'No single overwhelming edge',
    mods: { pow: 4, spd: 2, chin: 2, sta: 2, def: 2 },
    reach: .06, foot: 1.02, power: 1.04, flow: .92, guard: 'mid', rhythm: 2.2, dist: 1.5, ag: 1, dg: .5, gd: [.56, .24],
    special: { name: 'The Full Set', desc: 'Jab, cross, hook, uppercut: the whole textbook, bound in leather.', steps: ['lS', 'rS', 'lH', 'rU'], mult: 1.7, speed: .78, reach: .32 },
    combos: [{ n: 'Old faithful', s: ['lS', 'rS', 'lH'], x: 2 }, { n: 'Split level', s: ['rSb', 'lH'], x: 1.8 }, { n: 'Body of work', s: ['lS', 'rHb', 'lH'], x: 2.1 }],
    ai: [['lS'], ['rS'], ['lS', 'rS'], ['lS', 'rS', 'lH'], ['rSb', 'lH'], ['lS', 'rHb', 'lH'], ['lS', 'rS', 'lH', 'rU']]
  },
  switch: {
    name: 'Switch-hitter', tag: 'Which hand? Yes',
    blurb: 'Changes stance mid-sentence. Both hands jab, both hands bang, and the same hand can fire twice.',
    pros: ['Repeat with the same hand at full speed', 'Both straights are fast', 'Hard for rivals to read'], con: 'Thinner chin',
    mods: { pow: 0, spd: 8, chin: -5, sta: 3, def: 2 },
    reach: .08, foot: 1.12, same: .42, quickRear: .8, unread: .45, guard: 'square', rhythm: 2.9, dist: 1.6, ag: 1.05, dg: .6, gd: [.5, .24],
    special: { name: 'Mirror Trick', desc: 'The same three punches twice, once from each side.', steps: ['lS', 'rH', 'lU', 'rS', 'lH', 'rU'], mult: 1.2, speed: .68, reach: .32 },
    combos: [{ n: 'Say it twice', s: ['rS', 'rS'], x: 1.4 }, { n: 'Stutter', s: ['lH', 'lH', 'rS'], x: 1.7 }, { n: 'Turnstile', s: ['rH', 'lS', 'lU'], x: 1.8 }],
    ai: [['rS'], ['lS'], ['rS', 'rS'], ['lS', 'rS'], ['lH', 'lH', 'rS'], ['rH', 'lS', 'lU'], ['lSb', 'rS']]
  },
  crab: {
    name: 'Crab', tag: 'Knock all you like',
    blurb: 'Arms folded into a cross-arm guard. Soaks up storms on the elbows, then opens the door and hits you with it.',
    pros: ['Blocks let almost nothing through', 'Blocking barely costs stamina', 'Much wider parry timing'], con: 'Slow feet, modest jab',
    mods: { pow: 3, spd: -5, chin: 5, sta: 2, def: 7 },
    reach: -.02, foot: .9, power: 1.02, jabDmg: .85, blockK: .5, blockSt: .3, parryK: 1.7, guard: 'crab', rhythm: 1.7, dist: 1.4, ag: .85, dg: .2, gd: [.6, .3],
    special: { name: 'Lockjaw', desc: 'Two short hooks to pry you open, then the uppercut nobody sees.', steps: ['lHb', 'rHb', 'rU'], mult: 2, speed: .85, reach: .3 },
    combos: [{ n: 'Open up', s: ['lH', 'rU'], x: 1.6 }, { n: 'Pinch', s: ['lHb', 'rHb'], x: 1.5 }, { n: 'Over the top', s: ['lSb', 'rH'], x: 1.7 }],
    ai: [['rS'], ['lH'], ['lH', 'rU'], ['lHb', 'rHb'], ['lSb', 'rH'], ['lS', 'rU']]
  },
  pendulum: {
    name: 'Pendulum', tag: 'In, out, gone',
    blurb: 'Bounces in and out like a metronome with a grudge. Hits on the way in, is somewhere else on the way out.',
    pros: ['30% more damage while stepping in', 'Dodges chain together faster', 'Quick feet and long straights'], con: 'Weak uppercuts and body work',
    mods: { pow: 2, spd: 6, chin: 1, sta: 5, def: 1 },
    reach: .14, foot: 1.2, power: 1.09, stepIn: 1.3, slipCd: .42, upDmg: .8, bodyMul: .85, guard: 'pend', rhythm: 3.6, dist: 1.75, ag: 1, dg: .62, gd: [.55, .2],
    special: { name: 'Cold Front', desc: 'One long step, three straights and a hook, all carrying your weight.', steps: ['lS', 'rS', 'rS', 'lH'], mult: 1.75, speed: .74, reach: .55 },
    combos: [{ n: 'Tick tock', s: ['lS', 'rS'], x: 1.35 }, { n: 'Midnight', s: ['lS', 'lS', 'lH'], x: 1.7 }, { n: 'Wind the clock', s: ['rS', 'lH', 'rS'], x: 1.8 }],
    ai: [['lS'], ['lS', 'rS'], ['rS'], ['lS', 'lS', 'lH'], ['rS', 'lH', 'rS'], ['lS', 'lS', 'rS']]
  },
  brawler: {
    name: 'Brawler', tag: 'Now I\u2019m angry',
    blurb: 'Learned in car parks. Swings wide, eats three to land one, and gets more dangerous the worse it goes.',
    pros: ['Up to 35% more damage as health falls', 'Gets up from knockdowns with more left', 'Takes punches mid-swing'], con: 'Guard and dodges are sloppy',
    mods: { pow: 5, spd: -2, chin: 6, sta: -1, def: -9 },
    reach: -.02, foot: .98, power: 1, rage: .35, riseK: .14, poise: 1, guardK: .85, guard: 'brawl', rhythm: 2, dist: 1.35, ag: 1.2, dg: .2, gd: [.4, .22],
    special: { name: 'Closing Time', desc: 'Four haymakers in a row. Chairs optional.', steps: ['rH', 'lH', 'rH', 'lH'], mult: 1.75, speed: .95, reach: .35 },
    combos: [{ n: 'Last orders', s: ['rH', 'lH'], x: 1.4 }, { n: 'Car park special', s: ['rH', 'rU'], x: 1.6 }, { n: 'Taxi', s: ['lHb', 'rH', 'lH'], x: 1.7 }],
    ai: [['rH'], ['lH'], ['rH', 'lH'], ['rS', 'lH'], ['lHb', 'rH'], ['rH', 'lH', 'rH'], ['rU']]
  }
};

const TIERS = [
  { name: 'Amateur', venue: 0, rounds: 3, purse: 0, line: 'Headgear, vests and folding chairs. Win four to turn pro.' },
  { name: 'Prospect', venue: 1, rounds: 3, purse: 900, line: 'Four-figure purses and hostile hometown crowds.' },
  { name: 'Contender', venue: 2, rounds: 4, purse: 6000, line: 'Televised undercards. People have started to learn your name.' },
  { name: 'Headliner', venue: 3, rounds: 4, purse: 32000, line: 'Your face is on the poster. So is theirs.' },
  { name: 'Champion', venue: 4, rounds: 5, purse: 180000, line: 'Four belts, four champions, no easy nights.' },
  { name: 'Legend', venue: 5, rounds: 6, purse: 900000, line: 'The best who ever did it, one last time.' }
];

const VENUES = [
  { name: 'Marlow Street Gym', wall: 'brick', crowd: 90, mat: '#c9bfa8', mat2: '#b23a2a', apron: '#7c2318', ropes: ['#b9432f', '#e8dfc8', '#b9432f'], key: '#ffe9c9', keyI: 1, rimA: '#ffb469', rimB: '#86b8c9', haze: '#3a2519', amb: '#8a705c', rig: 0 },
  { name: 'Union Hall 88', wall: 'hall', crowd: 380, mat: '#d8d2c0', mat2: '#1d6f73', apron: '#134b50', ropes: ['#e8dfc8', '#c7382a', '#e8dfc8'], key: '#fff0d2', keyI: 1, rimA: '#ff8d4a', rimB: '#4fc0bd', haze: '#20302f', amb: '#6d7a74', rig: 1 },
  { name: 'Starlite Casino', wall: 'curtain', crowd: 620, mat: '#b3281f', mat2: '#f5c945', apron: '#4d0d12', ropes: ['#f5c945', '#f5c945', '#f5c945'], key: '#fff2da', keyI: 1.05, rimA: '#ffc23c', rimB: '#ff5a4a', haze: '#3a0b10', amb: '#7a4a40', rig: 1 },
  { name: 'Harbour Arena', wall: 'dark', crowd: 1300, mat: '#2a8f98', mat2: '#f3ead2', apron: '#0c3239', ropes: ['#f3ead2', '#e6402c', '#f3ead2'], key: '#f3fbff', keyI: 1.1, rimA: '#ff6a48', rimB: '#3fd6dc', haze: '#08262c', amb: '#4d7076', rig: 2 },
  { name: 'The Grand Colosseum', wall: 'dark', crowd: 1700, mat: '#f0e6cc', mat2: '#d92f20', apron: '#8d150f', ropes: ['#d92f20', '#f0e6cc', '#d92f20'], key: '#fff8ea', keyI: 1.15, rimA: '#ffd23c', rimB: '#ff4630', haze: '#3b0a08', amb: '#7c5348', rig: 2 },
  { name: 'Rooftop at 40 Vine', wall: 'sky', crowd: 700, mat: '#1f2f45', mat2: '#ff5b3a', apron: '#111b2a', ropes: ['#ff5b3a', '#f3ead2', '#ffcf3f'], key: '#fff3e0', keyI: 1.05, rimA: '#ff7a3d', rimB: '#59c7e8', haze: '#241a35', amb: '#625a78', rig: 1 }
];

const SKINS = ['#f3c9a5', '#e7b088', '#d39a6c', '#b97d50', '#9a6238', '#7a4a2a', '#6b4128', '#573420'];
const HAIR_COLOURS = ['#17110e', '#3b2415', '#6e4322', '#b0752f', '#dcb35c', '#a5341c', '#c9c6bf', '#2b8f98', '#d92f6a'];
const HAIRS = ['bald', 'buzz', 'crop', 'flattop', 'afro', 'mohawk', 'mullet', 'slick', 'topknot', 'braids', 'ponytail'];
const HAIR_NAMES = { bald: 'Bald', buzz: 'Buzz', crop: 'Crop', flattop: 'Flat top', afro: 'Afro', mohawk: 'Mohawk', mullet: 'Mullet', slick: 'Slick back', topknot: 'Top knot', braids: 'Braids', ponytail: 'Ponytail' };
const BEARDS = ['none', 'stubble', 'moustache', 'goatee', 'full'];
const BEARD_NAMES = { none: 'Clean', stubble: 'Stubble', moustache: 'Moustache', goatee: 'Goatee', full: 'Full beard' };
const KIT_COLOURS = ['#d92f20', '#f5c62e', '#f2ead6', '#1b1614', '#1f8f96', '#2456b8', '#2f8a4a', '#e8702a', '#e0528a', '#7b3fa0', '#8a5a32', '#aeb6ba'];

const L = (skin, hair, hairC, beard, build, belly, h, glove, trunk, trim, x = {}) => ({ skin, hair, hairC, beard, build, belly, h, glove, trunk, trim, boots: x.boots || trim, ...x });
/* tier, name, nickname, home, style, stance, [pow spd chin sta def], look, line */
const ROSTER = [
  [0, 'Petey Sloane', 'Lunch Money', 'Marlow Street', 'swarmer', 'o', [18, 24, 18, 26, 14], L(0, 'crop', 5, 'none', .15, 0, .95, '#d92f20', '#2456b8', '#f2ead6'), 'My mum\u2019s in the front row, so be nice.'],
  [0, 'Dale Horvath', 'The Plumber', 'Eastbrook', 'slugger', 'o', [32, 14, 28, 16, 12], L(1, 'mullet', 2, 'moustache', .75, .6, 1, '#d92f20', '#8a5a32', '#f5c62e'), 'I\u2019ve got a boiler to fix at nine.'],
  [0, 'Inez Carrow', 'Metronome', 'Port Lisle', 'outboxer', 'o', [20, 36, 20, 30, 24], L(3, 'ponytail', 0, 'none', .2, 0, .98, '#2456b8', '#f2ead6', '#d92f20', { frame: 1 }), 'One, two. One, two. You\u2019ll see.'],
  [0, 'Marcus Obi', 'Golden Mitts', 'Fairhaven', 'puncher', 's', [30, 34, 30, 32, 34], L(6, 'flattop', 0, 'none', .45, 0, 1.02, '#f5c62e', '#1b1614', '#f5c62e'), 'Three-time regional gold. You\u2019ll be the fourth.'],

  [1, 'Gus Petrakis', 'Bricklayer', 'Colby Docks', 'brawler', 'o', [46, 24, 44, 30, 22], L(2, 'bald', 0, 'full', .85, .4, .98, '#8a5a32', '#f2ead6', '#2456b8'), 'I carry a hod all day. You\u2019re lighter.'],
  [1, 'Kit Rosario', 'Quickstep', 'Alameda Row', 'switch', 's', [28, 50, 30, 44, 36], L(3, 'braids', 0, 'none', .25, 0, .97, '#1f8f96', '#e0528a', '#f2ead6'), 'Try and find me.'],
  [1, 'Tommy Vance', 'Radio', 'Bell County', 'showman', 'o', [36, 44, 34, 40, 28], L(0, 'slick', 3, 'none', .4, 0, 1.01, '#f5c62e', '#e8702a', '#1b1614'), 'You\u2019re listening to the last thing you\u2019ll remember.'],
  [1, 'Bao Tranh', 'Little Thunder', 'Saint-Orme', 'swarmer', 'o', [44, 46, 42, 50, 32], L(2, 'mohawk', 0, 'none', .5, 0, .93, '#d92f20', '#d92f20', '#f5c62e'), 'I only know one direction.'],

  [2, 'Otis Lark', 'The Professor', 'Hollins', 'crab', 'o', [44, 50, 44, 46, 58], L(5, 'crop', 6, 'goatee', .4, 0, 1.03, '#1b1614', '#2f8a4a', '#f2ead6'), 'Class starts at the bell. Bring a pencil.'],
  [2, 'Bruno Szabo', 'Freight', 'Karst Junction', 'slugger', 'o', [64, 30, 60, 40, 32], L(0, 'buzz', 1, 'stubble', 1, .35, 1.07, '#1b1614', '#aeb6ba', '#d92f20'), 'Trains don\u2019t swerve.'],
  [2, 'Rhea Malone', 'Red Mercy', 'Dunmore', 'swarmer', 's', [50, 56, 50, 62, 42], L(0, 'braids', 5, 'none', .35, 0, .99, '#d92f20', '#1b1614', '#d92f20', { frame: 1 }), 'I\u2019ll stop when the bell does. Maybe.'],
  [2, 'Dezi Fontaine', 'Encore', 'Bayou Sable', 'showman', 'o', [54, 60, 48, 54, 44], L(6, 'afro', 0, 'moustache', .45, 0, 1.03, '#e0528a', '#f5c62e', '#e0528a'), 'They paid to see me. You\u2019re the prop.'],

  [3, 'Anton Veres', 'Cold Room', 'North Pell', 'pendulum', 'o', [60, 66, 58, 64, 62], L(0, 'flattop', 4, 'none', .7, 0, 1.09, '#f2ead6', '#1b1614', '#f2ead6'), '\u2026'],
  [3, 'Solomon Reyes', 'Rosary', 'San Aurelio', 'counter', 's', [62, 64, 60, 62, 72], L(4, 'slick', 0, 'goatee', .5, 0, 1.01, '#f2ead6', '#7b3fa0', '#f5c62e'), 'I will light a candle for you.'],
  [3, 'Mack Hollis', 'Tombstone', 'Ashgrove', 'slugger', 'o', [80, 44, 76, 54, 46], L(1, 'bald', 0, 'full', 1, .5, 1.08, '#1b1614', '#d92f20', '#1b1614'), 'What would you like it to say?'],
  [3, 'Juno Adeyemi', 'Wildfire', 'Lagoon City', 'swarmer', 'o', [68, 72, 66, 78, 56], L(6, 'mohawk', 5, 'none', .45, 0, 1, '#e8702a', '#e8702a', '#f5c62e', { frame: 1 }), 'You can\u2019t punch smoke, and I\u2019m the fire.'],

  [4, 'Aurelio Conti', 'The Maestro', 'Belt: Continental', 'counter', 'o', [70, 74, 70, 72, 84], L(2, 'slick', 0, 'stubble', .5, 0, 1.03, '#1b1614', '#f2ead6', '#2f8a4a'), 'You come in on my cue.'],
  [4, 'Big Lou Ferrant', 'Last Call', 'Belt: Atlantic', 'slugger', 'o', [92, 52, 88, 62, 56], L(1, 'mullet', 4, 'moustache', 1, .8, 1.08, '#d92f20', '#1b1614', '#f5c62e'), 'Drink up, kid.'],
  [4, 'Nia Castellan', 'Hurricane Nia', 'Belt: Federation', 'switch', 's', [78, 84, 76, 88, 70], L(5, 'braids', 0, 'none', .45, 0, 1.01, '#1f8f96', '#1f8f96', '#f2ead6', { frame: 1 }), 'Board up your windows.'],
  [4, 'Ezekiel Stone', 'The Undisputed', 'Belt: World', 'outboxer', 'o', [82, 86, 82, 84, 84], L(7, 'buzz', 0, 'goatee', .75, 0, 1.08, '#f5c62e', '#f5c62e', '#1b1614'), 'Everybody has been here. Nobody has stayed.'],

  [5, 'Remy Delacroix', 'Silk and Smoke', 'Legend, 1961\u201374', 'showman', 'o', [82, 92, 80, 88, 84], L(6, 'slick', 0, 'moustache', .5, 0, 1.03, '#d92f20', '#f2ead6', '#d92f20'), 'I was pretty then. I\u2019m pretty now.'],
  [5, 'Iron Joe Kowalczyk', 'The Anvil', 'Legend, 1948\u201359', 'brawler', 'o', [98, 62, 98, 74, 66], L(1, 'buzz', 6, 'stubble', 1, .2, 1.04, '#8a5a32', '#1b1614', '#8a5a32'), 'Fifty-one of \u2019em never heard me coming.'],
  [5, 'Mama Dynamite', 'Odessa Bright', 'Legend, 1979\u201390', 'swarmer', 'o', [90, 90, 88, 96, 80], L(7, 'afro', 6, 'none', .65, 0, 1.02, '#f5c62e', '#d92f20', '#f5c62e', { frame: 1 }), 'Come give Mama a hug.'],
  [5, 'Sunday', 'The Punch Itself', 'Nobody knows', 'puncher', 's', [96, 90, 94, 92, 92], L(4, 'topknot', 6, 'full', .85, 0, 1.1, '#f2ead6', '#f2ead6', '#f5c62e', { boss: 1 }), 'You named a game after me. Now earn it.']
].map((r, i) => ({
  id: 'r' + i, tier: r[0], name: r[1], nick: r[2], from: r[3], style: r[4], stance: r[5],
  stats: Object.fromEntries(STAT_KEYS.map((k, j) => [k, r[6][j]])), look: r[7], line: r[8]
}));
for (const f of ROSTER) if (f.tier === 0) f.look.gear = f.look.vest = true;

const TRAINER = { id: 'coach', name: 'Coach Walt', nick: '', from: 'Marlow Street', style: 'counter', stance: 'o', tier: 0, stats: { pow: 10, spd: 20, chin: 99, sta: 99, def: 20 }, look: L(5, 'crop', 6, 'moustache', .6, .5, 1, '#1b1614', '#aeb6ba', '#1f8f96', { vest: true }), line: '' };

const FIRST = 'Ansel Bodie Cal Dante Emeka Farrow Gio Hollis Ivo Jonas Kano Leon Milo Nico Oren Pax Quill Rafe Sal Tavi Umar Vic Wes Yuri Zeke Lena Mara Tess Orla Dina'.split(' ');
const LAST = 'Abbot Brandt Cruz Dorsey Ekholm Fuentes Grady Hale Ibarra Joyce Kessler Lund Moreau Nakata Okafor Pruitt Quintero Rourke Santos Tull Ueda Varga Whitlock Yates Zander'.split(' ');
const NICKS = 'The Notary;Paperboy;Midnight Oil;Second Helping;Tin Roof;Blue Monday;Dogleg;Sandman;The Landlord;Cannonball;Honest Work;Static;Jackknife;High Tide;The Closer;Copper;Loose Change;Lightning Rod;Night Shift;The Verdict'.split(';');

function randomFighter(level) {
  const pick = a => a[Math.random() * a.length | 0], st = pick(Object.keys(STYLES));
  const stats = {}; for (const k of STAT_KEYS) stats[k] = Math.max(8, Math.min(99, Math.round(level + STYLES[st].mods[k] + (Math.random() * 14 - 7))));
  const a = pick(KIT_COLOURS), b = pick(KIT_COLOURS.filter(c => c !== a));
  return {
    id: 'x' + Math.random().toString(36).slice(2, 7), tier: Math.min(5, level / 16 | 0), name: pick(FIRST) + ' ' + pick(LAST), nick: pick(NICKS), from: 'Open challenge', style: st, stance: Math.random() < .25 ? 's' : 'o', stats,
    look: L(Math.random() * 8 | 0, pick(HAIRS), Math.random() * 7 | 0, pick(BEARDS), Math.random(), Math.random() < .3 ? Math.random() * .7 : 0, .94 + Math.random() * .15, pick(KIT_COLOURS), a, b), line: 'Your belt would look good on me.'
  };
}

const PERKS = {
  iron: { n: 'Iron chin', d: 'You recover from being rocked twice as fast.' },
  heavy: { n: 'Heavy hands', d: 'Crosses, hooks and uppercuts hit 8% harder.' },
  tank: { n: 'Gas tank', d: 'Stamina comes back 20% faster.' },
  cobra: { n: 'Cobra lead', d: 'Your lead straight is 15% faster and 20% stronger.' },
  body: { n: 'Body snatcher', d: 'Body shots do 25% more damage.' },
  wind: { n: 'Second wind', d: 'Your first knockdown of a fight: get up with far more health.' },
  crowd: { n: 'Crowd pleaser', d: 'The signature meter fills 25% faster.' },
  slick: { n: 'Slick', d: 'Perfect-dodge timing is 30% wider.' },
  king: { n: 'Counter king', d: 'Counters hit 20% harder.' },
  closer: { n: 'Closer', d: '15% more damage to anyone under a third health.' },
  wall: { n: 'Brick wall', d: 'Your guard lets a third less through and breaks later.' },
  feet: { n: 'Quick feet', d: 'Move 15% faster in every direction.' }
};
const TEAM = {
  cutman: { n: 'Cutman', d: 'More health back between rounds', cost: [800, 9000, 70000] },
  coach: { n: 'Head coach', d: 'More from every training session', cost: [600, 7000, 60000] },
  promoter: { n: 'Promoter', d: 'Bigger purses and more experience', cost: [1000, 12000, 90000] }
};
const DIFFS = {
  easy: { n: 'Exhibition', d: 'Slower tells and softer punches while you learn.', tell: 1.35, dmg: .65, out: 1.15, ai: .75 },
  normal: { n: 'Prizefight', d: 'They fight to their ability.', tell: 1, dmg: 1, out: 1, ai: 1 },
  hard: { n: 'Bad blood', d: 'Same punches, sharper mind: quicker reads, busier hands, better plans.', tell: .86, dmg: 1, out: 1, ai: 1.4 }
};
const PRESETS = Object.keys(STYLES).map((s, i) => ({
  id: 'p' + i, name: ['Nat Emerson', 'Buck Tolliver', 'Paz Moreno', 'Silas Quist', 'Coco Baptiste', 'June Calloway', 'Teo Marchetti', 'Abel Knox', 'Mila Sorenko', 'Rusty Doyle'][i], nick: ['Tall Order', 'Two Tons', 'Bad Weather', 'Small Print', 'Showtime', 'Straight Answer', 'Both Barrels', 'Deadbolt', 'Second Hand', 'Kicking Out Time'][i], from: 'House fighter', style: s, stance: 'o', house: 1, stats: Object.fromEntries(STAT_KEYS.map(k => [k, 40 + STYLES[s].mods[k]])),
  look: [L(5, 'crop', 0, 'none', .3, 0, 1.07, '#2456b8', '#2456b8', '#f2ead6'), L(0, 'buzz', 3, 'full', 1, .5, 1.03, '#d92f20', '#1b1614', '#d92f20'), L(3, 'mohawk', 0, 'stubble', .55, 0, .95, '#e8702a', '#2f8a4a', '#f5c62e'), L(1, 'slick', 1, 'goatee', .35, 0, 1.01, '#1b1614', '#f2ead6', '#1b1614'), L(6, 'afro', 0, 'none', .4, 0, 1.02, '#f5c62e', '#e0528a', '#f5c62e', { frame: 1 }),
    L(4, 'ponytail', 0, 'none', .4, 0, 1, '#d92f20', '#f2ead6', '#2456b8', { frame: 1 }), L(2, 'slick', 0, 'none', .35, 0, 1.02, '#7b3fa0', '#1b1614', '#7b3fa0'), L(7, 'bald', 0, 'full', .8, .2, 1, '#8a5a32', '#8a5a32', '#f2ead6'), L(0, 'braids', 4, 'none', .3, 0, 1.03, '#1f8f96', '#2456b8', '#aeb6ba', { frame: 1 }), L(0, 'mullet', 5, 'stubble', .8, .5, 1.02, '#2f8a4a', '#2f8a4a', '#e8702a')][i],
  line: ''
}));

/* Higher tiers hit harder and soak more, on top of their stats. */
const tierEdge = t => ({ dmgK: .92 + t * .075, tookK: 1.04 - t * .068 });

/* Special rules, used by quick match, the House Rules cup and challenges. */
const RULES = {
  std: { n: 'Standard rules', d: 'Knockouts, knockdowns and judges.' },
  first: { n: 'First knockdown wins', d: 'Nobody gets a count.', oneKd: 1 },
  glass: { n: 'Glass jaws', d: 'Every punch does two and a half times the damage.', dmg: 2.5 },
  body: { n: 'Body shots only', d: 'Head shots barely count.', bodyOnly: 1 },
  bare: { n: 'No blocking', d: 'You can\u2019t block. Dodge everything.', noBlock: 1 },
  lungs: { n: 'Iron lungs', d: 'Nobody ever gets tired.', lungs: 1 },
  dark: { n: 'Lights out', d: 'Half the bulbs are gone and there are no tells.', dark: 1 }
};
const CUPS = {
  street: { n: 'Marlow Street Cup', d: 'Eight amateurs and prospects.', size: 8, tiers: [0, 1], venue: 1, prize: 1500, xp: 150 },
  open: { n: 'City Open', d: 'Eight names from every level of the pro game.', size: 8, tiers: [1, 2, 3], venue: 2, prize: 12000, xp: 400 },
  house: { n: 'House Rules', d: 'Eight fighters, and the rules change every round.', size: 8, tiers: [1, 2, 3, 4], venue: 5, prize: 25000, xp: 500, twist: 1 },
  grand: { n: 'Grand Prix', d: 'Sixteen fighters. Four wins takes it.', size: 16, tiers: [1, 2, 3, 4, 5], venue: 3, prize: 60000, xp: 900 },
  masters: { n: 'The Masters', d: 'The champions and the legends. Good luck.', size: 8, tiers: [4, 5], venue: 4, prize: 250000, xp: 1400 }
};
const CHALLENGES = [
  { n: 'Rib night', d: 'Head shots barely count. Go downstairs.', opp: 'r4', r: { bodyOnly: 1 } },
  { n: 'Hands down', d: 'You can\u2019t block. Let your feet and head do it.', opp: 'r7', r: { noBlock: 1 } },
  { n: 'One-armed bandit', d: 'You only get to use your left.', opp: 'r5', r: { oneHand: 1 } },
  { n: 'First one down', d: 'A single knockdown ends it.', opp: 'r14', r: { oneKd: 1 } },
  { n: 'Beat the kettle', d: 'Glass jaws, one round, 40 seconds. Get the stoppage.', opp: 'r6', r: { dmg: 2.5 }, rounds: 1, len: 40, ko: 1 },
  { n: 'Receipts only', d: 'Only your counters do real damage.', opp: 'r8', r: { ctrOnly: 1 } },
  { n: 'Smoker\u2019s lungs', d: 'You start with half a tank of stamina.', opp: 'r10', r: { tank: .5 } },
  { n: 'Power cut', d: 'Lights out, and no tells.', opp: 'r13', r: { dark: 1 } },
  { n: 'Always angry', d: 'Their signature meter keeps refilling.', opp: 'r15', r: { oppHype: 1 } },
  { n: 'Giant killer', d: 'You\u2019re giving away 20 points in every stat.', opp: 'r17', r: {}, gap: 20 },
  { n: 'Eggshells', d: 'You start with a quarter of your health.', opp: 'r19', r: {}, hp: .25 },
  { n: 'All of it', d: 'No blocking, no lights, half a tank. Sunday.', opp: 'r23', r: { noBlock: 1, dark: 1, tank: .5 } }
];
