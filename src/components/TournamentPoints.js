import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { getTournamentPointsApi } from '../api/tournamentAPi';
import LoadingSpinner from './LoadingSpinner';

const TournamentPoints = ({ tournamentId }) => {
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchPoints = async () => {
      if (tournamentId) {
        try {
          setLoading(true);
          const response = await getTournamentPointsApi(tournamentId);
          setPoints(response.data || []);
        } catch (error) {
          console.error('Error fetching points table:', error);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchPoints();
  }, [tournamentId]);

  if (loading) return <LoadingSpinner />;

  if (!points || points.length === 0) {
    return (
      <View style={styles.noDataContainer}>
        <Text style={styles.noDataText}>No points data available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={[styles.headerCell, styles.teamCell]}>Team</Text>
            <Text style={styles.headerCell}>P</Text>
            <Text style={styles.headerCell}>W</Text>
            <Text style={styles.headerCell}>L</Text>
            <Text style={styles.headerCell}>Pts</Text>
            <Text style={styles.headerCell}>NRR</Text>
          </View>

          {/* Rows */}
          {points.map((team, index) => (
            <View
              key={team.teamId || index}
              style={[
                styles.row,
                index % 2 === 0 ? styles.evenRow : styles.oddRow,
              ]}
            >
              <Text style={[styles.cell, styles.teamCell]}>
                {team.teamName}
              </Text>
              <Text style={styles.cell}>{team.played}</Text>
              <Text style={[styles.cell, styles.winCell]}>{team.wins}</Text>
              <Text style={[styles.cell, styles.lossCell]}>{team.losses}</Text>
              <Text style={[styles.cell, styles.ptsCell]}>{team.points}</Text>
              <Text style={styles.cell}>{team.nrr}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    elevation: 2,
  },
  noDataContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
  },
  noDataText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#dc2626',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  evenRow: {
    backgroundColor: '#f9fafb',
  },
  oddRow: {
    backgroundColor: 'white',
  },
  headerCell: {
    color: 'white',
    fontWeight: 'bold',
    width: 50,
    textAlign: 'center',
    fontSize: 12,
  },
  cell: {
    color: '#374151',
    width: 50,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '500',
  },
  teamCell: {
    width: 120,
    textAlign: 'left',
    paddingLeft: 8,
  },
  winCell: {
    color: '#16a34a', // green-600
  },
  lossCell: {
    color: '#dc2626', // red-600
  },
  ptsCell: {
    fontWeight: 'bold',
    color: '#1f2937',
  },
});

export default TournamentPoints;
