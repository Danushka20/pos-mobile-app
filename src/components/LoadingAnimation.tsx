/**
 * Loading Animation Component
 * Used for loading screens with Lottie
 */

import React, { useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import LottieView from 'lottie-react-native';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../theme';

interface LoadingAnimationProps {
  message?: string;
  animationSource?: any;
  animationSize?: number;
  showMessage?: boolean;
  onAnimationFinish?: () => void;
}

const LoadingAnimation: React.FC<LoadingAnimationProps> = ({
  message = 'Loading...',
  animationSource,
  animationSize = 150,
  showMessage = true,
  onAnimationFinish,
}) => {
  const animationRef = useRef<LottieView>(null);

  // Use provided animation or fallback to default loading animation
  const source = animationSource || require('../assets/animations/loading.json');

  return (
    <View style={styles.container}>
      <View style={{ width: animationSize, height: animationSize }}>
        <LottieView
          ref={animationRef}
          source={source}
          autoPlay
          loop
          style={{ flex: 1 }}
          onAnimationFinish={onAnimationFinish}
        />
      </View>

      {showMessage && (
        <Text style={styles.message}>{message}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: SPACING.lg,
  },
  message: {
    marginTop: SPACING.xl,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: TYPOGRAPHY.body1.fontWeight as any,
    color: COLORS.white,
    textAlign: 'center',
  },
});

export default LoadingAnimation;
