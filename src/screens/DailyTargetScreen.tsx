import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  SafeAreaView,
  Modal,
  Dimensions,
  Animated,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Timer, BookOpen, Target } from 'lucide-react-native';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
  FONTS,
  createThemedStyles,
} from '../theme';
import { getTimeBasedColor } from '../utils/timeBasedColor';
import { AlertComponent } from '../components';
import { useStudyHours } from '../context/StudyHoursContext';
import firestore from '@react-native-firebase/firestore';
import { getGradePlan, getUserCollection } from '../services/firebaseService';

interface DailyTargetScreenProps {
  onBack?: () => void;
  onSave?: (data: DailyTarget) => void;
}

interface DailyTarget {
  id?: string;
  date: string;
  targetHours: number | string;
  subject: string;
  notes: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DailyTargetScreen: React.FC<DailyTargetScreenProps> = ({ onBack, onSave }) => {
  const insets = useSafeAreaInsets();
  const themedStyles = createThemedStyles();
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');

  const backgroundColor = themedStyles.container.backgroundColor;
  const textColor = themedStyles.text.color;
  const cardBgColor = themedStyles.card.backgroundColor;
  const timeBasedColor = getTimeBasedColor();
  
  // Safe gradient colors with fallback
  const gradientColors = React.useMemo(() => {
    const baseColor = timeBasedColor || COLORS.primary || '#3b82f6';
    // Ensure baseColor is a valid hex string
    const validColor = baseColor.startsWith('#') ? baseColor : '#3b82f6';
    return [
      validColor,
      validColor.length === 7 ? validColor + 'CC' : validColor.slice(0, 7) + 'CC',
      validColor.length === 7 ? validColor + '99' : validColor.slice(0, 7) + '99'
    ];
  }, [timeBasedColor]);
  
  // Get data from StudyHoursContext
  const studyHours = useStudyHours();
  const { 
    gradePlan, 
    durationDays = 0,
    dailyTarget = 0, 
    dailyTargets = { classTarget: 0, selfStudyTarget: 0, pastPaperTarget: 0 }, 
    completedByType = { classHours: 0, selfStudyHours: 0, pastPaperHours: 0 },
    daysElapsed = 0, 
    daysRemaining = 0,
    activeGradeId,
    setActiveGradeId,
    refreshFromFirestore,
  } = studyHours || {};

  // Load grades for selection
  const [grades, setGrades] = useState<any[]>([]);
  // Removed per-grade subject handling; always in All Grades aggregate mode
  const [selectedDuration, setSelectedDuration] = useState<string>('6mo');
  
  // Daily targets tracking
  const [dailyTargetRecords, setDailyTargetRecords] = useState<any[]>([]);
  const [completedDaysCount, setCompletedDaysCount] = useState(0);
  // Custom duration modal state
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customDays, setCustomDays] = useState('');
  
  // Track total hours from subjects
  const [totalSubjectHours, setTotalSubjectHours] = useState(0);
  // Auto-save guard to avoid duplicate writes for the same grade/day
  const [autoSaveAttempted, setAutoSaveAttempted] = useState(false);

  const durationOptions = [
    { value: '3mo', label: '3 Months', days: 90 },
    { value: '4mo', label: '4 Months', days: 120 },
    { value: '6mo', label: '6 Months', days: 180 },
    { value: '8mo', label: '8 Months', days: 240 },
    { value: '1yr', label: '1 Year', days: 365 },
    { value: '2yr', label: '2 Years', days: 730 },
  ];

  React.useEffect(() => {
    loadGrades();
    loadSubjectHours();
  }, []);

  // Reset auto-save guard when switching active grade so new grade can auto-save
  React.useEffect(() => {
    setAutoSaveAttempted(false);
  }, [activeGradeId]);

  React.useEffect(() => {
    loadDailyTargets();
  }, [activeGradeId]);

  const loadDailyTargets = async () => {
    if (!activeGradeId) return;
    
    try {
      const snapshot = await getUserCollection('dailyTargets')
        .where('gradeId', '==', activeGradeId)
        .orderBy('date', 'desc')
        .get();
      
      const records = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      
      setDailyTargetRecords(records);
      setCompletedDaysCount(records.length);
      
      console.log('✅ Loaded', records.length, 'daily target records');
    } catch (error: any) {
      console.error('Error loading daily targets:', error);
      
      // If index error, try without orderBy as fallback
      if (error.code === 'failed-precondition' || error.message?.includes('index')) {
        console.log('⚠️ Index required. Loading without sorting...');
        try {
          const fallbackSnapshot = await getUserCollection('dailyTargets')
            .where('gradeId', '==', activeGradeId)
            .get();
          
          const records = fallbackSnapshot.docs
            .map(doc => ({
              id: doc.id,
              ...doc.data(),
            }))
            .sort((a: any, b: any) => (b.date || '').localeCompare(a.date || '')); // Sort in memory
          
          setDailyTargetRecords(records);
          setCompletedDaysCount(records.length);
          
          console.log('✅ Loaded', records.length, 'daily target records (sorted in memory)');
          
          // Show alert with index creation link
          if (error.message?.includes('https://')) {
            const indexUrl = error.message.match(/https:\/\/[^\s]+/)?.[0];
            console.log('📋 Create Firestore index here:', indexUrl);
            showAlert(
              'error',
              'Index Required',
              'Please create a Firestore index. Check console for the link.'
            );
          }
        } catch (fallbackError) {
          console.error('Fallback query also failed:', fallbackError);
        }
      }
    }
  };

