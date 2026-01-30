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
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
  FONTS,
  createThemedStyles,
} from '../theme';
import {
  Plus,
  Clock,
  Timer,
  RotateCcw,
  Check,
  BarChart2,
  Calendar,
  Rewind,
  Folder,
  X,
  Edit2,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Filter,
  CalendarDays
} from 'lucide-react-native';
import SelectBox from '../components/SelectBox';
import TimePicker from '../components/TimePicker';
import StudySessionsTable, { StudySession } from '../components/StudySessionsTable';
import { TYPES, YEARS } from '../constants/lessons';
import { getTimeBasedColor } from '../utils/timeBasedColor';
import { AlertComponent } from '../components';
import { useStudyHours } from '../context/StudyHoursContext';
import firestore from '@react-native-firebase/firestore';
import { getUserCollection } from '../services/firebaseService';

interface EnterTimeScreenProps {
  onBack?: () => void;
  onSave?: (data: StudySession) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const EnterTimeScreen: React.FC<EnterTimeScreenProps> = ({ onBack, onSave }) => {
  const insets = useSafeAreaInsets();
  const themedStyles = createThemedStyles();
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'form' | 'sessions'>('form');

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
  
  const studyHoursContext = useStudyHours();

  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(50))[0];

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // State for table data
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 5;
  const [filterDay, setFilterDay] = useState<'Today' | 'Yesterday' | 'All'>('Today');
  const [showCustomFilter, setShowCustomFilter] = useState<boolean>(false);
  const [customDay, setCustomDay] = useState<number | null>(null);
  const [customMonth, setCustomMonth] = useState<number | null>(null); // 1-12
  const [customYear, setCustomYear] = useState<string | null>(null);
  const [customFilterActive, setCustomFilterActive] = useState<boolean>(false);
  const [grades, setGrades] = useState<any[]>([]);
  const [availableGrades, setAvailableGrades] = useState<any[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<string[]>([]);
  const [availableLessons, setAvailableLessons] = useState<string[]>([]);

  // Load data from Firebase on mount
  React.useEffect(() => {
    loadGradesFromFirebase();
    loadStudySessionsFromFirebase();
  }, []);

  const loadGradesFromFirebase = async () => {
    try {
      const snapshot = await getUserCollection('grades').get();
      const gradesData: any[] = [];
      
      for (const doc of snapshot.docs) {
        const gradeData = doc.data();
        const subjectsSnapshot = await doc.ref.collection('subjects').get();
        
        const subjectsData: any[] = [];
        for (const subDoc of subjectsSnapshot.docs) {
          const subjectData = subDoc.data();
          const lessonsSnapshot = await subDoc.ref.collection('lessons').get();
          
          subjectData.lessons = lessonsSnapshot.docs.map(lDoc => ({
            ...lDoc.data(),
            id: lDoc.id,
          }));
          
          subjectsData.push({
            ...subjectData,
            id: subDoc.id,
          });
        }
        
        gradesData.push({
          ...gradeData,
          id: doc.id,
          subjects: subjectsData,
        });
      }
      
      setGrades(gradesData);
      
      // Extract unique grade names
      const gradeOptions = gradesData.map((grade: any) => ({
        label: grade.gradeName || grade.name || grade.id,
        value: grade.id
      })).sort((a: any, b: any) => a.label.localeCompare(b.label));
      setAvailableGrades(gradeOptions);
      
      // Extract unique subject names
      const subjectNames = new Set<string>();
      gradesData.forEach(grade => {
        grade.subjects?.forEach((subject: any) => {
          subjectNames.add(subject.name);
        });
      });
      setAvailableSubjects(Array.from(subjectNames));
      
    } catch (error) {
      console.log('Error loading grades:', error);
    }
  };

  const loadStudySessionsFromFirebase = async () => {
    try {
      const snapshot = await getUserCollection('studySessions').get();
      const sessions: StudySession[] = snapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          id: doc.id,
          type: data.type || 'Unknown',
          grade: data.grade || '',
          subject: data.subject || '',
          lesson: data.lesson || '',
          year: data.year || '',
          startTime: data.startTime || '',
          endTime: data.endTime || '',
          date: data.date || '',
          durationMinutes: data.durationMinutes ?? undefined,
          durationHours: data.durationHours ?? undefined,
          dailyPlanId: data.dailyPlanId || '',
        } as StudySession;
      });
      setStudySessions(sessions);
    } catch (error) {
      console.log('Error loading study sessions:', error);
    }
  };

  

  // Form states
  const [formType, setFormType] = useState<string>('Class');
  const [formGrade, setFormGrade] = useState<string>('');
  const [formSubject, setFormSubject] = useState<string>('');
  const [formLesson, setFormLesson] = useState<string>('');
  const [formYear, setFormYear] = useState<string>('2025');
  const [formStartTime, setFormStartTime] = useState<string>('09:00 AM');
  const [formEndTime, setFormEndTime] = useState<string>('10:30 AM');
  const [showYearDropdown, setShowYearDropdown] = useState<boolean>(false);

  // When switching to Past Paper type, clear grade/lesson since they are not applicable
  React.useEffect(() => {
    if (formType === 'Past Paper') {
      setFormGrade('');
      setFormLesson('');
    }
  }, [formType]);

  // Get lessons for selected subject from Firebase
  React.useEffect(() => {
    if (formSubject && formGrade) {
      const lessons: string[] = [];
      grades.forEach(grade => {
        if (grade.id === formGrade || grade.gradeName === formGrade || grade.name === formGrade) {
          grade.subjects?.forEach((subject: any) => {
            if (subject.name === formSubject) {
              subject.lessons?.forEach((lesson: any) => {
                lessons.push(lesson.name);
              });
            }
          });
        }
      });
      setAvailableLessons(lessons);
      setFormLesson(''); // Reset lesson when subject changes
    } else {
      setAvailableLessons([]);
    }
  }, [formSubject, formGrade, grades]);

  // Get subjects for selected grade from Firebase
  React.useEffect(() => {
    if (formGrade) {
      const subjects: string[] = [];
      grades.forEach(grade => {
        // Check against ID (new behavior) or Name (legacy behavior/fallback)
        if (grade.id === formGrade || grade.gradeName === formGrade || grade.name === formGrade) {
          grade.subjects?.forEach((subject: any) => {
            subjects.push(subject.name);
          });
        }
      });
      setAvailableSubjects(subjects);
      setFormSubject(''); // Reset subject when grade changes
      setFormLesson(''); // Reset lesson when grade changes
    } else if (formType === 'Past Paper') {
      const subjectNames = new Set<string>();
      grades.forEach(grade => {
        grade.subjects?.forEach((subject: any) => {
          subjectNames.add(subject.name);
        });
      });
      setAvailableSubjects(Array.from(subjectNames));
    } else {
      setAvailableSubjects([]);
    }
  }, [formGrade, grades, formType]);

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const handleSubmit = () => {
    if (formType !== 'Past Paper') {
      if (!formLesson.trim()) {
        showAlert('error', 'Input Required', 'Please select a lesson');
        return;
      }

      if (!formGrade.trim()) {
        showAlert('error', 'Input Required', 'Please select a grade');
        return;
      }
    } else {
      // For Past Paper sessions, ensure a Year is selected
      if (!formYear || !formYear.trim()) {
        showAlert('error', 'Input Required', 'Please select a year for the past paper');
        return;
      }
      if (!formSubject || !formSubject.trim()) {
        showAlert('error', 'Input Required', 'Please select a subject for the past paper');
        return;
      }
    }

    // no daily plan selection — leave dailyPlanId empty
    let dailyPlanId = '';

    // compute duration in minutes from start/end strings
    const parseTimeToMinutes = (t: string) => {
      // formats supported: "HH:MM AM/PM", "H:MM AM/PM", "HH:MM", "H:MM"
      try {
        const match = t.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)?/);
        if (!match) return null;
        let hh = parseInt(match[1], 10);
        const mm = parseInt(match[2], 10);
        const ampm = match[3];
        if (ampm) {
          const up = ampm.toUpperCase();
          if (up === 'AM') {
            if (hh === 12) hh = 0;
          } else if (up === 'PM') {
            if (hh !== 12) hh += 12;
          }
        }
        return hh * 60 + mm;
      } catch (e) {
        return null;
      }
    };

    const startMinutes = parseTimeToMinutes(formStartTime) ?? 0;
    const endMinutes = parseTimeToMinutes(formEndTime) ?? 0;
    let durationMinutes = endMinutes - startMinutes;
    if (durationMinutes < 0) durationMinutes += 24 * 60; // wrap to next day if user entered that way
    const durationHours = Math.round((durationMinutes / 60) * 100) / 100;

    const newSession: StudySession = {
      id: Date.now().toString(),
      type: formType,
      grade: formGrade,
      subject: formSubject,
      lesson: formLesson,
      year: formYear,
      startTime: formStartTime,
      endTime: formEndTime,
      durationMinutes,
      durationHours,
      date: new Date().toISOString().split('T')[0],
      dailyPlanId: dailyPlanId,
    };

    // Save to Firebase
    getUserCollection('studySessions')
      .doc(newSession.id)
      .set(newSession)
      .then(async () => {
        setStudySessions([...studySessions, newSession]);
        showAlert('success', 'Session Added!', 'Study session saved to Firebase!');
        setActiveTab('sessions');
  setFormLesson('');
  setFormSubject('');
  setFormGrade('');

        try {
          // Refresh study hours from Firestore to get updated totals
          await studyHoursContext.refreshFromFirestore();
        } catch (err) {
          console.log('Error refreshing study hours context:', err);
        }
      })
      .catch((error) => {
        showAlert('error', 'Error', 'Failed to save session');
        console.log('Error saving session:', error);
      });
  };

  const handleNew = () => {
    setFormLesson('');
    setFormSubject('');
    setFormGrade('');
    setFormType('Class');
    setFormYear('2025');
    setFormStartTime('09:00 AM');
    setFormEndTime('10:30 AM');
  };

  const handleEdit = (session: StudySession) => {
    setFormType(session.type);
    setFormGrade(session.grade);
    setFormSubject(session.subject);
    setFormLesson(session.lesson);
    setFormYear(session.year);
    setFormStartTime(session.startTime);
    setFormEndTime(session.endTime);
    
    setActiveTab('form');
    
    // Delete from Firebase (user will re-save with updates)
    getUserCollection('studySessions')
      .doc(session.id)
      .delete()
      .catch((error) => console.log('Error deleting for edit:', error));
    
    setStudySessions(studySessions.filter(s => s.id !== session.id));
  };

  const handleDelete = (sessionId: string) => {
    Alert.alert(
      'Delete Session',
      'Are you sure you want to delete this study session?',
      [
        { text: 'Cancel', onPress: () => {}, style: 'cancel' },
        {
          text: 'Delete',
          onPress: () => {
            // Before deleting, try to fetch the session to adjust completed hours if duration available
            getUserCollection('studySessions')
              .doc(sessionId)
              .get()
              .then(docSnap => {
                const data = docSnap.data();
                let durationHours = 0;
                if (data && data.durationMinutes) {
                  durationHours = Math.round(((Number(data.durationMinutes) || 0) / 60) * 100) / 100;
                } else if (data && data.durationHours) {
                  durationHours = Number(data.durationHours) || 0;
                }

                // Delete doc
                return getUserCollection('studySessions').doc(sessionId).delete()
                  .then(async () => {
                    setStudySessions(studySessions.filter(s => s.id !== sessionId));
                    showAlert('success', 'Deleted!', 'Study session deleted from Firebase!');
                    // Refresh study hours from Firestore to get updated totals
                    if (durationHours > 0) {
                      try { await studyHoursContext.refreshFromFirestore(); } catch (e) { console.log('Error refreshing hours', e); }
                    }
                  });
              })
              .catch((error) => {
                showAlert('error', 'Error', 'Failed to delete session');
                console.log('Error deleting session:', error);
              });
          },
          style: 'destructive',
        },
      ]
    );
  };

  const renderFormSection = () => (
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
        <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
          <Plus size={20} color={timeBasedColor} />
        </View>
        <View>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Add New Study Session
          </Text>
          <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
            Track your learning progress
          </Text>
        </View>
      </View>

      <View style={[styles.formCard, { backgroundColor: cardBgColor }]}>
        {/* Type Selection */}
        <View style={styles.formGroup}>
          <Text style={[styles.formLabel, { color: textColor }]}>Session Type</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.typeScrollView}
            contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingVertical: SPACING.xs }}
          >
            <View style={styles.buttonGroup}>
              {TYPES.map((type: string) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    {
                      backgroundColor: formType === type ? timeBasedColor : cardBgColor,
                      borderColor: formType === type ? timeBasedColor : COLORS.light.border,
                    },
                  ]}
                  onPress={() => setFormType(type)}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      {
                        color: formType === type ? COLORS.white : textColor,
                      },
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Grade & Subject Row */}
        {formType !== 'Past Paper' ? (
          <View style={styles.rowGroup}>
            <View style={[styles.formGroup, { flex: 1 }]}>
              <SelectBox
                label="Grade"
                value={formGrade}
                options={availableGrades}
                onSelect={(value: string) => {
                  setFormGrade(value);
                  setFormSubject('');
                  setFormLesson('');
                }}
                textColor={textColor}
                cardBgColor={cardBgColor}
                placeholder="Select Grade"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1 }]}>
              <SelectBox
                label="Subject"
                value={formSubject}
                options={availableSubjects}
                onSelect={(value: string) => {
                  setFormSubject(value);
                  setFormLesson('');
                }}
                textColor={textColor}
                cardBgColor={cardBgColor}
                placeholder="Select Subject"
              />
            </View>
          </View>
        ) : (
          <View style={styles.rowGroup}>
            <View style={[styles.formGroup, { flex: 1 }]}>
              <SelectBox
                label="Subject"
                value={formSubject}
                options={availableSubjects}
                onSelect={(value: string) => {
                  setFormSubject(value);
                  setFormLesson('');
                }}
                textColor={textColor}
                cardBgColor={cardBgColor}
                placeholder="Select Subject"
              />
            </View>
            <View style={[styles.formGroup, { flex: 1 }]}>
              <Text style={[styles.formLabel, { color: textColor }]}>Year</Text>
              <TouchableOpacity
                style={[
                  styles.dropdownButton,
                  {
                    backgroundColor: cardBgColor,
                    borderColor: timeBasedColor + '40',
                  },
                ]}
                onPress={() => setShowYearDropdown(true)}
              >
                <Text style={[styles.dropdownButtonText, { color: textColor }]}>
                  {formYear}
                </Text>
                <View style={[styles.dropdownArrowContainer, { backgroundColor: timeBasedColor + '20' }]}>
                  <ChevronDown size={12} color={timeBasedColor} />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Lesson Selection - hidden for Past Paper sessions */}
        {formType !== 'Past Paper' && (
          <View style={styles.formGroup}>
            <SelectBox
              label="Lesson Name"
              value={formLesson}
              options={availableLessons}
              onSelect={setFormLesson}
              textColor={textColor}
              cardBgColor={cardBgColor}
              placeholder="Select a lesson"
            />
          </View>
        )}

        {/* Time Inputs Row */}
        <View style={styles.rowGroup}>
          <TimePicker
            label="Start Time"
            value={formStartTime}
            onChange={setFormStartTime}
            textColor={textColor}
            cardBgColor={cardBgColor}
            accentColor={timeBasedColor}
            icon={<Clock size={18} color={timeBasedColor} />}
          />

          <TimePicker
            label="End Time"
            value={formEndTime}
            onChange={setFormEndTime}
            textColor={textColor}
            cardBgColor={cardBgColor}
            accentColor={timeBasedColor}
            icon={<Timer size={18} color={timeBasedColor} />}
          />
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.secondaryButton, { backgroundColor: COLORS.light.border }]}
            onPress={handleNew}
            activeOpacity={0.8}
          >
            <RotateCcw size={18} color={COLORS.light.text} />
            <Text style={[styles.buttonLabel, { color: COLORS.light.text }]}>Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: timeBasedColor }]}
            onPress={handleSubmit}
            activeOpacity={0.8}
          >
            <Check size={18} color={COLORS.white} />
            <Text style={styles.buttonLabel}>Add Session</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  const renderSessionsSection = () => {
    // Filter helper
    const getFilteredSessions = (sessions: StudySession[], filter: 'Today' | 'Yesterday' | 'All') => {
      if (customFilterActive && customYear) {
        if (customDay && customMonth) {
          const mm = String(customMonth).padStart(2, '0');
          const dd = String(customDay).padStart(2, '0');
          const targetStr = `${customYear}-${mm}-${dd}`;
          return sessions.filter(s => s.date === targetStr);
        }
        if (customMonth && !customDay) {
          const mm = String(customMonth).padStart(2, '0');
          const prefix = `${customYear}-${mm}`;
          return sessions.filter(s => s.date.startsWith(prefix));
        }
        return sessions.filter(s => s.date.startsWith(`${customYear}-`) || s.year === customYear);
      }

      if (filter === 'All') return sessions;
      const today = new Date();
      const target = filter === 'Today' ? today : new Date(today.getTime() - 24 * 60 * 60 * 1000);
      const targetStr = target.toISOString().split('T')[0];
      return sessions.filter(s => s.date === targetStr);
    };

    const filtered = getFilteredSessions(studySessions, filterDay);
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const reversedSessions = [...filtered].reverse();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const visibleSessions = reversedSessions.slice(startIndex, startIndex + itemsPerPage);

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
            <BarChart2 size={20} color={timeBasedColor} />
          </View>
          <View>
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              Study Sessions
            </Text>
            <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
              {filtered.length} sessions found
            </Text>
          </View>
        </View>

        {/* Filters (modern pill UI) */}
        <View style={styles.filterWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContainer}>
            {(['Today', 'Yesterday', 'All'] as const).map(opt => (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.filterButton,
                  !customFilterActive && filterDay === opt && { borderColor: timeBasedColor, backgroundColor: timeBasedColor + '12' },
                ]}
                onPress={() => { setFilterDay(opt); setCustomFilterActive(false); setCurrentPage(1); }}
              >
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  {opt === 'Today' && <Calendar size={14} color={!customFilterActive && filterDay === opt ? timeBasedColor : textColor} />}
                  {opt === 'Yesterday' && <Rewind size={14} color={!customFilterActive && filterDay === opt ? timeBasedColor : textColor} />}
                  {opt === 'All' && <Folder size={14} color={!customFilterActive && filterDay === opt ? timeBasedColor : textColor} />}
                  <Text style={[styles.filterText, { color: !customFilterActive && filterDay === opt ? timeBasedColor : textColor }] }>
                    {opt}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[
                styles.filterButton,
                customFilterActive && { borderColor: timeBasedColor, backgroundColor: timeBasedColor + '12' },
              ]}
              onPress={() => setShowCustomFilter(true)}
            >
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                <CalendarDays size={14} color={customFilterActive ? timeBasedColor : textColor} />
                <Text style={[styles.filterText, { color: customFilterActive ? timeBasedColor : textColor }]}>Custom</Text>
              </View>
            </TouchableOpacity>

            {customFilterActive ? (
              <TouchableOpacity
                style={[styles.filterButton, { marginLeft: SPACING.sm } ]}
                onPress={() => {
                  setCustomFilterActive(false);
                  setCustomDay(null);
                  setCustomMonth(null);
                  setCustomYear(null);
                  setCurrentPage(1);
                }}
              >
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                  <X size={14} color={textColor} />
                  <Text style={[styles.filterText, { color: textColor }]}>Clear</Text>
                </View>
              </TouchableOpacity>
            ) : null}
          </ScrollView>

          <View style={styles.activeFilterContainer}>
            <Text style={[styles.activeFilterText, { color: textColor }] }>
              {customFilterActive
                ? (customDay && customMonth ? `${String(customDay).padStart(2,'0')}-${String(customMonth).padStart(2,'0')}-${customYear}` : customMonth && customYear ? `${customYear}-${String(customMonth).padStart(2,'0')}` : `Year: ${customYear}`)
                : `Filter: ${filterDay}`}
            </Text>
          </View>
        </View>
        
        {/* Pagination Info */}
        {filtered.length > 0 && (
          <Text style={[styles.paginationInfo, { color: COLORS.light.textSecondary }]}>
            Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filtered.length)} - {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} records
          </Text>
        )}

        {/* Table */}
        <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScrollContainer}>
          <View style={[styles.tableContainer, { borderColor: COLORS.light.border }]}>
             {/* Header */}
             <View style={[styles.tableHeader, { backgroundColor: timeBasedColor }]}>
                <Text style={[styles.tableHeaderCell, { width: 90 }]}>Date</Text>
                <Text style={[styles.tableHeaderCell, { width: 80 }]}>Type</Text>
                <Text style={[styles.tableHeaderCell, { width: 100 }]}>Subject</Text>
                <Text style={[styles.tableHeaderCell, { width: 120 }]}>Details</Text>
                <Text style={[styles.tableHeaderCell, { width: 110 }]}>Time</Text>
                <Text style={[styles.tableHeaderCell, { width: 70 }]}>Hrs</Text>
                <Text style={[styles.tableHeaderCell, { width: 100 }]}>Actions</Text>
             </View>
             {/* Body */}
             {visibleSessions.map((session, index) => (
                <View key={session.id} style={[styles.tableRow, { backgroundColor: index % 2 === 0 ? cardBgColor : cardBgColor + '80', borderBottomColor: COLORS.light.border }]}>
                    <Text style={[styles.tableCell, { width: 90, color: textColor }]}>{session.date}</Text>
                    <Text style={[styles.tableCell, { width: 80, color: textColor }]}>{session.type}</Text>
                    <Text style={[styles.tableCell, { width: 100, color: textColor }]}>{session.subject || '-'}</Text>
                    <Text style={[styles.tableCell, { width: 120, color: textColor }]} numberOfLines={1}>
                        {session.type === 'Past Paper' ? session.year : session.lesson}
                    </Text>
                    <Text style={[styles.tableCell, { width: 110, color: textColor, fontSize: 10 }]}>
                        {session.startTime} - {session.endTime}
                    </Text>
                    <Text style={[styles.tableCell, { width: 70, color: textColor, fontFamily: FONTS.families.poppinsSemiBold }]}>
                        {session.durationHours}h
                    </Text>
                    <View style={[styles.actionCell, { width: 100 }]}>
                        <TouchableOpacity style={[styles.editBtn, { backgroundColor: timeBasedColor, flexDirection: 'row', alignItems: 'center', gap: 4 }]} onPress={() => handleEdit(session)}>
                            <Edit2 size={10} color={COLORS.white} />
                            <Text style={styles.editBtnText}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.deleteBtn, { backgroundColor: COLORS.danger, alignItems: 'center', justifyContent: 'center' }]} onPress={() => handleDelete(session.id)}>
                            <Trash2 size={12} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>
                </View>
             ))}
          </View>
        </ScrollView>

        {/* Pagination Controls */}
        {filtered.length > 0 && totalPages > 1 && (
          <View style={[styles.paginationContainer, { backgroundColor: cardBgColor }]}>
            <TouchableOpacity 
              style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} 
              onPress={() => currentPage > 1 && setCurrentPage(currentPage - 1)} 
              disabled={currentPage === 1}
            >
              <ArrowLeft size={14} color={currentPage === 1 ? COLORS.light.textSecondary : COLORS.primary} />
              <Text style={[styles.paginationButtonText, currentPage === 1 && styles.paginationButtonTextDisabled]}>Previous</Text>
            </TouchableOpacity>

            <Text style={[styles.pageIndicator, { color: textColor }]}>Page {currentPage} of {totalPages}</Text>

            <TouchableOpacity 
              style={[styles.paginationButton, currentPage === totalPages && styles.paginationButtonDisabled, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} 
              onPress={() => currentPage < totalPages && setCurrentPage(currentPage + 1)} 
              disabled={currentPage === totalPages}
            >
              <Text style={[styles.paginationButtonText, currentPage === totalPages && styles.paginationButtonTextDisabled]}>Next</Text>
              <ArrowRight size={14} color={currentPage === totalPages ? COLORS.light.textSecondary : COLORS.primary} />
            </TouchableOpacity>
          </View>
        )}

        {filtered.length === 0 && (
          <Text style={[styles.emptyText, { color: COLORS.light.textSecondary }]}>No sessions recorded yet.</Text>
        )}

        {/* Custom filter modal */}
        <Modal visible={showCustomFilter} transparent animationType="slide" onRequestClose={() => setShowCustomFilter(false)}>
          <View style={styles.customFilterOverlay}>
            <View style={[styles.customFilterCard, { backgroundColor: cardBgColor }]}>
              <Text style={[styles.customFilterTitle, { color: textColor }]}>Custom Date Filter</Text>
              <View style={styles.customPickerRow}>
                <View style={styles.customPickerColumn}>
                  <Text style={[styles.customPickerLabel, { color: textColor }]}>Day</Text>
                  <ScrollView style={{ maxHeight: 140 }}>
                    {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                      <TouchableOpacity
                        key={d}
                        style={[styles.customPickerItem, customDay === d && { backgroundColor: timeBasedColor + '10' }]}
                        onPress={() => setCustomDay(d)}
                      >
                        <Text style={[styles.customPickerText, { color: customDay === d ? timeBasedColor : textColor }]}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.customPickerColumn}>
                  <Text style={[styles.customPickerLabel, { color: textColor }]}>Month</Text>
                  <ScrollView style={{ maxHeight: 140 }}>
                    {[
                      { n: 1, label: 'Jan' },{ n: 2, label: 'Feb' },{ n: 3, label: 'Mar' },{ n: 4, label: 'Apr' },{ n: 5, label: 'May' },{ n: 6, label: 'Jun' },
                      { n: 7, label: 'Jul' },{ n: 8, label: 'Aug' },{ n: 9, label: 'Sep' },{ n: 10, label: 'Oct' },{ n: 11, label: 'Nov' },{ n: 12, label: 'Dec' },
                    ].map(m => (
                      <TouchableOpacity
                        key={m.n}
                        style={[styles.customPickerItem, customMonth === m.n && { backgroundColor: timeBasedColor + '10' }]}
                        onPress={() => setCustomMonth(m.n)}
                      >
                        <Text style={[styles.customPickerText, { color: customMonth === m.n ? timeBasedColor : textColor }]}>{m.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.customPickerColumn}>
                  <Text style={[styles.customPickerLabel, { color: textColor }]}>Year</Text>
                  <ScrollView style={{ maxHeight: 140 }}>
                    {YEARS.map(y => (
                      <TouchableOpacity
                        key={y}
                        style={[styles.customPickerItem, customYear === y && { backgroundColor: timeBasedColor + '10' }]}
                        onPress={() => setCustomYear(y)}
                      >
                        <Text style={[styles.customPickerText, { color: customYear === y ? timeBasedColor : textColor }]}>{y}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              <View style={styles.customFilterActions}>
                <TouchableOpacity style={[styles.button, { backgroundColor: COLORS.light.border }]} onPress={() => setShowCustomFilter(false)}>
                  <Text style={[styles.buttonText, { color: textColor }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, { backgroundColor: timeBasedColor }]}
                  onPress={() => {
                    // apply custom filter: require at least year
                    if (!customYear) return;
                    setCustomFilterActive(true);
                    setShowCustomFilter(false);
                    setCurrentPage(1);
                  }}
                >
                  <Text style={[styles.buttonText, { color: COLORS.white }]}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  };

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
            <ArrowLeft size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerContentModern}>
            <Text style={styles.headerTitleModern}>study sessions</Text>
            <Text style={styles.headerSubtitleModern}>track your learning journey</Text>
          </View>
        </View>
        <View style={styles.headerChipsRow}>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>sessions</Text>
            <Text style={styles.headerChipValue}>{studySessions.length}</Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>total hours</Text>
            <Text style={styles.headerChipValue}>{studySessions.reduce((sum, s) => sum + (s.durationHours || 0), 0).toFixed(1)}h</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: cardBgColor }]}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'form' && { backgroundColor: timeBasedColor + '15' }]}
          onPress={() => setActiveTab('form')}
        >
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <Plus size={16} color={activeTab === 'form' ? timeBasedColor : COLORS.light.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'form' ? timeBasedColor : COLORS.light.textSecondary }]}>
              Add New
            </Text>
          </View>
          {activeTab === 'form' && <View style={[styles.activeTabIndicator, { backgroundColor: timeBasedColor }]} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'sessions' && { backgroundColor: timeBasedColor + '15' }]}
          onPress={() => setActiveTab('sessions')}
        >
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <BarChart2 size={16} color={activeTab === 'sessions' ? timeBasedColor : COLORS.light.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'sessions' ? timeBasedColor : COLORS.light.textSecondary }]}>
              Sessions
            </Text>
          </View>
          {activeTab === 'sessions' && <View style={[styles.activeTabIndicator, { backgroundColor: timeBasedColor }]} />}
        </TouchableOpacity>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {activeTab === 'form' ? renderFormSection() : renderSessionsSection()}
        <View style={{ height: SPACING['3xl'] }} />
      </ScrollView>

      {/* Year Dropdown Modal */}
      <Modal
        visible={showYearDropdown}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowYearDropdown(false)}
      >
        <TouchableOpacity
          style={styles.dropdownOverlay}
          activeOpacity={1}
          onPress={() => setShowYearDropdown(false)}
        >
          <View style={[styles.dropdownMenu, { backgroundColor: cardBgColor }]}>
            <Text style={[styles.dropdownTitle, { color: textColor }]}>Select Year</Text>
            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {YEARS.map((year: string) => (
                <TouchableOpacity
                  key={year}
                  style={[
                    styles.dropdownItem,
                    {
                      backgroundColor: formYear === year ? timeBasedColor + '20' : 'transparent',
                    },
                  ]}
                  onPress={() => {
                    setFormYear(year);
                    setShowYearDropdown(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownItemText,
                      {
                        color: formYear === year ? timeBasedColor : textColor,
                        fontFamily: formYear === year ? FONTS.families.poppinsSemiBold : FONTS.families.poppinsRegular,
                      },
                    ]}
                  >
                    {year}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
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
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
  headerContentModern: {
    flex: 1,
  },
  headerTitleModern: {
    fontSize: TYPOGRAPHY.h3.fontSize - 2,
    color: COLORS.white,
    letterSpacing: 0.5,
    textTransform: 'lowercase',
    marginBottom: 4,
    fontFamily: FONTS.families.poppinsBold,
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
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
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
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    color: COLORS.white,
    marginBottom: 2,
    fontFamily: FONTS.families.poppinsBold,
  },
  headerSubtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    color: 'rgba(255,255,255,0.8)',
    fontFamily: FONTS.families.poppinsRegular,
  },
  headerStats: {
    alignItems: 'center',
  },
  sessionCount: {
    fontSize: 20,
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
  sessionLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
    fontFamily: FONTS.families.poppinsRegular,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: SPACING.lg,
    marginTop: -SPACING.lg,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xs,
    ...SHADOWS.md,
  },
  tabButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.lg,
    position: 'relative',
  },
  tabText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 6,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginVertical: SPACING.lg,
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
    marginBottom: 2,
    fontFamily: FONTS.families.poppinsBold,
  },
  sectionSubtitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  formCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  formGroup: {
    marginBottom: SPACING.lg,
  },
  formLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    marginBottom: SPACING.sm,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  typeScrollView: {
    marginHorizontal: -SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  typeButton: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    minWidth: 90,
    alignItems: 'center',
    marginRight: SPACING.sm,
    ...SHADOWS.sm,
  },
  typeButtonText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    letterSpacing: 0.5,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  /* Day filter styles */
  filterWrapper: {
    marginBottom: SPACING.lg,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  filterButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.light.border,
  },
  filterText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  activeFilterContainer: {
    marginTop: SPACING.xs,
  },
  activeFilterText: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontStyle: 'italic',
    opacity: 0.7,
    fontFamily: FONTS.families.poppinsRegular,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    height: 52,
  },
  dropdownButtonText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '500',
    fontFamily: FONTS.families.poppinsRegular,
  },
  dropdownArrowContainer: {
    padding: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  dropdownArrow: {
    fontSize: 10,
    fontFamily: FONTS.families.poppinsBold,
  },
  rowGroup: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  timeInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
  },
  timeIcon: {
    marginRight: SPACING.sm,
    fontSize: 16,
  },
  textInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '500',
    fontFamily: FONTS.families.poppinsRegular,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.sm,
  },
  secondaryButtonText: {
    fontSize: 18,
  },
  primaryButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    gap: SPACING.sm,
    ...SHADOWS.lg,
  },
  primaryButtonText: {
    fontSize: 18,
  },
  buttonLabel: {
    fontSize: TYPOGRAPHY.button.fontSize,
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
  /* Custom filter modal styles */
  customFilterOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  customFilterCard: {
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: '80%',
  },
  customFilterTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    marginBottom: SPACING.lg,
    textAlign: 'center',
    fontFamily: FONTS.families.poppinsBold,
  },
  customPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  customPickerColumn: {
    flex: 1,
  },
  customPickerLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    marginBottom: SPACING.sm,
    textAlign: 'center',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  customPickerItem: {
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.sm,
  },
  customPickerText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  customFilterActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  button: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  dropdownMenu: {
    borderRadius: BORDER_RADIUS.xl,
    width: '100%',
    maxHeight: 400,
    ...SHADOWS.lg,
    overflow: 'hidden',
  },
  dropdownTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light.border,
    fontFamily: FONTS.families.poppinsBold,
  },
  dropdownItem: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light.border + '30',
  },
  dropdownItemText: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  paginationInfo: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    marginBottom: SPACING.sm,
    textAlign: 'right',
    fontFamily: FONTS.families.poppinsRegular,
  },
  tableScrollContainer: {
    marginBottom: SPACING.lg,
  },
  tableContainer: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    minWidth: 600,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  tableHeaderCell: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.caption1.fontSize,
    textAlign: 'center',
    paddingHorizontal: 4,
    fontFamily: FONTS.families.poppinsBold,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 1,
  },
  tableCell: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    textAlign: 'center',
    paddingHorizontal: 4,
    fontFamily: FONTS.families.poppinsRegular,
  },
  actionCell: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  editBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  editBtnText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  deleteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  deleteBtnText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: FONTS.families.poppinsRegular,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  paginationButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  paginationButtonDisabled: {
    opacity: 0.5,
  },
  paginationButtonText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    color: COLORS.primary,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  paginationButtonTextDisabled: {
    color: COLORS.light.textSecondary,
  },
  pageIndicator: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: SPACING.xl,
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontStyle: 'italic',
    fontFamily: FONTS.families.poppinsRegular,
  },
});

export default EnterTimeScreen;