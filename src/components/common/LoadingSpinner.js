import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

export default function LoadingSpinner({ size = 'medium', overlay = false }) {
  // ActivityIndicator typically supports 'small' and 'large'. 
  // We'll map 'small' to 'small', and both 'medium'/'large' to 'large'.
  const spinnerSize = size === 'small' ? 'small' : 'large';

  const spinner = (
    <ActivityIndicator size={spinnerSize} color="#E31212" />
  );

  if (overlay) {
    return (
      <View style={styles.overlay}>
        {spinner}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {spinner}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
    elevation: 50,
  },
  container: {
    paddingVertical: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
