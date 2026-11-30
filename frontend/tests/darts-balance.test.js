import assert from "node:assert/strict";
import { test } from "node:test";
import {
  add,
  amount,
  applyAction,
  NO_PLAYERS,
  replay,
  rewardFor,
  simStateFromDto,
  subtract,
  toAmountDto,
  upgradeCost,
  ZERO_LEVELS,
} from "@idle-arcade/backend/shared";
import { project } from "../src/features/darts/project.ts";

const loaded = simStateFromDto({
  balance: toAmountDto(amount(5_000)),
  levels: ZERO_LEVELS,
  players: { ...NO_PLAYERS, pubPlayer: 1 },
  t: 1_000,
});

test("throws retain unpaid idle income before the next clock tick", () => {
  const lastTick = 121_000;
  const thrownAt = 121_050;
  const before = project(loaded, lastTick).balance;
  assert.deepEqual(before, amount(5_912));

  for (const result of ["board", "target"]) {
    const state = applyAction(loaded, { type: "throw", t: thrownAt, result });
    const expected = add(before, rewardFor(result, loaded.levels));
    assert.equal(state.paidT, loaded.paidT);
    for (const now of [null, lastTick, thrownAt]) {
      assert.deepEqual(project(state, now).balance, expected);
    }
    assert.deepEqual(project(state, 121_250).balance, add(expected, amount(1)));
    assert.deepEqual(state.balance, add(loaded.balance, rewardFor(result, loaded.levels)));
  }
});

test("purchases, batch confirmations and room loads already include settled income", () => {
  const upgrade = "moreDarts";
  const actions = [
    { type: "throw", t: 121_050, result: "target" },
    { type: "buy", t: 121_250, upgrade },
  ];
  const purchase = applyAction(applyAction(loaded, actions[0]), actions[1]);
  const expected = subtract(
    add(amount(5_913), rewardFor("target", loaded.levels)),
    upgradeCost(upgrade, 0),
  );
  assert.deepEqual(purchase.balance, expected);
  assert.deepEqual(project(purchase, 121_000).balance, expected);

  const batch = replay(loaded, actions, 122_250);
  assert.deepEqual(batch.balance, add(expected, amount(7)));
  const reloaded = simStateFromDto({ ...batch, balance: toAmountDto(batch.balance) });
  for (const settled of [batch, reloaded]) {
    assert.deepEqual(project(settled, 122_000).balance, batch.balance);
    assert.deepEqual(project(settled, null).balance, batch.balance);
    assert.deepEqual(project(settled, 123_250).balance, add(batch.balance, amount(7)));
  }
});
