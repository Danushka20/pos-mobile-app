import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import LottieView from 'lottie-react-native';
import { COLORS } from '../theme/theme';

interface AppStartingScreenProps {
  onStart?: () => void;
}

const AppStartingScreen: React.FC<AppStartingScreenProps> = ({ onStart }) => {
  useEffect(() => {
    // Auto-transition to loading screen after animation completes
    const animationTimer = setTimeout(() => {
      onStart?.();
    }, 3000);

    return () => clearTimeout(animationTimer);
  }, [onStart]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.white }]}>
      <View style={styles.background}>
        {/* Full Screen Animation */}
        <View style={styles.animationContainer}>
          <LottieView
            source={require('../assets/animations/Welcome screen animation.json')}
            autoPlay
            loop={false}
            style={{ width: '100%', height: '100%' }}
            onAnimationFinish={() => {
              onStart?.();
            }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  background: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  animationContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppStartingScreen;
