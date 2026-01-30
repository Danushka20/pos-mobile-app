import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Animated,
} from 'react-native';
import LottieView from 'lottie-react-native';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  TYPOGRAPHY,
  SHADOWS,
} from '../theme';

interface NoInternetComponentProps {
  children?: React.ReactNode;
}

const NoInternetComponent: React.FC<NoInternetComponentProps> = ({ children }) => {
  const { isConnected, isLoading } = useNetworkStatus();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (!isLoading && !isConnected) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isConnected, isLoading, fadeAnim, scaleAnim]);

  // If still loading, show children (don't block UI)
  if (isLoading) {
    return <>{children}</>;
  }

  // If connected, show normal content
  if (isConnected) {
    return <>{children}</>;
  }

  // If not connected, show error screen
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.light.background }]}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Animated Background Gradient Circle */}
        <View style={styles.gradientBg}>
          <View style={[styles.bgCircle, styles.bgCircle1]} />
          <View style={[styles.bgCircle, styles.bgCircle2]} />
          <View style={[styles.bgCircle, styles.bgCircle3]} />
        </View>

        {/* Error 404 Icon with Animation */}
        <View style={styles.iconContainer}>
          <LottieView
            source={require('../assets/animations/Error 404 .json')}
            autoPlay
            loop
            style={styles.animation}
          />
          
          {/* Red Alert Badge */}
          <View style={styles.iconBadge}>
            <Animated.View style={[styles.badgePulse, { opacity: fadeAnim }]}>
              <Text style={styles.exclamation}>!</Text>
            </Animated.View>
          </View>

          {/* WiFi Icon */}
          <Text style={styles.wifiIcon}>📡</Text>
        </View>

        {/* Error Message */}
        <Text style={[styles.title, { color: COLORS.light.text }]}>No Connection</Text>
        
        <View style={styles.messageBox}>
          <Text style={[styles.subtitle, { color: COLORS.light.textSecondary }]}>
            Please check your internet connection and try again.
          </Text>
        </View>

        {/* Help Text with Icon */}
        <View style={styles.helpContainer}>
          <Text style={styles.helpIcon}>🔌</Text>
          <Text style={[styles.helpText, { color: COLORS.light.textSecondary }]}>
            Requires active internet to sync with Firebase
          </Text>
        </View>

        {/* Status Indicator */}
        <View style={styles.statusBar}>
          <View style={styles.statusDot} />
          <Text style={[styles.statusText, { color: COLORS.light.textSecondary }]}>
            Waiting for connection...
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.light.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING['2xl'],
    position: 'relative',
  },
  gradientBg: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.1,
  },
  bgCircle: {
    position: 'absolute',
    borderRadius: 500,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  bgCircle1: {
    width: 300,
    height: 300,
  },
  bgCircle2: {
    width: 200,
    height: 200,
    borderColor: COLORS.danger,
  },
  bgCircle3: {
    width: 100,
    height: 100,
    borderColor: COLORS.info,
  },
  iconContainer: {
    width: 280,
    height: 280,
    marginBottom: SPACING['3xl'],
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    ...SHADOWS.lg,
  },
  animation: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  iconBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  badgePulse: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exclamation: {
    fontSize: 40,
    fontWeight: '900',
    color: COLORS.white,
  },
  wifiIcon: {
    position: 'absolute',
    top: 10,
    left: 10,
    fontSize: 56,
    opacity: 0.3,
  },
  title: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontWeight: '800',
    marginBottom: SPACING.lg,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  messageBox: {
    backgroundColor: COLORS.light.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    ...SHADOWS.sm,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 22,
  },
  helpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
    gap: SPACING.sm,
  },
  helpIcon: {
    fontSize: 24,
  },
  helpText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
    lineHeight: 20,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.light.surface,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.sm,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.warning,
  },
  statusText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '500',
  },
});

export default NoInternetComponent;
