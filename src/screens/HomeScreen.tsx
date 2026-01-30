import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  Image,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import LinearGradient from 'react-native-linear-gradient';
import { 
  Clock, 
  FileText, 
  Target, 
  BarChart2, 
  LayoutDashboard, 
  ChevronRight, 
  ArrowRight,
  BookOpen,
  TrendingUp,
  PenTool,
  Award,
  Flame,
  Sparkles,
  Lightbulb,
  Menu
} from 'lucide-react-native';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
  FONTS,
  createThemedStyles,
} from '../theme';
import { getTimeBasedColor, getGreeting } from '../utils/timeBasedColor';
import { AlertComponent, Sidebar } from '../components';
import LoadingAnimation from '../components/LoadingAnimation';
import firestore from '@react-native-firebase/firestore';
import { initializeFirebase, getUserCollection } from '../services/firebaseService';
import { predictSubjectGrades } from '../services/geminiService';
// Fallback local hook when StudyHoursContext module is missing.
// This provides safe default values; replace with your real context hook when available.
const useStudyHours = (): { completed: number; remaining: number; dailyTarget: number } => {
  // Fallback shows 0 target until Firestore provides today's target
  return { completed: 0, remaining: 0, dailyTarget: 0 };
};

const { width } = Dimensions.get('window');

interface HomeScreenProps {
  onNavigate?: (screen: string) => void;
}


