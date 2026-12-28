// Which hitters were the story of the game.
//
// A hitter qualifies with a home run, 2+ RBI, 3+ hits, or a run scored plus an
// RBI. Qualifiers are ranked by hits + 2×HR + RBI + runs (ties go to the
// earlier batting-order spot) and capped at three, so a quiet night marks
// nobody and a big night still marks only the three that mattered most.
//
// Pure and dependency-free: the same lines in always give the same names out,
// and the front end reads the result instead of re-deriving it.

const MAX_STANDOUTS = 3;

function qualifies(b) {
  return b.homeRuns >= 1 || b.rbi >= 2 || b.hits >= 3 || (b.runs >= 1 && b.rbi >= 1);
}

function weight(b) {
  return b.hits + 2 * b.homeRuns + b.rbi + b.runs;
}

// lineup: batter lines in batting order. Returns the standouts' names.
function pickStandouts(lineup) {
  return (lineup ?? [])
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => qualifies(b))
    .sort((x, y) => weight(y.b) - weight(x.b) || x.i - y.i)
    .slice(0, MAX_STANDOUTS)
    .map(({ b }) => b.name);
}

module.exports = { pickStandouts, MAX_STANDOUTS };
