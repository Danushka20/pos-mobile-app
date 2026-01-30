/**
 * Generic Lottie Animation Component
 * Wrapper around LottieView for consistent usage
 */

import React, { useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import LottieView from 'lottie-react-native';
import { SPACING } from '../theme';

interface LottieAnimationProps {
  source: any; // Animation JSON file
  autoPlay?: boolean;
  loop?: boolean;
  width?: number;
  height?: number;
  resizeMode?: 'cover' | 'contain' | 'center';
  speed?: number;
  onAnimationFinish?: () => void;
  testID?: string;
}

export interface LottieHandle {
  play: () => void;
  pause: () => void;
  reset: () => void;
  stop: () => void;
}

const LottieAnimation = React.forwardRef<LottieHandle, LottieAnimationProps>(
  (
    {
      source,
      autoPlay = true,
      loop = true,
      width = 100,
      height = 100,
      resizeMode = 'contain',
      speed = 1,
      onAnimationFinish,
      testID,
    },
    ref,
  ) => {
    const animationRef = useRef<LottieView>(null);

    // Expose methods to parent component
    React.useImperativeHandle(ref, () => ({
      play: () => animationRef.current?.play(),
      pause: () => animationRef.current?.pause(),
      reset: () => animationRef.current?.reset(),
      stop: () => animationRef.current?.reset(),
    }));

    return (
      <View style={[styles.container, { width, height }]}>
        <LottieView
          ref={animationRef}
          source={source}
          autoPlay={autoPlay}
          loop={loop}
          resizeMode={resizeMode}
          speed={speed}
          onAnimationFinish={onAnimationFinish}
          testID={testID}
          style={StyleSheet.absoluteFill}
        />
      </View>
    );
  },
);

LottieAnimation.displayName = 'LottieAnimation';

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
});

export default LottieAnimation;
