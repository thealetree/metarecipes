import { arrive, suggest, trace, tracing, type Blocker, type Id, type State, type Suggestion, type Track } from '../../packages/engine/src/index.ts';
import { bread } from '../../packs/bread/src/index.ts';

export type Ask =
  | { kind: 'base'; version: number; base: State; ahead: Id[] }
  | { kind: 'trace'; version: number; trait: Id }
  | { kind: 'stuck'; version: number; base: State; trait: Id; wanted: number };
export type Reply =
  | { kind: 'track'; version: number; track: Track; done: boolean }
  | { kind: 'stuck'; version: number; trait: Id; wanted: number; blockers: Blocker[]; suggestions: Suggestion[] };

const say = (r: Reply) => postMessage(r);
let version = 0, base: State | null = null, busy = false;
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
    if (x.done) { say({ kind: 'track', version, track: x.value, done: true }); jobs.shift(); }
    else if (performance.now() >= until) say({ kind: 'track', version, track: x.value, done: false });
  }
  if (jobs.length) next();
};
onmessage = ({ data: q }: MessageEvent<Ask>) => {
  if (q.kind === 'base') {
    version = q.version; base = q.base;
    jobs = q.ahead.map(trait => ({ trait, run: tracing(bread, base!, trait) }));
    next();
  } else if (q.kind === 'trace') {
    if (q.version !== version || !base) return;
    const at = jobs.findIndex(j => j.trait === q.trait);
    jobs.unshift(at < 0 ? { trait: q.trait, run: tracing(bread, base, q.trait) } : jobs.splice(at, 1)[0]!);
    next();
  } else {
    const track = trace(bread, q.base, q.trait);
    say({ kind: 'stuck', version: q.version, trait: q.trait, wanted: q.wanted, blockers: arrive(bread, q.base, track, q.wanted).blockers, suggestions: suggest(bread, q.base, q.trait, q.wanted) });
  }
};
