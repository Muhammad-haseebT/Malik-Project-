import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getData } from '../utils/storage';
import AdminTeamRequests from '../components/features/requests/AdminTeamRequests';
import PlayerRequests from '../components/features/requests/PlayerRequests';
import LoadingSpinner from '../components/common/LoadingSpinner';

const RequestScreen = () => {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      try {
        const account = await getData('account');
        if (account) {
          setUser(account);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };
    checkUser();
  }, []);

  if (loading) return <LoadingSpinner />;

  if (!user) {
    return (
      <View style={styles.centerContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.message}>Please log in to view requests.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <Text style={styles.header}>Requests</Text>

      <View style={styles.content}>
        {user.role === 'ADMIN' ? (
          <AdminTeamRequests />
        ) : (
          <PlayerRequests playerId={user.playerId} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#dc2626',
    borderRadius: 20,
    padding: 8,
    zIndex: 10,
    elevation: 5,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'center',
    marginVertical: 20,
  },
  content: {
    flex: 1,
  },
  message: {
    fontSize: 18,
    color: '#6b7280',
  },
});

export default RequestScreen;
