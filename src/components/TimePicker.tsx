import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
  Animated,
} from 'react-native';
import { Clock, ChevronDown } from 'lucide-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, TYPOGRAPHY, FONTS } from '../theme';

interface TimePickerProps {
  label: string;
  value: string;
  onChange: (time: string) => void;
  textColor: string;
  cardBgColor: string;
  accentColor: string;
  icon?: React.ReactNode;
}

const TimePicker: React.FC<TimePickerProps> = ({
  label,
  value,
  onChange,
  textColor,
  cardBgColor,
  accentColor,
  icon,
}) => {
  const [visible, setVisible] = useState(false);
  const [selectedHour, setSelectedHour] = useState(0);
  const [selectedMinute, setSelectedMinute] = useState(0);
  
  // Animation for modal
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Refs for scrolling
  const hourScrollRef = useRef<ScrollView>(null);
  const minuteScrollRef = useRef<ScrollView>(null);

  const ITEM_HEIGHT = 50;
  const VISIBLE_ITEMS = 5; // Show 5 items for better wheel effect
  const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
  const HALF_HEIGHT = (PICKER_HEIGHT - ITEM_HEIGHT) / 2;

  // Parse initial value
  const parseTime = (timeStr: string) => {
    const match = timeStr.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?/);
    if (match) {
      let h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const ampm = match[3]?.toUpperCase();
      
      if (ampm) {
        if (ampm === 'PM' && h < 12) h += 12;
        if (ampm === 'AM' && h === 12) h = 0;
      }
      return { h, m };
    }
    return { h: 9, m: 0 };
  };

  const openPicker = () => {
    const { h, m } = parseTime(value);
    setSelectedHour(h);
    setSelectedMinute(m);
    setVisible(true);
    
    // Animate in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 20,
        stiffness: 90,
      }),
    ]).start();
  };

  const closePicker = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  };

  // Scroll to selected time when modal opens
  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        hourScrollRef.current?.scrollTo({ y: selectedHour * ITEM_HEIGHT, animated: false });
        minuteScrollRef.current?.scrollTo({ y: selectedMinute * ITEM_HEIGHT, animated: false });
      }, 50);
    }
  }, [visible]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>, type: 'hour' | 'minute') => {
    const y = e.nativeEvent.contentOffset.y;
    const index = Math.round(y / ITEM_HEIGHT);
    
    if (type === 'hour') {
      const safeIndex = Math.max(0, Math.min(index, 23));
      setSelectedHour(safeIndex);
    } else {
      const safeIndex = Math.max(0, Math.min(index, 59));
      setSelectedMinute(safeIndex);
    }
  };

  const handleConfirm = () => {
    let h = selectedHour;
    const m = selectedMinute;
    const ampm = h >= 12 ? 'PM' : 'AM';
    let displayH = h % 12;
    if (displayH === 0) displayH = 12;
    
    const formattedTime = `${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
    onChange(formattedTime);
    closePicker();
  };

  // Generate display string for the header
  const getDisplayTime = () => {
    const ampm = selectedHour >= 12 ? 'PM' : 'AM';
    let displayH = selectedHour % 12;
    if (displayH === 0) displayH = 12;
    return `${String(displayH).padStart(2, '0')}:${String(selectedMinute).padStart(2, '0')} ${ampm}`;
  };

  return (
    <View style={styles.formGroup}>
      <Text style={[styles.formLabel, { color: textColor }]}>{label}</Text>
      <TouchableOpacity
        style={[styles.timeInputContainer, { backgroundColor: cardBgColor }]}
        onPress={openPicker}
        activeOpacity={0.7}
      >
        <View style={[styles.iconBox, { backgroundColor: accentColor + '15' }]}>
          {icon ? (
             typeof icon === 'string' ? <Text style={[styles.timeIcon, { color: accentColor }]}>{icon}</Text> : icon
          ) : (
             <Clock size={18} color={accentColor} />
          )}
        </View>
        <Text style={[styles.timeText, { color: textColor }]}>{value}</Text>
        <ChevronDown size={12} color={COLORS.light.textSecondary} />
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={closePicker}
      >
        <View style={styles.modalContainer}>
          <Animated.View 
            style={[
              styles.modalOverlay, 
              { opacity: fadeAnim }
            ]}
          >
            <TouchableOpacity 
              style={styles.overlayTouch} 
              activeOpacity={1} 
              onPress={closePicker}
            />
          </Animated.View>

          <Animated.View 
            style={[
              styles.modalContent, 
              { 
                backgroundColor: cardBgColor,
                transform: [
                  {
                    translateY: slideAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [600, 0],
                    })
                  }
                ]
              }
            ]}
          >
            {/* Header */}
            <LinearGradient
              colors={[accentColor, accentColor + 'DD']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Select Time</Text>
              <Text style={styles.modalTimeDisplay}>{getDisplayTime()}</Text>
            </LinearGradient>
            
            <View style={[styles.pickerContainer, { height: PICKER_HEIGHT }]}>
              {/* Selection Highlight Bar */}
              <View 
                style={[
                  styles.selectionHighlight, 
                  { 
                    top: HALF_HEIGHT, 
                    height: ITEM_HEIGHT,
                    borderColor: accentColor,
                    backgroundColor: accentColor + '10'
                  }
                ]} 
              />

              {/* Hours */}
              <View style={styles.column}>
                <Text style={[styles.columnLabel, { color: textColor }]}>Hour</Text>
                <ScrollView 
                  ref={hourScrollRef}
                  style={styles.scrollColumn} 
                  contentContainerStyle={{ paddingVertical: HALF_HEIGHT }}
                  showsVerticalScrollIndicator={false}
                  snapToInterval={ITEM_HEIGHT}
                  decelerationRate="fast"
                  onMomentumScrollEnd={(e) => handleScrollEnd(e, 'hour')}
                  onScrollEndDrag={(e) => handleScrollEnd(e, 'hour')}
                >
                  {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                    <TouchableOpacity
                      key={h}
                      style={[styles.pickerItem, { height: ITEM_HEIGHT }]}
                      onPress={() => {
                        setSelectedHour(h);
                        hourScrollRef.current?.scrollTo({ y: h * ITEM_HEIGHT, animated: true });
                      }}
                    >
                      <Text style={[
                        styles.pickerItemText, 
                        { 
                          color: selectedHour === h ? accentColor : COLORS.light.textSecondary,
                          fontSize: selectedHour === h ? 24 : 18,
                          fontWeight: selectedHour === h ? '700' : '400',
                          opacity: selectedHour === h ? 1 : 0.5
                        }
                      ]}>
                        {String(h).padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <Text style={[styles.separator, { color: textColor, marginTop: 20 }]}>:</Text>

              {/* Minutes */}
              <View style={styles.column}>
                <Text style={[styles.columnLabel, { color: textColor }]}>Minute</Text>
                <ScrollView 
                  ref={minuteScrollRef}
                  style={styles.scrollColumn} 
                  contentContainerStyle={{ paddingVertical: HALF_HEIGHT }}
                  showsVerticalScrollIndicator={false}
                  snapToInterval={ITEM_HEIGHT}
                  decelerationRate="fast"
                  onMomentumScrollEnd={(e) => handleScrollEnd(e, 'minute')}
                  onScrollEndDrag={(e) => handleScrollEnd(e, 'minute')}
                >
                  {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.pickerItem, { height: ITEM_HEIGHT }]}
                      onPress={() => {
                        setSelectedMinute(m);
                        minuteScrollRef.current?.scrollTo({ y: m * ITEM_HEIGHT, animated: true });
                      }}
                    >
                      <Text style={[
                        styles.pickerItemText, 
                        { 
                          color: selectedMinute === m ? accentColor : COLORS.light.textSecondary,
                          fontSize: selectedMinute === m ? 24 : 18,
                          fontWeight: selectedMinute === m ? '700' : '400',
                          opacity: selectedMinute === m ? 1 : 0.5
                        }
                      ]}>
                        {String(m).padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.actionButton, styles.cancelButton]}
                onPress={closePicker}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: accentColor }]}
                onPress={handleConfirm}
              >
                <Text style={styles.confirmButtonText}>Confirm Time</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  formGroup: {
    marginBottom: SPACING.lg,
    flex: 1,
  },
  formLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.sm,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  timeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.sm,
    paddingRight: SPACING.md,
    height: 56,
    ...SHADOWS.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  timeIcon: {
    fontSize: 18,
  },
  timeText: {
    flex: 1,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '600',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  chevron: {
    fontSize: 12,
    opacity: 0.5,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  overlayTouch: {
    flex: 1,
  },
  modalContent: {
    borderTopLeftRadius: BORDER_RADIUS.xl * 1.5,
    borderTopRightRadius: BORDER_RADIUS.xl * 1.5,
    ...SHADOWS.xl,
    overflow: 'hidden',
    paddingBottom: SPACING.xl,
  },
  modalHeader: {
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  modalTimeDisplay: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
  pickerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: SPACING.lg,
    position: 'relative',
  },
  selectionHighlight: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    zIndex: 10,
  },
  columnLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.xs,
    opacity: 0.5,
    position: 'absolute',
    top: -20,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  scrollColumn: {
    width: '100%',
  },
  pickerItem: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerItemText: {
    // styles handled dynamically
  },
  separator: {
    fontSize: 24,
    fontWeight: 'bold',
    marginHorizontal: SPACING.xs,
    zIndex: 10,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  actionButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.light.background,
    borderWidth: 1,
    borderColor: COLORS.light.border,
  },
  cancelButtonText: {
    fontWeight: '600',
    fontSize: TYPOGRAPHY.body2.fontSize,
    color: COLORS.light.textSecondary,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  confirmButtonText: {
    fontWeight: '700',
    fontSize: TYPOGRAPHY.body2.fontSize,
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
});

export default TimePicker;
