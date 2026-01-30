import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Modal,
  Image,
  ScrollView,
  Easing,
  PanResponder,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, PlusCircle, LogOut } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS, FONTS } from '../theme';
import { getTimeBasedColor } from '../utils/timeBasedColor';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.8;

interface SidebarProps {
  visible: boolean;
  onClose: () => void;
  onNavigate: (screen: string) => void;
  activeScreen?: string;
}

interface MenuItem {
  id: string;
  title: string;
  IconComponent: React.ElementType;
  screen: string;
}

const MENU_ITEMS: MenuItem[] = [
  { id: '1', title: 'Home', IconComponent: Home, screen: 'Home' },
  { id: '7', title: 'Add Items', IconComponent: PlusCircle, screen: 'AddItems' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  visible,
  onClose,
  onNavigate,
  activeScreen,
}) => {
  const insets = useSafeAreaInsets();
  const timeBasedColor = getTimeBasedColor();

  // Generate gradient colors based on time
  const gradientColors = React.useMemo(() => {
    const baseColor = timeBasedColor || COLORS.primary;
    // Ensure baseColor is a valid hex string
    const validColor = baseColor.startsWith('#') ? baseColor : COLORS.primary;
    
    return [
      validColor,
      validColor.length === 7 ? validColor + 'DD' : validColor // Fallback if not hex
    ]; 
  }, [timeBasedColor]);

  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // Staggered animations for items
  const itemAnims = useRef(MENU_ITEMS.map(() => new Animated.Value(0))).current;

  // PanResponder for swipe to close
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10 && Math.abs(gestureState.dy) < 10;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) { // Only allow swiping left
           slideAnim.setValue(Math.max(gestureState.dx, -SIDEBAR_WIDTH));
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -SIDEBAR_WIDTH / 3 || gestureState.vx < -0.5) {
          onClose();
        } else {
          // Reset with spring physics
          Animated.spring(slideAnim, {
            toValue: 0,
            useNativeDriver: true,
            damping: 20,
            mass: 1,
            stiffness: 100,
            overshootClamping: false,
          }).start();
        }
      },
    })
  ).current;

  useEffect(() => {
    if (visible) {
      // Reset item animations
      itemAnims.forEach(anim => anim.setValue(0));

      Animated.parallel([
        // Advanced spring animation for opening
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 20,
          mass: 1,
          stiffness: 100,
          overshootClamping: false,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        // Snappier staggered entrance for items
        Animated.stagger(50, itemAnims.map(anim => 
          Animated.spring(anim, {
            toValue: 1,
            useNativeDriver: true,
            damping: 15,
            stiffness: 120,
          })
        ))
      ]).start();
    } else {
      Animated.parallel([
        // Smooth acceleration for closing
        Animated.timing(slideAnim, {
          toValue: -SIDEBAR_WIDTH,
          duration: 250,
          useNativeDriver: true,
          easing: Easing.in(Easing.cubic),
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleNavigation = (screen: string) => {
    onClose();
    setTimeout(() => {
      onNavigate(screen);
    }, 300);
  };

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      onRequestClose={onClose}
      animationType="none"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: fadeAnim },
          ]}
        >
          <TouchableOpacity
            style={styles.backdropTouch}
            activeOpacity={1}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sidebar,
            {
              transform: [{ translateX: slideAnim }],
              paddingTop: 0, // Handled by header padding
              paddingBottom: insets.bottom + SPACING.lg,
            },
          ]}
          {...panResponder.panHandlers}
        >
          {/* Modern Gradient Header */}
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.headerContainer, { paddingTop: insets.top + SPACING.xl }]}
          >
            <View style={styles.headerContent}>
              <View style={styles.logoWrapper}>
                 <Image
                  source={require('../assets/icons/company-logo1.jpg')}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.headerTexts}>
                <Text style={styles.appName}>Study App</Text>
                <Text style={styles.appMotto}>Empower your learning</Text>
              </View>
            </View>
            {/* Decorative Circles */}
            <View style={styles.headerCircle1} />
            <View style={styles.headerCircle2} />
          </LinearGradient>

          {/* Menu Items */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.menuContainer}
          >
            <Text style={styles.sectionTitle}>MENU</Text>
            {MENU_ITEMS.map((item, index) => {
              const isActive = activeScreen === item.screen;
              const scale = itemAnims[index] || new Animated.Value(1);
              
              return (
                <Animated.View
                  key={item.id}
                  style={{
                    transform: [
                      { scale: scale },
                      { translateX: scale.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-50, 0]
                        }) 
                      }
                    ],
                    opacity: scale
                  }}
                >
                  <TouchableOpacity
                    style={[
                      styles.menuItem,
                      isActive && styles.menuItemActive,
                    ]}
                    onPress={() => handleNavigation(item.screen)}
                    activeOpacity={0.7}
                  >
                    {isActive && (
                      <LinearGradient
                        colors={[timeBasedColor ? timeBasedColor + '20' : COLORS.primaryLight, '#F0F9FF']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                      />
                    )}
                    
                    <View style={[
                      styles.iconContainer, 
                      isActive ? styles.iconContainerActive : null
                    ]}>
                      <item.IconComponent 
                        size={20} 
                        color={isActive ? (timeBasedColor || COLORS.primary) : COLORS.light.textSecondary} 
                      />
                    </View>
                    
                    <Text
                      style={[
                        styles.menuTitle,
                        isActive && { color: timeBasedColor || COLORS.primary, fontWeight: '800' },
                      ]}
                    >
                      {item.title}
                    </Text>
                    
                    {isActive && (
                      <View style={[styles.activeIndicator, { backgroundColor: timeBasedColor || COLORS.primary }]} />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.logoutButton}>
              <LinearGradient
                colors={[COLORS.white, '#F8FAFC']}
                style={styles.logoutGradient}
              >
                <LogOut size={20} color={COLORS.danger} style={{ marginRight: SPACING.md }} />
                <Text style={styles.logoutText}>Log Out</Text>
              </LinearGradient>
            </TouchableOpacity>
            <Text style={styles.versionText}>Version 1.0.0</Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    zIndex: 1000,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  backdropTouch: {
    flex: 1,
  },
  sidebar: {
    width: SIDEBAR_WIDTH,
    height: '100%',
    backgroundColor: COLORS.white,
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    ...SHADOWS.xl,
    elevation: 20,
    overflow: 'hidden',
  },
  // Header Styles
  headerContainer: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING['3xl'],
    position: 'relative',
    overflow: 'hidden',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  logoWrapper: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    ...SHADOWS.lg,
  },
  logo: {
    width: 45,
    height: 45,
  },
  headerTexts: {
    flex: 1,
  },
  appName: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    fontFamily: FONTS.families.poppinsBold,
  },
  appMotto: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
    fontWeight: '500',
    fontFamily: FONTS.families.poppinsMedium,
  },
  headerCircle1: {
    position: 'absolute',
    right: -30,
    top: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 1,
  },
  headerCircle2: {
    position: 'absolute',
    right: 60,
    top: -60,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    zIndex: 1,
  },
  // Menu Styles
  menuContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.light.textTertiary,
    marginBottom: SPACING.lg,
    marginLeft: SPACING.sm,
    letterSpacing: 1.5,
    fontFamily: FONTS.families.poppinsBold,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    position: 'relative',
  },
  menuItemActive: {
    // Background handled by LinearGradient
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    backgroundColor: COLORS.gray[100],
  },
  iconContainerActive: {
    backgroundColor: COLORS.white,
  },
  menuTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    color: COLORS.light.textSecondary,
    fontWeight: '600',
    flex: 1,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  menuTitleActive: {
    color: COLORS.primary,
    fontWeight: '800',
    fontFamily: FONTS.families.poppinsBold,
  },
  activeIndicator: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    position: 'absolute',
    right: SPACING.md,
  },
  // Footer Styles
  footer: {
    padding: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.light.border,
    backgroundColor: COLORS.gray[50],
  },
  logoutButton: {
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
    backgroundColor: COLORS.white,
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.dangerLight,
  },
  logoutText: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontWeight: '700',
    color: COLORS.danger,
    fontFamily: FONTS.families.poppinsBold,
  },
  versionText: {
    textAlign: 'center',
    marginTop: SPACING.lg,
    fontSize: 10,
    color: COLORS.light.textTertiary,
    fontWeight: '500',
    fontFamily: FONTS.families.poppinsMedium,
  },
});
