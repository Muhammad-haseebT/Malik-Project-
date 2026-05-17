# React JS to React Native Conversion Tracker

## Overview
This document tracks the systematic conversion of the React JS web application (located in `React_js_items`) to the React Native mobile application. 

The conversion is broken down into logical phases:
1. **API Layer**: Pure JavaScript logic, updating API calls and storage mechanisms (e.g., `localStorage` to `AsyncStorage`).
2. **Routes/Navigation**: Migrating React Router DOM to React Navigation.
3. **Common Components**: Reusable UI elements (spinners, cards, wrappers).
4. **Feature Components**: Accounts, requests, stats, and tournament specific UI components.
5. **Sports Components**: Core scoring UI and logic for each sport.
6. **Pages (Screens)**: Main application views combining features and sports components.

## Rules of Conversion
- Convert one file at a time.
- After conversion, check the functionality/logic before moving to the next.
- Update this `track.md` file by marking items as completed (`[x]`).
- Use React Native core components (`View`, `Text`, `TouchableOpacity`, `StyleSheet`) and avoid web specific tags (`div`, `span`, `button`).
- For styling, migrate CSS/Tailwind to React Native StyleSheet or NativeWind if configured.

---

## Phase 1: API Layer & Configuration
- [x] `src/api/accountsApi.js`
- [x] `src/api/authApi.js`
- [x] `src/api/matchApi.js`
- [x] `src/api/mediaApi.js`
- [x] `src/api/playerApi.js`
- [x] `src/api/playerRequestApi.js`
- [x] `src/api/seasonApi.js`
- [x] `src/api/statsApi.js`
- [x] `src/api/teamApi.js`
- [x] `src/api/tournamentAPi.js`

## Phase 2: Routes & Navigation
- [x] `src/routes/AppRoutes.jsx` (Converted to `src/navigation/AppNavigator.js`)

## Phase 3: Layout & Common Components
- [x] `src/components/layout/Navbar.jsx` (Converted to `src/components/Navbar.js`)
- [x] `src/components/layout/DrawerMenu.jsx` (Handled by `CustomDrawerContent.js`)
- [x] `src/components/common/LoadingSpinner.jsx` (Converted to `src/components/common/LoadingSpinner.js`)
- [x] `src/components/common/MatchCard.jsx` (Converted to `src/components/common/MatchCard.js`)
- [x] `src/components/common/MediaViewer.jsx` (Converted to `src/components/common/MediaViewer.js`)
- [x] `src/components/common/SportFilter.jsx` (Converted to `src/components/common/SportFilter.js`)
- [x] `src/components/common/StatusFilter.jsx` (Converted to `src/components/common/StatusFilter.js`)

## Phase 4: Feature Components
### Accounts & Requests
- [x] `src/components/features/accounts/UpdateAccount.jsx` (Converted to `src/components/features/accounts/UpdateAccount.js`)
- [x] `src/components/features/requests/AdminTeamRequests.jsx` (Converted to `src/components/features/requests/AdminTeamRequests.js`)
- [x] `src/components/features/requests/PlayerRequests.jsx` (Converted to `src/components/features/requests/PlayerRequests.js`)

### Stats
- [x] `src/components/features/stats/PlayerStats.jsx` (Converted to `src/components/features/stats/PlayerStats.js`)
- [x] `src/components/features/stats/CricketPlayerStats.jsx` (Converted to `src/components/features/stats/CricketPlayerStats.js`)
- [x] `src/components/features/stats/BadmintonPlayerStats.jsx` (Converted to `src/components/features/stats/BadmintonPlayerStats.js`)
- [x] `src/components/features/stats/ChessPlayerStats.jsx` (Converted to `src/components/features/stats/ChessPlayerStats.js`)
- [x] `src/components/features/stats/FutsalPlayerStats.jsx` (Converted to `src/components/features/stats/FutsalPlayerStats.js`)
- [x] `src/components/features/stats/LudoPlayerStats.jsx` (Converted to `src/components/features/stats/LudoPlayerStats.js`)
- [x] `src/components/features/stats/TableTennisPlayerStats.jsx` (Converted to `src/components/features/stats/TableTennisPlayerStats.js`)
- [x] `src/components/features/stats/TugOfWarPlayerStats.jsx` (Converted to `src/components/features/stats/TugOfWarPlayerStats.js`)
- [x] `src/components/features/stats/VolleyballPlayerStats.jsx` (Converted to `src/components/features/stats/VolleyballPlayerStats.js`)

