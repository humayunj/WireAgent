// cricket/poller.service.ts
import { Injectable, OnModuleInit } from "@nestjs/common";

export interface BallEvent {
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
  "Babar Azam",
  "Mohammad Rizwan",
  "Shaheen Afridi",
  "Fakhar Zaman",
  "Shadab Khan",
  "Azam Khan",
];

const BOWLERS = [
  "Haris Rauf",
  "Shaheen Afridi",
  "Imad Wasim",
  "Mohammad Hasnain",
  "Naseem Shah",
  "Shadab Khan",
];

const DESCRIPTIONS: Record<string, string[]> = {
  0: [
    "defended solidly back down the pitch",
    "beaten outside off, leaves it alone",
    "dot ball, tight line on middle stump",
    "played with soft hands to point, no run",
  ],
  1: [
    "nudged off the pads to fine leg",
    "pushed to mid-on, quick single taken",
    "glanced to square leg for one",
    "driven to cover, sharp running for one",
  ],
  2: [
    "driven through the gap at covers, two runs",
    "flicked to deep square leg, comes back for two",
    "misfield at mid-wicket, two easy runs",
  ],
  4: [
    "driven beautifully through extra cover, FOUR!",
    "pulled hard over mid-wicket, races to the boundary!",
    "cut hard past point, FOUR!",
    "flicked off the pads, screams to the fine leg boundary!",
    "edged but flies wide of slip, FOUR!",
  ],
  6: [
    "MASSIVE SIX! Launched over long-on into the stands!",
    "SIX! Swept powerfully over deep square leg!",
    "SIX! Down the track and lofted over long-off!",
    "SIX! Pulled with immense power over mid-wicket!",
  ],
  wicket: [
    "WICKET! Caught behind, the keeper takes it cleanly!",
    "WICKET! Bowled through the gate, middle stump cartwheel!",
    "WICKET! Caught at mid-on, miscued the drive completely!",
    "WICKET! LBW, struck in line, umpire raises the finger!",
    "WICKET! Run out! Brilliant throw from cover point!",
  ],
};

const EXTRAS = ["wide", "no-ball", "bye", "leg-bye"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomRuns(): number {
  const roll = Math.random();
  if (roll < 0.35) return 0;
  if (roll < 0.6) return 1;
  if (roll < 0.7) return 2;
  if (roll < 0.75) return 3;
  if (roll < 0.88) return 4;
  return 6;
}

function generateBall(over: number, ball: number): BallEvent {
  const isWicket = Math.random() < 0.06; // ~6% chance
  const isExtra = !isWicket && Math.random() < 0.08;
  const runs = isWicket ? 0 : randomRuns();

  const descList = isWicket
    ? DESCRIPTIONS.wicket
    : (DESCRIPTIONS[runs] ?? DESCRIPTIONS[1]);

  return {
    ballId: `${over}-${ball}`,
    over,
    ball,
    batsman: pick(BATSMEN),
    bowler: pick(BOWLERS),
    runs: isWicket ? 0 : runs,
    wicket: isWicket,
    extra: isExtra ? pick(EXTRAS) : undefined,
    rawDesc: pick(descList),
    timestamp: Date.now(),
  };
}

@Injectable()
export class PollerService implements OnModuleInit {
  private state = new Map<
    string,
    {
      currentOver: number;
      currentBall: number;
      latestBall: BallEvent | null;
    }
  >();

  onModuleInit() {
    this.startPolling();
  }

  private ensureMatch(matchId: string) {
    if (!this.state.has(matchId)) {
      this.state.set(matchId, {
        currentOver: 1,
        currentBall: 1,
        latestBall: null,
      });
    }
    return this.state.get(matchId)!;
  }

  private startPolling() {
    setInterval(() => {
      // advance every active match by one ball
      for (const [matchId, s] of this.state.entries()) {
        s.latestBall = generateBall(s.currentOver, s.currentBall);

        // advance ball counter
        s.currentBall++;
        if (s.currentBall > 6) {
          s.currentBall = 1;
          s.currentOver++;
        }
      }
    }, 4000); // new ball every 4 seconds
  }

  getLatestBall(matchId: string): BallEvent | null {
    const s = this.ensureMatch(matchId);
    // generate first ball immediately on first call
    if (!s.latestBall) {
      s.latestBall = generateBall(s.currentOver, s.currentBall);
    }
    return s.latestBall;
  }
}