const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const insets = useSafeAreaInsets();
  const themedStyles = createThemedStyles();
  const [alertVisible, setAlertVisible] = React.useState(false);
  const [alertType, setAlertType] = React.useState<'success' | 'error'>('success');
  const [alertTitle, setAlertTitle] = React.useState('');
  const [alertMessage, setAlertMessage] = React.useState('');
  const [isSidebarVisible, setSidebarVisible] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [loadingMessage, setLoadingMessage] = React.useState('Loading...');

  // Today tracking state
  const [todayKey, setTodayKey] = React.useState<string>(new Date().toISOString().slice(0, 10));
  const [todayCompleted, setTodayCompleted] = React.useState<number>(0);

  // Animation Values
  const headerAnim = React.useRef(new Animated.Value(0)).current;
  const heroAnim = React.useRef(new Animated.Value(0)).current;
  const hoursAnim = React.useRef(new Animated.Value(0)).current;
  const analyticsAnim = React.useRef(new Animated.Value(0)).current;
  const ctaAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const createAnim = (anim: Animated.Value) => 
      Animated.timing(anim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      });

    Animated.stagger(100, [
      createAnim(headerAnim),
      createAnim(heroAnim),
      createAnim(hoursAnim),
      createAnim(analyticsAnim),
      createAnim(ctaAnim),
    ]).start();
  }, []);

  const backgroundColor = themedStyles.container.backgroundColor;
  const textColor = themedStyles.text.color;
  const cardBgColor = COLORS.light.surface;

  const timeBasedColor = getTimeBasedColor();

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const handleNavigation = (screen: string) => {
    try {
      setLoadingMessage(`Opening ${screen}...`);
      setIsLoading(true);
      
      // Simulate loading for 1.5 seconds
      setTimeout(() => {
        setIsLoading(false);
        onNavigate?.(screen);
      }, 1500);
    } catch (error) {
      setIsLoading(false);
      showAlert('error', 'Navigation Failed', 'Could not open this screen');
    }
  };

  const features = [
    {
      id: 1,
      title: 'Learn',
      description: 'Access comprehensive study materials',
      icon: <BookOpen color="#3B82F6" size={24} />,
      color: '#3B82F6',
    },
    {
      id: 2,
      title: 'Track Progress',
      description: 'Monitor your learning journey',
      icon: <TrendingUp color="#10B981" size={24} />,
      color: '#10B981',
    },
    {
      id: 3,
      title: 'Take Tests',
      description: 'Challenge yourself with quizzes',
      icon: <PenTool color="#F59E0B" size={24} />,
      color: '#F59E0B',
    },
    {
      id: 4,
      title: 'Achievements',
      description: 'Unlock badges and milestones',
      icon: <Award color="#EC4899" size={24} />,
      color: '#EC4899',
    },
  ];

  // Study hours (from context)
  const { completed, remaining, dailyTarget } = useStudyHours();

  // Firestore-sourced daily target for today (if available)
  const [firestoreDailyTarget, setFirestoreDailyTarget] = React.useState<number | null>(null);

  // Subject-wise predictions (loaded from Firestore: marks & studySessions)
  const [subjects, setSubjects] = React.useState<Array<{ 
    name: string; 
    progress: number; 
    hours: number; 
    prediction: string;
    confidence?: number;
    insight?: string;
    isAiPredicted?: boolean;
  }>>([]);

  const [isPredicting, setIsPredicting] = React.useState(false);

  // AI Predictions state
  const [aiPredictions, setAiPredictions] = React.useState<Record<string, { grade: string; confidence: number; insight: string }>>({});

  // Helper to parse numeric duration fields
  const parseMinutes = (s: any) => {
    return Number(s?.durationMinutes || s?.duration || s?.minutes) || 0;
  };

  // Auto-update date key at midnight (checks every minute)
  React.useEffect(() => {
    const interval = setInterval(() => {
      const curr = new Date().toISOString().slice(0, 10);
      setTodayKey(prev => (prev !== curr ? curr : prev));
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  React.useEffect(() => {
    initializeFirebase();

    // Subscribe to marks and studySessions and aggregate per-subject
    const marksRef = getUserCollection('marks');
    const sessionsRef = getUserCollection('studySessions');

    let latestMarks: any[] = [];
    let latestSessions: any[] = [];

    const buildSubjects = () => {
      // build map from marks
      const map = new Map<string, { sum: number; count: number }>();
      latestMarks.forEach(m => {
        const subj = (m.subject || '').toString().trim();
        if (!subj) return;
        const perc = Number(m.percentage) || 0;
        if (!map.has(subj)) map.set(subj, { sum: 0, count: 0 });
        const cur = map.get(subj)!;
        cur.sum += perc;
        cur.count += 1;
      });

      // build hours per subject from sessions (if sessions include subject field)
      const hoursMap = new Map<string, number>();
      latestSessions.forEach(s => {
        const subj = (s.subject || '').toString().trim();
        const mins = parseMinutes(s);
        if (!subj) return;
        hoursMap.set(subj, (hoursMap.get(subj) || 0) + mins / 60);
      });

      const arr: Array<{ name: string; progress: number; hours: number; prediction: string }> = [];
      for (const [name, stats] of map.entries()) {
        const avg = stats.count ? Math.round(stats.sum / stats.count) : 0;
        const hrs = Math.round(((hoursMap.get(name) || 0) + 0.0001) * 10) / 10; // one decimal
        
        let grade = 'W';
        if (avg >= 85) grade = 'A+';
        else if (avg >= 75) grade = 'A';
        else if (avg >= 65) grade = 'B';
        else if (avg >= 55) grade = 'C';
        else if (avg >= 35) grade = 'S';
        
        arr.push({ name, progress: avg, hours: hrs, prediction: grade });
      }

      // if there are subjects from sessions but no marks, include them with zero progress
      for (const [name, h] of hoursMap.entries()) {
        if (!map.has(name)) {
          const hrs = Math.round((h + 0.0001) * 10) / 10;
          arr.push({ name, progress: 0, hours: hrs, prediction: '-' });
        }
      }

      // sort by progress descending
      arr.sort((a, b) => b.progress - a.progress || b.name.localeCompare(a.name));
      setSubjects(arr.slice(0, 4)); // Limit to top 4 subjects
    };

    const unM = marksRef.onSnapshot(snap => {
      latestMarks = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      buildSubjects();
    }, err => {
      console.error('Marks listener error (HomeScreen):', err);
    });

    const unS = sessionsRef.onSnapshot(snap => {
      latestSessions = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      buildSubjects();
    }, err => {
      console.error('Sessions listener error (HomeScreen):', err);
    });

    return () => {
      unM();
      unS();
    };
  }, []);

  // Listen to today's target (supports documents using either 'dateKey' or 'date')
  React.useEffect(() => {
    initializeFirebase();

    const parseTarget = (d: any) => {
      let val = 0;
      if (typeof d?.targetHours === 'string') {
        const hMatch = d.targetHours.match(/(\d+)h/);
        const mMatch = d.targetHours.match(/(\d+)m/);
        const h = hMatch ? parseInt(hMatch[1]) : 0;
        const m = mMatch ? parseInt(mMatch[1]) : 0;
        val = h + m / 60;
      } else {
        val = Number(d?.targetHours);
      }
      return Number.isFinite(val) ? val : null;
    };

    const q1 = getUserCollection('dailyTargets').where('dateKey', '==', todayKey);
    const q2 = getUserCollection('dailyTargets').where('date', '==', todayKey);

    let gotValue = false;

    const u1 = q1.onSnapshot(
      snap => {
        if (!snap.empty) {
          const d = snap.docs[0].data() as any;
          const v = parseTarget(d);
          if (v !== null) {
            gotValue = true;
            setFirestoreDailyTarget(v);
          }
        } else if (!gotValue) {
          setFirestoreDailyTarget(null);
        }
      },
      err => console.error('dailyTargets listener error (HomeScreen/q1):', err),
    );

    const u2 = q2.onSnapshot(
      snap => {
        if (!gotValue && !snap.empty) {
          const d = snap.docs[0].data() as any;
          const v = parseTarget(d);
          if (v !== null) setFirestoreDailyTarget(v);
        }
      },
      err => console.error('dailyTargets listener error (HomeScreen/q2):', err),
    );

    return () => {
      u1();
      u2();
    };
  }, [todayKey]);

  // Listen to today's logged study sessions and sum to hours
  React.useEffect(() => {
    initializeFirebase();
    const q = getUserCollection('studySessions').where('date', '==', todayKey);
    const unsub = q.onSnapshot(
      snap => {
        let totalMins = 0;
        snap.docs.forEach(doc => {
          const s: any = doc.data() || {};

          if (typeof s.durationHours === 'number' && Number.isFinite(s.durationHours)) {
            totalMins += s.durationHours * 60;
            return;
          }

          const dm = Number(s.durationMinutes || s.minutes);
          if (Number.isFinite(dm) && dm > 0) {
            totalMins += dm;
            return;
          }

          const dRaw = Number(s.duration);
          if (Number.isFinite(dRaw) && dRaw > 0) {
            // Heuristic: treat small numbers as hours, large as minutes
            totalMins += dRaw <= 12 ? dRaw * 60 : dRaw;
            return;
          }

          if (s.startTime && s.endTime) {
            const parseHM = (t: string) => {
              const m = /^(\d{1,2}):(\d{2})/.exec(String(t));
              if (!m) return NaN;
              return parseInt(m[1]) * 60 + parseInt(m[2]);
            };
            const st = parseHM(s.startTime);
            const et = parseHM(s.endTime);
            if (Number.isFinite(st) && Number.isFinite(et)) {
              let diff = et - st;
              if (diff < 0) diff += 24 * 60; // cross-midnight safety
              totalMins += diff;
            }
          }
        });

        const hours = parseFloat((totalMins / 60).toFixed(1));
        setTodayCompleted(hours);
      },
      err => console.error('today sessions listener error (HomeScreen):', err),
    );

    return () => unsub();
  }, [todayKey]);

  const displayedTarget = firestoreDailyTarget ?? dailyTarget;
  const completedHours = todayCompleted;
  const remainingHours = Math.max(0, parseFloat(((displayedTarget > 0 ? displayedTarget : 0) - completedHours).toFixed(1)));

  // AI Prediction handler
  const handleAiPrediction = async () => {
    if (subjects.length === 0) return;
    
    setIsPredicting(true);
    try {
      const dataForAi = subjects.map(s => ({
        name: s.name,
        averageMark: s.progress,
        hoursStudied: s.hours
      }));

      const predictions = await predictSubjectGrades(dataForAi);
      
      const newPredictions: Record<string, any> = {};
      predictions.forEach(p => {
        newPredictions[p.subject] = {
          grade: p.grade,
          confidence: p.confidence,
          insight: p.insight
        };
      });
      
      setAiPredictions(newPredictions);
      showAlert('success', 'AI Prediction Complete', 'Future grades predicted successfully!');
    } catch (error) {
      console.error(error);
      showAlert('error', 'Prediction Failed', 'Could not get AI predictions');
    } finally {
      setIsPredicting(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor }}>
      <AlertComponent
        type={alertType}
        title={alertTitle}
        message={alertMessage}
        visible={alertVisible}
        onClose={() => setAlertVisible(false)}
        duration={2500}
      />

      <Sidebar
        visible={isSidebarVisible}
        onClose={() => setSidebarVisible(false)}
        onNavigate={handleNavigation}
        activeScreen="Home"
      />

      {/* Loading Animation Modal */}
      <Modal
        visible={isLoading}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.loadingModal}>
          <View style={styles.blurOverlay} />
          <LoadingAnimation
            message={loadingMessage}
            animationSource={require('../assets/animations/loading.json')}
            animationSize={120}
            showMessage={true}
          />
        </View>
      </Modal>

      <ScrollView
        style={[
          styles.container,
          { backgroundColor },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Modern Top Bar */}
        <View style={[styles.topBar, { marginTop: insets.top + SPACING.sm }]}>
          <TouchableOpacity 
            onPress={() => setSidebarVisible(true)}
            style={[styles.topMenuButton, { backgroundColor: cardBgColor }]}
          >
            <Menu color={textColor} size={24} />
          </TouchableOpacity>
          
          <View style={styles.topBarTitleContainer}>
             <Text style={[styles.topBarTitle, { color: textColor }]}></Text>
          </View>

          <View style={[styles.topProfileContainer, { backgroundColor: cardBgColor }]}>
             <Image 
               source={require('../assets/icons/company-logo1.jpg')} 
               style={styles.topBarProfile} 
               resizeMode="contain"
             />
          </View>
        </View>
        
      {/* Header Section */}
      <Animated.View 
        style={[
          styles.headerCard, 
          { 
            backgroundColor: timeBasedColor,
            opacity: headerAnim,
            transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }]
          }
        ]}
      >
        <View style={styles.headerAnimationBg}>
          <LottieView
            source={require('../assets/animations/Time management.json')}
            autoPlay
            loop
            style={styles.headerAnimation}
          />
        </View>
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeGreeting}>
            {getGreeting()}
          </Text>
          <Text style={styles.headerTitle}>Study Progress</Text>
          <Text style={styles.headerSubtitle}>Your learning journey matters</Text>
        </View>
        <View style={styles.headerDecoration}>
          <View style={styles.decorDot1} />
          <View style={styles.decorDot2} />
          <View style={styles.decorDot3} />
        </View>
      </Animated.View>

      {/* Hero Banner with Book Animation */}
      <Animated.View 
        style={[
          styles.heroBanner,
          {
            opacity: heroAnim,
            transform: [{ translateY: heroAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }]
          }
        ]}
      >
        <View style={styles.heroAnimationContainer}>
          <LottieView
            source={require('../assets/animations/Read a book.json')}
            autoPlay
            loop
            style={{ flex: 1 }}
          />
        </View>
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>Keep Learning!</Text>
          <Text style={styles.heroSubtitle}>
            You're making great progress. Keep up the momentum!
          </Text>
          <View style={styles.motivationBadge}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Flame color={COLORS.white} size={14} fill={COLORS.white} />
              <Text style={styles.motivationText}>7 Day Streak</Text>
            </View>
          </View>
        </View>
      </Animated.View>

      {/* Study Hours Tracking */}
      <Animated.View 
        style={[
          styles.hoursContainer,
          {
            opacity: hoursAnim,
            transform: [{ translateY: hoursAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }]
          }
        ]}
      >
        <View style={[styles.hoursCard, { backgroundColor: timeBasedColor }]}>
          <View style={styles.hoursHeaderBg}>
            <LottieView
              source={require('../assets/animations/Student.json')}
              autoPlay
              loop
              style={styles.hoursAnimation}
            />
          </View>
          <Text style={styles.hoursCardTitle}>
            Today's Progress
          </Text>
          <View style={styles.hoursContent}>
            <View style={styles.hoursBox}>
              <View style={styles.hoursIconBg}>
                <LottieView
                  source={require('../assets/animations/Process - Success.json')}
                  autoPlay
                  loop
                  style={styles.completedAnimation}
                />
              </View>
              <Text style={styles.hoursLabel}>Completed</Text>
              <Text style={[styles.hoursValue, { color: COLORS.success }]}>{completedHours}h</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { 
                      width: `${(displayedTarget > 0 ? (completedHours / displayedTarget) * 100 : 0)}%`,
                      backgroundColor: COLORS.success,
                    },
                  ]}
                />
              </View>
            </View>
            <View style={styles.hoursBox}>
              <View style={styles.hoursIconBg}>
                <LottieView
                  source={require('../assets/animations/Loading animation blue.json')}
                  autoPlay
                  loop
                  style={styles.remainingAnimation}
                />
              </View>
              <Text style={styles.hoursLabel}>Remaining</Text>
              <Text style={styles.hoursValue}>{remainingHours}h</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { 
                      width: `${(displayedTarget > 0 ? (remainingHours / displayedTarget) * 100 : 0)}%`,
                      backgroundColor: COLORS.primary,
                    },
                  ]}
                />
              </View>
            </View>
          </View>
          <View style={styles.targetBox}>
            <Text style={[styles.targetLabel, { color: textColor }]}>Daily Target</Text>
            <Text style={styles.targetValue}>
              {(() => {
                const totalMins = Math.round(displayedTarget * 60);
                const h = Math.floor(totalMins / 60);
                const m = totalMins % 60;
                if (h > 0 && m > 0) return `${h}h ${m}m`;
                if (h > 0) return `${h}h`;
                return `${m}m`;
              })()}
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { 
                    width: '100%',
                    backgroundColor: COLORS.info,
                    opacity: 0.3,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      </Animated.View>

      {/* Subject-wise Predictions */}
      <Animated.View 
        style={[
          styles.predictionsContainer,
          {
            opacity: analyticsAnim,
            transform: [{ translateY: analyticsAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }]
          }
        ]}
      >
        <View style={[styles.analyticsCard, { backgroundColor: COLORS.primaryLight }]}>
          <View style={styles.analyticsHeaderBg}>
            <LottieView
              source={require('../assets/animations/Time management.json')}
              autoPlay
              loop
              style={styles.analyticsAnimation}
            />
          </View>
          
          <View style={styles.analyticsHeaderRow}>
            <Text style={[styles.analyticsTitle, { marginBottom: 0 }]}>Subject Analytics</Text>
            <TouchableOpacity 
              style={[styles.aiButton, isPredicting && styles.aiButtonDisabled]} 
              onPress={handleAiPrediction}
              disabled={isPredicting}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {isPredicting ? (
                  <Sparkles color={COLORS.primary} size={14} />
                ) : (
                  <Sparkles color={COLORS.primary} size={14} />
                )}
                <Text style={styles.aiButtonText}>
                  {isPredicting ? 'Predicting...' : 'AI Predict'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.analyticsContent}>
            {subjects.map((subject, index) => {
              const aiData = aiPredictions[subject.name];
              const displayGrade = aiData ? aiData.grade : subject.prediction;
              const isAi = !!aiData;

              return (
                <View
                  key={index}
                  style={[styles.predictionCard, isAi && styles.predictionCardAi]}
                >
                  <View style={styles.predictionRow}>
                    <View style={styles.subjectInfo}>
                      <Text style={[styles.subjectName, { color: textColor }]} numberOfLines={1}>
                        {subject.name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: 4 }}>
                        <BookOpen color={COLORS.light.textSecondary} size={12} />
                        <Text style={styles.hoursStudied}>
                          {subject.hours}h studied • {subject.progress}% avg
                        </Text>
                      </View>
                      {isAi && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
                          <Lightbulb color={COLORS.light.textSecondary} size={12} />
                          <Text style={styles.aiInsight} numberOfLines={2}>
                            {aiData.insight}
                          </Text>
                        </View>
                      )}
                    </View>
                    
                    <View style={styles.gradeColumn}>
                      <View style={[styles.gradeBadge, { 
                        backgroundColor: (displayGrade === 'A' || displayGrade === 'A+') ? COLORS.success : 
                                       displayGrade === 'B' ? COLORS.info : 
                                       displayGrade === 'C' ? COLORS.warning : 
                                       displayGrade === 'S' ? COLORS.purple : 
                                       COLORS.danger,
                        width: 44, height: 44, borderRadius: 22
                      }]}>
                        <Text style={[styles.gradeText, { fontSize: 20 }]}>{displayGrade}</Text>
                      </View>
                      <Text style={styles.gradeLabel}>
                        {isAi ? 'Future' : 'Current'}
                      </Text>
                      {isAi && (
                        <View style={styles.confidenceBadge}>
                          <Text style={styles.confidenceText}>{aiData.confidence}% Conf.</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  
                  <View style={styles.miniProgressBar}>
                    <View 
                      style={[
                        styles.miniProgressFill, 
                        { width: `${subject.progress}%`, backgroundColor: isAi ? COLORS.purple : COLORS.primary }
                      ]} 
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </Animated.View>

      {/* Call to Action Buttons */}
      <Animated.View 
        style={[
          styles.ctaContainer,
          {
            opacity: ctaAnim,
            transform: [{ translateY: ctaAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }]
          }
        ]}
      >
        <View style={[styles.ctaCard, { backgroundColor: timeBasedColor }]}>
          <View style={styles.ctaHeaderBg}>
            <LottieView
              source={require('../assets/animations/Books stack.json')}
              autoPlay
              loop
              style={styles.ctaAnimation}
            />
          </View>
          <Text style={styles.ctaTitle}>Quick Actions</Text>
          <View style={styles.ctaGrid}>
            {[
              { title: 'Log Time', sub: 'Track hours', icon: Clock, screen: 'EnterTime' },
              { title: 'Log Marks', sub: 'Record grades', icon: FileText, screen: 'EnterMarks' },
              { title: 'Set Target', sub: 'Plan day', icon: Target, screen: 'DailyTarget' },
              { title: 'Analysis', sub: 'Performance', icon: BarChart2, screen: 'SubjectAnalysis' },
              { title: 'Dashboard', sub: 'Overview', icon: LayoutDashboard, screen: 'Dashboard' },
            ].map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.ctaGridItem, { backgroundColor: COLORS.white }]}
                activeOpacity={0.9}
                onPress={() => handleNavigation(item.screen)}
              >
                <View style={styles.ctaContent}>
                  <View style={[styles.ctaIconContainer, { backgroundColor: timeBasedColor + '15', marginRight: SPACING.sm }]}>
                    <item.icon color={timeBasedColor} size={20} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.ctaItemTitle, { color: textColor }]}>{item.title}</Text>
                    <Text style={[styles.ctaItemSubtitle, { color: COLORS.light.textSecondary }]}>{item.sub}</Text>
                  </View>
                  <ChevronRight color={COLORS.light.textSecondary} size={20} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Image
          source={require('../assets/icons/company-logo1.jpg')}
          style={styles.footerLogo}
          resizeMode="contain"
        />
        <Text style={[styles.footerText, { color: textColor }]}>
          © 2025 Study App. All rights reserved.
        </Text>
      </View>

    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Top Bar Styles
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  topMenuButton: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  topBarTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  topProfileContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  topBarProfile: {
    width: '100%',
    height: '100%',
  },
  loadingModal: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  headerCard: {
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING['2xl'],
    borderRadius: BORDER_RADIUS['2xl'],
    position: 'relative',
    overflow: 'hidden',
    ...SHADOWS.lg,
  },
  headerAnimationBg: {
    position: 'absolute',
    top: -20,
    right: -50,
    width: 250,
    height: 250,
    opacity: 0.15,
  },
  headerAnimation: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    paddingTop: SPACING['2xl'],
  },
  welcomeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeGreeting: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: COLORS.white,
    marginBottom: SPACING.sm,
    opacity: 0.9,
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.display2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: SPACING.md,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: COLORS.white,
    opacity: 0.85,
    letterSpacing: 0.3,
  },
  headerDecoration: {
    position: 'absolute',
    right: -20,
    top: -30,
    width: 150,
    height: 150,
    flexDirection: 'row',
    gap: SPACING.md,
  },
  decorDot1: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.white,
    opacity: 0.1,
  },
  decorDot2: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    opacity: 0.15,
    marginTop: SPACING.lg,
  },
  decorDot3: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.white,
    opacity: 0.08,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  motivationBadge: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.md,
    alignSelf: 'flex-start',
  },
  motivationText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  heroBanner: {
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING['2xl'],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING['2xl'],
    borderRadius: BORDER_RADIUS['2xl'],
    backgroundColor: COLORS.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroAnimationContainer: {
    width: 100,
    height: 100,
    marginRight: SPACING.md,
  },
  heroEmoji: {
    fontSize: 40,
    marginRight: SPACING.md,
  },
  heroContent: {
    flex: 1,
  },
  heroTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  heroSubtitle: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    color: COLORS.light.textSecondary,
    lineHeight: 18,
    fontFamily: FONTS.families.poppinsRegular,
  },
  // Study Hours Section
  hoursContainer: {
    paddingHorizontal: SPACING.lg,
    marginVertical: SPACING.lg,
  },
  hoursCard: {
    borderRadius: BORDER_RADIUS['2xl'],
    padding: SPACING.lg,
    ...SHADOWS.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  hoursHeaderBg: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -150,
    marginLeft: -150,
    width: 300,
    height: 300,
    opacity: 0.15,
  },
  hoursAnimation: {
    flex: 1,
  },
  hoursCardTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: SPACING.lg,
    position: 'relative',
    zIndex: 1,
  },
  hoursContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.lg,
    position: 'relative',
    zIndex: 1,
  },
  hoursBox: {
    flex: 1,
    marginHorizontal: SPACING.sm,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.md,
  },
  hoursIconBg: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  hoursIcon: {
    fontSize: 20,
  },
  completedAnimation: {
    width: 65,
    height: 65,
  },
  remainingAnimation: {
    width: 65,
    height: 65,
  },
  hoursLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: COLORS.light.textSecondary,
    marginBottom: SPACING.sm,
  },
  hoursValue: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  targetBox: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.md,
    position: 'relative',
    zIndex: 1,
  },
  targetLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.sm,
  },
  targetValue: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.info,
    marginBottom: SPACING.md,
  },
  cardTop: {
    marginBottom: SPACING.md,
  },
  hoursStudied: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    color: COLORS.light.textSecondary,
    fontFamily: FONTS.families.poppinsRegular,
  },
  progressLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  progressLabelText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  progressPercentage: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.primary,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  targetText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  // Subject Predictions Section
  predictionsContainer: {
    paddingHorizontal: SPACING.lg,
    marginVertical: SPACING.lg,
  },
  analyticsCard: {
    borderRadius: BORDER_RADIUS['2xl'],
    padding: SPACING.lg,
    ...SHADOWS.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  analyticsHeaderBg: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -150,
    marginLeft: -150,
    width: 300,
    height: 300,
    opacity: 0.15,
  },
  analyticsAnimation: {
    flex: 1,
  },
  analyticsTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.light.text,
    marginBottom: SPACING.lg,
    position: 'relative',
    zIndex: 1,
  },
  analyticsContent: {
    position: 'relative',
    zIndex: 1,
    gap: SPACING.sm,
  },
  predictionCard: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  subjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  subjectName: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  predictionBadge: {
    backgroundColor: COLORS.success,
    color: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    overflow: 'hidden',
  },
  progressBarContainer: {
    gap: SPACING.sm,
  },
  progressText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.md,
  },
  ctaContainer: {
    paddingHorizontal: SPACING.lg,
    marginVertical: SPACING['2xl'],
  },
  ctaCard: {
    borderRadius: BORDER_RADIUS['2xl'],
    padding: SPACING.lg,
    ...SHADOWS.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  ctaHeaderBg: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -150,
    marginLeft: -150,
    width: 300,
    height: 300,
    opacity: 0.15,
  },
  ctaAnimation: {
    flex: 1,
  },
  ctaTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: SPACING.lg,
    position: 'relative',
    zIndex: 1,
  },
  ctaGrid: {
    flexDirection: 'column',
    gap: 8,
    position: 'relative',
    zIndex: 1,
  },
  ctaGridItem: {
    width: '100%',
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  ctaContent: {
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ctaIconContainer: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaItemTitle: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  ctaItemSubtitle: {
    fontSize: 10,
    fontFamily: FONTS.families.poppinsRegular,
  },
  button: {
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    ...SHADOWS.lg,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.button.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  secondaryButton: {
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  secondaryButtonText: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  footer: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  footerLogo: {
    width: 40,
    height: 40,
    marginBottom: SPACING.sm,
    borderRadius: 20,
  },
  footerText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    opacity: 0.6,
  },
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  subjectInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  gradeContainer: {
    alignItems: 'center',
  },
  gradeBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    ...SHADOWS.sm,
  },
  gradeText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  gradeLabel: {
    fontSize: 10,
    color: COLORS.light.textSecondary,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  miniProgressBar: {
    height: 4,
    backgroundColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
    marginTop: 4,
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  analyticsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    position: 'relative',
    zIndex: 1,
  },
  aiButton: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    ...SHADOWS.sm,
  },
  aiButtonDisabled: {
    opacity: 0.7,
  },
  aiButtonText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.primary,
  },
  predictionCardAi: {
    borderWidth: 1,
    borderColor: COLORS.purple,
    backgroundColor: '#F5F3FF', // Light purple tint
  },
  aiInsight: {
    fontSize: 11,
    color: COLORS.light.textSecondary,
    fontStyle: 'italic',
    fontFamily: FONTS.families.poppinsRegular,
    flex: 1,
  },
  gradeColumn: {
    alignItems: 'center',
    minWidth: 50,
  },
  confidenceBadge: {
    backgroundColor: COLORS.light.border,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  confidenceText: {
    fontSize: 8,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.light.text,
  },
});

export default HomeScreen;
