import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { getAccounts, deleteAccount } from '../api/accountsApi';
import AccountForm from '../components/AccountForm';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getData } from '../utils/storage';

const ManageAccountsScreen = () => {
  const navigation = useNavigation();
  const [accounts, setAccounts] = useState([]);
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('Add'); // 'Add' or 'Update'
  const [selectedAccount, setSelectedAccount] = useState(null);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const response = await getAccounts();
      setAccounts(response.data);
      setFilteredAccounts(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const parsedUser = await getData("account");
        if (parsedUser) {
          if (parsedUser.role?.toUpperCase() !== "ADMIN") {
            Alert.alert("Access Denied", "Only administrators can manage accounts.");
            navigation.goBack();
          } else {
            fetchAccounts();
          }
        } else {
          navigation.goBack();
        }
      } catch (error) {
        console.error("Error checking admin status:", error);
        navigation.goBack();
      }
    };
    checkAdmin();
  }, []);

  const handleSearch = text => {
    setSearch(text);
    if (text) {
      const filtered = accounts.filter(
        acc =>
          acc.username.toLowerCase().includes(text.toLowerCase()) ||
          acc.name.toLowerCase().includes(text.toLowerCase()),
      );
      setFilteredAccounts(filtered);
    } else {
      setFilteredAccounts(accounts);
    }
  };

  const handleDelete = account => {
    Alert.alert(
      'Delete Account',
      `Are you sure you want to delete ${account.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount(account.id);
              fetchAccounts(); // Refresh list
              Alert.alert('Success', 'Account deleted');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete account');
            }
          },
        },
      ],
    );
  };

  const openAddModal = () => {
    setModalType('Add');
    setSelectedAccount(null);
    setModalVisible(true);
  };

  const openUpdateModal = account => {
    setModalType('Update');
    setSelectedAccount(account);
    setModalVisible(true);
  };

  const handleModalClose = () => {
    setModalVisible(false);
    fetchAccounts(); // Refresh after add/update
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.username}>{item.username}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => openUpdateModal(item)}
          style={styles.actionButton}
        >
          <Icon name="create-outline" size={24} color="#2563eb" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => handleDelete(item)}
          style={styles.actionButton}
        >
          <Icon name="trash-outline" size={24} color="#dc2626" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrow-back" size={24} color="white" />
      </TouchableOpacity>

      <Text style={styles.header}>Manage Accounts</Text>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#6b7280" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by Arid No/Email..."
          value={search}
          onChangeText={handleSearch}
        />
      </View>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={filteredAccounts}
          keyExtractor={item => (item.id || item._id || Math.random()).toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.noData}>No accounts found</Text>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Icon name="add" size={30} color="white" />
      </TouchableOpacity>

      {/* Modal for Add/Update */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Icon name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
            <AccountForm
              check={modalType}
              onClose={handleModalClose}
              accountname={selectedAccount?.name}
              accountusername={selectedAccount?.username}
              accountid={selectedAccount?.id}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 16,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: '#dc2626',
    borderRadius: 20,
    padding: 8,
    zIndex: 10,
    elevation: 5,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    textAlign: 'center',
    marginVertical: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 15,
    marginBottom: 16,
    height: 45,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#374151',
  },
  listContent: {
    paddingBottom: 80,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#fca5a5',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },
  cardContent: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  username: {
    fontSize: 14,
    color: '#6b7280',
  },
  actions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: '#ef4444',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    width: '85%',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 5,
  },
  noData: {
    textAlign: 'center',
    marginTop: 20,
    color: '#6b7280',
  },
});

export default ManageAccountsScreen;
