import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';

const StatusFilter = ({ onFilter, selectedStatus }) => {
  const statuses = [
    { name: 'All', value: 'All' },
    { name: 'Live', value: 'LIVE' },
    { name: 'Upcoming', value: 'UPCOMING' },
    { name: 'Completed', value: 'COMPLETED' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {statuses.map(status => (
          <TouchableOpacity
            key={status.value}
            onPress={() => onFilter(status.value)}
            style={[
              styles.button,
              selectedStatus === status.value
                ? styles.selectedButton
                : styles.unselectedButton,
            ]}
          >
            <Text
              style={[
                styles.text,
                selectedStatus === status.value
                  ? styles.selectedText
                  : styles.unselectedText,
              ]}
            >
              {status.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  scrollContent: {
    paddingHorizontal: 0,
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectedButton: {
    backgroundColor: '#991b1b', // red-800
    borderColor: '#fca5a5',
  },
  unselectedButton: {
    backgroundColor: 'white',
  },
  text: {
    fontSize: 14,
    fontWeight: '500',
  },
  selectedText: {
    color: 'white',
  },
  unselectedText: {
    color: '#374151',
  },
});

export default StatusFilter;
