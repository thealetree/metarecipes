import { tracing, type Id, type Pin, type State, type Track } from '../../packages/engine/src/index.ts';
import { bread } from '../../packs/bread/src/index.ts';

export type Ask =
  | { kind: 'base'; version: number; base: State; ahead: Id[]; pin: Pin | null }
  | { kind: 'trace'; version: number; trait: Id };
export type Reply = { version: number; track: Track; done: boolean };

const say = (r: Reply) => postMessage(r);
let version = 0, base: State | null = null, pin: Pin | null = null, busy = false;
const start = (trait: Id) => tracing(bread, base!, trait, 2, [-1, 1], pin);
type Job = { trait: Id; run: Generator<Track, Track> };
let jobs: Job[] = [];
const channel = new MessageChannel();
const next = () => { if (!busy) { busy = true; channel.port2.postMessage(0); } };

// Work in short slices, so a knob someone has just grabbed always goes first.
channel.port1.onmessage = () => {
  busy = false;
  const until = performance.now() + 7;
  while (jobs[0] && performance.now() < until) {
    const job = jobs[0], x = job.run.next();
    if (x.done) { say({ version, track: x.value, done: true }); jobs.shift(); }
    else if (performance.now() >= until) say({ version, track: x.value, done: false });
  }
  if (jobs.length) next();
};
onmessage = ({ data: q }: MessageEvent<Ask>) => {
  if (q.kind === 'base') {
    version = q.version; base = q.base; pin = q.pin;
    jobs = q.ahead.map(trait => ({ trait, run: start(trait) }));
    next();
  } else {
    if (q.version !== version || !base) return;
    const at = jobs.findIndex(j => j.trait === q.trait);
    jobs.unshift(at < 0 ? { trait: q.trait, run: start(q.trait) } : jobs.splice(at, 1)[0]!);
    next();
  }
};
