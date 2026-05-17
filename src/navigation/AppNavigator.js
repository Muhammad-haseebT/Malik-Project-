import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import CustomDrawerContent from '../components/CustomDrawerContent';

// Screens
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import PlaceholderScreen from '../screens/PlaceholderScreen';
import HomeScreen from '../screens/HomeScreen';
import SportsScreen from '../screens/SportsScreen';
import SeasonsScreen from '../screens/SeasonsScreen';
import ManageAccountsScreen from '../screens/ManageAccountsScreen';
import MyScorerScreen from '../screens/MyScorerScreen';
import RequestScreen from '../screens/RequestScreen';
import TournamentDetailScreen from '../screens/TournamentDetailScreen';
import DetailedTournamentScreen from '../screens/DetailedTournamentScreen';
import CreateTournamentScreen from '../screens/CreateTournamentScreen';
import SportTournamentDetailScreen from '../screens/SportTournamentDetailScreen';
import MatchesScreen from '../screens/MatchesScreen';
import StatsScreen from '../screens/StatsScreen';
import SportSelectionScreen from '../screens/SportSelectionScreen';
import MatchDetailsScreen from '../screens/MatchDetailsScreen';
import FavouriteMediaScreen from '../screens/FavouriteMediaScreen';
import PlayerComparisonScreen from '../screens/PlayerComparisonScreen';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

function MainDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerPosition: 'right',
      }}
      initialRouteName="Home"
    >
      <Drawer.Screen name="Home" component={HomeScreen} />
      <Drawer.Screen name="Sports" component={SportsScreen} />
      <Drawer.Screen name="Seasons" component={SeasonsScreen} />
      <Drawer.Screen name="Stats" component={StatsScreen} />
      <Drawer.Screen name="Matches" component={MatchesScreen} />
      <Drawer.Screen name="ManageAccounts" component={ManageAccountsScreen} />
      <Drawer.Screen name="MyScorer" component={MyScorerScreen} />
      <Drawer.Screen name="Request" component={RequestScreen} />
      <Drawer.Screen name="FavouriteMedia" component={FavouriteMediaScreen} />
      <Drawer.Screen name="PlayerComparison" component={PlayerComparisonScreen} />
    </Drawer.Navigator>
  );
}

function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName="Welcome"
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Main" component={MainDrawer} />

        {/* Detailed Screens */}
        <Stack.Screen
          name="TournamentDetail"
          component={TournamentDetailScreen}
        />
        <Stack.Screen
          name="SportTournamentDetail"
          component={SportTournamentDetailScreen}
        />
        <Stack.Screen
          name="DetailedTournament"
          component={DetailedTournamentScreen}
        />
        <Stack.Screen
          name="CreateTournament"
          component={CreateTournamentScreen}
        />
        <Stack.Screen name="SportSelection" component={SportSelectionScreen} />
        <Stack.Screen name="MatchDetails" component={MatchDetailsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default AppNavigator;
