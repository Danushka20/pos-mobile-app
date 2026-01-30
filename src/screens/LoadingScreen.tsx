import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  SafeAreaView,
} from 'react-native';
import LottieView from 'lottie-react-native';
import {
  COLORS,
  SPACING,
  TYPOGRAPHY,
  FONTS,
} from '../theme';

interface LoadingScreenProps {
  message?: string;
  onLoadingComplete?: () => void;
  duration?: number;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({
  message = 'Loading...',
  onLoadingComplete,
  duration = 3000,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate fade in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Call completion callback after duration
    if (onLoadingComplete) {
      const timer = setTimeout(() => {
        onLoadingComplete();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [fadeAnim, duration, onLoadingComplete]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View
        style={[
          styles.container,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <View style={styles.content}>
          <View style={styles.spinnerContainer}>
            <LottieView
              source={require('../assets/animations/loading.json')}
              autoPlay
              loop
              style={styles.lottieAnimation}
            />
          </View>
          <Text style={styles.message}>{message}</Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  spinnerContainer: {
    width: 150,
    height: 150,
  },
  lottieAnimation: {
    flex: 1,
  },
  message: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsMedium,
    textAlign: 'center',
    color: COLORS.light.text,
    marginTop: SPACING.lg,
  },
});

export default LoadingScreen;
