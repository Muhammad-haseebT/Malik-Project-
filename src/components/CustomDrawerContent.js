import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/FontAwesome5';
import { clearAll, getData, storeData } from '../utils/storage';
import { launchImageLibrary } from 'react-native-image-picker';
import { uploadProfilePhoto } from '../api/accountsApi';
import PlayerInfoSheet from './layout/PlayerInfoSheet';

const CustomDrawerContent = ({ navigation, ...props }) => {
  const [username, setUsername] = useState('Guest');
  const [role, setRole] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [account, setAccount] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [playerInfoOpen, setPlayerInfoOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      const data = await getData('account');
      if (data) {
        setAccount(data);
        setUsername(data.name || 'User');
        setRole(data.role?.toUpperCase() || '');
        setProfilePhotoUrl(data.profilePhotoUrl || null);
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

  const handlePhotoUpload = async () => {
    if (!account?.id) return;
    
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, async (response) => {
      if (response.didCancel) return;
      if (response.errorCode) {
        console.error('ImagePicker Error: ', response.errorMessage);
        return;
      }
      
      const file = response.assets?.[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.fileName || 'profile.jpg'
      });

      try {
        setUploading(true);
        const res = await uploadProfilePhoto(account.id, formData);
        const newPhotoUrl = res.data.profilePhotoUrl;
        
        setProfilePhotoUrl(newPhotoUrl);
        const updatedAccount = { ...account, profilePhotoUrl: newPhotoUrl };
        setAccount(updatedAccount);
        await storeData('account', updatedAccount);
      } catch (err) {
        console.error('Error uploading photo', err);
      } finally {
        setUploading(false);
      }
    });
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
    >
      {/* User Header */}
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          {profilePhotoUrl ? (
            <Image source={{ uri: profilePhotoUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarFallbackText}>{username.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.editBadge} onPress={handlePhotoUpload} disabled={uploading}>
            {uploading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Icon name="pen" size={10} color="white" />
            )}
          </TouchableOpacity>
        </View>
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
        {role === 'ADMIN' && (
          <DrawerItem
            label="Manage Account"
            icon={({ color, size }) => (
              <Icon name="user-shield" color={color} size={size} />
            )}
            onPress={() => navigation.navigate('ManageAccounts')}
          />
        )}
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
        {account?.playerId && (
          <DrawerItem
            label="My Player Info"
            icon={({ color, size }) => (
              <Icon name="id-badge" color={color} size={size} />
            )}
            onPress={() => {
              navigation.closeDrawer();
              setPlayerInfoOpen(true);
            }}
          />
        )}
        <DrawerItem
          label="Player Comparison"
          icon={({ color, size }) => (
            <Icon name="exchange-alt" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('PlayerComparison')}
        />
        <DrawerItem
          label="Favourite Media"
          icon={({ color, size }) => (
            <Icon name="heart" color={color} size={size} />
          )}
          onPress={() => navigation.navigate('FavouriteMedia')}
        />
      </View>

      {/* Player Info Sheet */}
      <PlayerInfoSheet visible={playerInfoOpen} onClose={() => setPlayerInfoOpen(false)} />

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
    flexDirection: 'column',
  },
  username: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 10,
  },
  avatarContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#dc2626',
  },
  avatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#dc2626',
  },
  avatarFallbackText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#dc2626',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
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
