import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  SafeAreaView,
  StatusBar,
} from 'react-native';

export default function Sports({ navigation }) {
  const sportsData = [
    { id: '1', name: 'Cricket', icon: require('../../assets/cricket.jpeg') },
    { id: '2', name: 'Futsal', icon: require('../../assets/futsal.jpeg') },
    { id: '3', name: 'Volleyball', icon: require('../../assets/vb.jpeg') },
    { id: '4', name: 'Table Tennis', icon: require('../../assets/tt.jpeg') },
    { id: '5', name: 'Badminton', icon: require('../../assets/bdm10.jpeg') },
    { id: '6', name: 'Ludo', icon: require('../../assets/luddo.png') },
    { id: '7', name: 'Tug of War', icon: require('../../assets/tow.jpeg') },
  ];

  const handleSportPress = sportName => {
    console.log('Selected:', sportName);
    // navigation.navigate('Home', { selectedSport: sportName });
  };

  const renderSportBox = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => handleSportPress(item.name)}
      activeOpacity={0.8}
    >
      <View style={styles.iconContainer}>
        <Image source={item.icon} style={styles.image} resizeMode="contain" />
      </View>
      {/* Sport Name Badge */}
      <View style={styles.nameContainer}>
        <Text style={styles.sportName}>{item.name}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#0F172A" barStyle="light-content" />

      {/* Home Style Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Select Sport</Text>
        <View style={styles.accentLine} />
      </View>

      <FlatList
        data={sportsData}
        renderItem={renderSportBox}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A', // Dark Slate Background
  },
  header: {
    paddingVertical: 20,
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  accentLine: {
    height: 3,
    width: 40,
    backgroundColor: '#38BDF8', // Blue Accent Line
    marginTop: 5,
    borderRadius: 2,
  },
  listContent: {
    padding: 15,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: '#1E293B', // Dark Card Color (same as live matches)
    width: '47%',
    aspectRatio: 0.9,
    borderRadius: 20,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    // Soft Shadow for Depth
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  iconContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  image: {
    width: '85%',
    height: '85%',
  },
  nameContainer: {
    backgroundColor: '#334155', // Slightly lighter slate for contrast
    width: '100%',
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 10,
    alignItems: 'center',
  },
  sportName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#38BDF8', // Consistent Blue Text
  },
});
