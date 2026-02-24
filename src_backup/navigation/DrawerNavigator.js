import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';

// Sahi rasta (Relative Paths)
import Home from '../screens/Home';
import Sports from '../screens/Sports';
import Seasons from '../screens/Seasons';
import Stats from '../screens/Stats';
import Matches from '../screens/Matches';
import ManageAccount from '../screens/ManageAccount';
import MyScorer from '../screens/MyScorer';
import Request from '../screens/Request'; // File ka naam 'Request' hai
import CustomDrawer from '../components/CustomDrawer';

const Drawer = createDrawerNavigator();

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={props => <CustomDrawer {...props} />}
      screenOptions={{ headerShown: false }}
    >
      {/* FIX: JSX ke andar comments hamesha { /* ... * / } ke andar hote hain.
          Lekin behtar hai ke aap koi comment na likhein, sirf Screens rakhein.
      */}
      <Drawer.Screen name="Home" component={Home} />
      <Drawer.Screen name="Sports" component={Sports} />
      <Drawer.Screen name="Seasons" component={Seasons} />
      <Drawer.Screen name="Stats" component={Stats} />
      <Drawer.Screen name="Matches" component={Matches} />
      <Drawer.Screen name="ManageAccount" component={ManageAccount} />
      <Drawer.Screen name="MyScorer" component={MyScorer} />
      <Drawer.Screen name="Request" component={Request} />
    </Drawer.Navigator>
  );
}
