import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/FontAwesome5'; // Using FA5 to match web icons
import { clearAll, getData } from '../utils/storage';

const CustomDrawerContent = ({ navigation, ...props }) => {
  const [username, setUsername] = useState('Guest');

  useEffect(() => {
    const fetchUser = async () => {
      const data = await getData('account');
      if (data?.username) {
        setUsername(data.name);
      }
    };
    fetchUser();
  }, []);

  const handleLogout = async () => {
    await clearAll();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }], // Reset to Auth stack
    });
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
    >
      {/* User Header */}
      <View style={styles.header}>
        <Icon name="user-circle" size={50} color="#374151" />
        <Text style={styles.username}>{username}</Text>
      </View>

      {/* Menu Items */}
      <View style={styles.menuItems}>
        <DrawerItem
          label="Sports"
          icon={({ color, size }) => (
            <Icon name="futbol" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('Sports')}
        />
        <DrawerItem
          label="Seasons"
          icon={({ color, size }) => (
            <Icon name="calendar-alt" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('Seasons')}
        />
        <DrawerItem
          label="Stats"
          icon={({ color, size }) => (
            <Icon name="chart-bar" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('Stats')}
        />
        <DrawerItem
          label="Matches"
          icon={({ color, size }) => (
            <Icon name="list-alt" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('Matches')}
        />
        <DrawerItem
          label="Manage Account"
          icon={({ color, size }) => (
            <Icon name="user-shield" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('ManageAccounts')}
        />
        <DrawerItem
          label="My Scorer"
          icon={({ color, size }) => (
            <Icon name="clipboard-list" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('MyScorer')}
        />
        <DrawerItem
          label="Requests"
          icon={({ color, size }) => (
            <Icon name="clipboard-list" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('Request')}
        />
      </View>

      {/* Logout */}
      <View style={styles.footer}>
        <DrawerItem
          label="Logout"
          labelStyle={{ color: 'red' }}
          icon={({ color, size }) => (
            <Icon name="sign-out-alt" color="red" size={size} />
          )}
          onPress={handleLogout}
        />
      </View>
    </DrawerContentScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 20,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    alignItems: 'center',
    flexDirection: 'row',
  },
  username: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 15,
    color: '#1f2937',
  },
  menuItems: {
    marginTop: 10,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 20,
  },
});

export default CustomDrawerContent;
