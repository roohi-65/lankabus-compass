import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SplashView from './src/components/SplashView';
import { AppProvider, useApp } from './src/context/AppContext';
import { LanguageProvider, useLang } from './src/i18n/LanguageContext';
import AboutScreen from './src/screens/AboutScreen';
import NearbyScreen from './src/screens/NearbyScreen';
import BookingScreen from './src/screens/BookingScreen';
import HomeScreen from './src/screens/HomeScreen';
import RoutesScreen from './src/screens/RoutesScreen';
import RouteDetailsScreen from './src/screens/RouteDetailsScreen';
import StopsScreen from './src/screens/StopsScreen';
import StopDetailsScreen from './src/screens/StopDetailsScreen';
import TripFinderScreen from './src/screens/TripFinderScreen';
import StopPickerScreen from './src/screens/StopPickerScreen';
import SavedScreen from './src/screens/SavedScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const headerOptions = {
  headerStyle: { backgroundColor: colors.ink },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '800' },
  headerShadowVisible: false,
};
const TAB_ICONS = { Home: 'compass', Routes: 'bus', Stops: 'location', Trip: 'swap-horizontal', Saved: 'bookmark' };

function Tabs() {
  const { t } = useLang();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerOptions,
        tabBarActiveTintColor: colors.plate,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: colors.ink, borderTopColor: colors.inkSoft },
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ headerShown: false, tabBarLabel: t('tab.home') }} />
      <Tab.Screen name="Routes" component={RoutesScreen} options={{ title: t('header.routes'), tabBarLabel: t('tab.routes') }} />
      <Tab.Screen name="Stops" component={StopsScreen} options={{ title: t('header.stops'), tabBarLabel: t('tab.stops') }} />
      <Tab.Screen name="Trip" component={TripFinderScreen} options={{ title: t('header.trip'), tabBarLabel: t('tab.trip') }} />
      <Tab.Screen name="Saved" component={SavedScreen} options={{ title: t('header.saved'), tabBarLabel: t('tab.saved') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready } = useApp();
  const { t, ready: langReady } = useLang();
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinDone(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!ready || !langReady || !minDone) return <SplashView />;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={headerOptions}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="RouteDetails" component={RouteDetailsScreen} options={{ title: t('header.route') }} />
        <Stack.Screen name="StopDetails" component={StopDetailsScreen} options={{ title: t('header.stop') }} />
        <Stack.Screen name="Nearby" component={NearbyScreen} options={{ title: t('header.nearby') }} />
        <Stack.Screen name="Booking" component={BookingScreen} options={{ title: t('header.booking') }} />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: t('header.about') }} />
        <Stack.Screen
          name="StopPicker"
          component={StopPickerScreen}
          options={({ route }) => ({
            title: route.params.field === 'fromId' ? t('header.pickFrom') : t('header.pickTo'),
            presentation: 'modal',
          })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AppProvider>
          <StatusBar style="light" />
          <Root />
        </AppProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}