  const loadGrades = async () => {
    try {
      const snapshot = await getUserCollection('grades').get();
      const gradesData = snapshot.docs.map(doc => {
        const data = doc.data() || {};
        return {
          id: doc.id,
          ...data,
          totalHours: Number(data.totalHours || 0),
        };
      }) as any[];
      // Only store actual grade documents; aggregate calculated dynamically
      setGrades(gradesData);
      // Force All Grades mode always
      setActiveGradeId?.('ALL_GRADES');
      
      // Refresh context to load gradePlan from Firestore
      setTimeout(() => {
        refreshFromFirestore?.();
      }, 300);
    } catch (error) {
      console.error('Error loading grades:', error);
    }
  };

  // Removed grade selection & per-grade subject loading (aggregate only)

  // Log when gradePlan updates
  React.useEffect(() => {
    if (gradePlan) {
      console.log('✅ GradePlan loaded:', {
        grade: gradePlan.gradeName,
        duration: gradePlan.duration,
        durationDays: gradePlan.durationDays,
        totalHours: gradePlan.totalHours,
        dailyTargetHours: gradePlan.dailyTargetHours,
      });
      // Set selected duration from existing plan
      setSelectedDuration(gradePlan.duration);
    } else {
      console.log('❌ No grade plan loaded');
    }
  }, [gradePlan]);

  const handleDurationSelect = async (duration: string) => {
    setSelectedDuration(duration);
    
    if (!activeGradeId) return;
    
    try {
      const selectedOption = durationOptions.find(opt => opt.value === duration);
      if (!selectedOption) return;

      console.log('🔄 Updating duration plan:', {
        gradeId: activeGradeId,
        duration,
        days: selectedOption.days,
      });

      // Aggregate over all subjects (always All Grades mode)
      const subjectsSnapshot = await getUserCollection('subjects').get();

      let totalClassHours = 0;
      let totalSelfStudyHours = 0;
      let totalPastPaperHours = 0;

      subjectsSnapshot.forEach(doc => {
        const subject = doc.data();
        totalClassHours += subject.classHours || 0;
        totalSelfStudyHours += subject.selfStudyHours || 0;
        totalPastPaperHours += subject.pastPaperHours || 0;
      });

      const totalHours = totalClassHours + totalSelfStudyHours + totalPastPaperHours;

      // Calculate daily targets
      const dailyClassTarget = parseFloat((totalClassHours / selectedOption.days).toFixed(2));
      const dailySelfStudyTarget = parseFloat((totalSelfStudyHours / selectedOption.days).toFixed(2));
      const dailyPastPaperTarget = parseFloat((totalPastPaperHours / selectedOption.days).toFixed(2));
      const dailyTargetHours = parseFloat((totalHours / selectedOption.days).toFixed(2));

      // Get grade name or aggregated label
      let gradeName = 'Grade';
      gradeName = 'All Grades';

      // Save grade plan
      const gradePlanData = {
        gradeId: activeGradeId,
        gradeName,
        duration: duration as any,
        durationDays: selectedOption.days,
        startDate: new Date().toISOString(),
        // initialize day counters for the new plan
        daysElapsed: 0,
        daysRemaining: selectedOption.days,
        totalHours,
        totalClassHours,
        totalSelfStudyHours,
        totalPastPaperHours,
        dailyTargetHours,
        dailyClassTarget,
        dailySelfStudyTarget,
        dailyPastPaperTarget,
      };

      await getUserCollection('gradePlans').doc(activeGradeId).set(gradePlanData, { merge: true });

      console.log('✅ Grade plan saved:', {
        gradeId: activeGradeId,
        dailyTargetHours,
        totalHours,
        durationDays: selectedOption.days,
      });

      // Check if any hours were found
      if (totalHours === 0) {
        showAlert(
          'error',
          'No Hours Found',
          'Please add hours to your subjects in the Add Items screen first. Go to Add Items > Subjects > Edit each subject to set Class Hours, Self-Study Hours, and Past-Paper Hours.'
        );
      } else {
        showAlert('success', 'Duration Updated', `Plan set for ${selectedOption.days} days`);
      }

      // No per-grade subject reload needed

      // Refresh context to show new calculations
      setTimeout(() => {
        refreshFromFirestore?.();
        loadSubjectHours(); // Reload subject hours
      }, 300);

    } catch (error) {
      console.error('❌ Error updating duration:', error);
      showAlert('error', 'Error', 'Failed to update duration plan');
    }
  };

