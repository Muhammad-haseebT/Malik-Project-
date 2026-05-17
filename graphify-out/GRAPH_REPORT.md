# Graph Report - FypFrontEnd  (2026-05-06)

## Corpus Check
- 79 files · ~211,982 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 254 nodes · 405 edges · 19 communities (16 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7233a15c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]

## God Nodes (most connected - your core abstractions)
1. `getData()` - 16 edges
2. `getPlayersByTeamId()` - 9 edges
3. `ReactNativeDelegate` - 5 edges
4. `Getting Started` - 5 edges
5. `AppDelegate` - 4 edges
6. `iOS` - 4 edges
7. `MainActivity` - 3 edges
8. `getMatchBySportAndStatus()` - 3 edges
9. `getTeamsByTournamentId()` - 3 edges
10. `Step 2: Build and run your app` - 3 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Communities (19 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (19): startMatch(), createMedia(), getPlayersByTeamId(), BadmintonScoring(), useGameTimer(), ChessScoring(), useMatchTimer(), FutsalScoring() (+11 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (3): getPlayerStats(), getPlayerTournamentStats(), getTournamentNamesandIds()

### Community 2 - "Community 2"
Cohesion: 0.1
Nodes (11): createMatch(), getMatchBalls(), getMatchBySportAndStatus(), getMatchesByTournamentId(), getMatchScorer(), getMatchSummary(), getScoreCard(), updateMatch() (+3 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (3): login(), App(), storeData()

### Community 4 - "Community 4"
Cohesion: 0.13
Nodes (6): getMediaBySportId(), add_Sports_To_Season(), createSeason(), getSeasons(), getTournamentsBySeason(), getTournamentsBySport()

### Community 5 - "Community 5"
Cohesion: 0.17
Nodes (11): approvePlayerRequest(), createPlayerRequest(), getPlayerRequestsByPlayerId(), rejectPlayerRequest(), approveTeamRequest(), createTeam(), createTeamRequest(), getMyTeamByTournamentIdAndPlayerId() (+3 more)

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (15): Android, code:sh (# Using npm), code:sh (# Using npm), code:sh (bundle install), code:sh (bundle exec pod install), code:sh (# Using npm), Congratulations! :tada:, Getting Started (+7 more)

### Community 7 - "Community 7"
Cohesion: 0.2
Nodes (4): createTournamentAPi(), getTournamentOverviewApi(), getTournamentPointsApi(), updateTournamentAPi()

### Community 9 - "Community 9"
Cohesion: 0.31
Nodes (5): addAccount(), deleteAccount(), getAccounts(), GetAllPlayers(), updateAccount()

### Community 10 - "Community 10"
Cohesion: 0.28
Nodes (5): AppDelegate, ReactNativeDelegate, RCTDefaultReactNativeFactoryDelegate, UIApplicationDelegate, UIResponder

## Knowledge Gaps
- **9 isolated node(s):** `code:sh (# Using npm)`, `code:sh (# Using npm)`, `code:sh (bundle install)`, `code:sh (bundle exec pod install)`, `code:sh (# Using npm)` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getData()` connect `Community 0` to `Community 1`, `Community 2`, `Community 4`, `Community 5`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Why does `getPlayersByTeamId()` connect `Community 0` to `Community 2`, `Community 5`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **What connects `code:sh (# Using npm)`, `code:sh (# Using npm)`, `code:sh (bundle install)` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._