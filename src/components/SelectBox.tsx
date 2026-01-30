import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Animated,
} from 'react-native';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
  FONTS,
} from '../theme';

interface SelectBoxProps {
  label: string;
  value: string;
  options: (string | { label: string; value: string })[];
  onSelect: (value: string) => void;
  textColor: string;
  cardBgColor: string;
  placeholder?: string;
}

const SelectBox: React.FC<SelectBoxProps> = ({
  label,
  value,
  options,
  onSelect,
  textColor,
  cardBgColor,
  placeholder = 'Select an option',
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.95);
    }
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    onSelect(optionValue);
    setIsOpen(false);
  };

  const getDisplayValue = () => {
    if (!value) return placeholder;
    const selected = options.find(opt => 
      typeof opt === 'string' ? opt === value : opt.value === value
    );
    if (!selected) return value;
    return typeof selected === 'string' ? selected : selected.label;
  };

  return (
    <>
      <View style={styles.formGroup}>
        <Text style={[styles.formLabel, { color: textColor }]}>{label}</Text>
        <TouchableOpacity
          style={[
            styles.dropdownButton,
            {
              backgroundColor: cardBgColor,
              borderColor: isOpen ? COLORS.primary : COLORS.light.border,
            },
          ]}
          onPress={() => setIsOpen(true)}
          activeOpacity={0.7}
        >
          <Text 
            style={[
              styles.dropdownButtonText, 
              { color: value ? textColor : COLORS.light.textSecondary }
            ]}
            numberOfLines={1}
          >
            {getDisplayValue()}
          </Text>
          <View style={[styles.iconContainer, isOpen && styles.iconContainerActive]}>
            <Text style={[styles.dropdownArrow, isOpen && { color: COLORS.primary }]}>▼</Text>
          </View>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isOpen}
        transparent={true}
        animationType="none"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.dropdownOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <Animated.View 
            style={[
              styles.dropdownMenu, 
              { 
                backgroundColor: cardBgColor,
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }]
              }
            ]}
          >
            <View style={styles.dropdownHeader}>
              <Text style={[styles.dropdownTitle, { color: textColor }]}>{label}</Text>
              <TouchableOpacity onPress={() => setIsOpen(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView 
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={true}
            >
              {options.length > 0 ? (
                options.map((option, index) => {
                  const optValue = typeof option === 'string' ? option : option.value;
                  const optLabel = typeof option === 'string' ? option : option.label;
                  const isSelected = value === optValue;

                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.dropdownItemActive,
                      ]}
                      onPress={() => handleSelect(optValue)}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          {
                            color: isSelected ? COLORS.primary : textColor,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {optLabel}
                      </Text>
                      {isSelected && (
                        <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>✓</Text>
                      )}
                    </TouchableOpacity>
                  );
                })
              ) : (
                <View style={styles.emptyState}>
                  <Text style={{ color: COLORS.light.textSecondary }}>No options available</Text>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  formGroup: {
    marginBottom: SPACING.lg,
  },
  formLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '700',
    marginBottom: SPACING.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    opacity: 0.8,
    fontFamily: FONTS.families.poppinsBold,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    height: 56,
    ...SHADOWS.sm,
  },
  dropdownButtonText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '500',
    flex: 1,
    marginRight: SPACING.sm,
    fontFamily: FONTS.families.poppinsMedium,
  },
  iconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  iconContainerActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    transform: [{ rotate: '180deg' }],
  },
  dropdownArrow: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.light.textSecondary,
    fontFamily: FONTS.families.poppinsBold,
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  dropdownMenu: {
    borderRadius: BORDER_RADIUS.xl,
    width: '100%',
    maxHeight: 400,
    ...SHADOWS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  dropdownTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontWeight: '700',
    fontFamily: FONTS.families.poppinsBold,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.light.textSecondary,
    fontFamily: FONTS.families.poppinsBold,
  },
  scrollView: {
    maxHeight: 300,
  },
  scrollContent: {
    padding: SPACING.sm,
  },
  dropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: 2,
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
  },
  dropdownItemText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  emptyState: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SelectBox;
