import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const ManageAccount = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sports Screen</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A', // Aapki theme ka color
  },
  text: {
    color: '#FFFFFF',
    fontSize: 20,
  },
});

// Yeh line sab se zaroori hai
export default ManageAccount;
