import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import CricketScoring from '../components/CricketScoring';
import { startMatch } from '../api/matchApi';
import { getData } from '../utils/storage';
// Assuming you might have a generic Header component, or just use View
// import Header from '../components/Header';

const MatchDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { match } = route.params || {};

  // Local state for Toss/Decision (Pre-Match)
  const [tossWinner, setTossWinner] = useState(null);
  const [decision, setDecision] = useState(null);
  const [matchStatus, setMatchStatus] = useState(match?.status || 'UPCOMING');

  // Derived from match object
  // Note: match object structure might vary, verify with API response
  const team1Name = match?.team1Name || 'Team 1';
  const team2Name = match?.team2Name || 'Team 2';
  const isLive = matchStatus === 'LIVE';

  const handleStartMatch = async () => {
    if (!tossWinner || !decision) {
      Alert.alert('Required', 'Please select Toss Winner and Decision');
      return;
    }

    try {
      const account = await getData('account');
      if (!account) {
        Alert.alert('Error', 'You must be logged in to start a match.');
        return;
      }

      const matchData = {
        decision: decision, // "Bat" or "Bowl"
        sportId: match.sportId,
        tossWinnerId:
          tossWinner === team1Name
            ? match.team1Id || match.team1?.id
            : match.team2Id || match.team2?.id,
        scorerId: account.username,
        team1Id: match.team1Id,
        team2Id: match.team2Id,
      };

      console.log('Starting Match with:', matchData);
      await startMatch(match.id, matchData);
      setMatchStatus('LIVE');
    } catch (error) {
      console.error('Error starting match:', error);
      Alert.alert(
        'Error',
        'Failed to start match. ' + (error.response?.data || error.message),
      );
    }
  };

  if (!match) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>No match details found.</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isLive) {
    return (
      <CricketScoring
        matchId={match.id}
        status={matchStatus}
        team1Id={match.team1Id}
        team2Id={match.team2Id}
        battingTeamId={match.battingTeamId || match.team1Id} // Default or computed
        team1Name={team1Name}
        team2Name={team2Name}
        battingTeamName={match.battingTeamName || team1Name}
        inningsId={match.inningsId || 1}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Match Setup</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Match Info Card */}
        <View style={styles.card}>
          <View style={styles.vsContainer}>
            <View style={styles.teamBadge}>
              <Text style={styles.teamInitials}>
                {team1Name.substring(0, 2).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.vsText}>VS</Text>
            <View style={[styles.teamBadge, styles.blueBadge]}>
              <Text style={[styles.teamInitials, styles.blueText]}>
                {team2Name.substring(0, 2).toUpperCase()}
              </Text>
            </View>
          </View>
          <View style={styles.detailsGrid}>
            <DetailItem icon="location" label="Venue" value={match.venue} />
            <DetailItem icon="calendar" label="Date" value={match.date} />
            <DetailItem icon="time" label="Time" value={match.time} />
            <DetailItem
              icon="information-circle"
              label="Overs"
              value={match.overs || 20}
            />
          </View>
        </View>

        {/* Toss Section */}
        <Text style={styles.sectionHeader}>WHO WON THE TOSS?</Text>
        <View style={styles.choiceContainer}>
          {[team1Name, team2Name].map(team => (
            <TouchableOpacity
              key={team}
              style={[
                styles.choiceBtn,
                tossWinner === team && styles.activeChoiceBtn,
              ]}
              onPress={() => setTossWinner(team)}
            >
              <Text
                style={[
                  styles.choiceText,
                  tossWinner === team && styles.activeChoiceText,
                ]}
              >
                {team}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Decision Section */}
        {tossWinner && (
          <>
            <Text style={styles.sectionHeader}>
              {tossWinner.toUpperCase()} DECIDED TO?
            </Text>
            <View style={styles.choiceContainer}>
              {['Bat', 'Bowl'].map(d => (
                <TouchableOpacity
                  key={d}
                  style={[
                    styles.choiceBtn,
                    decision === d && styles.activeChoiceBtnGreen,
                  ]}
                  onPress={() => setDecision(d)}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      decision === d && styles.activeChoiceText,
                    ]}
                  >
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Actions */}
        <TouchableOpacity
          style={[
            styles.startBtn,
            (!tossWinner || !decision) && styles.disabledBtn,
          ]}
          onPress={handleStartMatch}
          disabled={!tossWinner || !decision}
        >
          <Text style={styles.startBtnText}>START MATCH</Text>
          <Icon name="arrow-forward" size={20} color="white" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.abandonBtn}
          onPress={() => Alert.alert('Coming Soon')}
        >
          <Icon name="warning" size={18} color="#ef4444" />
          <Text style={styles.abandonBtnText}>ABANDON MATCH</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const DetailItem = ({ icon, label, value }) => (
  <View style={styles.detailItem}>
    <Icon name={icon} size={16} color="#dc2626" />
    <View style={{ marginLeft: 8 }}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value || '-'}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#dc2626',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
  },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  content: { padding: 16 },
  card: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
  },
  vsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  teamBadge: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  blueBadge: { backgroundColor: '#dbeafe', borderColor: '#bfdbfe' },
  teamInitials: { fontSize: 24, fontWeight: 'bold', color: '#dc2626' },
  blueText: { color: '#2563eb' },
  vsText: { marginHorizontal: 16, fontWeight: '900', color: '#9ca3af' },
  detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  detailItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 8,
    borderRadius: 8,
  },
  detailLabel: {
    fontSize: 10,
    color: '#9ca3af',
    textTransform: 'uppercase',
    fontWeight: 'bold',
  },
  detailValue: { fontSize: 12, fontWeight: '600', color: '#374151' },

  sectionHeader: {
    fontSize: 12,
    fontWeight: '900',
    color: '#9ca3af',
    marginBottom: 8,
    marginTop: 8,
  },
  choiceContainer: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  choiceBtn: {
    flex: 1,
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#f3f4f6',
  },
  activeChoiceBtn: { backgroundColor: '#dc2626', borderColor: '#dc2626' },
  activeChoiceBtnGreen: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  choiceText: { fontWeight: 'bold', color: '#6b7280' },
  activeChoiceText: { color: 'white' },

  startBtn: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    marginBottom: 12,
  },
  disabledBtn: { backgroundColor: '#d1d5db', elevation: 0 },
  startBtnText: { color: 'white', fontWeight: 'bold', marginRight: 8 },

  abandonBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  abandonBtnText: { color: '#ef4444', fontWeight: 'bold', marginLeft: 8 },
  errorText: { marginBottom: 20, fontSize: 16, color: '#666' },
  backBtn: { padding: 10, backgroundColor: '#dc2626', borderRadius: 8 },
  backBtnText: { color: 'white' },
});

export default MatchDetailsScreen;
