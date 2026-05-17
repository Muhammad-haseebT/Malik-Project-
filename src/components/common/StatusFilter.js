import React from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View } from 'react-native';

const statuses = [
  { label: "All", value: "All" },
  { label: "Upcoming", value: "UPCOMING" },
  { label: "Live", value: "LIVE" },
  { label: "Completed", value: "COMPLETED" },
];

export default function StatusFilter({ onFilter, selectedStatus }) {
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {statuses.map((status) => {
          const isSelected = selectedStatus === status.value;
          return (
            <TouchableOpacity
              key={status.value}
              onPress={() => onFilter(status.value)}
              style={[
                styles.button,
                isSelected ? styles.buttonSelected : styles.buttonUnselected
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.buttonText,
                  isSelected ? styles.textSelected : styles.textUnselected
                ]}
              >
                {status.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    marginBottom: 24,
  },
  scrollContent: {
    paddingHorizontal: 8,
  },
  button: {
    minWidth: 80,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  buttonSelected: {
    backgroundColor: '#991b1b', // red-800
    borderWidth: 2,
    borderColor: '#fca5a5', // ring-red-300
  },
  buttonUnselected: {
    backgroundColor: '#dc2626', // red-600
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  textSelected: {
    color: '#ffffff',
  },
  textUnselected: {
    color: '#ffffff',
  },
});
