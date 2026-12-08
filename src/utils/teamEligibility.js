/**
 * Instant update of the team list when the bid changes.
 *
 * The server stays the judge (it re-checks every sale). This only lets the
 * control screen react immediately to a raise / undo instead of waiting for
 * the next full reload: whether a team can still buy at the new bid follows
 * from the numbers the dashboard already sent (purse, reserve, max bid).
 * The background reload then replaces it with the server's own answer.
 */
const rupees = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export function applyBidToTeam(team, bid) {
  if (team.status && team.status !== "active")
    return { ...team, canBuy: false, reason: "Team is inactive" };

  const next = { ...team, balanceAfter: Number(team.remainingBudget || 0) - bid };
  const squadFull = team.maxPlayers > 0 && team.playersCount >= team.maxPlayers;

  if (squadFull) return { ...next, canBuy: false, reason: "Squad is full" };
  if (Number(team.remainingBudget || 0) < bid)
    return { ...next, canBuy: false, reason: "Not enough budget" };
  if (bid > Number(team.maxBid || 0)) {
    const n = Number(team.slotsAfter || 0);
    return {
      ...next,
      canBuy: false,
      reason: `Must keep ${rupees(team.reserve)} reserved for ${n} more player${n === 1 ? "" : "s"}`,
    };
  }
  return { ...next, canBuy: true, reason: "" };
}

export const applyBidToTeams = (teams, bid) => (teams || []).map((team) => applyBidToTeam(team, bid));
