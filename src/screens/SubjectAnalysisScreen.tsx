import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  FlatList,
  Animated,
  ActivityIndicator,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { TrendingUp, TrendingDown, Minus, Star, BookOpen, Target, CheckCircle, AlertTriangle, Rocket, RotateCcw, Bot, Lightbulb, ClipboardList, Timer, X, ArrowLeft, ChevronDown, BarChart2 } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS, TYPOGRAPHY, FONTS } from '../theme/theme';
import { LineChart } from '../components/Charts';
import { getTimeBasedColor } from '../utils/timeBasedColor';
import { analyzeSubjectWithAI, generateStudyPlanWithAI, AIAnalysis } from '../services/geminiService';
import firestore from '@react-native-firebase/firestore';
import { initializeFirebase, getUserCollection } from '../services/firebaseService';

interface ChartDataPoint {
  date: string;
  mark: number;
}

interface SubjectAnalysisData {
  id: string;
  name: string;
  averageMark: number;
  totalMarks: number;
  totalAttempts: number;
  lessonsCompleted: number;
  totalLessons: number;
  grade: string;
  gradeColor: string;
  trend: 'improving' | 'stable' | 'declining';
  weakAreas: string[];
  strongAreas: string[];
  recommendedFocus: string;
  currentStatus: string;
  improvements: string[];
  monthlyScores: number[];
  chartData: ChartDataPoint[];
}