### Tournament
- [x] `src/components/features/tournament/TournamentDetailComponent.jsx` (Converted to `src/components/features/tournament/TournamentDetailComponent.js`)
- [x] `src/components/features/tournament/TournamentFixtures.jsx` (Converted to `src/components/features/tournament/TournamentFixtures.js`)
- [x] `src/components/features/tournament/TournamentOverview.jsx` (Converted to `src/components/features/tournament/TournamentOverview.js`)
- [x] `src/components/features/tournament/TournamentPoints.jsx` (Converted to `src/components/features/tournament/TournamentPoints.js`)
- [x] `src/components/features/tournament/TournamentStats.jsx` (Converted to `src/components/features/tournament/TournamentStats.js`)
- [x] `src/components/features/tournament/TournamentStatsTab.jsx` (Converted to `src/components/features/tournament/TournamentStatsTab.js`)
- [x] `src/components/features/tournament/TournamentTeams.jsx` (Converted to `src/components/features/tournament/TournamentTeams.js`)

## Phase 5: Sports Scoring Components
### Common Scoring
- [x] `src/components/sports/common/ScoringUI.jsx` (Converted to `src/components/sports/common/ScoringUI.js`)

### Cricket
- [x] `src/components/sports/cricket/scoring.js`
- [x] `src/components/sports/cricket/CricketScoring.jsx` (Converted to `src/components/sports/cricket/CricketScoring.js`)
- [x] `src/components/sports/cricket/modals/Extras.jsx` (Converted to `src/components/sports/cricket/modals/Extras.js`)
- [x] `src/components/sports/cricket/modals/FavouritePlayerModal.jsx` (Converted to `src/components/sports/cricket/modals/FavouritePlayerModal.js`)
- [x] `src/components/sports/cricket/modals/MatchBalls.jsx` (Converted to `src/components/sports/cricket/modals/MatchBalls.js`)
- [x] `src/components/sports/cricket/modals/Media.jsx` (Converted to `src/components/sports/cricket/modals/Media.js`)
- [x] `src/components/sports/cricket/modals/MoreModal.jsx` (Converted to `src/components/sports/cricket/modals/MoreModal.js`)
- [x] `src/components/sports/cricket/modals/Out.jsx` (Converted to `src/components/sports/cricket/modals/Out.js`)
- [x] `src/components/sports/cricket/modals/Summary.jsx` (Converted to `src/components/sports/cricket/modals/Summary.js`)

### Other Sports
- [x] `src/components/sports/badminton/BadmintonScoring.js` (Premium Native)
- [x] `src/components/sports/chess/ChessScoring.js` (Premium Native)
- [x] `src/components/sports/ludo/LudoScoring.js` (Premium Native)
- [x] `src/components/sports/tabletennis/TableTennisScoring.js` (Premium Native)
- [x] `src/components/sports/TugOfWar/TugOfWarScoring.js` (Premium Native)
- [x] `src/components/sports/football/futsalHelpers.js` (Helper Logic)
- [x] `src/components/sports/football/FutsalScoring.js` (Premium Native UI)
- [x] `src/components/sports/volleyBall/VolleyballScoring.js` (Premium Native UI)

## Phase 6: Pages (Screens)
### Auth
- [x] `src/screens/LoginScreen.js` (Migrated)
- [x] `src/screens/WelcomeScreen.js` (Migrated)

### Main & Admin
- [x] `src/screens/HomeScreen.js` (Migrated)
- [x] `src/screens/ManageAccountsScreen.js` (Migrated)

### Matches
- [x] `src/screens/MatchesScreen.js` (Migrated)
- [x] `src/screens/MatchScoreRouteScreen.js` (Migrated)
- [x] `src/screens/MyScorerScreen.js` (Migrated)

### Miscellaneous
- [x] `src/screens/RequestScreen.js` (Migrated)
- [x] `src/screens/SeasonsScreen.js` (Migrated)
- [x] `src/screens/SportsScreen.js` (Migrated)
- [x] `src/screens/SportSelectionScreen.js` (Migrated)
- [x] `src/screens/StatsScreen.js` (Migrated)

### Tournament Pages
- [x] `src/screens/CreateTournamentScreen.js` (Migrated)
- [x] `src/screens/DetailedTournamentScreen.js` (Migrated)
- [x] `src/screens/SportTournamentDetailScreen.js` (Migrated)
- [x] `src/screens/TournamentDetailScreen.js` (Migrated)
- [ ] `src/pages/tournament/DetailedTournament.jsx`
- [ ] `src/pages/tournament/sport_tournamentDetail.jsx`
- [ ] `src/pages/tournament/TournamentDetail.jsx`

---
## Progress Log
*Initial Setup: Tracker file created.*
