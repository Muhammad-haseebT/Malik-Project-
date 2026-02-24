// File: components/HOMEHEADER.js
import React from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, DrawerActions } from '@react-navigation/native';

const HomeHeader = () => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      {/* Menu button */}
      <TouchableOpacity
        onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
        style={styles.menuBtn}
      >
        <Icon name="menu" size={26} color="#fff" />
      </TouchableOpacity>

      {/* Search bar */}
      <View style={styles.searchBox}>
        <Icon name="search" size={18} color="#94A3B8" />
        <TextInput
          placeholder="Search matches, teams..."
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />
      </View>
    </View>
  );
};

export default HomeHeader;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  menuBtn: { marginRight: 10 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 25,
    paddingHorizontal: 12,
    height: 40,
  },
  input: { flex: 1, color: '#fff', marginLeft: 8, fontSize: 14 },
});
