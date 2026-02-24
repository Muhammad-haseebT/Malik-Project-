import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getTeamRequests,
  approveTeamRequest,
  rejectTeamRequest,
} from '../api/teamApi';
import LoadingSpinner from './LoadingSpinner';

const AdminTeamRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const fetchRequests = async () => {
    try {
      const data = await getTeamRequests();
      setRequests(data);
    } catch (error) {
      console.error('Failed to fetch team requests:', error);
      Alert.alert('Error', 'Failed to load team requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleApprove = async id => {
    try {
      await approveTeamRequest(id);
      Alert.alert('Success', 'Team approved!');
      fetchRequests();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to approve team.');
    }
  };

  const handleReject = async id => {
    try {
      await rejectTeamRequest(id);
      Alert.alert('Success', 'Team rejected.');
      fetchRequests();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to reject team.');
    }
  };

  const toggleExpand = id => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (loading) return <LoadingSpinner />;

  if (requests.length === 0) {
    return <Text style={styles.noData}>No pending team requests.</Text>;
  }

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <TouchableOpacity
        onPress={() => toggleExpand(item.requestId)}
        style={styles.cardHeader}
      >
        <View style={styles.headerInfo}>
          <Text style={styles.teamName}>{item.teamName}</Text>
          <Icon
            name={expandedId === item.requestId ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#374151"
          />
        </View>
        <Text style={styles.captainName}>
          Captain: {item.CaptainName || 'N/A'}
        </Text>

        {item.status?.toUpperCase() === 'PENDING' && (
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => handleApprove(item.requestId)}
              style={[styles.actionButton, styles.approveButton]}
            >
              <Icon name="checkmark" size={20} color="#166534" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleReject(item.requestId)}
              style={[styles.actionButton, styles.rejectButton]}
            >
              <Icon name="close" size={20} color="#dc2626" />
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>

      {expandedId === item.requestId && (
        <View style={styles.expandedContent}>
          <Text style={styles.playersTitle}>Team Players:</Text>
          {item.players && item.players.length > 0 ? (
            item.players.map((player, index) => (
              <View key={index} style={styles.playerRow}>
                <Text style={styles.playerName}>{player.name}</Text>
                <Text style={styles.playerUsername}>@{player.username}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.noPlayers}>No players listed.</Text>
          )}
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      data={requests}
      keyExtractor={item => item.requestId.toString()}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: 20,
  },
  noData: {
    textAlign: 'center',
    marginTop: 20,
    color: '#6b7280',
    fontSize: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
    elevation: 2,
  },
  cardHeader: {
    padding: 16,
  },
  headerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  teamName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  captainName: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#dcfce7',
  },
  rejectButton: {
    backgroundColor: '#fee2e2',
  },
  expandedContent: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  playersTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 8,
  },
  playerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  playerName: {
    fontSize: 14,
    color: '#4b5563',
  },
  playerUsername: {
    fontSize: 12,
    color: '#9ca3af',
  },
  noPlayers: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
});

export default AdminTeamRequests;
