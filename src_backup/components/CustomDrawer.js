import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

export default function CustomDrawer({ navigation }) {
  const menuItem = (icon, label, screen, color = '#000') => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => navigation.navigate(screen)}
    >
      <Icon name={icon} size={22} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Profile Section */}
      <View style={styles.profile}>
        <Image
          source={require('../../assets/Logo.png')} // dummy avatar
          style={styles.avatar}
        />
        <Text style={styles.name}>Hussain Asghar</Text>
        <Icon name="pencil-outline" size={18} />
      </View>

      {/* Menu Items */}
      {menuItem('football-outline', 'Sports', 'Sports')}
      {menuItem('calendar-outline', 'Seasons', 'Seasons')}
      {menuItem('stats-chart-outline', 'Stats', 'Stats')}
      {menuItem('time-outline', 'Matches', 'Matches')}
      {menuItem('person-outline', 'Manage Account', 'ManageAccount')}
      {menuItem('checkmark-done-outline', 'My Scorer', 'MyScorer')}
      {menuItem('chatbubble-outline', 'Requests', 'Requests')}

      {/* Logout */}
      <TouchableOpacity style={styles.logout}>
        <Icon name="log-out-outline" size={22} color="red" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 50,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  label: {
    marginLeft: 15,
    fontSize: 15,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 30,
  },
  logoutText: {
    color: 'red',
    marginLeft: 15,
    fontSize: 15,
  },
});
