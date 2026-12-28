export type Id = string;

export type Control = {
  id: Id;
  name: string;
  unit: string;
  /** Lowest amount while on. Always above zero for toggles, so solving can never switch one off. */
  min: number;
  max: number;
  start: number;
  log?: boolean;
  /** False for things always present, such as thickness or room temperature. */
  toggle: boolean;
  /** False for facts about the kitchen, which only the person may change. */
  solve: boolean;
};

export type State = {
  v: 1;
  packs: Id[];
  on: Record<Id, boolean>;
  /** Kept while a control is off, so switching it back on restores it. */
  amount: Record<Id, number>;
  /** Choices from a list, such as the heat source. The solver never changes these. */
  pick: Record<string, Id>;
  locks: Id[];
  /** Minutes. A ceiling, not a target. */
  timeCeiling: number;
  scale: { by: 'servings' | 'flour'; value: number };
};

export type Limit = { id: Id; min?: number; max?: number; why: string; /** Applies even to a locked control. */ hard: boolean };
export type Note = { id: Id; from: number; to: number; why: string };
export type Fix = { on?: Id[]; off?: Id[]; set?: Record<Id, number>; pick?: Record<string, Id> };
export type Problem = { text: string; fix: Fix; fixText: string };
export type Settled = { state: State; notes: Note[] };

/** One step in numbers only, so timing and live correction never depend on the wording. */
export type PlanStep = {
  id: Id;
  minutes: number;
  /** Waiting time, as opposed to hands-on. */
  wait: boolean;
  /** Ingredients that go in during this step. */
  uses: Id[];
  /** Controls that can no longer change once this step is done. */
  sets: Id[];
  /** Whether more of something can still be mixed in once this step is under way. */
  open: boolean;
  /** Minutes of this step that run alongside the ones before it, so it has to be started early. */
  ahead?: number;
};

export interface Pack {
  id: Id;
  controls: Control[];
  traits: { id: Id; name: string }[];
  picks: Record<string, Id[]>;
  measure(s: State): Record<Id, number>;
  minutes(s: State): number;
  limits(s: State): Limit[];
  /** Groups of controls whose amounts always total 100, such as flours. */
  shares: Id[][];
  /** Knock-on changes when a person edits one control directly. */
  couple(before: State, after: State, changed: Id): State;
  problem(s: State): Problem | null;
  plan(s: State): PlanStep[];
  /** Real weights, in grams, for everything that is on. */
  grams(s: State): Record<Id, number>;
  /** The reverse: a recipe with these real weights. Not clamped, so callers can see what falls outside the ranges. */
  fromGrams(s: State, grams: Record<Id, number>): State;
  /** Fit a batch that is `by` times bigger into the same equipment. */
  grow(s: State, by: number): State;
}

export type Blocker = { kind: 'end' | 'lock' | 'time' | 'pin' | 'missing'; id?: Id; text: string };
export type Solved = { state: State; wanted: number; reached: number; blockers: Blocker[] };
export type Suggestion = { toggles: { id: Id; on: boolean }[]; state: State; reached: number; gain: number; minutes: number; effort: number };
