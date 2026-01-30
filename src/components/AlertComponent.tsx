/**
 * Alert Component for Error and Success messages
 * Modernized with LinearGradient, Lucide Icons, and Spring Animations
 */
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react-native';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS, FONTS } from '../theme';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertProps {
  type: AlertType;
  title: string;
  message: string;
  duration?: number;
  onClose?: () => void;
  visible: boolean;
}

const { width } = Dimensions.get('window');

const AlertComponent: React.FC<AlertProps> = ({
  type,
  title,
  message,
  duration = 4000,
  onClose,
  visible,
}) => {
  const [isVisible, setIsVisible] = useState(visible);
  const slideAnim = useRef(new Animated.Value(-150)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      
      // Reset animations
      progressAnim.setValue(0);
      
      // Entrance animation
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: duration,
          useNativeDriver: false, // Width property doesn't support native driver
        })
      ]).start();

      const timer = setTimeout(() => {
        closeAlert();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [visible, duration]);

  const closeAlert = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -150,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      })
    ]).start(() => {
      setIsVisible(false);
      onClose?.();
    });
  };

  if (!isVisible) return null;

  const getAlertConfig = () => {
    switch (type) {
      case 'success':
        return {
          colors: ['#ECFDF5', '#D1FAE5'], // Light Green Gradient
          borderColor: '#34D399',
          icon: <CheckCircle size={24} color="#059669" />,
          titleColor: '#065F46',
          messageColor: '#047857',
          accentColor: '#10B981',
        };
      case 'error':
        return {
          colors: ['#FEF2F2', '#FEE2E2'], // Light Red Gradient
          borderColor: '#F87171',
          icon: <XCircle size={24} color="#DC2626" />,
          titleColor: '#991B1B',
          messageColor: '#B91C1C',
          accentColor: '#EF4444',
        };
      case 'warning':
        return {
          colors: ['#FFFBEB', '#FEF3C7'], // Light Yellow Gradient
          borderColor: '#FBBF24',
          icon: <AlertTriangle size={24} color="#D97706" />,
          titleColor: '#92400E',
          messageColor: '#B45309',
          accentColor: '#F59E0B',
        };
      case 'info':
      default:
        return {
          colors: ['#EFF6FF', '#DBEAFE'], // Light Blue Gradient
          borderColor: '#60A5FA',
          icon: <Info size={24} color="#2563EB" />,
          titleColor: '#1E40AF',
          messageColor: '#1D4ED8',
          accentColor: '#3B82F6',
        };
    }
  };

  const config = getAlertConfig();

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <LinearGradient
        colors={config.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.alert, { borderColor: config.borderColor }]}
      >
        {/* Progress Bar */}
        <Animated.View 
          style={[
            styles.progressBar, 
            { 
              backgroundColor: config.accentColor,
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%']
              })
            }
          ]} 
        />

        <View style={styles.content}>
          <View style={styles.iconContainer}>
            {config.icon}
          </View>
          
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: config.titleColor }]}>
              {title}
            </Text>
            <Text style={[styles.message, { color: config.messageColor }]}>
              {message}
            </Text>
          </View>

          <TouchableOpacity 
            onPress={closeAlert} 
            style={styles.closeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={18} color={config.titleColor} style={{ opacity: 0.6 }} />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40, // Adjusted for status bar
    left: SPACING.lg,
    right: SPACING.lg,
    zIndex: 9999,
    ...SHADOWS.lg, // Enhanced shadow
  },
  alert: {
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 70,
  },
  progressBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 3,
    opacity: 0.7,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    paddingVertical: SPACING.lg,
  },
  iconContainer: {
    marginRight: SPACING.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: FONTS.sizes.base,
    fontWeight: '700',
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  message: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '500',
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 20,
    opacity: 0.9,
  },
  closeButton: {
    padding: SPACING.xs,
    marginLeft: SPACING.sm,
    alignSelf: 'flex-start',
  },
});

export default AlertComponent;
