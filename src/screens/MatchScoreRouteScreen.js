import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { startmatch } from '../api/matchApi';
import { getPlayersByTeamId } from '../api/teamApi';
import CricketScoring from '../components/sports/cricket/CricketScoring';
import FutsalScoring from '../components/sports/football/FutsalScoring';
import VolleyballScoring from '../components/sports/volleyBall/VolleyballScoring';
import BadmintonScoring from '../components/sports/badminton/BadmintonScoring';
import TableTennisScoring from '../components/sports/tabletennis/TableTennisScoring';
import TugOfWarScoring from '../components/sports/TugOfWar/TugOfWarScoring';
import LudoScoring from '../components/sports/ludo/LudoScoring';
import ChessScoring from '../components/sports/chess/ChessScoring';

const { width } = Dimensions.get('window');

const SPORTS = [
  'Cricket',
  'Futsal',
  'Volleyball',
  'TableTennis',
  'Badminton',
  'Ludo',
  'Tug Of War',
  'Chess',
];

const toId = value => (value == null ? value : Number(value));

const getPlayerName = player => player?.name || player?.playerName || 'Player';

const deriveCricketBattingTeam = ({
  decision,
  tossWinnerId,
  team1Id,
  team2Id,
}) => {
  const normalizedDecision = String(decision || '').toUpperCase();
  const tossId = toId(tossWinnerId);
  const firstTeamId = toId(team1Id);
  const secondTeamId = toId(team2Id);

  if (!tossId || !firstTeamId || !secondTeamId) {
    return null;
  }

  if (normalizedDecision === 'BAT') {
    return tossId;
  }

  if (normalizedDecision === 'BOWL') {
    return tossId === firstTeamId ? secondTeamId : firstTeamId;
  }

  return null;
};

const MatchScoreRouteScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  // Normalize params
  const rawParams = route.params?.match || route.params || {};
  const {
    id: matchId = rawParams.matchId,
    status: initialStatus = rawParams.status,
    team1Id = rawParams.team1Id,
    team2Id = rawParams.team2Id,
    battingTeamId: initialBattingTeamId = rawParams.battingTeamId,
    team1Name = rawParams.team1Name,
    team2Name = rawParams.team2Name,
    battingTeamName: initialBattingTeamName = rawParams.battingTeamName,
    sportId = rawParams.sportId,
    inningsId: initialInningsId = rawParams.inningsId,
  } = rawParams;
  const matchScorerId = rawParams.scorerId;
  const matchMediaScorerUsername = rawParams.mediaScorerUsername;
  const matchCommentatorUsername = rawParams.commentatorUsername;

  const initialDerivedBattingTeamId =
    initialBattingTeamId ||
    deriveCricketBattingTeam({
      decision: rawParams.decision,
      tossWinnerId: rawParams.tossWinnerId,
      team1Id,
      team2Id,
    });

  const getTeamNameById = id => {
    if (String(id) === String(team1Id)) return team1Name;
    if (String(id) === String(team2Id)) return team2Name;
    return '';
  };

  const [status, setStatus] = useState(initialStatus);
  const [battingTeamId, setBattingTeamId] = useState(
    initialDerivedBattingTeamId,
  );
  const [battingTeamName, setBattingTeamName] = useState(
    initialBattingTeamName || getTeamNameById(initialDerivedBattingTeamId),
  );
  const [inningsId, setInningsId] = useState(initialInningsId);

  // Toss / setup state
  const [tossWinner, setTossWinner] = useState(null);
  const [tossWinnerId, setTossWinnerId] = useState(null);
  const [decision, setDecision] = useState(null);
  const [starting, setStarting] = useState(false);
  const [scorerUsername, setScorerUsername] = useState('');

  // Sport configs
  const [overs, setOvers] = useState(rawParams?.overs?.toString() || '20');
  const [futsalHalfMins, setFutsalHalfMins] = useState(25);
  const [vbSets, setVbSets] = useState(3);
  const [vbPointsPerSet, setVbPointsPerSet] = useState(25);
  const [vbFinalSetPoints, setVbFinalSetPoints] = useState(15);
  const [bdFormat, setBdFormat] = useState('singles');
  const [bdGames, setBdGames] = useState(2);
  const [bdPointsPerGame, setBdPointsPerGame] = useState(21);
  const [bdMaxPoints, setBdMaxPoints] = useState(30);
  const [ttFormat, setTtFormat] = useState('singles');
  const [ttGames, setTtGames] = useState(4);
  const [ttPointsPerGame, setTtPointsPerGame] = useState(11);
  const [towRounds, setTowRounds] = useState(3);
  const [ludoFormat, setLudoFormat] = useState(rawParams.matchFormat || '1v1');
  const [chessFormat, setChessFormat] = useState(
    rawParams.matchFormat || '1v1',
  );

  // Squad selection
  const [squadTeam1, setSquadTeam1] = useState([]);
  const [squadTeam2, setSquadTeam2] = useState([]);
  const [team1Playing, setTeam1Playing] = useState(new Set());
  const [team2Playing, setTeam2Playing] = useState(new Set());
  const [squadLoaded, setSquadLoaded] = useState(false);

  // Roles
  const [isAdmin, setIsAdmin] = useState(false);
  const [isScorer, setIsScorer] = useState(false);
  const [isMediaPerson, setIsMediaPerson] = useState(false);
  const [isCommentator, setIsCommentator] = useState(false);
  const [user, setUser] = useState(null);
  const [userLoaded, setUserLoaded] = useState(false);

  const sportName = SPORTS[sportId - 1];
  const isCricket = sportId == 1;
  const isFutsal = sportId == 2;
  const isVB = sportId == 3;
  const isTT = sportId == 4;
  const isBD = sportId == 5;
  const isLudo = sportId == 6;
  const isTOW = sportId == 7;
  const isChess = sportId == 8;
  const needsLineup = isCricket || isFutsal || isVB || isBD || isTT || isLudo || isChess;

  useEffect(() => {
    AsyncStorage.getItem('account').then(res => {
      if (res) {
        const parsed = JSON.parse(res);
        setUser(parsed);
        const role = parsed.role?.toUpperCase();
        const username = parsed.username;

        const a = role === 'ADMIN';
        const s = a || username == matchScorerId;
        const m = a || username == matchMediaScorerUsername;
        const c = a || username == matchCommentatorUsername;

        setIsAdmin(a);
        setIsScorer(s);
        setIsMediaPerson(m);
        setIsCommentator(c);
      }
      setUserLoaded(true);
    });
  }, [matchMediaScorerUsername, matchScorerId, matchCommentatorUsername]);

  useEffect(() => {
    if (!needsLineup || status !== 'UPCOMING') return;
    const fetchSquads = async () => {
      try {
        const [a, b] = await Promise.all([
          getPlayersByTeamId(team1Id),
          getPlayersByTeamId(team2Id),
        ]);
        setSquadTeam1(a || []);
        setSquadTeam2(b || []);
        setSquadLoaded(true);
      } catch (err) {
        console.error('Squad fetch error', err);
      }
    };
    fetchSquads();
  }, [needsLineup, status, team1Id, team2Id]);

  const togglePlayer = (team, id) => {
    const setter = team === 1 ? setTeam1Playing : setTeam2Playing;
    const max = maxSelect();
    setter(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (max === Infinity || next.size < max) {
          next.add(id);
        } else {
          Alert.alert('Limit Reached', `You can only select ${max} players.`);
        }
      }
      return next;
    });
  };

  const maxSelect = () => {
    if (isCricket) return rawParams?.doubleWicket ? 2 : 11;
    if (isBD) return bdFormat === 'singles' ? 1 : 2;
    if (isTT) return ttFormat === 'singles' ? 1 : 2;
    if (isLudo) return ludoFormat === '1v1' ? 1 : 2;
    if (isChess) return chessFormat === '1v1' ? 1 : 2;
    return Infinity;
  };

  const handleStartMatch = async (extraPayload = {}) => {
    if (!tossWinnerId || (!decision && isCricket)) {
      Alert.alert('Error', 'Please complete toss information.');
      return;
    }
    setStarting(true);
    let defaultDecision = 'PLAY';
    if (isFutsal) defaultDecision = 'KICK';
    if (isVB || isBD || isTT) defaultDecision = 'SERVE';

    try {
      const payload = {
        tossWinnerId,
        decision: isCricket ? decision : defaultDecision,
        scorerId: scorerUsername,
        sportId,
        inningsId,
        team1Id,
        team2Id,
        team1PlayingIds: [...team1Playing],
        team2PlayingIds: [...team2Playing],
        ...extraPayload,
      };
      if (isCricket) payload.overs = parseInt(overs, 10);
      if (isFutsal) payload.halfDurationMins = futsalHalfMins;

      const startedMatch = await startmatch(matchId, payload);
      const startedBattingTeamId =
        startedMatch?.battingTeamId ||
        startedMatch?.battingTeam?.id ||
        deriveCricketBattingTeam({
          decision: payload.decision,
          tossWinnerId,
          team1Id,
          team2Id,
        }) ||
        battingTeamId;

      setBattingTeamId(startedBattingTeamId);
      setBattingTeamName(
        startedMatch?.battingTeamName ||
          startedMatch?.battingTeam?.name ||
          getTeamNameById(startedBattingTeamId),
      );
      setInningsId(
        startedMatch?.inningsId || startedMatch?.currentInningsId || inningsId,
      );
      setStatus('LIVE');
    } catch (err) {
      Alert.alert(
        'Error',
        err?.response?.data?.message || 'Failed to start match.',
      );
    } finally {
      setStarting(false);
    }
  };

  const handleAbandon = () => {
    Alert.alert(
      'Abandon Match',
      'Are you sure you want to abandon this match?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Abandon',
          style: 'destructive',
          onPress: () => navigation.goBack(),
        },
      ],
    );
  };

  const accentColor = isCricket ? '#dc2626' : isFutsal ? '#10b981' : '#3b82f6';

  if (status === 'LIVE' || status === 'COMPLETED') {
    const commonProps = {
      matchId,
      status,
      team1Id,
      team2Id,
      team1Name,
      team2Name,
      battingTeamName,
      inningsId,
      scorerId: matchScorerId,
      mediaScorerUsername: matchMediaScorerUsername,
      isAdmin,
      isScorer,
      isMediaPerson,
    };

    const selectedTeam1Players = squadTeam1.filter(p => team1Playing.has(p.id));
    const selectedTeam2Players = squadTeam2.filter(p => team2Playing.has(p.id));

    if (isCricket)
      return (
        <CricketScoring 
          {...commonProps} 
          bTeamId={battingTeamId} 
          isDoubleWicket={rawParams?.doubleWicket || false}
          isCommentator={isCommentator}
          commentatorUsername={matchCommentatorUsername}
        />
      );
    if (isFutsal) return <FutsalScoring {...commonProps} />;
    if (isVB) return <VolleyballScoring {...commonProps} />;
    if (isBD) return <BadmintonScoring {...commonProps} />;
    if (isTT) return <TableTennisScoring {...commonProps} />;
    if (isTOW) return <TugOfWarScoring {...commonProps} />;
    if (isLudo) {
      return (
        <LudoScoring
          {...commonProps}
          format={ludoFormat}
          players1={selectedTeam1Players}
          players2={selectedTeam2Players}
        />
      );
    }
    if (isChess) return <ChessScoring {...commonProps} />;

    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Sport not supported yet.</Text>
      </View>
    );
  }

  if (!userLoaded) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#dc2626" />
      </View>
    );
  }

  if (status === 'UPCOMING' && !isAdmin && !isScorer && !isMediaPerson) {
    return (
      <View style={styles.unauthorizedContainer}>
        <View style={styles.iconCircle}>
          <Icon name="shield-off" size={80} color="#ef4444" />
        </View>
        <Text style={styles.unauthorizedTitle}>Access Denied</Text>
        <Text style={styles.unauthorizedMessage}>
          This match is currently in setup mode. Only authorized scorers and
          admins can access this page.
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Icon
            name="arrow-left"
            size={20}
            color="white"
            style={{ marginRight: 10 }}
          />
          <Text style={styles.backButtonText}>GO BACK TO HOME</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <View style={[styles.header, { backgroundColor: accentColor }]}>
        <Text style={styles.headerTitle}>{sportName} Setup</Text>
      </View>

      {isCricket && rawParams?.doubleWicket && (
        <View style={styles.formatBanner}>
          <Icon name="alert-circle" size={20} color="#b91c1c" />
          <Text style={styles.formatBannerText}>
            Double Wicket Format Active — Wicket = -2 runs. Limit 2 squad players.
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.teamsRow}>
          <View style={styles.teamBox}>
            <Text style={styles.teamNameText} numberOfLines={2}>
              {team1Name}
            </Text>
          </View>
          <View style={[styles.vsCircle, { backgroundColor: accentColor }]}>
            <Text style={styles.vsText}>VS</Text>
          </View>
          <View style={styles.teamBox}>
            <Text
              style={[styles.teamNameText, { textAlign: 'right' }]}
              numberOfLines={2}
            >
              {team2Name}
            </Text>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={styles.detailCard}>
            <Icon name="map-pin" size={16} color={accentColor} />
            <View style={styles.detailText}>
              <Text style={styles.detailLabel}>Venue</Text>
              <Text style={styles.detailValue}>
                {rawParams?.venue || 'Main Ground'}
              </Text>
            </View>
          </View>
          <View style={styles.detailCard}>
            <Icon name="calendar" size={16} color={accentColor} />
            <View style={styles.detailText}>
              <Text style={styles.detailLabel}>Date</Text>
              <Text style={styles.detailValue}>
                {rawParams?.date?.split('T')[0] || 'N/A'}
              </Text>
            </View>
          </View>
          {isCricket && (
            <View style={styles.detailCard}>
              <Icon name="hash" size={16} color={accentColor} />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Overs</Text>
                <Text style={styles.detailValue}>{overs} Overs</Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {needsLineup && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {isCricket ? 'SELECT PLAYING XI (OPTIONAL)' : 'SELECT PLAYING SQUAD'}
          </Text>
          {!squadLoaded ? (
            <ActivityIndicator color={accentColor} style={{ margin: 20 }} />
          ) : (
            <>
              <View style={styles.pickerSection}>
                <Text style={[styles.pickerTitle, { color: accentColor }]}>
                  {team1Name} ({team1Playing.size})
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.squadScroll}
                >
                  {squadTeam1.map(p => {
                    const sel = team1Playing.has(p.id);
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[
                          styles.playerTag,
                          sel
                            ? {
                                backgroundColor: accentColor,
                                borderColor: accentColor,
                              }
                            : styles.playerTagInactive,
                        ]}
                        onPress={() => togglePlayer(1, p.id)}
                      >
                        <Text
                          style={[
                            styles.playerTagText,
                            sel ? { color: 'white' } : { color: '#64748b' },
                          ]}
                        >
                          {getPlayerName(p)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
              <View style={styles.pickerSection}>
                <Text style={[styles.pickerTitle, { color: accentColor }]}>
                  {team2Name} ({team2Playing.size})
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.squadScroll}
                >
                  {squadTeam2.map(p => {
                    const sel = team2Playing.has(p.id);
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[
                          styles.playerTag,
                          sel
                            ? {
                                backgroundColor: accentColor,
                                borderColor: accentColor,
                              }
                            : styles.playerTagInactive,
                        ]}
                        onPress={() => togglePlayer(2, p.id)}
                      >
                        <Text
                          style={[
                            styles.playerTagText,
                            sel ? { color: 'white' } : { color: '#64748b' },
                          ]}
                        >
                          {getPlayerName(p)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </>
          )}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>TOSS INFORMATION</Text>
        <Text style={styles.subLabel}>Who won the toss?</Text>
        <View style={styles.tossRow}>
          {[team1Name, team2Name].map((t, i) => {
            const isSelected = tossWinner === t;
            return (
              <TouchableOpacity
                key={i}
                style={[
                  styles.tossBtn,
                  isSelected && {
                    backgroundColor: accentColor,
                    borderColor: accentColor,
                  },
                ]}
                onPress={() => {
                  setTossWinner(t);
                  setTossWinnerId(i === 0 ? team1Id : team2Id);
                }}
              >
                <Text
                  style={[styles.tossBtnText, isSelected && { color: 'white' }]}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {isCricket && tossWinner && (
          <>
            <Text style={styles.subLabel}>{tossWinner} decided to?</Text>
            <View style={styles.tossRow}>
              {['Bat', 'Bowl'].map((choice, i) => {
                const isSelected = decision === choice;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.tossBtn,
                      isSelected && {
                        backgroundColor: '#10b981',
                        borderColor: '#10b981',
                      },
                    ]}
                    onPress={() => setDecision(choice)}
                  >
                    <Text
                      style={[
                        styles.tossBtnText,
                        isSelected && { color: 'white' },
                      ]}
                    >
                      {choice.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>MATCH CONFIGURATION</Text>
        {isCricket && (
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Overs</Text>
            <TextInput
              style={styles.smallInput}
              keyboardType="numeric"
              value={String(overs)}
              onChangeText={setOvers}
            />
          </View>
        )}
        {isFutsal && (
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Half Duration (Mins)</Text>
            <TextInput
              style={styles.smallInput}
              keyboardType="numeric"
              value={String(futsalHalfMins)}
              onChangeText={v => setFutsalHalfMins(Number(v))}
            />
          </View>
        )}
        {isVB && (
          <>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Sets to Win</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(vbSets)}
                onChangeText={v => setVbSets(Number(v))}
              />
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Points / Set</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(vbPointsPerSet)}
                onChangeText={v => setVbPointsPerSet(Number(v))}
              />
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Final Set Pts</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(vbFinalSetPoints)}
                onChangeText={v => setVbFinalSetPoints(Number(v))}
              />
            </View>
          </>
        )}
        {isBD && (
          <>
            <View style={styles.formatRow}>
              {['singles', 'doubles'].map(format => {
                const isSelected = bdFormat === format;
                return (
                  <TouchableOpacity
                    key={format}
                    style={[
                      styles.formatBtn,
                      isSelected && {
                        backgroundColor: accentColor,
                        borderColor: accentColor,
                      },
                    ]}
                    onPress={() => {
                      setBdFormat(format);
                      setTeam1Playing(new Set());
                      setTeam2Playing(new Set());
                    }}
                  >
                    <Text
                      style={[
                        styles.formatBtnText,
                        isSelected && { color: 'white' },
                      ]}
                    >
                      {format === 'singles' ? 'SINGLES' : 'DOUBLES'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Games to Win</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(bdGames)}
                onChangeText={v => setBdGames(Number(v))}
              />
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Points / Game</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(bdPointsPerGame)}
                onChangeText={v => setBdPointsPerGame(Number(v))}
              />
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Max Points (Cap)</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(bdMaxPoints)}
                onChangeText={v => setBdMaxPoints(Number(v))}
              />
            </View>
          </>
        )}
        {isTT && (
          <>
            <View style={styles.formatRow}>
              {['singles', 'doubles'].map(format => {
                const isSelected = ttFormat === format;
                return (
                  <TouchableOpacity
                    key={format}
                    style={[
                      styles.formatBtn,
                      isSelected && {
                        backgroundColor: accentColor,
                        borderColor: accentColor,
                      },
                    ]}
                    onPress={() => {
                      setTtFormat(format);
                      setTeam1Playing(new Set());
                      setTeam2Playing(new Set());
                    }}
                  >
                    <Text
                      style={[
                        styles.formatBtnText,
                        isSelected && { color: 'white' },
                      ]}
                    >
                      {format === 'singles' ? 'SINGLES' : 'DOUBLES'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Games to Win</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(ttGames)}
                onChangeText={v => setTtGames(Number(v))}
              />
            </View>
            <View style={styles.configRow}>
              <Text style={styles.configLabel}>Points / Game</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                value={String(ttPointsPerGame)}
                onChangeText={v => setTtPointsPerGame(Number(v))}
              />
            </View>
          </>
        )}
        {isTOW && (
          <View style={styles.configRow}>
            <Text style={styles.configLabel}>Total Rounds</Text>
            <TextInput
              style={styles.smallInput}
              keyboardType="numeric"
              value={String(towRounds)}
              onChangeText={v => setTowRounds(Number(v))}
            />
          </View>
        )}
        {isLudo && (
          <View style={styles.formatRow}>
            {['1v1', '2v2'].map(format => {
              const isSelected = ludoFormat === format;
              return (
                <TouchableOpacity
                  key={format}
                  style={[
                    styles.formatBtn,
                    isSelected && {
                      backgroundColor: accentColor,
                      borderColor: accentColor,
                    },
                  ]}
                  onPress={() => {
                    setLudoFormat(format);
                    setTeam1Playing(new Set());
                    setTeam2Playing(new Set());
                  }}
                >
                  <Text
                    style={[
                      styles.formatBtnText,
                      isSelected && { color: 'white' },
                    ]}
                  >
                    {format.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {isChess && (
          <View style={styles.formatRow}>
            {['1v1', '2v2'].map(format => {
              const isSelected = chessFormat === format;
              return (
                <TouchableOpacity
                  key={format}
                  style={[
                    styles.formatBtn,
                    isSelected && {
                      backgroundColor: accentColor,
                      borderColor: accentColor,
                    },
                  ]}
                  onPress={() => {
                    setChessFormat(format);
                    setTeam1Playing(new Set());
                    setTeam2Playing(new Set());
                  }}
                >
                  <Text
                    style={[
                      styles.formatBtnText,
                      isSelected && { color: 'white' },
                    ]}
                  >
                    {format.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>SCORER DETAILS</Text>
        <TextInput
          style={styles.input}
          placeholder="Scorer Username"
          value={scorerUsername}
          onChangeText={setScorerUsername}
          placeholderTextColor="#94a3b8"
        />
      </View>

      <TouchableOpacity
        style={[styles.mainStartBtn, { backgroundColor: accentColor }]}
        disabled={starting || !tossWinner || (isCricket && !decision)}
        onPress={() => {
          if (isCricket) handleStartMatch();
          else if (isFutsal)
            handleStartMatch({ halfDurationMins: futsalHalfMins });
          else if (isVB)
            handleStartMatch({
              sets: vbSets,
              pointsPerSet: vbPointsPerSet,
              finalSetPoints: vbFinalSetPoints,
            });
          else if (isBD)
            handleStartMatch({
              games: bdGames,
              pointsPerGame: bdPointsPerGame,
              finalGamePoints: bdMaxPoints,
            });
          else if (isTT)
            handleStartMatch({
              games: ttGames,
              pointsPerGame: ttPointsPerGame,
            });
          else if (isTOW) handleStartMatch({ rounds: towRounds });
          else if (isLudo) handleStartMatch({ matchFormat: ludoFormat });
          else if (isChess) handleStartMatch({ matchFormat: chessFormat });
          else handleStartMatch();
        }}
      >
        {starting ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.mainStartBtnText}>START MATCH</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.abandonBtn} onPress={handleAbandon}>
        <Text style={styles.abandonBtnText}>CANCEL SETUP</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    padding: 24,
    paddingTop: 48,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 1,
  },
  card: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 24,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    marginTop: -20,
  },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  teamBox: { flex: 1 },
  teamNameText: { fontSize: 16, fontWeight: '800', color: '#1e293b' },
  vsCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 12,
  },
  vsText: { color: 'white', fontWeight: '900', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  detailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 12,
    flex: 1,
    minWidth: (width - 80) / 2,
  },
  detailText: { marginLeft: 8 },
  detailLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  detailValue: { fontSize: 13, color: '#1e293b', fontWeight: '800' },
  section: { paddingHorizontal: 16, marginTop: 24 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  subLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  tossRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  tossBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: 'white',
    alignItems: 'center',
  },
  tossBtnText: { fontWeight: '800', fontSize: 14, color: '#64748b' },
  pickerSection: { marginBottom: 16 },
  pickerTitle: { fontSize: 14, fontWeight: '800', marginBottom: 8 },
  squadScroll: { flexDirection: 'row' },
  playerTag: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    marginRight: 8,
  },
  playerTagInactive: { backgroundColor: 'white', borderColor: '#e2e8f0' },
  playerTagText: { fontWeight: '700', fontSize: 13 },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  configLabel: { fontSize: 14, fontWeight: '700', color: '#475569' },
  formatRow: { flexDirection: 'row', gap: 12 },
  formatBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: 'white',
    alignItems: 'center',
  },
  formatBtnText: { fontWeight: '800', fontSize: 14, color: '#64748b' },
  smallInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    minWidth: 60,
    textAlign: 'center',
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },
  mainStartBtn: {
    margin: 16,
    padding: 18,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  mainStartBtnText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  abandonBtn: { alignSelf: 'center', marginBottom: 20 },
  abandonBtnText: {
    color: '#94a3b8',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 1,
  },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: '#ef4444', fontWeight: 'bold' },

  // Unauthorized Styles
  unauthorizedContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  iconCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  unauthorizedTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'center',
  },
  unauthorizedMessage: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
    fontWeight: '500',
  },
  backButton: {
    flexDirection: 'row',
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  formatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginBottom: 0,
    gap: 8,
  },
  formatBannerText: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
});

export default MatchScoreRouteScreen;
