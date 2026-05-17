import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Text,
  Modal,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { getAccountNotifications, markNotificationAsRead } from '../api/notificationApi';
import { getData } from '../utils/storage';

// Optional: you can place your logo in assets and require it
const logo = require('../../assets/Logo.png'); // adjust path if needed

const Navbar = ({ onSearch }) => {
  const navigation = useNavigation();
  const [searchText, setSearchText] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let interval;
    const fetchNotifs = async () => {
      try {
        const account = await getData('account');
        if (!account?.id) return;
        const res = await getAccountNotifications(account.id);
        const newNotifs = res.data || [];
        setNotifications(newNotifs);
        setUnreadCount(newNotifs.filter(n => !n.isRead).length);
      } catch (err) {
        console.error("Error fetching notifications", err);
      }
    };

    fetchNotifs();
    interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await markNotificationAsRead(notif.id);
        setNotifications(curr => curr.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSearch = (text) => {
    setSearchText(text);
    if (onSearch) onSearch(text);
  };

  return (
    <View style={styles.container}>
      {/* Logo */}
      <TouchableOpacity onPress={() => navigation.navigate('Home')}>
        <Image
          source={logo}
          style={styles.logo}
          resizeMode="contain"
          // fallback if logo is missing
          defaultSource={require('../../assets/Logo.png')} 
        />
      </TouchableOpacity>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search..."
          placeholderTextColor="#9ca3af"
          value={searchText}
          onChangeText={handleSearch}
        />
        <TouchableOpacity>
          <Icon name="search" size={20} color="#6b7280" />
        </TouchableOpacity>
      </View>

      <View style={styles.rightActions}>
        {/* Notification Bell */}
        <TouchableOpacity 
          style={styles.bellButton} 
          onPress={() => setShowNotifications(true)}
        >
          <Icon name="bell" size={22} color="#374151" />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Hamburger Menu */}
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.toggleDrawer()}
        >
          <Icon name="menu" size={24} color="#374151" />
        </TouchableOpacity>
      </View>

      {/* Notifications Modal */}
      <Modal visible={showNotifications} transparent animationType="fade">
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowNotifications(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.dropdown}>
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>Notifications</Text>
              {unreadCount > 0 && (
                <View style={styles.dropdownBadge}>
                  <Text style={styles.dropdownBadgeText}>{unreadCount} New</Text>
                </View>
              )}
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              {notifications.length === 0 ? (
                <Text style={styles.emptyNotifs}>No notifications</Text>
              ) : (
                notifications.map(notif => (
                  <TouchableOpacity
                    key={notif.id}
                    style={[styles.notifItem, !notif.isRead && styles.notifItemUnread]}
                    onPress={() => handleNotificationClick(notif)}
                  >
                    <Text style={[styles.notifTitle, !notif.isRead && styles.notifTitleUnread]}>
                      {notif.title}
                    </Text>
                    <Text style={styles.notifMessage}>{notif.message}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    elevation: 3, // shadow for android
    shadowColor: '#000', // shadow for ios
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    zIndex: 10, // Ensure it sits above scroll views
  },
  logo: {
    width: 40,
    height: 40,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    height: 40,
  },
  searchInput: {
    flex: 1,
    color: '#374151',
    paddingVertical: 0, // fixes android text alignment
    fontSize: 14,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bellButton: {
    position: 'relative',
    padding: 4,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ef4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  menuButton: {
    padding: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
  },
  // Notifications Dropdown
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
  },
  dropdown: {
    backgroundColor: 'white',
    width: 300,
    marginTop: 60,
    marginRight: 16,
    borderRadius: 8,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dropdownTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  dropdownBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  dropdownBadgeText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: 'bold',
  },
  emptyNotifs: {
    textAlign: 'center',
    padding: 20,
    color: '#9ca3af',
    fontSize: 13,
  },
  notifItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  notifItemUnread: {
    backgroundColor: '#fef2f2',
  },
  notifTitle: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  notifTitleUnread: {
    fontWeight: 'bold',
    color: '#1f2937',
  },
  notifMessage: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
});

export default Navbar;
