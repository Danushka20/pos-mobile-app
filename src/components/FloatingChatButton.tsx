import React from 'react';
import { View, TouchableOpacity, StyleSheet, Dimensions, Text } from 'react-native';
import { COLORS, SHADOWS } from '../theme/theme';

interface FloatingChatButtonProps {
  onPress: () => void;
  unreadCount?: number;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({ onPress, unreadCount = 0 }) => {
  return (
    <TouchableOpacity
      style={[styles.floatingButton, { backgroundColor: COLORS.primary }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.buttonIcon}>💬</Text>
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  floatingButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.lg,
    elevation: 8,
    zIndex: 999,
  },
  buttonIcon: {
    fontSize: 30,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default FloatingChatButton;
