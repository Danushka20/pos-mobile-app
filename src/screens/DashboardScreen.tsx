import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
  Modal,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  BookOpen,
  CheckCircle,
  Star,
  TrendingUp,
  TrendingDown,
  Clock,
  BarChart2,
  Target,
  AlertTriangle,
  Scale,
  Bot,
  Brain,
  Lightbulb,
  Sparkles,
  ArrowRight,
  X,
  ClipboardList,
  PenTool,
  Users,
  ArrowLeft,
  Activity,
  Calendar
} from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, TYPOGRAPHY, FONTS } from '../theme/theme';
import { LineChart } from '../components/Charts';
import { getTimeBasedColor } from '../utils/timeBasedColor';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';
import { initializeFirebase, getUserCollection } from '../services/firebaseService';
import { analyzeSubjectWithAI, generateStudyPlanWithAI, AIAnalysis } from '../services/geminiService';

interface StudentData {
  id: string;
  name: string;
  overallScore: number;
  studyHours: number;
  completedAssignments: number;
}

interface PerformanceData {
  date: string;
  score: number;
  subject: string;
  type: 'quiz' | 'test' | 'assignment';
}

interface ImprovementArea {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  progress: number;
  deadline?: string;
}

interface StudentAnalyticsScreenProps {
  onBackPress: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const StudentAnalyticsScreen: React.FC<StudentAnalyticsScreenProps> = ({ onBackPress }) => {
  const cardBgColor = COLORS.light.surface;
  const textColor = COLORS.light.text;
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

  // Helper: robustly parse several firestore/raw date shapes into Date
  const parseDate = (val: any): Date | null => {
    if (!val && val !== 0) return null;
    // Firestore Timestamp-like
    if (val && typeof val.toDate === 'function') {
      try { return val.toDate(); } catch { /* fallthrough */ }
    }
    // seconds/nanos shape
    if (typeof val === 'object' && (val.seconds || val._seconds)) {
      const seconds = (val.seconds || val._seconds) as number;
      return new Date(seconds * 1000);
    }
    // numeric timestamp (ms)
    if (typeof val === 'number') return new Date(val);
    // string
    if (typeof val === 'string') {
      const d = new Date(val);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(30))[0];
  const scaleAnim = useState(new Animated.Value(0.95))[0];

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Default student data (will be populated from real-time data)
  const [studentData] = useState<StudentData>({
    id: '',
    name: 'User',
    overallScore: 0,
    studyHours: 0,
    completedAssignments: 0,
  });

  // Performance trend data (real-time -> stored in performanceDataState)

  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('quarter');
  const [selectedMetric, setSelectedMetric] = useState<'score' | 'attendance' | 'study'>('score');

  // Firestore-driven subjects & AI results
  const [subjects, setSubjects] = useState<Array<{ name: string; average: number; attempts: number; chartData: number[] }>>([]);
  const [aiPlan, setAiPlan] = useState<string>('');
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState<boolean>(false);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [performanceDataState, setPerformanceDataState] = useState<PerformanceData[]>([]);
  const [studentInfo, setStudentInfo] = useState<StudentData>(studentData);
  const [lastAiAt, setLastAiAt] = useState<number>(0);
  const [selectedImprovement, setSelectedImprovement] = useState<{ title: string; description: string; priority: 'high' | 'medium' | 'low' } | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);

  // Real-time listeners: marks and studySessions (if present). Throttle AI calls to once per minute.
  useEffect(() => {
    let unsubscribeMarks: () => void = () => {};
    let unsubscribeSessions: () => void = () => {};

    const setupListeners = async () => {
      await initializeFirebase();
      
      const user = auth().currentUser;
      if (!user) return;

      try {
        const marksRef = getUserCollection('marks');
        unsubscribeMarks = marksRef.onSnapshot(snapshot => {
          const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

          // build per-subject map and performance list
          const map = new Map<string, any[]>();
          const perf: PerformanceData[] = [];
          docs.forEach((m: any) => {
            const subj = (m.subject || '').toString();
            const perc = Number(m.percentage) || 0;
            const rawDate = m.date || m.createdAt || '';
            const parsed = parseDate(rawDate);
            const iso = parsed ? parsed.toISOString() : '';
            if (subj) {
              if (!map.has(subj)) map.set(subj, []);
              map.get(subj)!.push(m);
            }
            // push perf data (store ISO to make filtering/formatting robust)
            perf.push({ date: iso, score: perc, subject: subj || 'Unknown', type: (m.type || 'quiz') });
          });

          // compute subjects
          const subjArr: Array<{ name: string; average: number; attempts: number; chartData: number[] }> = [];
          for (const [name, marks] of map.entries()) {
            const attempts = marks.length;
            let sum = 0;
            const chartData: number[] = [];
            const sorted = marks
              .map((m: any) => {
                const parsed = parseDate(m.date || m.createdAt || '');
                return { percentage: Number(m.percentage) || 0, date: parsed ? parsed.toISOString() : '' };
              })
              .sort((a: any, b: any) => (new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime()));
            sorted.forEach((m: any) => {
              sum += m.percentage;
              if (m.date) chartData.push(m.percentage);
            });
            const average = attempts > 0 ? Math.round(sum / attempts) : 0;
            subjArr.push({ name, average, attempts, chartData: chartData.slice(-6) });
          }

          setSubjects(subjArr);
          setPerformanceDataState(perf.sort((a, b) => (a.date || '').localeCompare(b.date || '')));

          // compute quick overall score for header and completed assignments count
          const validScores = perf.map(p => p.score).filter(s => typeof s === 'number');
          const avgOverall = validScores.length ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : 0;
          const completedAssignmentsCount = perf.filter(p => p.type === 'assignment').length;
          setStudentInfo(prev => ({ ...prev, overallScore: avgOverall, completedAssignments: completedAssignmentsCount }));

          // throttle AI: only run if at least 60s since last AI call
          const now = Date.now();
          if (subjArr.length > 0 && now - lastAiAt > 60 * 1000) {
            (async () => {
              setLastAiAt(now);
              setIsLoadingAI(true);
              try {
                const plan = await generateStudyPlanWithAI(subjArr.map(s => ({
                  name: s.name,
                  averageMark: s.average,
                  totalMarks: Math.round(s.average * s.attempts),
                  totalAttempts: s.attempts,
                  lessonsCompleted: 0,
                  totalLessons: 0,
                  weakAreas: [],
                  strongAreas: [],
                  percentage: s.average,
                })));
                setAiPlan(plan || '');

                // analyze weakest subject
                const sortedByAvg = subjArr.slice().sort((a, b) => a.average - b.average);
                const weakest = sortedByAvg[0];
                if (weakest) {
                  const analysis = await analyzeSubjectWithAI({
                    name: weakest.name,
                    averageMark: weakest.average,
                    totalMarks: Math.round(weakest.average * weakest.attempts),
                    totalAttempts: weakest.attempts,
                    lessonsCompleted: 0,
                    totalLessons: 0,
                    weakAreas: [],
                    strongAreas: [],
                    percentage: weakest.average,
                  });
                  setAiAnalysis(analysis);
                }
              } catch (err) {
                console.error('AI generation failed (realtime):', err);
              } finally {
                setIsLoadingAI(false);
              }
            })();
          }
        }, err => {
          console.error('Marks listener error:', err);
        });

        // optional: listen to studySessions to compute study hours
        const sessionsRef = getUserCollection('studySessions');
        unsubscribeSessions = sessionsRef.onSnapshot(snapshot => {
          const docs = snapshot.docs.map(d => d.data());
          // compute today's minutes from session docs when possible
          const today = new Date();
          let minutesToday = 0;
          let fallbackMinutes = 0;
          docs.forEach((s: any) => {
            const mins = Number(s.durationMinutes || s.duration || s.minutes) || 0;
            fallbackMinutes += mins;

            // try to parse session date (common fields: date, startedAt, createdAt)
            const dateStr = s.date || s.startedAt || s.startTime || s.createdAt || '';
            const parsed = dateStr ? new Date(dateStr) : null;
            if (parsed && !isNaN(parsed.getTime())) {
              if (
                parsed.getFullYear() === today.getFullYear() &&
                parsed.getMonth() === today.getMonth() &&
                parsed.getDate() === today.getDate()
              ) {
                minutesToday += mins;
              }
            }
          });

          // prefer today's minutes if any sessions have explicit dates; otherwise show total minutes
          const minutesToUse = minutesToday > 0 ? minutesToday : fallbackMinutes;
          const hours = Math.round((minutesToUse / 60) * 10) / 10;
          setStudentInfo(prev => ({ ...prev, studyHours: hours }));
        }, () => {
          // ignore session listener errors
        });

        // mark data loaded
        setIsLoadingData(false);
      } catch (error) {
        console.error("Error setting up listeners:", error);
        setIsLoadingData(false);
      }
    };

    const authUnsubscribe = auth().onAuthStateChanged((user) => {
      if (user) {
        setupListeners();
      }
    });

    return () => {
      authUnsubscribe();
      unsubscribeMarks();
      unsubscribeSessions();
    };
  }, [lastAiAt]);

  // Calculate statistics from real-time performance data (global)
  const averageScore = performanceDataState.length ? performanceDataState.reduce((sum, item) => sum + item.score, 0) / performanceDataState.length : 0;
  const highestScore = performanceDataState.length ? Math.max(...performanceDataState.map(item => item.score)) : 0;
  const lowestScore = performanceDataState.length ? Math.min(...performanceDataState.map(item => item.score)) : 0;
  const improvement = performanceDataState.length > 1 ? ((performanceDataState[performanceDataState.length - 1].score - performanceDataState[0].score) / (performanceDataState[0].score || 1)) * 100 : 0;

  // Filter performance data based on selected time range so chart and stats update
  const getCutoffDate = (range: 'week' | 'month' | 'quarter') => {
    const now = new Date();
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 90;
    return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  };

  const cutoffDate = getCutoffDate(timeRange);
  const filteredPerformance = performanceDataState
    .map(p => ({ ...p, parsedDate: parseDate(p.date) }))
    .filter(p => p.parsedDate && p.parsedDate.getTime() >= cutoffDate.getTime())
    .sort((a, b) => (a.parsedDate!.getTime() - b.parsedDate!.getTime()));

  const rangeAverage = filteredPerformance.length ? filteredPerformance.reduce((s, i) => s + i.score, 0) / filteredPerformance.length : 0;
  const rangeHighest = filteredPerformance.length ? Math.max(...filteredPerformance.map(i => i.score)) : 0;
  const rangeLowest = filteredPerformance.length ? Math.min(...filteredPerformance.map(i => i.score)) : 0;
  const rangeImprovement = filteredPerformance.length > 1 ? ((filteredPerformance[filteredPerformance.length - 1].score - filteredPerformance[0].score) / (filteredPerformance[0].score || 1)) * 100 : 0;

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high': return '#ef4444';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getProgressColor = (progress: number): string => {
    if (progress >= 75) return '#10b981';
    if (progress >= 65) return '#3b82f6';
    if (progress >= 55) return '#f59e0b';
    if (progress >= 35) return '#8b5cf6';
    return '#ef4444';
  };