  // Handle custom duration (days provided by user)
  const handleDurationCustom = async (days: number) => {
    if (!activeGradeId || !Number.isFinite(days) || days <= 0) return;
    try {
      console.log('🔄 Setting custom duration plan:', { gradeId: activeGradeId, days });

      // Aggregate over all subjects
      const subjectsSnapshot = await getUserCollection('subjects').get();
      let totalClassHours = 0;
      let totalSelfStudyHours = 0;
      let totalPastPaperHours = 0;
      subjectsSnapshot.forEach(doc => {
        const subject = doc.data();
        totalClassHours += subject.classHours || 0;
        totalSelfStudyHours += subject.selfStudyHours || 0;
        totalPastPaperHours += subject.pastPaperHours || 0;
      });

      const totalHours = totalClassHours + totalSelfStudyHours + totalPastPaperHours;
      const dailyClassTarget = parseFloat((totalClassHours / days).toFixed(2));
      const dailySelfStudyTarget = parseFloat((totalSelfStudyHours / days).toFixed(2));
      const dailyPastPaperTarget = parseFloat((totalPastPaperHours / days).toFixed(2));
      const dailyTargetHours = parseFloat((totalHours / days).toFixed(2));

      const gradeName = 'All Grades';

      const gradePlanData = {
        gradeId: activeGradeId,
        gradeName,
        duration: 'custom' as any,
        durationDays: days,
        startDate: new Date().toISOString(),
        daysElapsed: 0,
        daysRemaining: days,
        totalHours,
        totalClassHours,
        totalSelfStudyHours,
        totalPastPaperHours,
        dailyTargetHours,
        dailyClassTarget,
        dailySelfStudyTarget,
        dailyPastPaperTarget,
      };

      await getUserCollection('gradePlans').doc(activeGradeId).set(gradePlanData, { merge: true });
      console.log('✅ Custom grade plan saved:', { gradeId: activeGradeId, days, dailyTargetHours });

      if (totalHours === 0) {
        showAlert(
          'error',
          'No Hours Found',
          'Please add hours to your subjects in the Add Items screen first. Go to Add Items > Subjects > Edit each subject to set Class Hours, Self-Study Hours, and Past-Paper Hours.'
        );
      } else {
        showAlert('success', 'Custom Plan Updated', `Plan set for ${days} days`);
      }

      setCustomModalVisible(false);
      setCustomDays('');

      setTimeout(() => {
        refreshFromFirestore?.();
        loadSubjectHours();
      }, 300);
    } catch (error) {
      console.error('❌ Error setting custom duration:', error);
      showAlert('error', 'Error', 'Failed to set custom duration plan');
    }
  };

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const getTargetStatus = (hours: number) => {
    if (hours >= 8) return { status: 'Excellent', color: '#22c55e' };
    if (hours >= 6) return { status: 'Good', color: '#3b82f6' };
    if (hours >= 4) return { status: 'Fair', color: '#f59e0b' };
    return { status: 'Low', color: '#ef4444' };
  };

  // Load total hours from subjects
  const loadSubjectHours = async () => {
    try {
      const subjectsSnapshot = await getUserCollection('subjects').get();
      
      let totalClassHours = 0;
      let totalSelfStudyHours = 0;
      let totalPastPaperHours = 0;

      subjectsSnapshot.forEach(doc => {
        const subject = doc.data();
        totalClassHours += subject.classHours || 0;
        totalSelfStudyHours += subject.selfStudyHours || 0;
        totalPastPaperHours += subject.pastPaperHours || 0;
      });

      const total = totalClassHours + totalSelfStudyHours + totalPastPaperHours;
      setTotalSubjectHours(total);
      
      console.log('📚 Subject Hours Loaded:', {
        classHours: totalClassHours,
        selfStudyHours: totalSelfStudyHours,
        pastPaperHours: totalPastPaperHours,
        total,
      });
    } catch (error) {
      console.error('Error loading subject hours:', error);
    }
  };
  
  const durationLabel = gradePlan?.duration || selectedDuration || 'Not Set';
  const totalDays = durationDays || durationOptions.find(opt => opt.value === selectedDuration)?.days || 0;
  // Total across all grades (coerced numbers)
  const allGradesTotal = grades.reduce((sum, g) => sum + Number(g.totalHours || 0), 0);

  // Calculate daily target: coerce Firestore fields to numbers to avoid string math issues
  let calculatedDailyTarget = 0;
  const gradePlanDailyTarget = Number(gradePlan?.dailyTargetHours || 0);
  const gradePlanTotalHours = Number(gradePlan?.totalHours || 0);
  const effectiveTotalHours = totalSubjectHours > 0 ? totalSubjectHours : (gradePlanTotalHours > 0 ? gradePlanTotalHours : allGradesTotal);

  if (gradePlanDailyTarget > 0) {
    // Use stored Firestore value if present (coerced)
    calculatedDailyTarget = parseFloat(gradePlanDailyTarget.toFixed(2));
  } else if (effectiveTotalHours > 0 && totalDays > 0) {
    // Calculate from loaded subject hours or coerced gradePlan/all-grades total
    calculatedDailyTarget = parseFloat((effectiveTotalHours / totalDays).toFixed(2));
  }

