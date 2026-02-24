import React, { useState, useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  TextInput,
} from 'react-native';

// ... (in styles)

import Icon from 'react-native-vector-icons/Ionicons';
import { handleRuns, handleUndo, handleEndInnings } from '../utils/scoring';
import { getPlayersByTeamId } from '../api/teamApi';
import { getScoreCard } from '../api/matchApi';
import { getData } from '../utils/storage';
import LoadingSpinner from './LoadingSpinner';
import { SOCKET_URL } from '../../config'; // Ensure this exists or use hardcoded/env

const CricketScoring = ({
  matchId,
  status,
  team1Id,
  team2Id,
  battingTeamId,
  team1Name,
  team2Name,
  battingTeamName,
  inningsId,
}) => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Scoring'); // Scoring, Scoreboard, Info
  const [user, setUser] = useState(null);

  // Player Selection State
  const [strikerId, setStrikerId] = useState(null);
  const [nonStrikerId, setNonStrikerId] = useState(null);
  const [bowlerId, setBowlerId] = useState(null);
  const [team1Players, setTeam1Players] = useState([]); // Players of batting team
  const [team2Players, setTeam2Players] = useState([]); // Players of bowling team

  // Modals
  const [playerSelectModal, setPlayerSelectModal] = useState(false);
  const [bowlerModal, setBowlerModal] = useState(false);

  // Refs
  const socketRef = useRef(null);
  const player1IdRef = useRef(null);
  const player2IdRef = useRef(null);

  // Data State
  const [data, setData] = useState({
    runs: 0,
    overs: 0,
    wickets: 0,
    balls: 0,
    status: 'LIVE',
    target: 0,
    extras: 0,
    teamId: team1Id,
    matchId: matchId,
    inningsId: inningsId,
    batsmanId: null,
    nonStrikerId: null,
    bowlerId: null,
    runsOnThisBall: 0,
    extrasThisBall: 0,
    extra: 0,
    extraType: null,
    event: null,
    eventType: null,
    dismissalType: null,
    isLegal: null,
    undo: false,
    four: false,
    six: false,
    firstInnings: true,
    crr: 0.0,
    rrr: 0.0,
    comment: null,
    batsman1Stats: null,
    batsman2Stats: null,
    bowlerStats: null,
    bowlerStats: null,
  });

  const navigationRef = useNavigation();
  // Extras & Out Modal State
  const [extraModalVisible, setExtraModalVisible] = useState(false);
  const [outModalVisible, setOutModalVisible] = useState(false);
  const [endInningsModalVisible, setEndInningsModalVisible] = useState(false);

  // Scorecard State
  const [team1Scorecard, setTeam1Scorecard] = useState({});
  const [team2Scorecard, setTeam2Scorecard] = useState({});

  // Extras State
  const [extraType, setExtraType] = useState(null);

  // Out Logic State
  const [outStep, setOutStep] = useState('TYPE'); // TYPE, CAUGHT, RUNOUT, BATSMAN
  const [dismissalType, setDismissalType] = useState(null);
  const [fielderId, setFielderId] = useState('');
  const [catchPlayerId, setCatchPlayerId] = useState(''); // For Caught (Out Player is almost always striker but logic might vary)
  const [outPlayerId, setOutPlayerId] = useState('');
  const [newBatsmanId, setNewBatsmanId] = useState('');
  const [runOutRuns, setRunOutRuns] = useState('0'); // String input for runs

  // Fetch User and Players
  useEffect(() => {
    const init = async () => {
      try {
        const userData = await getData('account');
        setUser(userData);
        await fetchTeamPlayers();
        setLoading(false);
      } catch (e) {
        console.error(e);
      }
    };
    init();
  }, []);

  const fetchTeamPlayers = async () => {
    try {
      console.log('Fetching players for:', battingTeamId, team1Id, team2Id);

      // battingTeamId is the one BATTING.
      // If we don't have battingTeamId, fallback to team1Id
      const currentBattingId = battingTeamId || team1Id;
      const battingPlayers = await getPlayersByTeamId(currentBattingId);

      // The other team is bowling
      const bowlingTeamId = currentBattingId == team1Id ? team2Id : team1Id;
      const bowlingPlayers = await getPlayersByTeamId(bowlingTeamId);

      console.log('Players Fetched:', {
        batting: battingPlayers?.length,
        bowling: bowlingPlayers?.length,
        battingTeamId: currentBattingId,
        bowlingTeamId: bowlingTeamId,
      });

      setTeam1Players(battingPlayers || []); // Batting Team Players
      setTeam2Players(bowlingPlayers || []); // Bowling Team Players
    } catch (error) {
      console.error('Error fetching players:', error);
      Alert.alert('Error', 'Failed to fetch players. Please restart match.');
    }
  };

  const fetchScorecard = async team => {
    try {
      let result;
      if (team === 1) {
        result = await getScoreCard(matchId, team1Id, team2Id);
        setTeam1Scorecard(result || {});
      } else {
        result = await getScoreCard(matchId, team2Id, team1Id);
        setTeam2Scorecard(result || {});
      }
    } catch (e) {
      console.error('Failed to fetch scorecard', e);
    }
  };

  // WebSocket Setup
  useEffect(() => {
    if (status === 'LIVE') {
      // Use config or fallback
      const url = `${SOCKET_URL || 'ws://10.0.2.2:8080/ws'}?matchId=${matchId}`;
      console.log('Connecting to WebSocket:', url);

      const ws = new WebSocket(url);

      ws.onopen = () => {
        console.log('Connected to WebSocket server');
        socketRef.current = ws;
      };

      ws.onmessage = event => {
        try {
          const receivedData = JSON.parse(event.data);
          console.log('Received data:', receivedData);
          const normalized = normalizeStats(receivedData);
          setData(normalized);
          handleModalLogic(normalized);
        } catch (e) {
          console.error('WebSocket message parsing error:', e);
        }
      };

      ws.onclose = () => {
        console.log('Disconnected from WebSocket');
        socketRef.current = null;
      };

      ws.onerror = error => {
        console.error('WebSocket error:', error);
      };

      return () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    }
  }, [matchId, status]);

  // Player Position Logic
  const normalizeStats = receivedData => {
    const stats1 = receivedData.batsman1Stats;
    const stats2 = receivedData.batsman2Stats;

    if (!player1IdRef.current && stats1?.playerId) {
      player1IdRef.current = stats1.playerId;
      player2IdRef.current = stats2?.playerId;
      return receivedData;
    }

    // Swap fix if backend swaps them
    if (
      stats1?.playerId != null &&
      stats2?.playerId != null &&
      stats1.playerId == player2IdRef.current &&
      stats2.playerId == player1IdRef.current
    ) {
      return {
        ...receivedData,
        batsman1Stats: stats2,
        batsman2Stats: stats1,
      };
    }
    return receivedData;
  };

  const handleModalLogic = receivedData => {
    if (receivedData.comment === 'End_Innings') {
      console.log('End Innings');
      setEndInningsModalVisible(true);
      setPlayerSelectModal(false);
      setBowlerModal(false);
      return;
    }

    // New Match / Innings Start
    if (
      receivedData.balls === 0 &&
      receivedData.overs === 0 &&
      receivedData.wickets === 0 &&
      receivedData.runs === 0
    ) {
      setPlayerSelectModal(true);
      setBowlerModal(false);
    }
    // New Over
    else if (receivedData.balls === 0 && receivedData.overs !== 0) {
      setPlayerSelectModal(false);
      setBowlerModal(true);
    } else {
      setPlayerSelectModal(false);
      setBowlerModal(false);
    }
  };

  const handleStartMatch = () => {
    let isError = false;
    let errorMsg = '';

    if (playerSelectModal) {
      if (!strikerId || !nonStrikerId || !bowlerId) {
        isError = true;
        errorMsg = 'Please select all 3 players.';
      }
    } else if (bowlerModal) {
      if (!bowlerId) {
        isError = true;
        errorMsg = 'Please select a bowler.';
      }
    }

    if (isError) {
      Alert.alert('Selection Required', errorMsg);
      return;
    }

    // Find Names for Immediate Update
    const striker = team1Players.find(p => p.id == strikerId);
    const nonStriker = team1Players.find(p => p.id == nonStrikerId);
    const bowler = team2Players.find(p => p.id == bowlerId);

    if (playerSelectModal) {
      player1IdRef.current = Number(strikerId);
      player2IdRef.current = Number(nonStrikerId);

      setData(prev => ({
        ...prev,
        batsmanId: Number(strikerId),
        nonStrikerId: Number(nonStrikerId),
        bowlerId: Number(bowlerId),
        // Immediate UI Update
        batsman1Stats: {
          playerId: Number(strikerId),
          playerName: striker ? striker.name : 'Striker',
          runs: 0,
          ballsFaced: 0,
          fours: 0,
          sixes: 0,
        },
        batsman2Stats: {
          playerId: Number(nonStrikerId),
          playerName: nonStriker ? nonStriker.name : 'Non-Striker',
          runs: 0,
          ballsFaced: 0,
          fours: 0,
          sixes: 0,
        },
        bowlerStats: {
          playerId: Number(bowlerId),
          playerName: bowler ? bowler.name : 'Bowler',
          ballsBowled: 0,
          wickets: 0,
          economy: 0,
          runsConceded: 0,
        },
      }));
    } else {
      // Bowler Change
      setData(prev => ({
        ...prev,
        bowlerId: Number(bowlerId),
        bowlerStats: {
          playerId: Number(bowlerId),
          playerName: bowler ? bowler.name : 'Bowler',
          ballsBowled: 0,
          wickets: 0,
          economy: 0,
          runsConceded: 0,
        },
      }));
    }

    setPlayerSelectModal(false);
    setBowlerModal(false);
  };

  const sendScore = (run, isRun = true) => {
    if (!socketRef.current) return;

    // For extras, we might need a modal, but for simplicity mapping basic runs
    const eventType = isRun ? run : '0'; // Placeholder

    // Using handleRuns helper
    const payload = handleRuns({ ...data }, run, 'run');

    // Explicitly set IDs
    payload.batsmanId = data.batsmanId;
    payload.bowlerId = data.bowlerId;

    socketRef.current.send(JSON.stringify(payload));
  };

  const sendUndo = () => {
    if (!socketRef.current) return;
    const payload = handleUndo({ ...data });
    socketRef.current.send(JSON.stringify(payload));
  };

  const handleExtraModal = type => {
    setExtraType(type);
    setExtraModalVisible(true);
  };

  const sendExtra = (value, type) => {
    if (!socketRef.current) return;
    const payload = {
      ...data, // Send current state
      event: value,
      eventType: type,
    };
    socketRef.current.send(JSON.stringify(payload));
    setExtraModalVisible(false);
  };

  const handleOutModal = () => {
    console.log('Opening Out Modal');
    console.log(
      'Team1 Players:',
      team1Players.length,
      team1Players.map(p => p.name),
    );
    console.log(
      'Team2 Players:',
      team2Players.length,
      team2Players.map(p => p.name),
    );
    console.log('StrikerId:', strikerId, 'NonStrikerId:', nonStrikerId);
    console.log('BattingTeamId:', battingTeamId, 'Team1Id:', team1Id);

    setOutModalVisible(true);
    setOutStep('TYPE');
    setDismissalType(null);
    setFielderId('');
    setOutPlayerId('');
    setNewBatsmanId('');
    setRunOutRuns('0');
  };

  const handleSubmitOut = () => {
    if (!socketRef.current) return;

    let payload = {
      eventType: 'wicket',
      event: runOutRuns || 0, // Runs usually 0 unless RunOut
    };

    // Common fields
    payload.dismissalType = dismissalType
      ? dismissalType.toLowerCase().replace(' ', '')
      : '';
    payload.newPlayerId = newBatsmanId;

    if (dismissalType === 'Caught') {
      payload.fielderId = fielderId;
      payload.outPlayerId = strikerId; // Usually striker is caught
    } else if (dismissalType === 'Run Out') {
      payload.fielderId = fielderId;
      payload.outPlayerId = outPlayerId;
      payload.runsOnThisBall = runOutRuns;
    } else if (dismissalType === 'Mankad') {
      payload.outPlayerId = nonStrikerId;
    } else {
      // Bowled, LBW, Stumped, etc.
      payload.outPlayerId = strikerId;
    }

    // Merge with current data state if needed by backend (React JS sends spread prev)
    // payload = { ...data, ...payload };
    // Wait, React JS implementation spreads `...prev` then overrides.
    // So we should do the same.
    const finalPayload = { ...data, ...payload };

    console.log('Sending Out:', finalPayload);
    socketRef.current.send(JSON.stringify(finalPayload));

    setOutModalVisible(false);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <View style={styles.container}>
      {/* Score Header */}
      <View style={styles.scoreHeader}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => navigationRef.goBack && navigationRef.goBack()}
            style={{ marginRight: 10 }}
          >
            <Icon name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Match Center</Text>
        </View>

        {activeTab === 'Scoring' && (
          <View style={styles.scoreBoardContainer}>
            <Text style={styles.teamName}>{battingTeamName}</Text>
            <Text style={styles.inningsText}>
              {data.firstInnings ? 'First Innings' : 'Second Innings'}
            </Text>
            <Text style={styles.excludeScore}>
              {data.runs}/{data.wickets}
            </Text>

            <View style={styles.divider} />

            <View style={styles.statsRow}>
              <Text style={styles.statText}>Extras {data.extra || 0}</Text>
              <Text style={styles.statText}>
                Overs {data.overs}.{data.balls}
              </Text>
              <Text style={styles.statText}>CRR {data.crr || '0.0'}</Text>
            </View>

            <View style={styles.divider} />
          </View>
        )}
      </View>

      <View style={styles.tabContainer}>
        {['Scoring', 'Scorecard', 'Balls', 'Info'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabBtn, activeTab === tab && styles.activeTabBtn]}
            onPress={() => {
              setActiveTab(tab);
              if (tab === 'Scorecard') {
                fetchScorecard(1);
              }
            }}
          >
            <Text style={styles.tabText}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'Scoring' && (
          <>
            {/* Batting Stats */}
            <View style={styles.statsCard}>
              <Text style={styles.sectionTitle}>Batting</Text>
              <View style={styles.tableHeader}>
                <Text style={[styles.col, styles.colName]}>Player</Text>
                <Text style={styles.col}>R</Text>
                <Text style={styles.col}>B</Text>
                <Text style={styles.col}>4s</Text>
                <Text style={styles.col}>6s</Text>
                <Text style={styles.col}>SR</Text>
              </View>
              {['batsman1Stats', 'batsman2Stats'].map(key => {
                const items = data[key];
                const isStriker = items?.playerId === data.batsmanId;
                return (
                  <View
                    key={key}
                    style={[styles.tableRow, isStriker && styles.activeRow]}
                  >
                    <Text style={[styles.col, styles.colName]}>
                      {items?.playerId === data.batsmanId && (
                        <Icon name="star" size={14} color="#eab308" />
                      )}
                      {items?.playerName ||
                        (key === 'batsman1Stats' ? 'Batsman 1' : 'Batsman 2')}
                    </Text>
                    <Text style={styles.col}>{items?.runs || 0}</Text>
                    <Text style={styles.col}>{items?.ballsFaced || 0}</Text>
                    <Text style={styles.col}>{items?.fours || 0}</Text>
                    <Text style={styles.col}>{items?.sixes || 0}</Text>
                    <Text style={styles.col}>
                      {items?.ballsFaced > 0
                        ? ((items.runs / items.ballsFaced) * 100).toFixed(1)
                        : '0.0'}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Bowling Stats */}
            <View style={styles.statsCard}>
              <Text style={styles.sectionTitle}>Bowling</Text>
              <View style={styles.tableHeader}>
                <Text style={[styles.col, styles.colName]}>Player</Text>
                <Text style={styles.col}>O</Text>
                <Text style={styles.col}>W</Text>
                <Text style={styles.col}>EC</Text>
                <Text style={styles.col}>RC</Text>
              </View>
              <View style={styles.tableRow}>
                <Text style={[styles.col, styles.colName]}>
                  {data.bowlerStats?.playerName || 'Bowler'}
                </Text>
                <Text style={styles.col}>
                  {data.bowlerStats?.ballsBowled != null
                    ? `${Math.floor(data.bowlerStats.ballsBowled / 6)}.${
                        data.bowlerStats.ballsBowled % 6
                      }`
                    : '0.0'}
                </Text>
                <Text style={styles.col}>{data.bowlerStats?.wickets || 0}</Text>
                <Text style={styles.col}>
                  {data.bowlerStats?.economy
                    ? data.bowlerStats.economy.toFixed(1)
                    : '0.0'}
                </Text>
                <Text style={styles.col}>
                  {data.bowlerStats?.runsConceded || 0}
                </Text>
              </View>
            </View>
          </>
        )}

        {activeTab === 'Scoring' && (
          <View style={styles.ballsTimeline}>
            {data.cricketBalls?.map((ball, index) => {
              let bgColor = '#eab308'; // Default Yellow
              let showEvent = ball.event;
              let showType = ball.eventType;

              const typeMap = {
                wicket: 'W',
                bye: 'B',
                legbye: 'LB',
                noball: 'NB',
                wide: 'WD',
              };

              if (ball.eventType === 'wicket') {
                bgColor = '#dc2626'; // Red
                showEvent = '';
                showType = 'W';
              } else if (
                ['bye', 'legbye', 'noball', 'wide'].includes(ball.eventType)
              ) {
                bgColor = '#2563eb'; // Blue
                showType = typeMap[ball.eventType];
              } else if (
                ball.eventType === 'run' ||
                ball.eventType === 'boundary'
              ) {
                bgColor = '#16a34a'; // Green
                showType = '';
              }

              return (
                <View
                  key={index}
                  style={[styles.ballCircle, { backgroundColor: bgColor }]}
                >
                  <Text style={styles.ballText}>
                    {showEvent}
                    {showEvent && showType ? ' ' : ''}
                    {showType}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Scorecard View */}
        {activeTab === 'Scorecard' && (
          <View>
            <View style={styles.scorecardTabs}>
              <TouchableOpacity
                style={[styles.scorecardTabBtn, { marginRight: 10 }]}
                onPress={() => fetchScorecard(1)}
              >
                <Text style={styles.scorecardTabText}>{team1Name}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.scorecardTabBtn}
                onPress={() => fetchScorecard(2)}
              >
                <Text style={styles.scorecardTabText}>{team2Name}</Text>
              </TouchableOpacity>
            </View>

            {/* Scorecard Table - Batting */}
            <View style={styles.statsCard}>
              <Text style={styles.sectionTitle}>Batters</Text>
              <View style={styles.tableHeader}>
                <Text style={[styles.col, styles.colName]}>Batter</Text>
                <Text style={styles.col}>R</Text>
                <Text style={styles.col}>B</Text>
                <Text style={styles.col}>4s</Text>
                <Text style={styles.col}>6s</Text>
                <Text style={styles.col}>SR</Text>
              </View>
              {team1Scorecard.batsmanScores?.map(player => (
                <View key={player.id} style={styles.tableRow}>
                  <Text style={[styles.col, styles.colName]}>
                    {player.name}
                  </Text>
                  <Text style={styles.col}>{player.runs}</Text>
                  <Text style={styles.col}>{player.balls}</Text>
                  <Text style={styles.col}>{player.fours}</Text>
                  <Text style={styles.col}>{player.sixes}</Text>
                  <Text style={styles.col}>{player.strikeRate}</Text>
                </View>
              ))}
            </View>

            {/* Scorecard Extras & Total */}
            <View style={styles.scorecardSummary}>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Extras</Text>
                <Text style={styles.summaryValue}>
                  {team1Scorecard.extras || 0}
                </Text>
              </View>
              <View style={[styles.summaryBox, styles.summaryTotal]}>
                <Text style={[styles.summaryLabel, { color: 'white' }]}>
                  Total
                </Text>
                <Text style={[styles.summaryValue, { color: 'white' }]}>
                  {team1Scorecard.totalRuns || 0}
                </Text>
              </View>
              <View style={styles.summaryBox}>
                <Text style={styles.summaryLabel}>Overs</Text>
                <Text style={styles.summaryValue}>
                  {team1Scorecard.overs || 0}.{team1Scorecard.balls || 0}
                </Text>
              </View>
            </View>

            {/* Scorecard Table - Bowling */}
            <View style={styles.statsCard}>
              <Text style={styles.sectionTitle}>Bowlers</Text>
              <View style={styles.tableHeader}>
                <Text style={[styles.col, styles.colName]}>Bowler</Text>
                <Text style={styles.col}>O</Text>
                <Text style={styles.col}>W</Text>
                <Text style={styles.col}>EC</Text>
                <Text style={styles.col}>RC</Text>
              </View>
              {team1Scorecard.bowlerScores?.map(player => (
                <View key={player.id} style={styles.tableRow}>
                  <Text style={[styles.col, styles.colName]}>
                    {player.name}
                  </Text>
                  <Text style={styles.col}>
                    {player.overs}.{player.ballsBowled}
                  </Text>
                  <Text style={styles.col}>{player.wickets}</Text>
                  <Text style={styles.col}>
                    {player.economy ? player.economy.toFixed(1) : '0.0'}
                  </Text>
                  <Text style={styles.col}>{player.runsConceded}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Controls - RED BACKGROUND */}
      {user?.role === 'ADMIN' && activeTab === 'Scoring' && (
        <View style={styles.redControlsContainer}>
          <View style={styles.controlsGrid}>
            {['1', '2', '3', '4', '6'].map(run => (
              <TouchableOpacity
                key={run}
                style={styles.whiteControlBtn}
                onPress={() => sendScore(run)}
              >
                <Text style={styles.redControlText}>{run}</Text>
              </TouchableOpacity>
            ))}

            {['LB', 'BYE', 'Wide', 'NB'].map(extra => (
              <TouchableOpacity
                key={extra}
                style={styles.whiteControlBtn}
                onPress={() => {
                  if (extra === 'Wide') handleExtraModal('wide');
                  else if (extra === 'NB') handleExtraModal('noball');
                  else if (extra === 'BYE') handleExtraModal('bye');
                  else if (extra === 'LB') handleExtraModal('legbye');
                }}
              >
                <Text style={[styles.redControlText, { fontSize: 14 }]}>
                  {extra}
                </Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.whiteControlBtn}
              onPress={() => sendScore('0')}
            >
              <Icon name="ellipse" size={10} color="#dc2626" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.whiteControlBtn} onPress={sendUndo}>
              <Text style={[styles.redControlText, { fontSize: 12 }]}>
                UNDO
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.whiteControlBtn}
              onPress={handleOutModal}
            >
              <Text style={styles.redControlText}>OUT</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Extras Modal */}
      <Modal
        visible={extraModalVisible}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.redModalContent]}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setExtraModalVisible(false)}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>

            <View style={styles.extrasGrid}>
              {extraType === 'noball' || extraType === 'wide'
                ? // 0 to 6 runs for WD/NB. React JS Logic: item.value is 1-7, sends item.value-1.
                  // So we display 0 (or empty) to 6.
                  [1, 2, 3, 4, 5, 6, 7].map(val => (
                    <TouchableOpacity
                      key={val}
                      style={styles.extraBtn}
                      onPress={() => sendExtra(val - 1, extraType)}
                    >
                      <Text style={styles.extraBtnText}>
                        {val - 1 === 0 ? '' : val - 1}{' '}
                        {extraType === 'wide' ? 'WD' : 'NB'}
                      </Text>
                    </TouchableOpacity>
                  ))
                : // 1 to 7 runs for B/LB. React JS Logic: item.value is 1-7, sends item.value.
                  [1, 2, 3, 4, 5, 6].map(val => (
                    <TouchableOpacity
                      key={val}
                      style={styles.extraBtn}
                      onPress={() => sendExtra(val, extraType)}
                    >
                      <Text style={styles.extraBtnText}>
                        {val} {extraType === 'bye' ? 'B' : 'LB'}
                      </Text>
                    </TouchableOpacity>
                  ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Player Selection Modal */}
      <Modal
        visible={playerSelectModal}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Opening Players</Text>

            <Text style={styles.label}>Striker</Text>
            <ScrollView style={styles.playerList}>
              {team1Players.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.playerOption,
                    strikerId == p.id && styles.selectedOption,
                  ]}
                  onPress={() => setStrikerId(p.id)}
                >
                  <Text style={styles.playerOptionText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Non-Striker</Text>
            <ScrollView style={styles.playerList}>
              {team1Players.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.playerOption,
                    nonStrikerId == p.id && styles.selectedOption,
                  ]}
                  onPress={() => setNonStrikerId(p.id)}
                >
                  <Text style={styles.playerOptionText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Bowler</Text>
            <ScrollView style={styles.playerList}>
              {team2Players.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.playerOption,
                    bowlerId == p.id && styles.selectedOption,
                  ]}
                  onPress={() => setBowlerId(p.id)}
                >
                  <Text style={styles.playerOptionText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={styles.modalBtn}
              onPress={handleStartMatch}
            >
              <Text style={styles.modalBtnText}>Start Match</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bowler Selection Modal */}
      <Modal visible={bowlerModal} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Next Bowler</Text>
            <ScrollView style={styles.playerList}>
              {team2Players.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.playerOption,
                    bowlerId == p.id && styles.selectedOption,
                  ]}
                  onPress={() => setBowlerId(p.id)}
                >
                  <Text style={styles.playerOptionText}>{p.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={handleStartMatch}
            >
              <Text style={styles.modalBtnText}>Start Over</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Out Modal */}
      <Modal visible={outModalVisible} transparent={true} animationType="slide">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              styles.redModalContent,
              { maxHeight: '90%' },
            ]}
          >
            {outStep === 'TYPE' && (
              <>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setOutModalVisible(false)}
                >
                  <Text style={styles.closeBtnText}>X</Text>
                </TouchableOpacity>

                <ScrollView contentContainerStyle={styles.extrasGrid}>
                  {[
                    'Bowled',
                    'Caught',
                    'LBW',
                    'Run Out',
                    'Stumped',
                    'Hit Wicket',
                    'Retired',
                    'Over The Fence',
                    'One Hand One Bounce',
                    'Mankad',
                  ].map(type => (
                    <TouchableOpacity
                      key={type}
                      style={styles.outTypeBtn}
                      onPress={() => {
                        setDismissalType(type);
                        if (type === 'Caught') setOutStep('CAUGHT');
                        else if (type === 'Run Out') setOutStep('RUNOUT');
                        else setOutStep('BATSMAN');
                      }}
                    >
                      <Text style={styles.outTypeBtnText}>{type}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            {/* CAUGHT Modal */}
            {outStep === 'CAUGHT' && (
              <View style={{ padding: 20, paddingTop: 60 }}>
                {/* Close Button */}
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    right: 20,
                    top: 20,
                    backgroundColor: 'white',
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    borderRadius: 8,
                    zIndex: 10,
                  }}
                  onPress={() => {
                    setOutStep('TYPE');
                    setFielderId('');
                    setNewBatsmanId('');
                  }}
                >
                  <Text
                    style={{
                      color: '#dc2626',
                      fontWeight: 'bold',
                      fontSize: 16,
                    }}
                  >
                    Close
                  </Text>
                </TouchableOpacity>

                {/* White Card Container */}
                <View
                  style={{
                    backgroundColor: 'white',
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 20,
                  }}
                >
                  {/* Fielder Selection */}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 12,
                    }}
                  >
                    Select Fielder
                  </Text>

                  <ScrollView style={{ maxHeight: 180, marginBottom: 20 }}>
                    {(battingTeamId == team1Id
                      ? team2Players
                      : team1Players
                    ).map(p => (
                      <TouchableOpacity
                        key={p.id}
                        style={{
                          padding: 14,
                          borderBottomWidth: 1,
                          borderBottomColor: '#e5e7eb',
                          backgroundColor:
                            fielderId == p.id ? '#fee2e2' : 'transparent',
                        }}
                        onPress={() => setFielderId(p.id)}
                      >
                        <Text
                          style={{
                            fontSize: 17,
                            color: '#dc2626',
                            fontWeight: fielderId == p.id ? 'bold' : '600',
                          }}
                        >
                          {p.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {/* New Batsman Selection */}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 12,
                      marginTop: 10,
                    }}
                  >
                    Select New Batsman
                  </Text>

                  <ScrollView style={{ maxHeight: 180 }}>
                    {(battingTeamId == team1Id ? team1Players : team2Players)
                      .filter(p => p.id != strikerId && p.id != nonStrikerId)
                      .map(p => (
                        <TouchableOpacity
                          key={p.id}
                          style={{
                            padding: 14,
                            borderBottomWidth: 1,
                            borderBottomColor: '#e5e7eb',
                            backgroundColor:
                              newBatsmanId == p.id ? '#fee2e2' : 'transparent',
                          }}
                          onPress={() => setNewBatsmanId(p.id)}
                        >
                          <Text
                            style={{
                              fontSize: 17,
                              color: '#dc2626',
                              fontWeight: newBatsmanId == p.id ? 'bold' : '600',
                            }}
                          >
                            {p.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </ScrollView>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={{
                    backgroundColor: 'white',
                    padding: 18,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                  onPress={handleSubmitOut}
                  disabled={!fielderId || !newBatsmanId}
                >
                  <Text
                    style={{
                      color: '#dc2626',
                      fontSize: 20,
                      fontWeight: 'bold',
                    }}
                  >
                    Submit
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* RUN OUT Modal */}
            {outStep === 'RUNOUT' && (
              <View style={{ padding: 20, paddingTop: 60 }}>
                {/* Close Button */}
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    right: 20,
                    top: 20,
                    backgroundColor: 'white',
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    borderRadius: 8,
                    zIndex: 10,
                  }}
                  onPress={() => {
                    setOutStep('TYPE');
                    setFielderId('');
                    setNewBatsmanId('');
                    setOutPlayerId('');
                    setRunOutRuns('0');
                  }}
                >
                  <Text
                    style={{
                      color: '#dc2626',
                      fontWeight: 'bold',
                      fontSize: 16,
                    }}
                  >
                    Close
                  </Text>
                </TouchableOpacity>

                {/* White Card Container */}
                <View
                  style={{
                    backgroundColor: 'white',
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 20,
                  }}
                >
                  {/* Runs Input */}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 12,
                    }}
                  >
                    Enter Runs
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: '#f9fafb',
                      borderWidth: 2,
                      borderColor: '#dc2626',
                      borderRadius: 8,
                      padding: 14,
                      fontSize: 18,
                      color: '#dc2626',
                      marginBottom: 20,
                    }}
                    placeholder="0"
                    placeholderTextColor="#fca5a5"
                    keyboardType="numeric"
                    value={runOutRuns}
                    onChangeText={setRunOutRuns}
                  />

                  {/* Fielder Selection */}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 12,
                    }}
                  >
                    Select Fielder
                  </Text>
                  <ScrollView style={{ maxHeight: 120, marginBottom: 20 }}>
                    {(battingTeamId == team2Id
                      ? team1Players
                      : team2Players
                    ).map(p => (
                      <TouchableOpacity
                        key={p.id}
                        style={{
                          padding: 14,
                          borderBottomWidth: 1,
                          borderBottomColor: '#e5e7eb',
                          backgroundColor:
                            fielderId == p.id ? '#fee2e2' : 'transparent',
                        }}
                        onPress={() => setFielderId(p.id)}
                      >
                        <Text
                          style={{
                            fontSize: 17,
                            color: '#dc2626',
                            fontWeight: fielderId == p.id ? 'bold' : '600',
                          }}
                        >
                          {p.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {/* Out Player Selection */}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 12,
                    }}
                  >
                    Select Out Player
                  </Text>
                  <View style={{ marginBottom: 20 }}>
                    <TouchableOpacity
                      style={{
                        padding: 14,
                        borderBottomWidth: 1,
                        borderBottomColor: '#e5e7eb',
                        backgroundColor:
                          outPlayerId == strikerId ? '#fee2e2' : 'transparent',
                      }}
                      onPress={() => setOutPlayerId(strikerId)}
                    >
                      <Text
                        style={{
                          fontSize: 17,
                          color: '#dc2626',
                          fontWeight: outPlayerId == strikerId ? 'bold' : '600',
                        }}
                      >
                        {battingTeamId == team1Id
                          ? team1Players.find(p => p.id == strikerId)?.name ||
                            'Striker'
                          : team2Players.find(p => p.id == strikerId)?.name ||
                            'Striker'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{
                        padding: 14,
                        borderBottomWidth: 1,
                        borderBottomColor: '#e5e7eb',
                        backgroundColor:
                          outPlayerId == nonStrikerId
                            ? '#fee2e2'
                            : 'transparent',
                      }}
                      onPress={() => setOutPlayerId(nonStrikerId)}
                    >
                      <Text
                        style={{
                          fontSize: 17,
                          color: '#dc2626',
                          fontWeight:
                            outPlayerId == nonStrikerId ? 'bold' : '600',
                        }}
                      >
                        {battingTeamId == team1Id
                          ? team1Players.find(p => p.id == nonStrikerId)
                              ?.name || 'Non-Striker'
                          : team2Players.find(p => p.id == nonStrikerId)
                              ?.name || 'Non-Striker'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* New Batsman Selection */}
                  <Text
                    style={{
                      fontSize: 20,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 12,
                    }}
                  >
                    Select New Batsman
                  </Text>
                  <ScrollView style={{ maxHeight: 120 }}>
                    {(battingTeamId == team1Id ? team1Players : team2Players)
                      .filter(p => p.id != strikerId && p.id != nonStrikerId)
                      .map(p => (
                        <TouchableOpacity
                          key={p.id}
                          style={{
                            padding: 14,
                            borderBottomWidth: 1,
                            borderBottomColor: '#e5e7eb',
                            backgroundColor:
                              newBatsmanId == p.id ? '#fee2e2' : 'transparent',
                          }}
                          onPress={() => setNewBatsmanId(p.id)}
                        >
                          <Text
                            style={{
                              fontSize: 17,
                              color: '#dc2626',
                              fontWeight: newBatsmanId == p.id ? 'bold' : '600',
                            }}
                          >
                            {p.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </ScrollView>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={{
                    backgroundColor: 'white',
                    padding: 18,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                  onPress={handleSubmitOut}
                  disabled={!fielderId || !outPlayerId || !newBatsmanId}
                >
                  <Text
                    style={{
                      color: '#dc2626',
                      fontSize: 20,
                      fontWeight: 'bold',
                    }}
                  >
                    Submit
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* BATSMAN Modal (for Bowled, LBW, Stumped, etc.) */}
            {outStep === 'BATSMAN' && (
              <View style={{ padding: 20, paddingTop: 60 }}>
                {/* Close Button */}
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    right: 20,
                    top: 20,
                    backgroundColor: 'white',
                    paddingVertical: 10,
                    paddingHorizontal: 20,
                    borderRadius: 8,
                    zIndex: 10,
                  }}
                  onPress={() => {
                    setOutStep('TYPE');
                    setNewBatsmanId('');
                  }}
                >
                  <Text
                    style={{
                      color: '#dc2626',
                      fontWeight: 'bold',
                      fontSize: 16,
                    }}
                  >
                    Close
                  </Text>
                </TouchableOpacity>

                {/* White Card Container */}
                <View
                  style={{
                    backgroundColor: 'white',
                    borderRadius: 12,
                    padding: 20,
                    marginBottom: 20,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 24,
                      fontWeight: 'bold',
                      color: '#dc2626',
                      marginBottom: 20,
                      textAlign: 'center',
                    }}
                  >
                    Select New Batsman
                  </Text>

                  <ScrollView style={{ maxHeight: 350 }}>
                    {(battingTeamId == team1Id ? team1Players : team2Players)
                      .filter(p => p.id != strikerId && p.id != nonStrikerId)
                      .map(p => (
                        <TouchableOpacity
                          key={p.id}
                          style={{
                            padding: 16,
                            borderBottomWidth: 1,
                            borderBottomColor: '#e5e7eb',
                            backgroundColor:
                              newBatsmanId == p.id ? '#fee2e2' : 'transparent',
                          }}
                          onPress={() => setNewBatsmanId(p.id)}
                        >
                          <Text
                            style={{
                              fontSize: 18,
                              color: '#dc2626',
                              fontWeight: newBatsmanId == p.id ? 'bold' : '600',
                            }}
                          >
                            {p.name}
                          </Text>
                        </TouchableOpacity>
                      ))}

                    {(battingTeamId == team1Id
                      ? team1Players
                      : team2Players
                    ).filter(p => p.id != strikerId && p.id != nonStrikerId)
                      .length === 0 && (
                      <Text
                        style={{
                          color: '#dc2626',
                          padding: 20,
                          textAlign: 'center',
                          fontSize: 16,
                        }}
                      >
                        No players available
                      </Text>
                    )}
                  </ScrollView>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={{
                    backgroundColor: 'white',
                    padding: 18,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                  onPress={handleSubmitOut}
                  disabled={!newBatsmanId}
                >
                  <Text
                    style={{
                      color: '#dc2626',
                      fontSize: 20,
                      fontWeight: 'bold',
                    }}
                  >
                    Submit
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* End Innings Modal */}
      <Modal
        visible={endInningsModalVisible}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.redModalContent]}>
            <Text
              style={{
                color: 'white',
                fontSize: 24,
                fontWeight: 'bold',
                textAlign: 'center',
                marginBottom: 20,
              }}
            >
              End Innings Confirmation
            </Text>
            <View style={{ flexDirection: 'column', gap: 10 }}>
              <TouchableOpacity
                style={{
                  backgroundColor: 'white',
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
                onPress={() => {
                  if (socketRef.current) {
                    socketRef.current.send(
                      JSON.stringify(handleEndInnings({ ...data })),
                    );
                  }
                  setEndInningsModalVisible(false);
                }}
              >
                <Text
                  style={{ color: '#dc2626', fontSize: 20, fontWeight: 'bold' }}
                >
                  End Innings
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  backgroundColor: 'white',
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
                onPress={() => {
                  sendUndo();
                  setData(prev => ({ ...prev, eventType: '' }));
                  setEndInningsModalVisible(false);
                }}
              >
                <Text
                  style={{ color: '#dc2626', fontSize: 20, fontWeight: 'bold' }}
                >
                  Undo
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  outTypeBtnText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  runInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    fontSize: 18,
    color: '#dc2626',
    marginBottom: 10,
  },

  stepContainer: { flex: 1, marginTop: 10 },

  container: { flex: 1, backgroundColor: '#f3f4f6' },
  scoreHeader: {
    backgroundColor: '#dc2626',
    padding: 16,
    elevation: 4,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  scoreBoardContainer: {
    alignItems: 'center',
  },
  teamName: { color: 'white', fontSize: 28, fontWeight: 'bold' },
  inningsText: { color: 'white', fontSize: 16, fontWeight: '600' },
  excludeScore: {
    color: 'white',
    fontSize: 48,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
    width: '100%',
    marginVertical: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  statText: { color: 'white', fontSize: 18, fontWeight: '600' },

  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#f3f4f6',
  },
  tabBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    marginHorizontal: 4,
    minWidth: 80,
    alignItems: 'center',
  },
  tabText: { color: 'white', fontWeight: 'bold' },
  activeTabBtn: { backgroundColor: '#b91c1c' }, // Darker red

  scrollContent: { padding: 16 },

  // Stats Card
  statsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#dc2626',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 8,
    marginBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  activeRow: { backgroundColor: '#fef2f2' },
  col: { flex: 1, textAlign: 'center', color: '#374151', fontSize: 14 },
  colName: { flex: 3, textAlign: 'left', fontWeight: 'bold' },

  // Controls
  redControlsContainer: {
    backgroundColor: '#dc2626',
    padding: 2,
  },
  controlsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    padding: 8,
  },
  whiteControlBtn: {
    width: '18%',
    margin: '1%',
    backgroundColor: 'white',
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    elevation: 2,
  },
  redControlText: { fontSize: 20, fontWeight: 'bold', color: '#dc2626' },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    maxHeight: '80%',
  },
  redModalContent: {
    backgroundColor: '#dc2626',
  },
  closeBtn: {
    alignSelf: 'flex-end',
    padding: 8,
  },
  closeBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  extrasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
  },
  extraBtn: {
    width: '30%',
    height: 80,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginBottom: 10,
  },
  extraBtnText: { color: '#dc2626', fontSize: 24, fontWeight: 'bold' },

  outTypeBtn: {
    width: '30%',
    height: 70,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginBottom: 10,
  },
  outTypeBtnText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  runInput: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    fontSize: 18,
    color: '#dc2626',
    marginBottom: 10,
  },

  stepContainer: { flex: 1, marginTop: 10 },
  stepLabel: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 8,
  },
  stepList: { maxHeight: 200, marginBottom: 10 },
  stepOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.3)',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepOptionText: { color: 'white', fontSize: 16 },
  selectedText: { fontWeight: 'bold', fontSize: 18 },

  stepOptionBox: {
    flex: 1,
    backgroundColor: 'white',
    padding: 16,
    margin: 4,
    alignItems: 'center',
    borderRadius: 8,
  },
  selectedBox: {
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: 'white',
  },
  boxText: { color: '#dc2626', fontWeight: 'bold' },

  submitOutBtn: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
    height: 60,
  },
  submitOutBtnText: { color: '#dc2626', fontSize: 20, fontWeight: 'bold' },

  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
    marginBottom: 8,
  },
  playerList: { maxHeight: 150, marginBottom: 12 },
  playerOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  selectedOption: { backgroundColor: '#fee2e2' },
  playerOptionText: { fontSize: 16, color: '#374151' },
  modalBtn: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  modalBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  // Picker Wrapper (Dropdown style)
  pickerWrapper: {
    backgroundColor: 'white',
    borderRadius: 12,
    maxHeight: 120,
    overflow: 'hidden',
    minHeight: 120,
  },
  pickerScroll: {
    maxHeight: 120,
  },
  pickerOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    minHeight: 50,
  },
  pickerOptionText: {
    fontSize: 18,
    color: '#dc2626',
    fontWeight: '600',
  },
  selectedPickerText: {
    fontWeight: 'bold',
    color: '#b91c1c',
  },
  newPickerScroll: {
    padding: 10,
  },

  // Scorecard Styles
  scorecardTabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  scorecardTabBtn: {
    backgroundColor: '#dc2626',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    elevation: 2,
  },
  scorecardTabText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  scorecardSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#eab308',
  },
  summaryTotal: {
    backgroundColor: '#dc2626',
    borderLeftWidth: 0,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },

  // Balls Timeline Styles
  ballsTimeline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  ballCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  ballText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default CricketScoring;