  const renderHeader = () => (
    <Animated.View
      style={[
        styles.headerContainer,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: scaleAnim }
          ]
        }
      ]}
    >
      {/* Modern glassmorphism student card */}
      <View style={[styles.studentCard, styles.glassCard, { backgroundColor: 'rgba(255,255,255,0.95)', borderColor: timeBasedColor + '30' }]}> 
        <LinearGradient
          colors={[timeBasedColor + '05', 'transparent']}
          style={styles.cardGradientOverlay}
        />
        <View style={styles.studentCardLeft}>
          <View style={[styles.avatar, styles.avatarModern, { backgroundColor: timeBasedColor }]}>
            <Text style={styles.avatarText}>{(studentInfo.name || 'U').charAt(0)}</Text>
          </View>
          <View style={styles.studentDetails}>
            <Text style={[styles.studentName, styles.textModern, { color: textColor }]}>{studentInfo.name || 'User'}</Text>
            <View style={{flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2}}>
               <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                  <BookOpen size={12} color={COLORS.light.textSecondary} />
                  <Text style={[styles.studentStatus, { color: COLORS.light.textSecondary }]}>{studentInfo.studyHours}h today</Text>
               </View>
               <Text style={[styles.studentStatus, { color: COLORS.light.textSecondary }]}>•</Text>
               <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                  <CheckCircle size={12} color={COLORS.light.textSecondary} />
                  <Text style={[styles.studentStatus, { color: COLORS.light.textSecondary }]}>{studentInfo.completedAssignments} completed</Text>
               </View>
            </View>
          </View>
        </View>

        <View style={styles.studentCardRight}>
          <View style={styles.smallStats}>
            <View style={[styles.smallStat, styles.modernStatBadge]}>
              <Text style={[styles.smallStatValue, { color: timeBasedColor }]}>{studentInfo.overallScore}%</Text>
              <Text style={styles.smallStatLabel}>score</Text>
            </View>
            <View style={[styles.smallStat, styles.modernStatBadge]}>
              <Text style={[styles.smallStatValue, { color: timeBasedColor }]}>{studentInfo.studyHours}h</Text>
              <Text style={styles.smallStatLabel}>today</Text>
            </View>
          </View>
        </View>
      </View>
    </Animated.View>
  );

  const renderQuickStats = () => {
    // Create pulse animation for stat values
    const pulseAnim = useState(new Animated.Value(1))[0];
    
    React.useEffect(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }, []);

    return (
    <Animated.View 
      style={[
        styles.section,
        { 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.lg}}>
        <Activity size={20} color={timeBasedColor} />
        <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Quick Stats</Text>
      </View>
      
      <View style={styles.statsGrid}>
        <Animated.View style={[styles.statCard, styles.modernCard, { backgroundColor: cardBgColor, transform: [{ scale: pulseAnim }] }]}>
          <LinearGradient
            colors={['#10b98110', '#10b98105', 'transparent']}
            style={styles.cardGradientOverlay}
          />
          <View style={[styles.statIcon, styles.modernStatIcon, { backgroundColor: '#10b98125' }]}>
            <Star size={24} color="#10b981" />
          </View>
          <Text style={[styles.statValue, styles.textModern, { color: textColor }]}>{studentInfo.overallScore}%</Text>
          <Text style={[styles.statLabel, { color: COLORS.light.textSecondary }]}>overall score</Text>
          <View style={[styles.trendBadge, styles.modernTrendBadge, { backgroundColor: improvement > 0 ? '#10b98125' : '#ef444425', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
            {improvement > 0 ? <TrendingUp size={12} color="#10b981" /> : <TrendingDown size={12} color="#ef4444" />}
            <Text style={[styles.trendText, { color: improvement > 0 ? '#10b981' : '#ef4444' }]}>
              {Math.abs(improvement).toFixed(1)}%
            </Text>
          </View>
        </Animated.View>
        <View style={[styles.statCard, styles.modernCard, { backgroundColor: cardBgColor }]}>
          <LinearGradient
            colors={['#f59e0b10', '#f59e0b05', 'transparent']}
            style={styles.cardGradientOverlay}
          />
          <View style={[styles.statIcon, styles.modernStatIcon, { backgroundColor: '#f59e0b25' }]}>
            <Clock size={24} color="#f59e0b" />
          </View>
          <Text style={[styles.statValue, styles.textModern, { color: textColor }]}>{studentInfo.studyHours}h</Text>
          <Text style={[styles.statLabel, { color: COLORS.light.textSecondary }]}>study hours</Text>
          <Text style={[styles.statSubtext, { color: COLORS.light.textSecondary }]}>this week</Text>
        </View>
        {/* Removed Attendance and Assignments cards per user request */}
      </View>
    </Animated.View>
  );
  };

  const renderPerformanceChart = () => (
    <Animated.View 
      style={[
        styles.section,
        { 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.sectionHeader}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <BarChart2 size={20} color={timeBasedColor} />
          <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Performance Trend</Text>
        </View>
      </View>
      {/* Controls moved under the title and centered */}
      <View style={{ alignItems: 'center', marginBottom: SPACING.md }}>
        <View style={styles.chartControls}>
          <TouchableOpacity
            style={[
              styles.controlButton,
              timeRange === 'week' && { backgroundColor: timeBasedColor }
            ]}
            onPress={() => setTimeRange('week')}
          >
            <Text style={[
              styles.controlButtonText,
              timeRange === 'week' && styles.controlButtonActive
            ]}>
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.controlButton,
              timeRange === 'month' && { backgroundColor: timeBasedColor }
            ]}
            onPress={() => setTimeRange('month')}
          >
            <Text style={[
              styles.controlButtonText,
              timeRange === 'month' && styles.controlButtonActive
            ]}>
              Month
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.controlButton,
              timeRange === 'quarter' && { backgroundColor: timeBasedColor }
            ]}
            onPress={() => setTimeRange('quarter')}
          >
            <Text style={[
              styles.controlButtonText,
              timeRange === 'quarter' && styles.controlButtonActive
            ]}>
              Quarter
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.chartCard, styles.modernCard, { backgroundColor: cardBgColor }]}>
        <View style={[styles.chartHeader]}>
          <View>
            <Text style={[styles.chartTitle, { color: textColor }]}>Academic Performance</Text>
            <Text style={[styles.chartSubtitle, { color: COLORS.light.textSecondary }]}>
              {filteredPerformance.length} assessments ({timeRange})
            </Text>
          </View>
          <View style={[styles.scoreSummary, { backgroundColor: timeBasedColor + '20' }]}>
            <Text style={[styles.scoreText, { color: timeBasedColor }]}>
              Avg: {rangeAverage.toFixed(1)}%
            </Text>
          </View>
        </View>

        <LineChart
          dataPoints={filteredPerformance.map(item => item.score)}
          labels={filteredPerformance.map(item => {
            const d = item.parsedDate || parseDate(item.date);
            if (!d) return '';
            if (timeRange === 'week') return d.toLocaleDateString(undefined, { weekday: 'short' });
            if (timeRange === 'month') return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            return d.toLocaleDateString();
          })}
          color={timeBasedColor}
        />

        <View style={styles.chartStats}>
          <View style={styles.chartStat}>
            <Text style={[styles.chartStatLabel, { color: COLORS.light.textSecondary }]}>Highest</Text>
            <Text style={[styles.chartStatValue, { color: '#10b981' }]}>{rangeHighest}%</Text>
          </View>
          <View style={styles.chartStat}>
            <Text style={[styles.chartStatLabel, { color: COLORS.light.textSecondary }]}>Lowest</Text>
            <Text style={[styles.chartStatValue, { color: '#ef4444' }]}>{rangeLowest}%</Text>
          </View>
          <View style={styles.chartStat}>
            <Text style={[styles.chartStatLabel, { color: COLORS.light.textSecondary }]}>Improvement</Text>
            <Text style={[styles.chartStatValue, { color: rangeImprovement > 0 ? '#10b981' : '#ef4444' }]}>
              {rangeImprovement > 0 ? '+' : ''}{rangeImprovement.toFixed(1)}%
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );

  const renderStudentProgressChart = () => {
    // Calculate current situation metrics from recent data
    const last7Days = filteredPerformance.slice(-7);
    const currentAverage = last7Days.length ? last7Days.reduce((s, i) => s + i.score, 0) / last7Days.length : 0;
    
    // Calculate starting situation (first data points)
    const first7Days = filteredPerformance.slice(0, 7);
    const startingAverage = first7Days.length ? first7Days.reduce((s, i) => s + i.score, 0) / first7Days.length : 0;
    
    // Progress comparison
    const progressChange = currentAverage - startingAverage;
    const progressPercent = startingAverage > 0 ? (progressChange / startingAverage) * 100 : 0;

    // AI-based prediction: calculate trend and predict next performance
    const calculateTrend = () => {
      if (filteredPerformance.length < 3) return { trend: 'stable', prediction: currentAverage, confidence: 'low' };
      
      // Calculate linear regression trend
      const n = filteredPerformance.length;
      let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
      
      filteredPerformance.forEach((p, i) => {
        sumX += i;
        sumY += p.score;
        sumXY += i * p.score;
        sumX2 += i * i;
      });
      
      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;
      
      // Predict next value
      const nextPrediction = slope * n + intercept;
      const predictedScore = Math.max(0, Math.min(100, nextPrediction));
      
      // Determine trend
      let trend = 'stable';
      let confidence = 'medium';
      
      if (slope > 2) {
        trend = 'improving';
        confidence = 'high';
      } else if (slope > 0.5) {
        trend = 'improving';
        confidence = 'medium';
      } else if (slope < -2) {
        trend = 'declining';
        confidence = 'high';
      } else if (slope < -0.5) {
        trend = 'declining';
        confidence = 'medium';
      } else {
        trend = 'stable';
        confidence = n > 10 ? 'high' : 'medium';
      }
      
      return { trend, prediction: predictedScore, confidence, slope };
    };

    const { trend, prediction, confidence, slope } = calculateTrend();

    // AI-generated insight based on trend and subjects performance
    const generateAIInsight = () => {
      const weakSubjects = subjects.filter(s => s.average < 55).map(s => s.name);
      const strongSubjects = subjects.filter(s => s.average >= 75).map(s => s.name);
      
      if (trend === 'improving') {
        if (strongSubjects.length > 0) {
          return `Excellent trajectory! Your ${strongSubjects[0]} performance is driving improvement. Predicted next score: ${prediction.toFixed(1)}%. ${weakSubjects.length > 0 ? `Focus on ${weakSubjects[0]} to accelerate growth.` : 'Maintain current study methods.'}`;
        }
        return `Positive trend detected! You're improving by ~${Math.abs(slope || 0).toFixed(1)} points per assessment. Predicted next score: ${prediction.toFixed(1)}%. Keep studying consistently.`;
      } else if (trend === 'declining') {
        if (weakSubjects.length > 0) {
          return `Performance declining. ${weakSubjects.slice(0, 2).join(' and ')} need${weakSubjects.length === 1 ? 's' : ''} immediate attention. Predicted next score: ${prediction.toFixed(1)}%. ${aiAnalysis?.recommendations?.[0] || 'Review study plan and increase practice time.'}`;
        }
        return `Trend analysis shows ${Math.abs(slope || 0).toFixed(1)} point decline per assessment. Predicted next score: ${prediction.toFixed(1)}%. Consider adjusting study strategy and increasing review sessions.`;
      } else {
        if (weakSubjects.length > 0 && strongSubjects.length > 0) {
          return `Performance stable at ${currentAverage.toFixed(1)}%. Balance detected: Strong in ${strongSubjects[0]}, improve ${weakSubjects[0]} to break through. Predicted next score: ${prediction.toFixed(1)}%.`;
        }
        return `Steady performance maintained. Predicted next score: ${prediction.toFixed(1)}%. ${currentAverage >= 75 ? 'Consider challenging yourself with advanced topics.' : 'Focus on weak areas to improve overall score.'}`;
      }
    };

    const aiInsight = generateAIInsight();

    return (
      <Animated.View 
        style={[
          styles.section,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.sectionHeader}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <TrendingUp size={20} color={timeBasedColor} />
            <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>AI-Powered Progress Analysis</Text>
          </View>
        </View>

        <View style={[styles.chartCard, styles.modernCard, { backgroundColor: cardBgColor }]}>
          <LinearGradient
            colors={[timeBasedColor + '08', 'transparent']}
            style={styles.cardGradientOverlay}
          />
          <View style={[styles.chartHeader]}>
            <View>
              <Text style={[styles.chartTitle, { color: textColor }]}>Performance Trajectory & Prediction</Text>
              <Text style={[styles.chartSubtitle, { color: COLORS.light.textSecondary }]}>
                AI trend analysis • {confidence} confidence
              </Text>
            </View>
            <View style={[styles.scoreSummary, { backgroundColor: progressChange >= 0 ? '#10b98120' : '#ef444420' }]}>
              <Text style={[styles.scoreText, { color: progressChange >= 0 ? '#10b981' : '#ef4444' }]}>
                {progressChange >= 0 ? '+' : ''}{progressPercent.toFixed(1)}%
              </Text>
            </View>
          </View>

          <LineChart
            dataPoints={filteredPerformance.map(item => item.score)}
            labels={filteredPerformance.map(item => {
              const d = item.parsedDate || parseDate(item.date);
              if (!d) return '';
              if (timeRange === 'week') return d.toLocaleDateString(undefined, { weekday: 'short' });
              if (timeRange === 'month') return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
              return d.toLocaleDateString();
            })}
            color={trend === 'improving' ? '#10b981' : trend === 'declining' ? '#ef4444' : '#f59e0b'}
          />

          {/* Target Analysis (75% Goal) */}
          <View style={{ marginTop: 16, padding: 12, backgroundColor: rangeAverage >= 75 ? '#10b98110' : '#ef444410', borderRadius: 12, borderWidth: 1, borderColor: rangeAverage >= 75 ? '#10b98130' : '#ef444430' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ color: textColor, fontWeight: '600', fontSize: 14 }}>Target Goal: 75%</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ color: rangeAverage >= 75 ? '#10b981' : '#ef4444', fontWeight: 'bold', fontSize: 14 }}>
                  {rangeAverage.toFixed(1)}%
                </Text>
                <Text style={{ color: COLORS.light.textSecondary, fontSize: 12, marginLeft: 4 }}>
                  ({timeRange})
                </Text>
              </View>
            </View>
            
            <View style={{ height: 8, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
              <View style={{ 
                width: `${Math.min(100, rangeAverage)}%`, 
                height: '100%', 
                backgroundColor: rangeAverage >= 75 ? '#10b981' : '#ef4444' 
              }} />
              <View style={{ position: 'absolute', left: '75%', top: 0, bottom: 0, width: 2, backgroundColor: textColor, opacity: 0.3 }} />
            </View>

            <View style={{flexDirection: 'row', alignItems: 'flex-start', gap: 6}}>
              {rangeAverage >= 75 ? <Sparkles size={16} color="#10b981" style={{marginTop: 2}} /> : <AlertTriangle size={16} color="#ef4444" style={{marginTop: 2}} />}
              <Text style={{ color: COLORS.light.textSecondary, fontSize: 12, lineHeight: 18, flex: 1 }}>
                {rangeAverage >= 75 
                  ? `Great job! Your ${timeRange} average is above the 75% target.` 
                  : `You are ${(75 - rangeAverage).toFixed(1)}% away from the 75% target. Focus on improving your lowest scores.`}
              </Text>
            </View>
          </View>

          <View style={styles.comparisonStats}>
            <View style={styles.comparisonCard}>
              <Text style={[styles.comparisonLabel, { color: COLORS.light.textSecondary }]}>Starting Performance</Text>
              <Text style={[styles.comparisonValue, { color: '#6b7280' }]}>{startingAverage.toFixed(1)}%</Text>
              <Text style={[styles.comparisonSubtext, { color: COLORS.light.textSecondary }]}>First {first7Days.length} assessments</Text>
            </View>
            
            <View style={styles.comparisonArrow}>
              {trend === 'improving' ? <TrendingUp size={20} color={COLORS.light.textSecondary} /> : trend === 'declining' ? <TrendingDown size={20} color={COLORS.light.textSecondary} /> : <ArrowRight size={20} color={COLORS.light.textSecondary} />}
            </View>

            <View style={styles.comparisonCard}>
              <Text style={[styles.comparisonLabel, { color: COLORS.light.textSecondary }]}>Current Performance</Text>
              <Text style={[styles.comparisonValue, { color: trend === 'improving' ? '#10b981' : trend === 'declining' ? '#ef4444' : '#f59e0b' }]}>{currentAverage.toFixed(1)}%</Text>
              <Text style={[styles.comparisonSubtext, { color: COLORS.light.textSecondary }]}>Recent {last7Days.length} assessments</Text>
            </View>
          </View>

          {/* AI Prediction Badge */}
          <View style={[styles.predictionBadge, { backgroundColor: trend === 'improving' ? '#10b98115' : trend === 'declining' ? '#ef444415' : '#f59e0b15' }]}>
            <View style={styles.predictionHeader}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                <Bot size={16} color={COLORS.light.textSecondary} />
                <Text style={[styles.predictionLabel, { color: COLORS.light.textSecondary }]}>AI Predicted Next Score</Text>
              </View>
              <View style={[styles.confidenceBadge, { backgroundColor: confidence === 'high' ? '#10b98130' : '#f59e0b30' }]}>
                <Text style={[styles.confidenceText, { color: confidence === 'high' ? '#10b981' : '#f59e0b' }]}>
                  {confidence} confidence
                </Text>
              </View>
            </View>
            <Text style={[styles.predictionValue, { color: trend === 'improving' ? '#10b981' : trend === 'declining' ? '#ef4444' : '#f59e0b' }]}>
              {prediction.toFixed(1)}%
            </Text>
            <Text style={[styles.predictionSubtext, { color: COLORS.light.textSecondary }]}>
              Trend: {trend} ({(slope || 0) > 0 ? '+' : ''}{(slope || 0).toFixed(2)} pts/assessment)
            </Text>
          </View>

          {/* AI-Generated Insight */}
          <View style={[styles.insightBox, { backgroundColor: timeBasedColor + '10' }]}>
            <Brain size={24} color={timeBasedColor} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.insightText, { color: textColor }]}>
                {aiInsight}
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderImprovementAreas = () => {
    // Generate improvement areas from real Firestore data
    const improvementAreas: Array<{ title: string; description: string; priority: 'high' | 'medium' | 'low' }> = [];

    // Identify weak subjects (below 55%)
    const weakSubjects = subjects.filter(s => s.average < 55).sort((a, b) => a.average - b.average);
    
    // Identify subjects with declining trends
    subjects.forEach(subj => {
      if (subj.chartData.length >= 3) {
        const recent = subj.chartData.slice(-3);
        const older = subj.chartData.slice(0, 3);
        const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
        
        if (recentAvg < olderAvg - 5) {
          improvementAreas.push({
            title: `${subj.name} Performance Declining`,
            description: `Recent scores (${recentAvg.toFixed(0)}%) are ${(olderAvg - recentAvg).toFixed(0)} points lower than earlier performance. Review core concepts and practice regularly.`,
            priority: 'high'
          });
        }
      }
    });

    // Add weak subjects as high priority
    weakSubjects.slice(0, 2).forEach(subj => {
      if (!improvementAreas.find(a => a.title.includes(subj.name))) {
        improvementAreas.push({
          title: `Strengthen ${subj.name} Fundamentals`,
          description: `Current average: ${subj.average}%. Focus on building strong foundation through consistent practice and concept review.`,
          priority: 'high'
        });
      }
    });

    // Add AI-identified weak areas if available
    if (aiAnalysis?.weakAreas) {
      aiAnalysis.weakAreas.forEach((area, idx) => {
        if (improvementAreas.length < 6) {
          improvementAreas.push({
            title: area,
            description: 'AI-identified area requiring attention based on performance patterns and knowledge gaps.',
            priority: idx === 0 ? 'high' : 'medium'
          });
        }
      });
    }

    // If still have room and there are moderate subjects (55-75%), add them
    const moderateSubjects = subjects.filter(s => s.average >= 55 && s.average < 75).sort((a, b) => a.average - b.average);
    moderateSubjects.slice(0, Math.max(0, 6 - improvementAreas.length)).forEach(subj => {
      improvementAreas.push({
        title: `Advance ${subj.name} to Excellence`,
        description: `Current: ${subj.average}%. You're doing well! Push to 80%+ with focused practice on advanced topics.`,
        priority: 'medium'
      });
    });

    // If no data yet, show placeholder
    if (improvementAreas.length === 0) {
      improvementAreas.push({
        title: 'Start Recording Performance',
        description: 'Add marks and study sessions to get personalized improvement recommendations.',
        priority: 'low'
      });
    }

    return (
      <Animated.View 
        style={[
          styles.section,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.sectionHeader}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <Target size={20} color={timeBasedColor} />
            <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Improvement Areas</Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
            {improvementAreas.length} {improvementAreas.length === 1 ? 'area' : 'areas'}
          </Text>
        </View>

        <View style={styles.improvementGrid}>
          {improvementAreas.map((area, i) => (
            <TouchableOpacity 
              key={i} 
              style={[styles.improvementCard, styles.modernCard, { backgroundColor: cardBgColor }]}
              activeOpacity={0.85}
              onPress={() => {
                setSelectedImprovement(area);
                setModalVisible(true);
              }}
            >
              <LinearGradient
                colors={[getPriorityColor(area.priority) + '12', getPriorityColor(area.priority) + '05', 'transparent']}
                style={styles.cardGradientOverlay}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
              
              {/* Priority Badge */}
              <View style={[styles.priorityBadgeModern, { backgroundColor: getPriorityColor(area.priority) + '20' }]}>
                <View style={[styles.priorityDotModern, { backgroundColor: getPriorityColor(area.priority) }]} />
                <Text style={[styles.priorityTextModern, { color: getPriorityColor(area.priority) }]}>
                  {area.priority}
                </Text>
              </View>

              {/* Card Content */}
              <View style={styles.improvementContent}>
                <Text style={[styles.improvementTitle, { color: textColor }]} numberOfLines={2}>
                  {area.title}
                </Text>
                <Text style={[styles.improvementDescription, { color: COLORS.light.textSecondary }]} numberOfLines={3}>
                  {area.description}
                </Text>
              </View>

              {/* Action Icon */}
              <View style={styles.improvementFooter}>
                <View style={[styles.actionIconContainer, { backgroundColor: getPriorityColor(area.priority) + '15' }]}>
                  <ArrowRight size={18} color={getPriorityColor(area.priority)} />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
    );
  };

  const renderStudyRecommendations = () => {
    // Generate personalized study plan from real Firestore data
    const studyPlan: string[] = [];

    // Analyze overall performance
    const overallAvg = studentInfo.overallScore;
    
    // Prioritize weak subjects
    const weakSubjects = subjects.filter(s => s.average < 55).sort((a, b) => a.average - b.average);
    const moderateSubjects = subjects.filter(s => s.average >= 55 && s.average < 75);
    const strongSubjects = subjects.filter(s => s.average >= 75);

    // Study hours assessment
    const dailyStudyHours = studentInfo.studyHours;
    const recommendedHours = subjects.length > 0 ? Math.max(2, subjects.length * 0.5) : 2;

    // Generate recommendations based on data
    if (weakSubjects.length > 0) {
      studyPlan.push(`PRIORITY: Focus on ${weakSubjects.map(s => s.name).join(', ')}. Allocate 60% of study time to these subjects with ${weakSubjects[0].average < 50 ? 'intensive daily practice (2+ hours)' : 'consistent review (1-1.5 hours)'}.`);
      
      weakSubjects.forEach(subj => {
        if (subj.chartData.length > 0) {
          const trend = subj.chartData[subj.chartData.length - 1] > subj.chartData[0] ? 'improving' : 'needs attention';
          studyPlan.push(`${subj.name} (${subj.average}%): ${trend === 'improving' ? 'Continue current methods and increase practice frequency' : 'Review fundamentals, use visual aids, and practice problem-solving daily'}.`);
        }
      });
    }

    if (dailyStudyHours < recommendedHours && subjects.length > 0) {
      studyPlan.push(`STUDY TIME: Increase daily study from ${dailyStudyHours}h to ${recommendedHours.toFixed(1)}h. Break into focused 45-minute sessions with 15-minute breaks.`);
    }

    if (moderateSubjects.length > 0) {
      studyPlan.push(`STRENGTHEN: ${moderateSubjects.map(s => s.name).join(', ')} are at ${moderateSubjects[0].average}%. Push to 80%+ with advanced practice problems and past papers.`);
    }

    if (strongSubjects.length > 0) {
      studyPlan.push(`MAINTAIN EXCELLENCE: Keep ${strongSubjects.map(s => s.name).join(', ')} strong (${strongSubjects[0].average}%+) with weekly review and challenging problems.`);
    }

    // Add AI recommendations if available
    if (aiPlan && aiPlan.trim()) {
      const aiLines = aiPlan.split(/\n+/).filter(line => line.trim());
      aiLines.slice(0, 2).forEach(line => {
        if (!studyPlan.some(p => p.includes(line.substring(0, 20)))) {
          studyPlan.push(`AI INSIGHT: ${line.trim()}`);
        }
      });
    }

    // Technique recommendations based on performance
    if (overallAvg < 70) {
      studyPlan.push(`TECHNIQUE: Use active recall and spaced repetition. Test yourself daily without notes to strengthen memory retention.`);
    } else {
      studyPlan.push(`TECHNIQUE: Apply concepts through real-world problems. Teach topics to others to deepen understanding.`);
    }

    // Study schedule recommendation
    const bestTimeSlots = overallAvg >= 75 
      ? 'early morning (6-9 AM) for complex subjects, evening for review'
      : 'consistent 2-hour blocks with 10-minute breaks every 25 minutes (Pomodoro)';
    studyPlan.push(`SCHEDULE: Optimal study times: ${bestTimeSlots}.`);

    // Weekly targets
    if (weakSubjects.length > 0) {
      const targetImprovement = Math.min(15, (75 - weakSubjects[0].average) / 2);
      studyPlan.push(`WEEKLY TARGET: Aim for ${targetImprovement.toFixed(0)}% improvement in ${weakSubjects[0].name} through ${weakSubjects[0].attempts + 2} practice sessions.`);
    }

    // Default if no data
    if (studyPlan.length === 0) {
      studyPlan.push('Start adding marks and study sessions to receive personalized study recommendations.');
      studyPlan.push('Aim for consistent daily study across all subjects.');
      studyPlan.push('Use active learning techniques: summarize, quiz yourself, and teach concepts.');
    }

    const getRecommendationIcon = (text: string) => {
      if (text.startsWith('PRIORITY') || text.startsWith('WEEKLY TARGET')) return <Target size={20} color="#3b82f6" />;
      if (text.startsWith('STUDY TIME') || text.startsWith('SCHEDULE')) return <Clock size={20} color="#3b82f6" />;
      if (text.startsWith('STRENGTHEN') || text.startsWith('Start adding')) return <TrendingUp size={20} color="#3b82f6" />;
      if (text.startsWith('MAINTAIN EXCELLENCE')) return <Sparkles size={20} color="#3b82f6" />;
      if (text.startsWith('AI INSIGHT')) return <Bot size={20} color="#3b82f6" />;
      if (text.startsWith('TECHNIQUE') || text.startsWith('Aim for') || text.startsWith('Use active')) return <Lightbulb size={20} color="#3b82f6" />;
      return <BookOpen size={20} color="#3b82f6" />;
    };

    return (
      <Animated.View 
        style={[
          styles.section,
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.lg}}>
          <Lightbulb size={20} color={timeBasedColor} />
          <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Personalized Study Plan</Text>
        </View>
        <View style={[styles.recommendationCard, styles.modernCard, { backgroundColor: cardBgColor }]}>
          <LinearGradient
            colors={['#3b82f608', 'transparent']}
            style={styles.cardGradientOverlay}
          />
          <View style={styles.recommendationHeader}>
            <Text style={[styles.recommendationTitle, { color: textColor }]}>Data-Driven Recommendations</Text>
            <View style={[styles.efficiencyBadge, { backgroundColor: '#10b98120' }]}>
              <Text style={[styles.efficiencyText, { color: '#10b981' }]}>
                {subjects.length > 0 ? 'AI' : 'START'}
              </Text>
            </View>
          </View>

          <View style={styles.recommendationList}>
            {studyPlan.map((recommendation, idx) => (
              <View key={idx} style={styles.recommendationItem}>
                <View style={[styles.recommendationIcon, { backgroundColor: '#3b82f620' }]}>
                  {getRecommendationIcon(recommendation)}
                </View>
                <View style={styles.recommendationContent}>
                  <Text style={[styles.recommendationItemTitle, { color: textColor }]}>
                    {recommendation}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {subjects.length > 0 && (
            <View style={[styles.summaryBox, { backgroundColor: timeBasedColor + '10', marginTop: SPACING.lg }]}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.sm}}>
                <BarChart2 size={16} color={textColor} />
                <Text style={[styles.summaryTitle, { color: textColor, marginBottom: 0 }]}>Your Stats Summary</Text>
              </View>
              <Text style={[styles.summaryText, { color: COLORS.light.textSecondary }]}>
                {subjects.length} subjects tracked • {studentInfo.overallScore}% overall • {studentInfo.studyHours}h today
              </Text>
              <Text style={[styles.summaryText, { color: COLORS.light.textSecondary }]}>
                {weakSubjects.length} need improvement • {strongSubjects.length} performing excellently
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  const renderImprovementModal = () => {
    if (!selectedImprovement) return null;

    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={[getPriorityColor(selectedImprovement.priority) + '15', 'transparent']}
              style={styles.modalGradient}
            />
            
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={[styles.modalPriorityBadge, { backgroundColor: getPriorityColor(selectedImprovement.priority) + '25' }]}>
                <View style={[styles.modalPriorityDot, { backgroundColor: getPriorityColor(selectedImprovement.priority) }]} />
                <Text style={[styles.modalPriorityText, { color: getPriorityColor(selectedImprovement.priority) }]}>
                  {selectedImprovement.priority} priority
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setModalVisible(false)}
              >
                <X size={20} color={COLORS.light.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView 
              style={styles.modalContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.modalTitle, { color: textColor }]}>
                {selectedImprovement.title}
              </Text>
              
              <Text style={[styles.modalDescription, { color: COLORS.light.textSecondary }]}>
                {selectedImprovement.description}
              </Text>

              {/* Action Steps Section */}
              <View style={styles.modalSection}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md}}>
                  <ClipboardList size={20} color={textColor} />
                  <Text style={[styles.modalSectionTitle, { color: textColor, marginBottom: 0 }]}>Action Steps</Text>
                </View>
                <View style={styles.actionStepsList}>
                  <View style={styles.actionStep}>
                    <View style={[styles.stepNumber, { backgroundColor: getPriorityColor(selectedImprovement.priority) + '20' }]}>
                      <Text style={[styles.stepNumberText, { color: getPriorityColor(selectedImprovement.priority) }]}>1</Text>
                    </View>
                    <Text style={[styles.stepText, { color: textColor }]}>Review fundamental concepts and identify knowledge gaps</Text>
                  </View>
                  <View style={styles.actionStep}>
                    <View style={[styles.stepNumber, { backgroundColor: getPriorityColor(selectedImprovement.priority) + '20' }]}>
                      <Text style={[styles.stepNumberText, { color: getPriorityColor(selectedImprovement.priority) }]}>2</Text>
                    </View>
                    <Text style={[styles.stepText, { color: textColor }]}>Practice with targeted exercises daily (30-45 mins)</Text>
                  </View>
                  <View style={styles.actionStep}>
                    <View style={[styles.stepNumber, { backgroundColor: getPriorityColor(selectedImprovement.priority) + '20' }]}>
                      <Text style={[styles.stepNumberText, { color: getPriorityColor(selectedImprovement.priority) }]}>3</Text>
                    </View>
                    <Text style={[styles.stepText, { color: textColor }]}>Track progress weekly and adjust study approach</Text>
                  </View>
                </View>
              </View>

              {/* Resources Section */}
              <View style={styles.modalSection}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md}}>
                  <BookOpen size={20} color={textColor} />
                  <Text style={[styles.modalSectionTitle, { color: textColor, marginBottom: 0 }]}>Recommended Resources</Text>
                </View>
                <View style={styles.resourcesList}>
                  <View style={[styles.resourceItem, { backgroundColor: COLORS.light.background }]}>
                    <BookOpen size={24} color={textColor} />
                    <View style={styles.resourceContent}>
                      <Text style={[styles.resourceTitle, { color: textColor }]}>Study Materials</Text>
                      <Text style={[styles.resourceDesc, { color: COLORS.light.textSecondary }]}>Review textbook chapters and notes</Text>
                    </View>
                  </View>
                  <View style={[styles.resourceItem, { backgroundColor: COLORS.light.background }]}>
                    <PenTool size={24} color={textColor} />
                    <View style={styles.resourceContent}>
                      <Text style={[styles.resourceTitle, { color: textColor }]}>Practice Problems</Text>
                      <Text style={[styles.resourceDesc, { color: COLORS.light.textSecondary }]}>Complete exercises and past papers</Text>
                    </View>
                  </View>
                  <View style={[styles.resourceItem, { backgroundColor: COLORS.light.background }]}>
                    <Users size={24} color={textColor} />
                    <View style={styles.resourceContent}>
                      <Text style={[styles.resourceTitle, { color: textColor }]}>Study Group</Text>
                      <Text style={[styles.resourceDesc, { color: COLORS.light.textSecondary }]}>Collaborate with classmates</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Tips Section */}
              <View style={styles.modalSection}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md}}>
                  <Lightbulb size={20} color={textColor} />
                  <Text style={[styles.modalSectionTitle, { color: textColor, marginBottom: 0 }]}>Study Tips</Text>
                </View>
                <View style={styles.tipsList}>
                  <Text style={[styles.tipItem, { color: COLORS.light.textSecondary }]}>• Use active recall techniques instead of passive reading</Text>
                  <Text style={[styles.tipItem, { color: COLORS.light.textSecondary }]}>• Break study sessions into 25-minute focused blocks</Text>
                  <Text style={[styles.tipItem, { color: COLORS.light.textSecondary }]}>• Teach concepts to others to reinforce understanding</Text>
                  <Text style={[styles.tipItem, { color: COLORS.light.textSecondary }]}>• Review material within 24 hours for better retention</Text>
                </View>
              </View>
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.modalButton, { backgroundColor: getPriorityColor(selectedImprovement.priority) }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Got it! Start Improving</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        key="dashboard-bg"
        colors={[COLORS.light.background, '#f0f4f8', COLORS.light.background]}
        style={styles.gradientBackground}
      >
        {/* Modern Gradient Header */}
        <LinearGradient
          key={timeBasedColor}
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={onBackPress}
              style={styles.backButtonModern}
            >
              <ArrowLeft size={24} color={COLORS.white} />
            </TouchableOpacity>
            <View style={styles.headerContentModern}>
              <Text style={styles.headerTitleModern}>student analytics</Text>
              <Text style={styles.headerSubtitleModern}>performance & improvement tracking</Text>
            </View>
          </View>
          <View style={styles.headerChipsRow}>
            <View style={styles.headerChip}>
              <Text style={styles.headerChipLabel}>avg score</Text>
              <Text style={styles.headerChipValue}>{studentInfo.overallScore}%</Text>
            </View>
            <View style={styles.headerChip}>
              <Text style={styles.headerChipLabel}>subjects</Text>
              <Text style={styles.headerChipValue}>{subjects.length}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Main Content */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
          contentContainerStyle={styles.contentContainer}
          decelerationRate="fast"
          scrollEventThrottle={16}
        >
          {/* Student Header */}
          {renderHeader()}

          {/* Quick Stats */}
          {renderQuickStats()}

          {/* Student Progress Chart - Current vs Starting */}
          {renderStudentProgressChart()}

          {/* Improvement Areas */}
          {renderImprovementAreas()}

          {/* Study Recommendations */}
          {renderStudyRecommendations()}

          <View style={{ height: SPACING['3xl'] }} />
        </ScrollView>
      </LinearGradient>

      {/* Improvement Details Modal */}
      {renderImprovementModal()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientBackground: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    ...SHADOWS.md,
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
  },
  headerGradient: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    borderBottomLeftRadius: BORDER_RADIUS.xl * 2,
    borderBottomRightRadius: BORDER_RADIUS.xl * 2,
    ...SHADOWS.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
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
  backButtonModernText: {
    fontSize: 22,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  headerContentModern: {
    flex: 1,
  },
  headerTitleModern: {
    fontSize: TYPOGRAPHY.h3.fontSize - 2,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    letterSpacing: 0.5,
    textTransform: 'lowercase',
    marginBottom: 4,
  },
  headerSubtitleModern: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.75)',
    textTransform: 'lowercase',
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
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  backButtonText: {
    fontSize: 20,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.8)',
  },
  headerStats: {
    alignItems: 'center',
  },
  improvementRate: {
    fontSize: 18,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  improvementLabel: {
    fontSize: 10,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: SPACING.xl,
  },

  // Header Container
    headerContainer: {
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.xl,
    },
    studentCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: SPACING.lg,
      borderRadius: BORDER_RADIUS.xl * 1.5,
      borderWidth: 1.5,
      marginTop: SPACING.md,
      ...SHADOWS.md,
      backgroundColor: COLORS.light.surface,
      elevation: 8,
    },
    glassCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
    },
    modernCard: {
      ...SHADOWS.lg,
      elevation: 6,
      overflow: 'hidden',
    },
    cardGradientOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: BORDER_RADIUS.xl,
    },
    textModern: {
      letterSpacing: -0.3,
    },
    avatarModern: {
      ...SHADOWS.md,
      elevation: 4,
    },
    modernStatBadge: {
      backgroundColor: 'rgba(255, 255, 255, 0.5)',
      paddingHorizontal: SPACING.sm,
      paddingVertical: SPACING.xs,
      borderRadius: BORDER_RADIUS.md,
    },
    modernStatIcon: {
      ...SHADOWS.sm,
      elevation: 2,
    },
    modernTrendBadge: {
      ...SHADOWS.sm,
    },
    studentCardLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    studentCardRight: {
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      width: 120,
    },
    smallStats: {
      flexDirection: 'row',
      gap: SPACING.md,
      marginTop: SPACING.xs,
    },
    smallStat: {
      alignItems: 'flex-end',
    },
    smallStatValue: {
      fontSize: TYPOGRAPHY.h4.fontSize,
      fontFamily: FONTS.families.poppinsBold,
    },
    smallStatLabel: {
      fontSize: TYPOGRAPHY.caption2.fontSize,
      fontFamily: FONTS.families.poppinsRegular,
      color: COLORS.light.textSecondary,
    },
    studentInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    ...SHADOWS.sm,
  },
  avatarText: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  studentStatus: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f59e0b20',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  streakIcon: {
    fontSize: 16,
    marginRight: SPACING.xs,
  },
  streakText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: '#f59e0b',
  },

  // Section Styles
  section: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    letterSpacing: -0.5,
  },
  sectionSubtitle: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  statCard: {
    width: '48%',
    padding: SPACING.xl,
    borderRadius: BORDER_RADIUS.xl * 1.5,
    ...SHADOWS.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
    backgroundColor: COLORS.light.surface,
    elevation: 6,
    borderWidth: 0,
  },
  statIcon: {
    width: 56,
    height: 56,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  statIconText: {
    fontSize: 22,
  },
  statValue: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.xs,
  },
  statSubtext: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  trendBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    marginTop: SPACING.xs,
  },
  trendText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },

  // Chart Styles
  chartControls: {
    flexDirection: 'row',
    backgroundColor: COLORS.light.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
    elevation: 3,
  },
  controlButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.md,
    minWidth: 76,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.xs,
    ...SHADOWS.sm,
  },
  controlButtonText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '600',
    color: COLORS.light.textSecondary,
    textAlign: 'center',
  },
  controlButtonActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
  chartCard: {
    padding: SPACING.xl * 1.25,
    borderRadius: BORDER_RADIUS.xl * 1.5,
    ...SHADOWS.md,
    backgroundColor: COLORS.light.surface,
    elevation: 6,
    borderWidth: 0,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  chartTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  chartSubtitle: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '500',
  },
  scoreSummary: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  scoreText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '700',
  },
  chartStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.lg,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.light.border,
  },
  chartStat: {
    alignItems: 'center',
  },
  chartStatLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  chartStatValue: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '700',
  },

  // Comparison Stats (for Student Progress Chart)
  comparisonStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xl,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.light.border,
    gap: SPACING.sm,
  },
  comparisonCard: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.light.background,
    borderRadius: BORDER_RADIUS.lg,
  },
  comparisonLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  comparisonValue: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  comparisonSubtext: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    textAlign: 'center',
  },
  comparisonArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.light.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  comparisonArrowText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.light.textSecondary,
  },
  insightBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    padding: SPACING.lg * 1.2,
    borderRadius: BORDER_RADIUS.xl,
    marginTop: SPACING.lg,
    ...SHADOWS.sm,
  },
  insightIcon: {
    fontSize: 24,
  },
  insightText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '500',
    lineHeight: 20,
  },
  predictionBadge: {
    padding: SPACING.lg * 1.2,
    borderRadius: BORDER_RADIUS.xl,
    marginTop: SPACING.lg,
    ...SHADOWS.sm,
  },
  predictionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  predictionLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '600',
  },
  confidenceBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  confidenceText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '700',
  },
  predictionValue: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontWeight: '700',
    marginBottom: SPACING.xs,
  },
  predictionSubtext: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '500',
  },

  // Improvement Areas (modern two-column layout)
  improvementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  improvementCard: {
    width: '48%',
    minHeight: 140,
    padding: SPACING.lg * 1.3,
    borderRadius: BORDER_RADIUS.xl * 1.5,
    ...SHADOWS.md,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.light.surface,
    elevation: 6,
    borderWidth: 0,
    position: 'relative',
  },
  priorityBadgeModern: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.md,
    elevation: 1,
  },
  priorityDotModern: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: SPACING.xs,
  },
  priorityTextModern: {
    fontSize: TYPOGRAPHY.caption2.fontSize - 1,
    fontWeight: '700',
    textTransform: 'capitalize',
    letterSpacing: 0.5,
  },
  improvementContent: {
    flex: 1,
    marginBottom: SPACING.md,
  },
  improvementFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  actionIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
  },
  actionIcon: {
    fontSize: 18,
    fontFamily: FONTS.families.poppinsBold,
  },
  improvementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  prioritySection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.sm,
  },
  priorityText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  deadlineText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  improvementTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize + 1,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.sm + 2,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  improvementDescription: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 22,
    opacity: 0.85,
  },
  progressSection: {
    marginBottom: SPACING.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  progressLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  progressPercent: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  progressBar: {
    height: 6,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  actionButton: {
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    color: COLORS.white,
  },

  // Recommendations
  recommendationCard: {
    padding: SPACING.xl * 1.25,
    borderRadius: BORDER_RADIUS.xl * 1.5,
    ...SHADOWS.md,
    backgroundColor: COLORS.light.surface,
    elevation: 6,
    borderWidth: 0,
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  recommendationTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  efficiencyBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  efficiencyText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  recommendationList: {
    gap: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  recommendationIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
    ...SHADOWS.sm,
    elevation: 2,
  },
  recommendationIconText: {
    fontSize: 18,
  },
  recommendationContent: {
    flex: 1,
  },
  recommendationItemTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.xs,
  },
  recommendationItemDesc: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 20,
  },
  planButton: {
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    alignItems: 'center',
    width: '100%',
    marginTop: SPACING.md,
  },
  planButtonText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    color: COLORS.white,
  },
  summaryBox: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
  },
  summaryTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.sm,
  },
  summaryText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 20,
    marginBottom: SPACING.xs,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.light.surface,
    borderTopLeftRadius: BORDER_RADIUS.xl * 2,
    borderTopRightRadius: BORDER_RADIUS.xl * 2,
    maxHeight: '85%',
    ...SHADOWS.xl,
    elevation: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  modalGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
  },
  modalPriorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  modalPriorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: SPACING.xs,
  },
  modalPriorityText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    textTransform: 'capitalize',
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.light.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 20,
    fontFamily: FONTS.families.poppinsSemiBold,
    color: COLORS.light.textSecondary,
  },
  modalContent: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
  },
  modalTitle: {
    fontSize: TYPOGRAPHY.h2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.md,
    letterSpacing: -0.5,
  },
  modalDescription: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 24,
    marginBottom: SPACING.xl,
  },
  modalSection: {
    marginBottom: SPACING.xl,
  },
  modalSectionTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.md,
  },
  actionStepsList: {
    gap: SPACING.md,
  },
  actionStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  stepText: {
    flex: 1,
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 22,
    paddingTop: 4,
  },
  resourcesList: {
    gap: SPACING.sm,
  },
  resourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.md,
  },
  resourceIcon: {
    fontSize: 24,
  },
  resourceContent: {
    flex: 1,
  },
  resourceTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.xs / 2,
  },
  resourceDesc: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  tipsList: {
    gap: SPACING.sm,
  },
  tipItem: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 22,
  },
  modalFooter: {
    padding: SPACING.xl,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.light.border,
  },
  modalButton: {
    paddingVertical: SPACING.md + 2,
    borderRadius: BORDER_RADIUS.xl,
    alignItems: 'center',
    ...SHADOWS.md,
    elevation: 4,
  },
  modalButtonText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
});

export default StudentAnalyticsScreen;