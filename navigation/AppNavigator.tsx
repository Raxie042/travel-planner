import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthService } from '../services/authService';
import { useTheme } from '../contexts/ThemeContext';
import CookieConsentBanner from '../components/CookieConsentBanner';
import { useNavigation } from '@react-navigation/native';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import TripsScreen from '../screens/TripsScreen';
import TripPlanningScreen from '../screens/TripPlanningScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ExploreScreen from '../screens/ExploreScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import RecommendationsScreen from '../screens/RecommendationsScreen';
import PropertyDetailsScreen from '../screens/PropertyDetailsScreen';
import NotificationSettingsScreen from '../screens/NotificationSettingsScreen';
import PriceAlertsScreen from '../screens/PriceAlertsScreen';
import GroupTripScreen from '../screens/GroupTripScreen';
import BookingCheckoutScreen from '../screens/BookingCheckoutScreen';
import RewardsScreen from '../screens/RewardsScreen';
import BudgetTrackerScreen from '../screens/BudgetTrackerScreen';
import FlightSearchScreen from '../screens/FlightSearchScreen';
import DocumentsScreen from '../screens/DocumentsScreen';
import CurrencyConverterScreen from '../screens/CurrencyConverterScreen';
import VisaInfoScreen from '../screens/VisaInfoScreen';
import DestinationGuideScreen from '../screens/DestinationGuideScreen';
import SmartPackingScreen from '../screens/SmartPackingScreen';
import ExperiencesScreen from '../screens/ExperiencesScreen';
import EmergencyInfoScreen from '../screens/EmergencyInfoScreen';
import PhrasebookScreen from '../screens/PhrasebookScreen';
import TripJournalScreen from '../screens/TripJournalScreen';
import TripChecklistScreen from '../screens/TripChecklistScreen';
import PricePredictionScreen from '../screens/PricePredictionScreen';
import FlyAnywhereScreen from '../screens/FlyAnywhereScreen';
import BookingHistoryScreen from '../screens/BookingHistoryScreen';
import OnboardingScreen, { ONBOARDING_KEY } from '../screens/OnboardingScreen';
import LegalScreen from '../screens/LegalScreen';
import LegalDocScreen from '../screens/LegalDocScreen';
import AIChatScreen from '../screens/AIChatScreen';
import FlightTrackerScreen from '../screens/FlightTrackerScreen';
import CarbonTrackerScreen from '../screens/CarbonTrackerScreen';
import OfflineModeScreen from '../screens/OfflineModeScreen';
import LoyaltyPointsScreen from '../screens/LoyaltyPointsScreen';
import ExpenseSplitScreen from '../screens/ExpenseSplitScreen';
import TravelInsuranceScreen from '../screens/TravelInsuranceScreen';
import MultiModalSearchScreen from '../screens/MultiModalSearchScreen';
import BestTimeToVisitScreen from '../screens/BestTimeToVisitScreen';
import RestaurantBookingScreen from '../screens/RestaurantBookingScreen';
import ActivityBookingScreen from '../screens/ActivityBookingScreen';
import BiometricAuthScreen from '../screens/BiometricAuthScreen';
import WearableScreen from '../screens/WearableScreen';
import WidgetPreviewScreen from '../screens/WidgetPreviewScreen';
import PassportExpiryScreen from '../screens/PassportExpiryScreen';
import HotelUpgradeBidScreen from '../screens/HotelUpgradeBidScreen';
import TranslationCameraScreen from '../screens/TranslationCameraScreen';
import CommunityFeedScreen from '../screens/CommunityFeedScreen';
import ESimScreen from '../screens/ESimScreen';
import AirportLoungeScreen from '../screens/AirportLoungeScreen';
import HealthRequirementsScreen from '../screens/HealthRequirementsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const theme = useTheme();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: [styles.tabBar, { backgroundColor: theme.tabBar, borderTopColor: theme.tabBarBorder }],
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color }) => {
          if (route.name === 'Home') {
            return <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={color} />;
          }
          if (route.name === 'Trips') {
            return <Ionicons name={focused ? 'map' : 'map-outline'} size={24} color={color} />;
          }
          if (route.name === 'Plan') {
            return (
              <Animated.View style={[styles.planIcon, focused && styles.planIconActive, { transform: [{ scale: pulse }] }]}>
                <MaterialIcons name="add" size={26} color="white" />
              </Animated.View>
            );
          }
          if (route.name === 'Explore') {
            return <Ionicons name={focused ? 'compass' : 'compass-outline'} size={24} color={color} />;
          }
          if (route.name === 'Profile') {
            return <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={24} color={color} />;
          }
          return null;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Trips" component={TripsScreen} />
      <Tab.Screen
        name="Plan"
        component={TripPlanningScreen}
        options={{
          tabBarLabel: () => null,
          tabBarButton: (props) => (
            <TouchableOpacity
              onPress={props.onPress as any}
              onLongPress={props.onLongPress as any}
              accessible={props.accessible}
              accessibilityLabel={props.accessibilityLabel}
              accessibilityRole={props.accessibilityRole as any}
              style={styles.planTabBtn}
              activeOpacity={0.8}
            >
              {props.children}
            </TouchableOpacity>
          ),
        }}
      />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function CookieBannerWithNav() {
  const nav = useNavigation<any>();
  return <CookieConsentBanner onNavigateLegal={() => nav.navigate('Legal')} />;
}

export default function AppNavigator() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [onboarded, setOnboarded] = useState(true);

  useEffect(() => {
    Promise.all([
      AuthService.getSession(),
      AsyncStorage.getItem(ONBOARDING_KEY),
    ]).then(([{ session }, seen]) => {
      setSession(session);
      setOnboarded(!!seen);
      setLoading(false);
    });

    const { data: { subscription } }: any = AuthService.onAuthStateChange(
      (_event: any, session: any) => { setSession(session); }
    );

    return () => subscription?.unsubscribe?.();
  }, []);

  if (loading) return null;

  if (session && !onboarded) {
    return <OnboardingScreen onDone={() => setOnboarded(true)} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!session ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="TripDetail" component={TripDetailScreen} />
            <Stack.Screen name="Recommendations" component={RecommendationsScreen} />
            <Stack.Screen name="PropertyDetails" component={PropertyDetailsScreen} />
            <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
            <Stack.Screen name="PriceAlerts" component={PriceAlertsScreen} />
            <Stack.Screen name="GroupTrip" component={GroupTripScreen} />
            <Stack.Screen name="BookingCheckout" component={BookingCheckoutScreen} />
            <Stack.Screen name="Rewards" component={RewardsScreen} />
            <Stack.Screen name="BudgetTracker" component={BudgetTrackerScreen} />
            <Stack.Screen name="FlightSearch" component={FlightSearchScreen} />
            <Stack.Screen name="Documents" component={DocumentsScreen} />
            <Stack.Screen name="CurrencyConverter" component={CurrencyConverterScreen} />
            <Stack.Screen name="VisaInfo" component={VisaInfoScreen} />
            <Stack.Screen name="DestinationGuide" component={DestinationGuideScreen} />
            <Stack.Screen name="SmartPacking" component={SmartPackingScreen} />
            <Stack.Screen name="Experiences" component={ExperiencesScreen} />
            <Stack.Screen name="EmergencyInfo" component={EmergencyInfoScreen} />
            <Stack.Screen name="Phrasebook" component={PhrasebookScreen} />
            <Stack.Screen name="TripJournal" component={TripJournalScreen} />
            <Stack.Screen name="TripChecklist" component={TripChecklistScreen} />
            <Stack.Screen name="PricePrediction" component={PricePredictionScreen} />
            <Stack.Screen name="FlyAnywhere" component={FlyAnywhereScreen} />
            <Stack.Screen name="BookingHistory" component={BookingHistoryScreen} />
            <Stack.Screen name="Legal" component={LegalScreen} />
            <Stack.Screen name="LegalDoc" component={LegalDocScreen} />
            <Stack.Screen name="AIChat" component={AIChatScreen} />
            <Stack.Screen name="FlightTracker" component={FlightTrackerScreen} />
            <Stack.Screen name="CarbonTracker" component={CarbonTrackerScreen} />
            <Stack.Screen name="OfflineMode" component={OfflineModeScreen} />
            <Stack.Screen name="LoyaltyPoints" component={LoyaltyPointsScreen} />
            <Stack.Screen name="ExpenseSplit" component={ExpenseSplitScreen} />
            <Stack.Screen name="TravelInsurance" component={TravelInsuranceScreen} />
            <Stack.Screen name="MultiModalSearch" component={MultiModalSearchScreen} />
            <Stack.Screen name="BestTimeToVisit" component={BestTimeToVisitScreen} />
            <Stack.Screen name="RestaurantBooking" component={RestaurantBookingScreen} />
            <Stack.Screen name="ActivityBooking" component={ActivityBookingScreen} />
            <Stack.Screen name="BiometricAuth" component={BiometricAuthScreen} />
            <Stack.Screen name="Wearable" component={WearableScreen} />
            <Stack.Screen name="WidgetPreview" component={WidgetPreviewScreen} />
            <Stack.Screen name="PassportExpiry" component={PassportExpiryScreen} />
            <Stack.Screen name="HotelUpgradeBid" component={HotelUpgradeBidScreen} />
            <Stack.Screen name="TranslationCamera" component={TranslationCameraScreen} />
            <Stack.Screen name="CommunityFeed" component={CommunityFeedScreen} />
            <Stack.Screen name="ESim" component={ESimScreen} />
            <Stack.Screen name="AirportLounge" component={AirportLoungeScreen} />
            <Stack.Screen name="HealthRequirements" component={HealthRequirementsScreen} />
          </>
        )}
      </Stack.Navigator>
      {session ? <CookieBannerWithNav /> : null}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 8,
    paddingTop: 6,
    height: 62,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -3 },
    elevation: 8,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  planTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
  },
  planIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#0066CC',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0066CC',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  planIconActive: {
    backgroundColor: '#0052A3',
  },
});
