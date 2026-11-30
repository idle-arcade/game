import { settleIdle, type DartsSimState } from "@idle-arcade/backend/shared";

/** The display state as of the latest clock tick or action, with idle income paid. */
export function project(state: DartsSimState, now: number | null) {
  return settleIdle(state, Math.max(now ?? state.t, state.t));
}
