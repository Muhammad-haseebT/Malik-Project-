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
  getPlayerRequestsByPlayerId,
  approvePlayerRequest,
  rejectPlayerRequest,
} from '../api/playerRequestApi';
import LoadingSpinner from './LoadingSpinner';

const PlayerRequests = ({ playerId }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const data = await getPlayerRequestsByPlayerId(playerId);
      setRequests(data);
    } catch (error) {
      console.error('Failed to fetch player requests:', error);
      Alert.alert('Error', 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (playerId) {
      fetchRequests();
    }
  }, [playerId]);

  const handleApprove = async id => {
    try {
      setLoading(true);
      await approvePlayerRequest(id);
      Alert.alert('Success', 'Request approved!');
      fetchRequests();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to approve request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async id => {
    try {
      setLoading(true);
      await rejectPlayerRequest(id);
      Alert.alert('Success', 'Request rejected.');
      fetchRequests();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to reject request.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  if (requests.length === 0) {
    return <Text style={styles.noData}>No pending requests.</Text>;
  }

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.info}>
        <Text style={styles.teamName}>{item.teamName || 'Unknown Team'}</Text>
        <Text style={styles.creatorName}>
          Creator: {item.teamCreatorName || 'Unknown'}
        </Text>
        <Text style={styles.status}>
          Status: <Text style={styles.statusValue}>{item.status}</Text>
        </Text>
      </View>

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
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  info: {
    flex: 1,
  },
  teamName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  creatorName: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 2,
  },
  status: {
    fontSize: 14,
    color: '#6b7280',
  },
  statusValue: {
    fontWeight: '500',
    color: '#374151',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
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
});

export default PlayerRequests;
