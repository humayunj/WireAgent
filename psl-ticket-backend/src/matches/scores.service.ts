import { Injectable } from '@nestjs/common';

export interface BallDeliveryEvent {
  ballId: string;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  wicket: boolean;
  extra?: string;
  rawDesc: string;
  timestamp: number;
}

const BATSMEN = [
  'Babar Azam',
  'Mohammad Rizwan',
  'Shaheen Afridi',
  'Fakhar Zaman',
  'Shadab Khan',
  'Azam Khan',
];

const BOWLERS = [
  'Haris Rauf',
  'Shaheen Afridi',
  'Imad Wasim',
  'Mohammad Hasnain',
  'Naseem Shah',
  'Shadab Khan',
];

const DESCRIPTIONS: Record<string, string[]> = {
  '0': [
    'defended solidly back down the pitch',
    'beaten outside off, leaves it alone',
    'dot ball, tight line on middle stump',
    'played with soft hands to point, no run',
  ],
  '1': [
    'nudged off the pads to fine leg',
    'pushed to mid-on, quick single taken',
    'glanced to square leg for one',
    'driven to cover, sharp running for one',
  ],
  '2': [
    'driven through the gap at covers, two runs',
    'flicked to deep square leg, comes back for two',
    'misfield at mid-wicket, two easy runs',
  ],
  '4': [
    'driven beautifully through extra cover, FOUR!',
    'pulled hard over mid-wicket, races to the boundary!',
    'cut hard past point, FOUR!',
    'flicked off the pads, screams to the fine leg boundary!',
    'edged but flies wide of slip, FOUR!',
  ],
  '6': [
    'MASSIVE SIX! Launched over long-on into the stands!',
    'SIX! Swept powerfully over deep square leg!',
    'SIX! Down the track and lofted over long-off!',
    'SIX! Pulled with immense power over mid-wicket!',
  ],
  wicket: [
    'WICKET! Caught behind, the keeper takes it cleanly!',
    'WICKET! Bowled through the gate, middle stump cartwheel!',
    'WICKET! Caught at mid-on, miscued the drive completely!',
    'WICKET! LBW, struck in line, umpire raises the finger!',
    'WICKET! Run out! Brilliant throw from cover point!',
  ],
};

const EXTRAS = ['wide', 'no-ball', 'bye', 'leg-bye'];

function fnv1a32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randomRuns(rng: () => number): number {
  const roll = rng();
  if (roll < 0.35) return 0;
  if (roll < 0.6) return 1;
  if (roll < 0.7) return 2;
  if (roll < 0.75) return 3;
  if (roll < 0.88) return 4;
  return 6;
}

@Injectable()
export class ScoresService {
  // Deterministic ball for a given match id and delivery, so the same inputs always yield the same payload.
  buildBallDelivery(
    matchId: string,
    over: number,
    ball: number,
  ): BallDeliveryEvent {
    const seed = fnv1a32(`${matchId}|${over}|${ball}`);
    const rng = mulberry32(seed);

    const isWicket = rng() < 0.06;
    const isExtra = !isWicket && rng() < 0.08;
    const runs = isWicket ? 0 : randomRuns(rng);

    const descList = isWicket
      ? DESCRIPTIONS.wicket
      : (DESCRIPTIONS[String(runs)] ?? DESCRIPTIONS['1']);

    return {
      ballId: `${matchId}-${over}-${ball}`,
      over,
      ball,
      batsman: pick(rng, BATSMEN),
      bowler: pick(rng, BOWLERS),
      runs: isWicket ? 0 : runs,
      wicket: isWicket,
      extra: isExtra ? pick(rng, EXTRAS) : undefined,
      rawDesc: pick(rng, descList),
      timestamp: Date.now(),
    };
  }
}
