import test from "node:test";
import assert from "node:assert/strict";
import { applyBidToTeam, applyBidToTeams } from "../src/utils/teamEligibility.js";

const team = { status: "active", remainingBudget: 10000000, playersCount: 2, maxPlayers: 12, reserve: 800000, slotsAfter: 8, maxBid: 9200000 };

test("a team stays eligible up to its max bid and drops out above it", () => {
  assert.equal(applyBidToTeam(team, 9200000).canBuy, true);
  const over = applyBidToTeam(team, 9300000);
  assert.equal(over.canBuy, false);
  assert.match(over.reason, /reserved for 8 more players/);
});

test("not enough purse, full squad and inactive teams", () => {
  assert.match(applyBidToTeam({ ...team, remainingBudget: 100000 }, 200000).reason, /budget/i);
  assert.match(applyBidToTeam({ ...team, playersCount: 12 }, 100000).reason, /full/i);
  assert.match(applyBidToTeam({ ...team, status: "inactive" }, 100000).reason, /inactive/i);
});

test("coming back after an undo: a lower bid makes the team eligible again and updates the purse after buying", () => {
  const out = applyBidToTeam(team, 9300000);
  assert.equal(out.canBuy, false);
  const back = applyBidToTeam(out, 9000000);
  assert.equal(back.canBuy, true);
  assert.equal(back.balanceAfter, 1000000);
  assert.equal(applyBidToTeams([team, team], 100000).length, 2);
});
