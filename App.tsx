/**
 * Study App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { AppStartingScreen, HomeScreen, EnterTimeScreen, AddMarkScreen, DashboardScreen, SubjectAnalysisScreen, DailyTargetScreen, AddItemScreen } from './src/screens';
import KeyboardAwareWrapper from './src/components/KeyboardAwareWrapper';
import { FONTS } from './src/theme';
import { StudyHoursProvider } from './src/context/StudyHoursContext';
import { setGeminiAPIKey, validateAPIKeyFormat } from './src/services/geminiService';
import { initializeFirebase } from './src/services/firebaseService';

// App States: starting -> home -> enterTime / addMark / dashboard / subjectAnalysis / dailyTarget / addItem
type AppState = 'starting' | 'home' | 'enterTime' | 'addMark' | 'dashboard' | 'subjectAnalysis' | 'dailyTarget' | 'addItem';

function App() {
  const [appState, setAppState] = useState<AppState>('starting');

  useEffect(() => {
    // Initialize Firebase
    initializeFirebase();

    // Initialize Gemini API Key on app start
    // TODO: Replace with your actual Gemini API key from:
    // https://makersuite.google.com/app/apikey
    const GEMINI_API_KEY = 'AIzaSyD3XE8urF-HOpxi8w1qTpt15nKS3nNEHkQ'; // Replace with your actual API key
    
    // Validate API key
    const validation = validateAPIKeyFormat(GEMINI_API_KEY);
    console.log('🔐 API Key Validation:', validation.message);
    
    if (!validation.valid) {
      console.warn('⚠️  AI features will not work without a valid API key');
      console.warn('📖 Guide: https://makersuite.google.com/app/apikey');
    }
    
    setGeminiAPIKey(GEMINI_API_KEY);
  }, []);

  const handleStartApp = () => {
    // Transition directly from starting screen to home
    setAppState('home');
  };

  return (
    <SafeAreaProvider>
      <StudyHoursProvider>
        <StatusBar hidden={true} translucent={true} />
        {appState === 'starting' && <AppStartingScreen onStart={handleStartApp} />}
        {appState === 'home' && (
          <KeyboardAwareWrapper>
            <AppContent onNavigate={(screen) => setAppState(screen as AppState)} />
          </KeyboardAwareWrapper>
        )}
        {appState === 'enterTime' && (
          <KeyboardAwareWrapper>
            <EnterTimeScreen onBack={() => setAppState('home')} />
          </KeyboardAwareWrapper>
        )}
        {appState === 'addMark' && (
          <KeyboardAwareWrapper>
            <AddMarkScreen onBack={() => setAppState('home')} />
          </KeyboardAwareWrapper>
        )}
        {appState === 'addItem' && (
          <KeyboardAwareWrapper>
            <AddItemScreen 
              onBack={() => setAppState('home')} 
              onNavigate={(screen) => {
                if (screen === 'Home') setAppState('home');
                else if (screen === 'AddItems') setAppState('addItem');
                // Add other navigation cases if needed
              }}
            />
          </KeyboardAwareWrapper>
        )}
        {appState === 'dailyTarget' && (
          <KeyboardAwareWrapper>
            <DailyTargetScreen onBack={() => setAppState('home')} />
          </KeyboardAwareWrapper>
        )}
        {appState === 'dashboard' && (
          <KeyboardAwareWrapper>
            <DashboardScreen onBackPress={() => setAppState('home')} />
          </KeyboardAwareWrapper>
        )}
        {appState === 'subjectAnalysis' && (
          <KeyboardAwareWrapper>
            <SubjectAnalysisScreen onBackPress={() => setAppState('home')} />
          </KeyboardAwareWrapper>
        )}
        {/* Login/Register removed - app starts at home from starting screen */}
      </StudyHoursProvider>
    </SafeAreaProvider>
  );
}

interface AppContentProps {
  onNavigate: (screen: string) => void;
}

function AppContent({ onNavigate }: AppContentProps) {
  const safeAreaInsets = useSafeAreaInsets();

  const handleNavigate = (screen: string) => {
    console.log('Navigating to:', screen);
    switch (screen) {
      case 'Home':
        onNavigate('home');
        break;
      case 'EnterTime':
        onNavigate('enterTime');
        break;
      case 'EnterMarks':
        onNavigate('addMark');
        break;
      case 'AddItems':
        onNavigate('addItem');
        break;
      case 'DailyTarget':
        onNavigate('dailyTarget');
        break;
      case 'Dashboard':
        onNavigate('dashboard');
        break;
      case 'SubjectAnalysis':
        onNavigate('subjectAnalysis');
        break;
      default:
        console.log('Unknown navigation:', screen);
    }
  };

  return (
    <View style={styles.container}>
      <HomeScreen onNavigate={handleNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    fontFamily: FONTS.families.poppinsRegular,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default App;