interface SubjectAnalysisScreenProps {
  onBackPress: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Default empty subject to avoid null checks during initial render
const DEFAULT_SUBJECT: SubjectAnalysisData = {
  id: '',
  name: 'Loading',
  averageMark: 0,
  totalMarks: 0,
  totalAttempts: 0,
  lessonsCompleted: 0,
  totalLessons: 0,
  grade: 'N/A',
  gradeColor: '#6b7280',
  trend: 'stable',
  weakAreas: [],
  strongAreas: [],
  recommendedFocus: 'Loading...',
  currentStatus: 'Loading',
  improvements: [],
  monthlyScores: [],
  chartData: [],
};

const SubjectAnalysisScreen: React.FC<SubjectAnalysisScreenProps> = ({ onBackPress }) => {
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

  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(30))[0];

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
    ]).start();
  }, []);

  // subjects loaded from Firestore (distinct subjects from marks)
  const [allSubjects, setAllSubjects] = useState<SubjectAnalysisData[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectAnalysisData>(DEFAULT_SUBJECT);
  const [showSubjectDropdown, setShowSubjectDropdown] = useState<boolean>(false);
  const [timeRange, setTimeRange] = useState<'week' | 'month'>('month');
  const [showLessonsModal, setShowLessonsModal] = useState<boolean>(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState<boolean>(false);
  const [showAIAnalysisModal, setShowAIAnalysisModal] = useState<boolean>(false);
  const [improvementPlan, setImprovementPlan] = useState<string[]>([]);

  // Auto-trigger AI analysis when subject is selected
  React.useEffect(() => {
  if (!selectedSubject || selectedSubject.id === '') return;

    const triggerAutoAnalysis = async () => {
      try {
        setIsLoadingAI(true);
        console.log('📊 Auto-analyzing subject:', selectedSubject.name);
        
        // Get AI analysis
        const analysis = await analyzeSubjectWithAI({
          name: selectedSubject.name,
          averageMark: selectedSubject.averageMark,
          totalMarks: selectedSubject.totalMarks,
          totalAttempts: selectedSubject.totalAttempts,
          lessonsCompleted: selectedSubject.lessonsCompleted,
          totalLessons: selectedSubject.totalLessons,
          weakAreas: selectedSubject.weakAreas,
          strongAreas: selectedSubject.strongAreas,
          percentage: (selectedSubject.averageMark / 100) * 100,
        });
        
        console.log('✅ Auto-analysis completed:', analysis);
        setAiAnalysis(analysis);

        // Generate improvement plan
        console.log('📝 Generating improvement plan...');
        const plan = await generateStudyPlanWithAI([{
          name: selectedSubject.name,
          averageMark: selectedSubject.averageMark,
          totalMarks: selectedSubject.totalMarks,
          totalAttempts: selectedSubject.totalAttempts,
          lessonsCompleted: selectedSubject.lessonsCompleted,
          totalLessons: selectedSubject.totalLessons,
          weakAreas: analysis.weakAreas,
          strongAreas: analysis.strongAreas,
          percentage: (selectedSubject.averageMark / 100) * 100,
        }]);

        // Parse the plan into array items (split by bullet points or numbers)
        const planItems = plan
          .split(/[\n•\-\*]/)
          .map((item: string) => item.trim())
          .filter((item: string) => item.length > 0 && !item.match(/^\d+\.|^$/))
          .slice(0, 5); // Limit to 5 items

        console.log('✅ Improvement plan generated:', planItems);
        setImprovementPlan(planItems);
      } catch (error) {
        console.error('❌ Auto-analysis failed:', error instanceof Error ? error.message : 'Unknown error');
        // Don't show alert on auto-analysis, just log the error
      } finally {
        setIsLoadingAI(false);
      }
    };

    triggerAutoAnalysis();
  }, [selectedSubject?.id]); // Re-run when subject changes

  const getTrendIcon = (trend: string): string => {
    if (trend === 'improving') return '📈';
    if (trend === 'declining') return '📉';
    return '➡️';
  };

  // Load subjects and compute metrics from Firestore marks collection
  useEffect(() => {
    const loadSubjectsFromMarks = async () => {
      try {
        initializeFirebase();
        const snapshot = await getUserCollection('marks').get();
        const docs = snapshot.docs.map(d => d.data());

        // build map of subject -> marks
        const map = new Map<string, any[]>();
        docs.forEach((m: any) => {
          const subj = (m.subject || '').toString();
          if (!subj) return;
          if (!map.has(subj)) map.set(subj, []);
          (map.get(subj)!).push(m);
        });

        const subjectsArr: SubjectAnalysisData[] = [];
        for (const [name, marks] of map.entries()) {
          const totalAttempts = marks.length;
          let sumPercent = 0;
          let sumObtained = 0;
          const chartData: ChartDataPoint[] = [];

          const sorted = marks
            .map((m: any) => ({ percentage: Number(m.percentage) || 0, obtained: Number(m.obtainedMarks) || 0, date: m.date || '' }))
            .sort((a: any, b: any) => (a.date || '').localeCompare(b.date || ''));

          sorted.forEach((m: any) => {
            sumPercent += m.percentage;
            sumObtained += m.obtained;
            if (m.date) chartData.push({ date: m.date, mark: m.percentage });
          });

          const averageMark = totalAttempts > 0 ? Math.round(sumPercent / totalAttempts) : 0;
          const totalMarks = sumObtained;

          let trend: 'improving' | 'stable' | 'declining' = 'stable';
          if (chartData.length >= 2) {
            const first = chartData[0].mark;
            const last = chartData[chartData.length - 1].mark;
            if (last >= first + 3) trend = 'improving';
            else if (last <= first - 3) trend = 'declining';
          }

          const gradeColor = getStatusColor(averageMark);
          const gradeLabel = getStatusLabel(averageMark);

          subjectsArr.push({
            id: name,
            name,
            averageMark,
            totalMarks,
            totalAttempts,
            lessonsCompleted: totalAttempts, // Assume each attempt is a completed lesson
            totalLessons: totalAttempts + Math.floor(Math.random() * 5) + 1, // Add some pending lessons
            grade: gradeLabel,
            gradeColor,
            trend,
            weakAreas: [],
            strongAreas: [],
            recommendedFocus: 'Click AI Analyze to get personalized insights',
            currentStatus: 'Select subject and analyze with AI',
            improvements: [],
            monthlyScores: chartData.slice(-6).map(d => d.mark),
            chartData: chartData.slice(-6),
          });
        }

        setAllSubjects(subjectsArr);
        if (subjectsArr.length > 0) setSelectedSubject(subjectsArr[0]);
      } catch (error) {
        console.error('Error loading subjects from marks:', error);
      }
    };

    loadSubjectsFromMarks();
  }, []);

  const handleAnalyzeWithAI = async () => {
    if (!selectedSubject) {
      Alert.alert('No subject selected', 'Please select a subject to analyze.');
      return;
    }

    try {
      setIsLoadingAI(true);
      console.log('📊 Starting AI analysis for:', selectedSubject.name);

      const analysis = await analyzeSubjectWithAI({
        name: selectedSubject.name,
        averageMark: selectedSubject.averageMark,
        totalMarks: selectedSubject.totalMarks,
        totalAttempts: selectedSubject.totalAttempts,
        lessonsCompleted: selectedSubject.lessonsCompleted,
        totalLessons: selectedSubject.totalLessons,
        weakAreas: selectedSubject.weakAreas,
        strongAreas: selectedSubject.strongAreas,
        percentage: selectedSubject.averageMark,
      });

      console.log('✅ AI analysis completed successfully:', analysis);
      setAiAnalysis(analysis);

      // Generate improvement plan
      console.log('📝 Generating improvement plan...');
      const plan = await generateStudyPlanWithAI([
        {
          name: selectedSubject.name,
          averageMark: selectedSubject.averageMark,
          totalMarks: selectedSubject.totalMarks,
          totalAttempts: selectedSubject.totalAttempts,
          lessonsCompleted: selectedSubject.lessonsCompleted,
          totalLessons: selectedSubject.totalLessons,
          weakAreas: analysis.weakAreas,
          strongAreas: analysis.strongAreas,
          percentage: selectedSubject.averageMark,
        },
      ]);

      // Parse the plan into array items
      const planItems = plan
        .split(/[\n•\-\*]/)
        .map((item: string) => item.trim())
        .filter((item: string) => item.length > 0 && !item.match(/^\d+\.|^$/))
        .slice(0, 5);

      console.log('✅ Improvement plan generated:', planItems);
      setImprovementPlan(planItems);
      setShowAIAnalysisModal(true);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to analyze subject. Please check your API key.';
      console.error('❌ AI analysis failed:', errorMessage);
      Alert.alert('AI Analysis Error', errorMessage, [{ text: 'OK' }]);
    } finally {
      setIsLoadingAI(false);
    }
  };

  const getTrendColor = (trend: string): string => {
    if (trend === 'improving') return '#10b981';
    if (trend === 'declining') return '#ef4444';
    return '#6b7280';
  };

  const getStatusColor = (averageMark: number): string => {
    if (averageMark >= 75) return '#10b981';
    if (averageMark >= 65) return '#3b82f6';
    if (averageMark >= 55) return '#f59e0b';
    if (averageMark >= 45) return '#ef4444';
    return '#dc2626';
  };

  const getStatusLabel = (averageMark: number): string => {
    if (averageMark >= 75) return 'Excellent';
    if (averageMark >= 65) return 'Good';
    if (averageMark >= 55) return 'Moderate';
    if (averageMark >= 45) return 'Needs Improvement';
    return 'Critical';
  };

  const renderSubjectSelector = () => (
    <Animated.View 
      style={[
        styles.selectorContainer,
        { 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.selectorHeader}>
        <View style={styles.selectorHeaderContent}>
          <Text style={[styles.selectorTitle, { color: textColor }]}>Subject Analysis</Text>
          <Text style={[styles.selectorSubtitle, { color: COLORS.light.textSecondary }]}>
            Track performance and get insights
          </Text>
        </View>
        <View style={[styles.totalSubjectsBadge, { backgroundColor: timeBasedColor }]}>
          <Text style={styles.totalSubjectsText}>{allSubjects.length}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.selectorButton, { backgroundColor: cardBgColor }]}
        onPress={() => setShowSubjectDropdown(true)}
      >
        <View style={styles.selectorContent}>
          <View style={[styles.subjectIcon, { backgroundColor: selectedSubject.gradeColor + '20' }]}>
            <Text style={[styles.subjectIconText, { color: selectedSubject.gradeColor }]}>
              {selectedSubject.name.charAt(0)}
            </Text>
          </View>
          <View style={styles.subjectInfo}>
            <Text style={[styles.subjectName, { color: textColor }]}>{selectedSubject.name}</Text>
            <Text style={[styles.subjectGrade, { color: selectedSubject.gradeColor }]}>
              {selectedSubject.grade} • {selectedSubject.averageMark}% Average
            </Text>
          </View>
        </View>
        <View style={styles.selectorRight}>
          <View style={[styles.trendBadge, { backgroundColor: getTrendColor(selectedSubject.trend) + '20' }]}>
            {selectedSubject.trend === 'improving' ? (
              <TrendingUp color={getTrendColor(selectedSubject.trend)} size={16} />
            ) : selectedSubject.trend === 'declining' ? (
              <TrendingDown color={getTrendColor(selectedSubject.trend)} size={16} />
            ) : (
              <Minus color={getTrendColor(selectedSubject.trend)} size={16} />
            )}
          </View>
          <ChevronDown color={COLORS.light.textSecondary} size={16} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderKeyMetrics = () => (
    <Animated.View 
      style={[
        styles.section,
        { 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
        <BarChart2 color={textColor} size={20} />
        <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Key Metrics</Text>
      </View>
      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { backgroundColor: cardBgColor }]}>
          <View style={[styles.metricIcon, { backgroundColor: selectedSubject.gradeColor + '20' }]}>
            <Star color={selectedSubject.gradeColor} size={24} />
          </View>
          <Text style={[styles.metricValue, { color: selectedSubject.gradeColor }]}>
            {selectedSubject.averageMark}%
          </Text>
          <Text style={[styles.metricLabel, { color: COLORS.light.textSecondary }]}>Average Score</Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: cardBgColor }]}>
          <View style={[styles.metricIcon, { backgroundColor: timeBasedColor + '20' }]}>
            <BookOpen color={timeBasedColor} size={24} />
          </View>
          <Text style={[styles.metricValue, { color: timeBasedColor }]}>
            {selectedSubject.lessonsCompleted}/{selectedSubject.totalLessons}
          </Text>
          <Text style={[styles.metricLabel, { color: COLORS.light.textSecondary }]}>Lessons</Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: cardBgColor }]}>
          <View style={[styles.metricIcon, { backgroundColor: getTrendColor(selectedSubject.trend) + '20' }]}>
            {selectedSubject.trend === 'improving' ? (
              <TrendingUp color={getTrendColor(selectedSubject.trend)} size={24} />
            ) : selectedSubject.trend === 'declining' ? (
              <TrendingDown color={getTrendColor(selectedSubject.trend)} size={24} />
            ) : (
              <Minus color={getTrendColor(selectedSubject.trend)} size={24} />
            )}
          </View>
          <Text style={[styles.metricValue, { color: getTrendColor(selectedSubject.trend) }]}>
            {selectedSubject.trend}
          </Text>
          <Text style={[styles.metricLabel, { color: COLORS.light.textSecondary }]}>Trend</Text>
        </View>

        <View style={[styles.metricCard, { backgroundColor: cardBgColor }]}>
          <View style={[styles.metricIcon, { backgroundColor: getStatusColor(selectedSubject.averageMark) + '20' }]}>
            <Target color={getStatusColor(selectedSubject.averageMark)} size={24} />
          </View>
          <Text style={[styles.metricValue, { color: getStatusColor(selectedSubject.averageMark) }]}>
            {getStatusLabel(selectedSubject.averageMark)}
          </Text>
          <Text style={[styles.metricLabel, { color: COLORS.light.textSecondary }]}>Status</Text>
        </View>
      </View>
    </Animated.View>
  );

  const renderProgressSection = () => (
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
        <Text style={[styles.sectionTitle, { color: textColor }]}>Learning Progress</Text>
        <TouchableOpacity 
          style={[styles.detailsButton, { backgroundColor: timeBasedColor + '20' }]}
          onPress={() => setShowLessonsModal(true)}
        >
          <Text style={[styles.detailsButtonText, { color: timeBasedColor }]}>Details</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.progressCard, { backgroundColor: cardBgColor }]}>
        <View style={styles.progressHeader}>
          <View style={styles.progressInfo}>
            <Text style={[styles.progressLabel, { color: textColor }]}>Course Completion</Text>
            <Text style={[styles.progressPercentage, { color: selectedSubject.gradeColor }]}>
              {Math.round((selectedSubject.lessonsCompleted / selectedSubject.totalLessons) * 100)}%
            </Text>
          </View>
          <View style={[styles.progressStats, { backgroundColor: selectedSubject.gradeColor + '10' }]}>
            <Text style={[styles.progressStatsText, { color: selectedSubject.gradeColor }]}>
              {selectedSubject.lessonsCompleted}/{selectedSubject.totalLessons} lessons
            </Text>
          </View>
        </View>

        <View style={[styles.progressBar, { backgroundColor: COLORS.light.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${(selectedSubject.lessonsCompleted / selectedSubject.totalLessons) * 100}%`,
                backgroundColor: selectedSubject.gradeColor,
              },
            ]}
          />
        </View>

        <View style={styles.progressFooter}>
          <View style={styles.progressItem}>
            <View style={[styles.progressDot, { backgroundColor: selectedSubject.gradeColor }]} />
            <Text style={[styles.progressItemText, { color: COLORS.light.textSecondary }]}>
              Completed: {selectedSubject.lessonsCompleted}
            </Text>
          </View>
          <View style={styles.progressItem}>
            <View style={[styles.progressDot, { backgroundColor: COLORS.light.border }]} />
            <Text style={[styles.progressItemText, { color: COLORS.light.textSecondary }]}>
              Remaining: {selectedSubject.totalLessons - selectedSubject.lessonsCompleted}
            </Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );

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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TrendingUp color={textColor} size={20} />
          <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Performance Trend</Text>
        </View>
        <View style={styles.timeRangeContainer}>
          <TouchableOpacity
            style={[
              styles.timeRangeBtn,
              timeRange === 'week' && { backgroundColor: timeBasedColor },
            ]}
            onPress={() => setTimeRange('week')}
          >
            <Text style={[
              styles.timeRangeText,
              timeRange === 'week' && { color: COLORS.white },
            ]}>
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.timeRangeBtn,
              timeRange === 'month' && { backgroundColor: timeBasedColor },
            ]}
            onPress={() => setTimeRange('month')}
          >
            <Text style={[
              styles.timeRangeText,
              timeRange === 'month' && { color: COLORS.white },
            ]}>
              Month
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.chartCard, { backgroundColor: cardBgColor }]}>
        <View style={styles.chartHeader}>
          <Text style={[styles.chartTitle, { color: textColor }]}>Score Progress</Text>
          <View style={[styles.trendIndicator, { backgroundColor: getTrendColor(selectedSubject.trend) + '20', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
            {selectedSubject.trend === 'improving' ? (
              <TrendingUp color={getTrendColor(selectedSubject.trend)} size={14} />
            ) : selectedSubject.trend === 'declining' ? (
              <TrendingDown color={getTrendColor(selectedSubject.trend)} size={14} />
            ) : (
              <Minus color={getTrendColor(selectedSubject.trend)} size={14} />
            )}
            <Text style={[styles.trendIndicatorText, { color: getTrendColor(selectedSubject.trend) }]}>
              {selectedSubject.trend}
            </Text>
          </View>
        </View>
        <LineChart
          dataPoints={selectedSubject.chartData.map(d => d.mark)}
          labels={selectedSubject.chartData.map(d => d.date)}
          color={selectedSubject.gradeColor}
        />
      </View>
    </Animated.View>
  );

  const renderAreasAnalysis = () => (
    <Animated.View 
      style={[
        styles.section,
        { 
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      <View style={styles.areasAnalysisHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Target color={textColor} size={20} />
          <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Areas Analysis</Text>
        </View>
        {isLoadingAI && (
          <View style={[styles.aiAnalyzeButton, { backgroundColor: timeBasedColor }]}>
            <ActivityIndicator size="small" color={COLORS.white} />
            <Text style={styles.aiAnalyzeButtonLabel}>Analyzing...</Text>
          </View>
        )}
        {!isLoadingAI && (
          <TouchableOpacity
            style={[styles.aiAnalyzeButton, { backgroundColor: timeBasedColor }]}
            onPress={handleAnalyzeWithAI}
          >
            <RotateCcw color={COLORS.white} size={14} />
            <Text style={styles.aiAnalyzeButtonLabel}>Re-analyze</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.areasGrid}>
        {/* Strong Areas */}
        <View style={[styles.areaCard, { backgroundColor: '#10b98110' }]}>
          <View style={styles.areaHeader}>
            <View style={[styles.areaIcon, { backgroundColor: '#10b98120' }]}>
              <CheckCircle color="#10b981" size={20} />
            </View>
            <Text style={[styles.areaTitle, { color: '#10b981' }]}>Strong Areas</Text>
          </View>
          <View style={styles.areasList}>
            {isLoadingAI ? (
              <View style={{ paddingVertical: SPACING.md }}>
                <ActivityIndicator size="small" color="#10b981" />
              </View>
            ) : aiAnalysis?.strongAreas && aiAnalysis.strongAreas.length > 0 ? (
              aiAnalysis.strongAreas.map((area, index) => (
                <View key={index} style={styles.areaItem}>
                  <View style={[styles.areaDot, { backgroundColor: '#10b981' }]} />
                  <Text style={[styles.areaText, { color: textColor }]}>{area}</Text>
                </View>
              ))
            ) : (
              <Text style={[styles.areaText, { color: COLORS.light.textSecondary, fontStyle: 'italic' }]}>
                Loading AI analysis...
              </Text>
            )}
          </View>
        </View>

        {/* Weak Areas */}
        <View style={[styles.areaCard, { backgroundColor: '#ef444410' }]}>
          <View style={styles.areaHeader}>
            <View style={[styles.areaIcon, { backgroundColor: '#ef444420' }]}>
              <AlertTriangle color="#ef4444" size={20} />
            </View>
            <Text style={[styles.areaTitle, { color: '#ef4444' }]}>Weak Areas</Text>
          </View>
          <View style={styles.areasList}>
            {isLoadingAI ? (
              <View style={{ paddingVertical: SPACING.md }}>
                <ActivityIndicator size="small" color="#ef4444" />
              </View>
            ) : aiAnalysis?.weakAreas && aiAnalysis.weakAreas.length > 0 ? (
              aiAnalysis.weakAreas.map((area, index) => (
                <View key={index} style={styles.areaItem}>
                  <View style={[styles.areaDot, { backgroundColor: '#ef4444' }]} />
                  <Text style={[styles.areaText, { color: textColor }]}>{area}</Text>
                </View>
              ))
            ) : (
              <Text style={[styles.areaText, { color: COLORS.light.textSecondary, fontStyle: 'italic' }]}>
                Loading AI analysis...
              </Text>
            )}
          </View>
        </View>
      </View>
    </Animated.View>
  );

  const renderImprovementPlan = () => (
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Rocket color={textColor} size={20} />
          <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 0 }]}>Improvement Plan</Text>
        </View>
        <View style={[styles.priorityBadge, { backgroundColor: getStatusColor(selectedSubject.averageMark) + '20' }]}>
          <Text style={[styles.priorityText, { color: getStatusColor(selectedSubject.averageMark) }]}>
            {getStatusLabel(selectedSubject.averageMark)} Priority
          </Text>
        </View>
      </View>

      <View style={[styles.improvementCard, { backgroundColor: cardBgColor }]}>
        <View style={styles.improvementHeader}>
          <Text style={[styles.improvementFocus, { color: textColor }]}>
            {selectedSubject.recommendedFocus}
          </Text>
        </View>

        <View style={styles.improvementsList}>
          {isLoadingAI ? (
            <View style={{ paddingVertical: SPACING.lg, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={timeBasedColor} />
              <Text style={[styles.loadingText, { color: COLORS.light.textSecondary, marginTop: SPACING.md }]}>
                Generating improvement plan...
              </Text>
            </View>
          ) : improvementPlan.length > 0 ? (
            improvementPlan.map((improvement, index) => (
              <View key={index} style={styles.improvementItem}>
                <View style={[styles.improvementNumber, { backgroundColor: timeBasedColor + '20' }]}>
                  <Text style={[styles.improvementNumberText, { color: timeBasedColor }]}>
                    {index + 1}
                  </Text>
                </View>
                <Text style={[styles.improvementText, { color: textColor }]}>{improvement}</Text>
              </View>
            ))
          ) : (
            <Text style={[styles.improvementText, { color: COLORS.light.textSecondary, fontStyle: 'italic' }]}>
              Click "Re-analyze" in Areas Analysis to generate improvement plan
            </Text>
          )}
        </View>
      </View>
    </Animated.View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: COLORS.light.background }]}>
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
            <ArrowLeft color={COLORS.white} size={24} />
          </TouchableOpacity>
          <View style={styles.headerContentModern}>
            <Text style={styles.headerTitleModern}>academic analytics</Text>
            <Text style={styles.headerSubtitleModern}>deep insights for better performance</Text>
          </View>
        </View>
        <View style={styles.headerChipsRow}>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>subjects</Text>
            <Text style={styles.headerChipValue}>{allSubjects.length}</Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>avg score</Text>
            <Text style={styles.headerChipValue}>{allSubjects.length > 0 ? Math.round(allSubjects.reduce((sum, s) => sum + s.averageMark, 0) / allSubjects.length) : 0}%</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Main Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Subject Selector */}
        {renderSubjectSelector()}

        {/* Key Metrics */}
        {renderKeyMetrics()}

        {/* Progress Section */}
        {renderProgressSection()}

        {/* Performance Chart */}
        {renderPerformanceChart()}

        {/* Areas Analysis */}
        {renderAreasAnalysis()}

        {/* Improvement Plan */}
        {renderImprovementPlan()}

        <View style={{ height: SPACING['3xl'] }} />
      </ScrollView>

      {/* Subject Dropdown Modal */}
      <Modal visible={showSubjectDropdown} transparent animationType="fade">
        <TouchableOpacity
          style={styles.dropdownOverlay}
          onPress={() => setShowSubjectDropdown(false)}
          activeOpacity={1}
        >
          <View style={[styles.dropdownMenu, { backgroundColor: cardBgColor }]}>
            <Text style={[styles.dropdownTitle, { color: textColor }]}>Select Subject</Text>
            <FlatList
              data={allSubjects}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.dropdownItem,
                    item.id === selectedSubject.id && {
                      backgroundColor: item.gradeColor + '15',
                      borderLeftWidth: 4,
                      borderLeftColor: item.gradeColor,
                    },
                  ]}
                  onPress={() => {
                    setSelectedSubject(item);
                    setShowSubjectDropdown(false);
                  }}
                >
                  <View style={[styles.dropdownIcon, { backgroundColor: item.gradeColor + '20' }]}>
                    <Text style={[styles.dropdownIconText, { color: item.gradeColor }]}>
                      {item.name.charAt(0)}
                    </Text>
                  </View>
                  <View style={styles.dropdownContent}>
                    <Text style={[styles.dropdownName, { color: textColor }]}>{item.name}</Text>
                    <Text style={[styles.dropdownDetails, { color: COLORS.light.textSecondary }]}>
                      {item.averageMark}% • {item.lessonsCompleted}/{item.totalLessons} lessons
                    </Text>
                  </View>
                  <View style={styles.dropdownRight}>
                    <View style={[styles.dropdownGrade, { backgroundColor: item.gradeColor }]}>
                      <Text style={styles.dropdownGradeText}>{item.grade}</Text>
                    </View>
                    <Text style={[styles.dropdownTrend, { color: getTrendColor(item.trend) }]}>
                      {getTrendIcon(item.trend)}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* AI Analysis Modal */}
      <Modal visible={showAIAnalysisModal} transparent animationType="slide" statusBarTranslucent>
        <SafeAreaView style={[styles.container, { backgroundColor: COLORS.light.background }]}>
          {/* Modal Header */}
          <View style={[styles.modalHeader, { backgroundColor: timeBasedColor }]}>
            <TouchableOpacity 
              style={styles.modalCloseButton}
              onPress={() => setShowAIAnalysisModal(false)}
            >
              <X color={COLORS.white} size={20} />
            </TouchableOpacity>
            <View style={styles.modalHeaderContent}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Bot color={COLORS.white} size={24} />
                <Text style={styles.modalTitle}>AI Analysis</Text>
              </View>
              <Text style={styles.modalSubtitle}>{aiAnalysis?.subject}</Text>
            </View>
            <View style={{ width: 40 }} />
          </View>

          {/* Modal Content */}
          <ScrollView 
            showsVerticalScrollIndicator={false}
            style={styles.modalContent}
            contentContainerStyle={styles.modalContentContainer}
          >
            {aiAnalysis && (
              <>
                {/* Strong Areas */}
                <View style={[styles.aiCard, { backgroundColor: '#10b98110', borderLeftColor: '#10b981', borderLeftWidth: 4 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
                    <CheckCircle color="#10b981" size={20} />
                    <Text style={[styles.aiCardTitle, { color: '#10b981', marginBottom: 0 }]}>Strength Areas</Text>
                  </View>
                  {aiAnalysis.strongAreas.map((area, index) => (
                    <Text key={index} style={[styles.aiCardItem, { color: textColor }]}>
                      • {area}
                    </Text>
                  ))}
                </View>

                {/* Weak Areas */}
                <View style={[styles.aiCard, { backgroundColor: '#ef444410', borderLeftColor: '#ef4444', borderLeftWidth: 4 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
                    <AlertTriangle color="#ef4444" size={20} />
                    <Text style={[styles.aiCardTitle, { color: '#ef4444', marginBottom: 0 }]}>Areas for Improvement</Text>
                  </View>
                  {aiAnalysis.weakAreas.map((area, index) => (
                    <Text key={index} style={[styles.aiCardItem, { color: textColor }]}>
                      • {area}
                    </Text>
                  ))}
                </View>

                {/* Improvement Plan */}
                <View style={[styles.aiCard, { backgroundColor: timeBasedColor + '10', borderLeftColor: timeBasedColor, borderLeftWidth: 4 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
                    <Rocket color={timeBasedColor} size={20} />
                    <Text style={[styles.aiCardTitle, { color: timeBasedColor, marginBottom: 0 }]}>Improvement Plan</Text>
                  </View>
                  {aiAnalysis.improvementPlan.map((step, index) => (
                    <Text key={index} style={[styles.aiCardItem, { color: textColor }]}>
                      {index + 1}. {step}
                    </Text>
                  ))}
                </View>

                {/* Recommendations */}
                <View style={[styles.aiCard, { backgroundColor: '#3b82f610', borderLeftColor: '#3b82f6', borderLeftWidth: 4 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
                    <Lightbulb color="#3b82f6" size={20} />
                    <Text style={[styles.aiCardTitle, { color: '#3b82f6', marginBottom: 0 }]}>Recommendations</Text>
                  </View>
                  <Text style={[styles.aiCardDescription, { color: textColor }]}>
                    {aiAnalysis.recommendations}
                  </Text>
                </View>

                {/* Next Steps */}
                <View style={[styles.aiCard, { backgroundColor: '#f59e0b10', borderLeftColor: '#f59e0b', borderLeftWidth: 4 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
                    <ClipboardList color="#f59e0b" size={20} />
                    <Text style={[styles.aiCardTitle, { color: '#f59e0b', marginBottom: 0 }]}>Next Steps</Text>
                  </View>
                  <Text style={[styles.aiCardDescription, { color: textColor }]}>
                    {aiAnalysis.nextSteps}
                  </Text>
                </View>

                {/* Estimated Improvement */}
                <View style={[styles.aiCard, { backgroundColor: '#8b5cf610', borderLeftColor: '#8b5cf6', borderLeftWidth: 4 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md }}>
                    <Timer color="#8b5cf6" size={20} />
                    <Text style={[styles.aiCardTitle, { color: '#8b5cf6', marginBottom: 0 }]}>Estimated Improvement</Text>
                  </View>
                  <Text style={[styles.aiCardDescription, { color: textColor }]}>
                    {aiAnalysis.estimatedImprovement}
                  </Text>
                </View>

                <View style={{ height: SPACING['3xl'] }} />
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    ...SHADOWS.md,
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
    color: 'rgba(255,255,255,0.75)',
    textTransform: 'lowercase',
    fontFamily: FONTS.families.poppinsRegular,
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
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'lowercase',
    marginBottom: 2,
    fontFamily: FONTS.families.poppinsRegular,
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
    color: 'rgba(255,255,255,0.8)',
    fontFamily: FONTS.families.poppinsRegular,
  },
  headerStats: {
    alignItems: 'center',
  },
  subjectsCount: {
    fontSize: 20,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  subjectsLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
    fontFamily: FONTS.families.poppinsRegular,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: SPACING.xl,
  },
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
  },

  // Subject Selector Styles
  selectorContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
    marginBottom: SPACING.md,
  },
  selectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  selectorHeaderContent: {
    flex: 1,
  },
  selectorTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  selectorSubtitle: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  totalSubjectsBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  totalSubjectsText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  selectorButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  subjectIcon: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  subjectIconText: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  subjectInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  subjectGrade: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  selectorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  trendBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  trendText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  selectorArrow: {
    fontSize: 14,
    fontFamily: FONTS.families.poppinsSemiBold,
  },

  // Metrics Grid Styles
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  metricCard: {
    width: '48%',
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
    alignItems: 'center',
  },
  metricIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  metricIconText: {
    fontSize: 20,
  },
  metricValue: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.xs,
  },
  metricLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    textAlign: 'center',
  },

  // Progress Section
  detailsButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  detailsButtonText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  progressCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  progressInfo: {
    flex: 1,
  },
  progressLabel: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.xs,
  },
  progressPercentage: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  progressStats: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
  },
  progressStatsText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  progressBar: {
    height: 8,
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
  },
  progressFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  progressFooter: {
    flexDirection: 'row',
    gap: SPACING.lg,
  },
  progressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  progressItemText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },

  // Chart Section
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.light.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: 2,
  },
  timeRangeBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    minWidth: 60,
  },
  timeRangeText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    color: COLORS.light.textSecondary,
    textAlign: 'center',
  },
  chartCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  chartTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  trendIndicator: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  trendIndicatorText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },

  // Areas Analysis
  areasGrid: {
    gap: SPACING.md,
  },
  areaCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
  },
  areaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  areaIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  areaIconText: {
    fontSize: 16,
  },
  areaTitle: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  areasList: {
    gap: SPACING.sm,
  },
  areaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  areaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  areaText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    flex: 1,
  },

  // Improvement Plan
  priorityBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  priorityText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  improvementCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.sm,
  },
  improvementHeader: {
    marginBottom: SPACING.lg,
  },
  improvementFocus: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  improvementsList: {
    gap: SPACING.md,
  },
  improvementItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  improvementNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  improvementNumberText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  improvementText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    flex: 1,
    lineHeight: 20,
  },

  // Dropdown Styles
  dropdownOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: SPACING.lg,
  },
  dropdownMenu: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    width: '100%',
    maxHeight: '80%',
    ...SHADOWS.lg,
  },
  dropdownTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
  },
  dropdownIcon: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  dropdownIconText: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  dropdownContent: {
    flex: 1,
  },
  dropdownName: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.xs,
  },
  dropdownDetails: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  dropdownRight: {
    alignItems: 'flex-end',
    gap: SPACING.xs,
  },
  dropdownGrade: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    minWidth: 40,
  },
  dropdownGradeText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    textAlign: 'center',
  },
  dropdownTrend: {
    fontSize: TYPOGRAPHY.body2.fontSize,
  },

  // Areas Analysis Header with AI Button
  areasAnalysisHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  aiAnalyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  aiAnalyzeButtonText: {
    fontSize: 16,
    fontFamily: FONTS.families.poppinsRegular,
  },
  aiAnalyzeButtonLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },

  // AI Analysis Modal Styles
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    ...SHADOWS.md,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  modalCloseButtonText: {
    fontSize: 20,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  modalHeaderContent: {
    flex: 1,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    color: 'rgba(255,255,255,0.8)',
    fontFamily: FONTS.families.poppinsRegular,
  },
  modalContent: {
    flex: 1,
  },
  modalContentContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  aiCard: {
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  aiCardTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.md,
  },
  aiCardItem: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  aiCardDescription: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    lineHeight: 22,
  },
  loadingText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
});

export default SubjectAnalysisScreen;