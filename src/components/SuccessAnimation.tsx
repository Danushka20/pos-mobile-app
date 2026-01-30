/**
 * Success Animation Component
 * Displays success/celebration animations
 */

import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import LottieView from 'lottie-react-native';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '../theme';

interface SuccessAnimationProps {
  title?: string;
  message?: string;
  animationSource?: any;
  animationSize?: number;
  onPress?: () => void;
  buttonText?: string;
  onAnimationFinish?: () => void;
}

const SuccessAnimation: React.FC<SuccessAnimationProps> = ({
  title = 'Success!',
  message = 'Operation completed successfully',
  animationSource,
  animationSize = 150,
  onPress,
  buttonText = 'Continue',
  onAnimationFinish,
}) => {
  const animationRef = useRef<LottieView>(null);

  // Use provided animation or fallback to default success animation
  const source = animationSource || require('../assets/animations/success.json');

  return (
    <View style={styles.container}>
      <View style={{ width: animationSize, height: animationSize }}>
        <LottieView
          ref={animationRef}
          source={source}
          autoPlay
          loop={false}
          style={{ flex: 1 }}
          onAnimationFinish={onAnimationFinish}
        />
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>

      {onPress && (
        <TouchableOpacity
          style={styles.button}
          onPress={onPress}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>{buttonText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.light.background,
    paddingHorizontal: SPACING.lg,
  },
  title: {
    marginTop: SPACING.xl,
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontWeight: TYPOGRAPHY.h3.fontWeight as any,
    color: COLORS.success,
    textAlign: 'center',
  },
  message: {
    marginTop: SPACING.md,
    fontSize: TYPOGRAPHY.body1.fontSize,
    color: COLORS.light.textSecondary,
    textAlign: 'center',
  },
  button: {
    marginTop: SPACING['2xl'],
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    backgroundColor: COLORS.success,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.lg,
  },
  buttonText: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontWeight: TYPOGRAPHY.button.fontWeight as any,
    color: COLORS.white,
    textAlign: 'center',
  },
});

export default SuccessAnimation;