  console.log('📊 Daily Target Calculation:', {
    hasGradePlan: !!gradePlan,
    firestoreValueRaw: gradePlan?.dailyTargetHours,
    firestoreValueCoerced: gradePlanDailyTarget,
    totalSubjectHours,
    gradePlanTotalHours,
    allGradesTotal,
    effectiveTotalHours,
    totalDays,
    calculatedDailyTarget,
    source: gradePlanDailyTarget > 0 ? 'Firestore' : 'Calculated',
  });

  // Auto-update gradePlan daysElapsed/daysRemaining based on startDate
  React.useEffect(() => {
    if (!activeGradeId || !gradePlan) return;

    try {
      const start = gradePlan.startDate ? new Date(gradePlan.startDate) : null;
      if (!start) return;

      const now = new Date();
      const diffDays = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      const durationTotal = Number(gradePlan.durationDays || totalDays || 0);
      const clampedElapsed = Math.max(0, Math.min(diffDays, durationTotal));
      const remaining = Math.max(0, durationTotal - clampedElapsed);

      // If values differ, persist them to Firestore
      const existingElapsed = Number((gradePlan as any).daysElapsed || 0);
      const existingRemaining = Number((gradePlan as any).daysRemaining || 0);
      if (existingElapsed !== clampedElapsed || existingRemaining !== remaining) {
        getUserCollection('gradePlans')
          .doc(activeGradeId)
          .set(
            {
              daysElapsed: clampedElapsed,
              daysRemaining: remaining,
              updatedAt: firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          )
          .then(() => {
            console.log('✅ gradePlan days updated:', { clampedElapsed, remaining });
            // refresh local context after update
            setTimeout(() => refreshFromFirestore?.(), 300);
          })
          .catch(err => console.error('Error updating gradePlan days:', err));
      }
    } catch (err) {
      console.error('Error computing gradePlan elapsed days:', err);
    }
  }, [activeGradeId, gradePlan]);

  // Auto-save the calculated daily target: query Firestore and upsert by dateKey to prevent duplicates
  React.useEffect(() => {
    if (!activeGradeId) return;
    
    // Calculate target based on total hours and duration days
    // Formula: (Total Hours / Total Days) * 60 minutes
    if (effectiveTotalHours <= 0 || totalDays <= 0) return;
    
    const dailyHours = effectiveTotalHours / totalDays;
    const targetMinutes = Math.round(dailyHours * 60);

    if (targetMinutes <= 0) return;

    const todayKey = new Date().toISOString().slice(0, 10);

    const doAutoSave = async () => {
      try {
        // Look for an existing document for this grade and today's dateKey
        const snap = await getUserCollection('dailyTargets')
          .where('gradeId', '==', activeGradeId)
          .where('dateKey', '==', todayKey)
          .limit(1)
          .get();

        // Format as "Xh Ym"
        const h = Math.floor(targetMinutes / 60);
        const m = targetMinutes % 60;
        let targetString = '';
        if (h > 0 && m > 0) targetString = `${h}h ${m}m`;
        else if (h > 0) targetString = `${h}h`;
        else targetString = `${m}m`;

        if (!snap.empty) {
          const doc = snap.docs[0];
          const data = doc.data() as any;
          // Update targetHours only if it differs
          if (data.targetHours !== targetString) {
            await getUserCollection('dailyTargets').doc(doc.id).update({
              targetHours: targetString,
              updatedAt: firestore.FieldValue.serverTimestamp(),
            });
            console.log('🔄 Auto-updated today\'s daily target (queried):', targetString);
            setTimeout(() => loadDailyTargets(), 300);
          }
        } else {
          // No existing doc for today — create one with dateKey to make future checks robust
          if (autoSaveAttempted) return; // local guard

          const newDoc = {
            gradeId: activeGradeId,
            date: new Date().toISOString(),
            dateKey: todayKey,
            targetHours: targetString,
            note: 'auto-saved from Duration plan screen',
            createdAt: firestore.FieldValue.serverTimestamp(),
          } as any;

          await getUserCollection('dailyTargets').add(newDoc);
          console.log('✅ Auto-saved daily target (created with dateKey):', targetString);
          setAutoSaveAttempted(true);
          setTimeout(() => loadDailyTargets(), 300);
        }
      } catch (error) {
        console.error('Auto-save error (query upsert):', error);
      }
    };

    doAutoSave();
  }, [activeGradeId, effectiveTotalHours, totalDays, autoSaveAttempted]);
  
  const totalStatus = getTargetStatus(calculatedDailyTarget);
  const completionPercent = totalDays > 0 ? Math.round((daysElapsed / totalDays) * 100) : 0;

  // Display fallback total for subtitle and formula: prefer subject totals, then gradePlan total, then all grades total
  const displayTotalHours = totalSubjectHours > 0
    ? totalSubjectHours
    : Number(gradePlan?.totalHours || 0) > 0
      ? Number(gradePlan?.totalHours || 0)
      : allGradesTotal;

  const completionDate = React.useMemo(() => {
    if (!gradePlan?.startDate || !totalDays) return null;
    const start = new Date(gradePlan.startDate);
    const end = new Date(start);
    end.setDate(start.getDate() + Number(totalDays));
    return end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }, [gradePlan?.startDate, totalDays]);

  // Day-by-day strip helpers
  const showDayStrip = !!gradePlan && !!gradePlan.startDate && totalDays > 0;
  const planStart = gradePlan?.startDate ? new Date(gradePlan.startDate) : null;
  const hasToday = showDayStrip ? Math.max(0, Math.min(daysElapsed, totalDays)) < totalDays : false;
  const todayIndex = showDayStrip ? Math.min(Math.max(daysElapsed, 0), totalDays - 1) : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <AlertComponent
        type={alertType}
        title={alertTitle}
        message={alertMessage}
        visible={alertVisible}
        onClose={() => setAlertVisible(false)}
        duration={2500}
      />

      {/* Modern Gradient Header */}
      <LinearGradient
        key={timeBasedColor}
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerGradient, { paddingTop: insets.top + SPACING.md }]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButtonModern}
          >
            <ArrowLeft color={COLORS.white} size={24} />
          </TouchableOpacity>
          <View style={styles.headerContentModern}>
            <Text style={styles.headerTitleModern}>duration plan targets</Text>
            <Text style={styles.headerSubtitleModern}>auto-calculated from your study plan</Text>
          </View>
        </View>
        <View style={styles.headerChipsRow}>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>Duration</Text>
            <Text style={styles.headerChipValue}>{durationLabel}</Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>daily target</Text>
            <Text style={styles.headerChipValue}>
              {(() => {
                const totalMins = Math.round(calculatedDailyTarget * 60);
                const h = Math.floor(totalMins / 60);
                const m = totalMins % 60;
                if (h > 0 && m > 0) return `${h}h ${m}m`;
                if (h > 0) return `${h}h`;
                return `${m}m`;
              })()}
            </Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>start</Text>
            <Text style={styles.headerChipValue}>
              {gradePlan?.startDate ? new Date(gradePlan.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
            </Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>end</Text>
            <Text style={styles.headerChipValue}>
              {(() => {
                const sd = gradePlan?.startDate ? new Date(gradePlan.startDate) : null;
                const days = Number(gradePlan?.durationDays || 0);
                if (!sd || !days) return '-';
                const end = new Date(sd);
                end.setDate(sd.getDate() + days);
                return end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
              })()}
            </Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>completed days</Text>
            <Text style={styles.headerChipValue}>{completedDaysCount}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Duration Plan */}
        {activeGradeId && (
          <View style={[styles.section, { marginVertical: SPACING.sm }]}>
            <View style={[styles.sectionHeader, { marginBottom: SPACING.md }]}>
              <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20', width: 32, height: 32 }]}>
                <Timer color={timeBasedColor} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sectionTitle, { color: textColor, fontSize: TYPOGRAPHY.body1.fontSize }]}>Duration Plan</Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.durationScrollContent}
            >
              {[...durationOptions, { value: 'custom', label: 'Custom', days: 0 } as any].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.durationOptionCompact,
                    {
                      backgroundColor: selectedDuration === option.value ? timeBasedColor : cardBgColor,
                      borderColor: selectedDuration === option.value ? timeBasedColor : COLORS.light.border,
                    },
                  ]}
                  onPress={() => {
                    if (option.value === 'custom') {
                      setCustomModalVisible(true);
                    } else {
                      handleDurationSelect(option.value);
                    }
                  }}
                >
                  <Text
                    style={[
                      styles.durationOptionLabelCompact,
                      { color: selectedDuration === option.value ? COLORS.white : textColor },
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      styles.durationOptionDaysCompact,
                      { color: selectedDuration === option.value ? COLORS.white : COLORS.light.textSecondary },
                    ]}
                  >
                    {option.value === 'custom' ? '—' : `${option.days}d`}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        {/* Active Grade Total Hours Info */}
        {activeGradeId && grades.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
                <BookOpen color={timeBasedColor} size={20} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  All Grades Overview
                </Text>
                <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                  Combined total from all grades
                </Text>
              </View>
            </View>

            <View style={[styles.gradeInfoCard, { backgroundColor: cardBgColor }]}>
              <View style={styles.gradeInfoHeader}>
                <Text style={[styles.gradeInfoName, { color: textColor }]}>
                  {grades.length} Grade{grades.length !== 1 ? 's' : ''} Total
                </Text>
                <View style={[styles.totalHoursBadge, { backgroundColor: timeBasedColor }]}>
                  <Text style={styles.totalHoursBadgeText}>
                    {allGradesTotal}h
                  </Text>
                </View>
              </View>
              
              <View style={styles.gradeInfoStats}>
                <View style={styles.gradeStatBox}>
                  <Text style={[styles.gradeStatLabel, { color: COLORS.light.textSecondary }]}>
                    All Grades
                  </Text>
                  <Text style={[styles.gradeStatValue, { color: textColor }]}>
                    {grades.length}
                  </Text>
                </View>
                <View style={[styles.gradeStatDivider, { backgroundColor: COLORS.light.border }]} />
                <View style={styles.gradeStatBox}>
                  <Text style={[styles.gradeStatLabel, { color: COLORS.light.textSecondary }]}>
                    Total Hours
                  </Text>
                  <Text style={[styles.gradeStatValue, { color: timeBasedColor }]}>
                    {allGradesTotal}h
                  </Text>
                </View>
              </View>

            </View>
          </View>
        )}

        {/* Duration Info Card */}
        {(gradePlan || selectedDuration) && (
          <View style={styles.section}>
            <View style={[styles.durationCard, { backgroundColor: timeBasedColor, padding: SPACING.lg }]}>
              <Text style={styles.durationGrade}>{gradePlan?.gradeName || grades.find(g => g.id === activeGradeId)?.gradeName || 'All Grades'}</Text>
              <Text style={styles.durationValue}>
                {durationDays || durationOptions.find(opt => opt.value === selectedDuration)?.days || 0}
              </Text>
              <Text style={styles.durationLabel}>Calendar Days</Text>
              <Text style={styles.durationSubtitle}>
                {gradePlan?.duration || selectedDuration || 'Not Set'}
              </Text>
            </View>
          </View>
        )}

        {/* Duration Progress */}
        {gradePlan && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
                <Timer color={timeBasedColor} size={20} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  Plan Progress
                </Text>
                <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                  {daysElapsed} / {totalDays} days
                </Text>
              </View>
            </View>

            <View style={[styles.totalCard, { backgroundColor: cardBgColor }]}>
              <View style={styles.progressBarLarge}>
                <View
                  style={[
                    styles.progressFillLarge,
                    { width: `${completionPercent}%`, backgroundColor: timeBasedColor },
                  ]}
                />
              </View>
              <View style={styles.progressStats}>
                <View style={styles.statBox}>
                  <Text style={[styles.statLabel, { color: COLORS.light.textSecondary }]}>Completed</Text>
                  <Text style={[styles.statValue, { color: timeBasedColor }]}>{daysElapsed} days</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statLabel, { color: COLORS.light.textSecondary }]}>Remaining</Text>
                  <Text style={[styles.statValue, { color: textColor }]}>{daysRemaining} days</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statLabel, { color: COLORS.light.textSecondary }]}>Progress</Text>
                  <Text style={[styles.statValue, { color: timeBasedColor }]}>{completionPercent}%</Text>
                </View>
              </View>
              {completionDate && (
                <View style={{ marginTop: SPACING.md, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.light.border, alignItems: 'center' }}>
                  <Text style={{ fontSize: TYPOGRAPHY.caption1.fontSize, color: COLORS.light.textSecondary, fontFamily: FONTS.families.poppinsSemiBold }}>
                    Target Completion: <Text style={{ color: timeBasedColor, fontFamily: FONTS.families.poppinsBold }}>{completionDate}</Text>
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Day-by-Day Strip */}
        {showDayStrip && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
                <Timer color={timeBasedColor} size={20} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Day-by-Day</Text>
                <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                  {daysElapsed} completed • {hasToday ? `Day ${todayIndex + 1} today` : 'Plan completed'} • {Math.max(0, totalDays - daysElapsed - (hasToday ? 1 : 0))} upcoming
                </Text>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStripScroll}>
              {Array.from({ length: totalDays }).map((_, i) => {
                const status = i < daysElapsed ? 'completed' : (hasToday && i === todayIndex ? 'today' : 'upcoming');
                const styleBase: any[] = [styles.dayDot];
                if (status === 'completed') styleBase.push(styles.dayDotCompleted);
                else if (status === 'today') styleBase.push(styles.dayDotToday);
                else styleBase.push(styles.dayDotUpcoming);
                return <View key={i} style={styleBase} />;
              })}
            </ScrollView>
            <View style={styles.dayLegendRow}>
              <View style={styles.dayLegendItem}>
                <View style={[styles.dayLegendDot, { backgroundColor: COLORS.success }]} />
                <Text style={[styles.dayLegendLabel, { color: textColor }]}>Completed</Text>
              </View>
              <View style={styles.dayLegendItem}>
                <View style={[styles.dayLegendDot, { backgroundColor: timeBasedColor }]} />
                <Text style={[styles.dayLegendLabel, { color: textColor }]}>Today</Text>
              </View>
              <View style={styles.dayLegendItem}>
                <View style={[styles.dayLegendDot, { backgroundColor: COLORS.light.border }]} />
                <Text style={[styles.dayLegendLabel, { color: textColor }]}>Upcoming</Text>
              </View>
            </View>
          </View>
        )}

        {/* Total Daily Target */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
              <Target color={timeBasedColor} size={20} />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Daily Target
              </Text>
              <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                {displayTotalHours > 0 ? `${displayTotalHours.toFixed(0)}h ÷ ${totalDays} days` : 'Add subject hours first'}
              </Text>
            </View>
          </View>

          {/* Compact Target Display */}
          <View style={[styles.compactTargetCard, { backgroundColor: cardBgColor }]}>
            <View style={styles.compactTargetRow}>
              <View style={[styles.compactIconBox, { backgroundColor: totalStatus.color + '15' }]}>
                <Target color={totalStatus.color} size={24} />
              </View>
              
              <View style={styles.compactTargetInfo}>
                <Text style={[styles.compactLabel, { color: COLORS.light.textSecondary }]}>
                  Daily Target Hours
                </Text>
                <View style={styles.compactValueRow}>
                  <Text style={[styles.compactValue, { color: totalStatus.color }]}>
                    {(() => {
                      const totalMins = Math.round(calculatedDailyTarget * 60);
                      const h = Math.floor(totalMins / 60);
                      const m = totalMins % 60;
                      if (h > 0 && m > 0) return `${h}h ${m}m`;
                      if (h > 0) return `${h}h`;
                      return `${m}m`;
                    })()}
                  </Text>
                  <Text style={[styles.compactUnitText, { color: textColor }]}>/day</Text>
                </View>
              </View>
              
              <View style={[styles.compactStatusBadge, { backgroundColor: totalStatus.color }]}>
                <Text style={styles.compactStatusText}>{totalStatus.status}</Text>
              </View>
            </View>
          </View>

          {/* Manual save removed: daily targets are auto-saved to Firestore */}
          <View style={{ paddingHorizontal: SPACING.lg, marginTop: SPACING.sm, alignItems: 'flex-end' }}>
            <Text style={{ color: COLORS.light.textSecondary }}>Daily target is auto-saved to Firestore when available.</Text>
          </View>
        </View>

        {/* Daily Targets History removed per request */}

        <View style={{ height: SPACING['3xl'] }} />
      </ScrollView>
      {/* Custom Duration Modal */}
      <Modal visible={customModalVisible} transparent animationType="fade" onRequestClose={() => setCustomModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: SCREEN_WIDTH * 0.85, borderRadius: BORDER_RADIUS.lg, backgroundColor: backgroundColor, padding: SPACING.lg }}>
            <Text style={{ fontFamily: FONTS.families.poppinsBold, fontSize: TYPOGRAPHY.h4.fontSize, marginBottom: SPACING.md, color: textColor }}>Custom Duration</Text>
            <Text style={{ fontFamily: FONTS.families.poppinsRegular, fontSize: TYPOGRAPHY.body2.fontSize, marginBottom: SPACING.md, color: COLORS.light.textSecondary }}>Enter number of days for your plan.</Text>
            <View style={{ borderWidth: 2, borderColor: COLORS.light.border, borderRadius: BORDER_RADIUS.lg, paddingHorizontal: SPACING.md }}>
              <TextInput
                keyboardType="number-pad"
                value={customDays}
                onChangeText={setCustomDays}
                placeholder="e.g. 45"
                placeholderTextColor={COLORS.light.textSecondary}
                style={{ paddingVertical: SPACING.md, fontFamily: FONTS.families.poppinsRegular, fontSize: TYPOGRAPHY.body1.fontSize, color: textColor }}
              />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: SPACING.md, marginTop: SPACING.lg }}>
              <TouchableOpacity onPress={() => { setCustomModalVisible(false); setCustomDays(''); }} style={{ paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, borderRadius: BORDER_RADIUS.lg, backgroundColor: COLORS.light.border }}>
                <Text style={{ fontFamily: FONTS.families.poppinsSemiBold, color: COLORS.light.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  const d = parseInt((customDays || '').trim(), 10);
                  if (!Number.isFinite(d) || d <= 0) {
                    Alert.alert('Invalid', 'Please enter a valid number of days.');
                    return;
                  }
                  handleDurationCustom(d);
                }}
                style={{ paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, borderRadius: BORDER_RADIUS.lg, backgroundColor: timeBasedColor }}
              >
                <Text style={{ fontFamily: FONTS.families.poppinsBold, color: COLORS.white }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerGradient: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomLeftRadius: BORDER_RADIUS.xl * 2,
    borderBottomRightRadius: BORDER_RADIUS.xl * 2,
    ...SHADOWS.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  backButtonModern: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  backButtonText: {
    fontSize: 20,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  backButtonModernText: {
    fontSize: 22,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  headerContent: {
    flex: 1,
  },
  headerContentModern: {
    flex: 1,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: 2,
  },
  headerTitleModern: {
    fontSize: TYPOGRAPHY.h3.fontSize - 2,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    letterSpacing: 0.5,
    textTransform: 'lowercase',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.8)',
  },
  headerSubtitleModern: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.75)',
    textTransform: 'lowercase',
  },
  headerStats: {
    alignItems: 'center',
  },
  headerChipsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  headerChip: {
    flexDirection: 'column',
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    minWidth: 100,
  },
  headerChipLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'lowercase',
    marginBottom: 2,
  },
  headerChipValue: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  sessionCount: {
    fontSize: 20,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  sessionLabel: {
    fontSize: 10,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginVertical: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  sectionIcon: {
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  formCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  formGroup: {
    marginBottom: SPACING.lg,
  },
  formLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
  },
  inputIcon: {
    marginRight: SPACING.sm,
    fontSize: 16,
  },
  textInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  inputUnit: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginLeft: SPACING.sm,
  },
  notesInput: {
    borderWidth: 2,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  submitButton: {
    flex: 2,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.button.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  clearButton: {
    flex: 1,
    backgroundColor: COLORS.light.border,
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    color: COLORS.light.text,
    fontSize: TYPOGRAPHY.button.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  targetsList: {
    gap: SPACING.md,
  },
  targetCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  totalCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  totalContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  totalHoursBox: {
    width: 120,
    aspectRatio: 1,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.sm,
  },
  totalHours: {
    fontSize: TYPOGRAPHY.display1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  totalStatus: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  targetsInfo: {
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  separator: {
    height: 1,
  },
  infoLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  infoValue: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  targetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  targetInfo: {
    flex: 1,
  },
  targetSubject: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  targetDate: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  statusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  statusText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  targetContent: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  hoursBox: {
    flex: 1,
    padding: SPACING.md,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  hoursLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs,
  },
  hoursValue: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  notesBox: {
    flex: 2,
  },
  notesLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs,
  },
  notesValue: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 18,
  },
  deleteButton: {
    borderWidth: 2,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: SPACING.xl,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    fontStyle: 'italic',
  },
  progressBarLarge: {
    height: 12,
    backgroundColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
  },
  progressFillLarge: {
    height: '100%',
    borderRadius: BORDER_RADIUS.md,
  },
  progressStats: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs,
  },
  statValue: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  durationCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  durationGrade: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: COLORS.white,
    opacity: 0.9,
    marginBottom: SPACING.xs,
  },
  durationValue: {
    fontSize: 36,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: SPACING.xs / 2,
  },
  durationLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    color: COLORS.white,
    marginBottom: SPACING.xs / 2,
  },
  durationSubtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: COLORS.white,
    opacity: 0.85,
  },
  durationScrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  durationOptionCompact: {
    minWidth: 90,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  durationOptionLabelCompact: {
    fontSize: 13,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs / 2,
  },
  durationOptionDaysCompact: {
    fontSize: 11,
    fontFamily: FONTS.families.poppinsRegular,
  },
  gradeInfoCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  gradeInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  gradeInfoName: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    flex: 1,
  },
  totalHoursBadge: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  totalHoursBadgeText: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  gradeInfoStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gradeStatBox: {
    flex: 1,
    alignItems: 'center',
  },
  gradeStatLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs,
  },
  gradeStatValue: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  gradeStatDivider: {
    width: 1,
    height: 30,
  },
  dailyTargetsList: {
    gap: SPACING.md,
  },
  dailyTargetCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  dailyTargetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  dailyTargetDateBox: {
    flex: 1,
  },
  dailyTargetDate: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  targetMetBadge: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    color: '#22c55e',
  },
  dailyTargetHoursBox: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  dailyTargetHours: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  dailyTargetBreakdown: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  breakdownItem: {
    flex: 1,
    alignItems: 'center',
  },
  breakdownLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs,
  },
  breakdownValue: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  // Compact Target Card Styles
  compactTargetCard: {
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  compactTargetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  compactIconBox: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactEmoji: {
    fontSize: 24,
  },
  compactTargetInfo: {
    flex: 1,
  },
  compactLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs / 2,
    fontWeight: '500',
  },
  compactValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.xs,
  },
  compactValue: {
    fontSize: 28,
    fontFamily: FONTS.families.poppinsBold,
    lineHeight: 32,
  },
  compactUnitText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    opacity: 0.7,
  },
  compactStatusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  compactStatusText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  // Modern Target Card Styles
  modernTargetCard: {
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
    ...SHADOWS.md,
  },
  targetGradientBg: {
    padding: SPACING.xl,
  },
  targetMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  targetIconBox: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.xl,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  targetEmoji: {
    fontSize: 28,
  },
  targetTextBox: {
    flex: 1,
  },
  targetLabelModern: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  targetValueModern: {
    fontSize: 42,
    fontFamily: FONTS.families.poppinsBold,
    lineHeight: 48,
  },
  targetUnit: {
    fontSize: 24,
    fontFamily: FONTS.families.poppinsSemiBold,
    opacity: 0.7,
  },
  statusPill: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    ...SHADOWS.sm,
  },
  statusPillText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  statCardModern: {
    flex: 1,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  statIconBox: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  statIconText: {
    fontSize: 24,
  },
  statValueModern: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  statLabelModern: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    textAlign: 'center',
  },
  formulaCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    alignItems: 'center',
  },
  formulaText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    textAlign: 'center',
    lineHeight: 24,
  },
  formulaBold: {
    fontFamily: FONTS.families.poppinsBold,
  },
  formulaOperator: {
    fontFamily: FONTS.families.poppinsRegular,
  },
  formulaResult: {
    fontFamily: FONTS.families.poppinsBold,
  },
  saveButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  dayStripScroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  dayDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
    marginRight: 4,
  },
  dayDotCompleted: {
    backgroundColor: COLORS.success,
  },
  dayDotToday: {
    backgroundColor: COLORS.primary,
  },
  dayDotUpcoming: {
    backgroundColor: COLORS.light.border,
  },
  dayLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
  },
  dayLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  dayLegendLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
});

export default DailyTargetScreen;


