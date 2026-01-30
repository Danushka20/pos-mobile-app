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
import { ArrowLeft, FileText, ChevronDown, RotateCcw, Check, BarChart2, Calendar, Clock, Folder, X, Edit2, Trash2 } from 'lucide-react-native';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
  FONTS,
  createThemedStyles,
} from '../theme';
import SelectBox from '../components/SelectBox';
import { YEARS } from '../constants/lessons';
import { getTimeBasedColor } from '../utils/timeBasedColor';
import { AlertComponent } from '../components';
import firestore from '@react-native-firebase/firestore';
import { getUserCollection } from '../services/firebaseService';

interface AddMarkScreenProps {
  onBack?: () => void;
  onSave?: (data: Mark) => void;
}

interface Mark {
  id: string;
  subject: string;
  year: string;
  paper1Mark: string;
  paper2Mark: string;
  paper3Mark: string;
  totalMarks: string;
  obtainedMarks: number;
  percentage: number;
  date: string;
  notes: string;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const AddMarkScreen: React.FC<AddMarkScreenProps> = ({ onBack, onSave }) => {
  const insets = useSafeAreaInsets();
  const themedStyles = createThemedStyles();
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');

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

  // State for marks data
  const [marks, setMarks] = useState<Mark[]>([
    {
      id: '1',
      subject: 'Mathematics',
      year: '2025',
      paper1Mark: '30',
      paper2Mark: '28',
      paper3Mark: '32',
      totalMarks: '100',
      obtainedMarks: 90,
      percentage: 90,
      date: new Date().toISOString().split('T')[0],
      notes: 'Good performance in all papers',
    },
    {
      id: '2',
      subject: 'Physics',
      year: '2024',
      paper1Mark: '25',
      paper2Mark: '24',
      paper3Mark: '22',
      totalMarks: '100',
      obtainedMarks: 71,
      percentage: 71,
      date: new Date().toISOString().split('T')[0],
      notes: 'Need to improve 3rd paper',
    },
  ]);

  // Subject state for loading from Firestore
  const [availableSubjects, setAvailableSubjects] = useState<string[]>([]);

  // Load marks and subjects from Firestore on mount
  React.useEffect(() => {
    loadMarksFromFirebase();
    loadSubjectsFromFirebase();
  }, []);

  // Form states
  const [formSubject, setFormSubject] = useState<string>('');
  const [formYear, setFormYear] = useState<string>('2025');
  const [formPaper1, setFormPaper1] = useState<string>('');
  const [formPaper2, setFormPaper2] = useState<string>('');
  const [formPaper3, setFormPaper3] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [showYearDropdown, setShowYearDropdown] = useState<boolean>(false);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 5;
  // Filters: quick and custom
  const [filterDay, setFilterDay] = useState<'Today' | 'Yesterday' | 'All'>('All');
  const [showCustomFilter, setShowCustomFilter] = useState<boolean>(false);
  const [customDay, setCustomDay] = useState<number | null>(null);
  const [customMonth, setCustomMonth] = useState<number | null>(null);
  const [customYear, setCustomYear] = useState<string | null>(null);
  const [customFilterActive, setCustomFilterActive] = useState<boolean>(false);

  const loadMarksFromFirebase = async () => {
    try {
      const snapshot = await getUserCollection('marks').get();
      const marksData: Mark[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as Mark));
      setMarks(marksData);
      console.log('✅ Loaded', marksData.length, 'marks from Firestore');
    } catch (error) {
      console.log('Error loading marks from Firestore:', error);
    }
  };

  const loadSubjectsFromFirebase = async () => {
    try {
      const subjects: Set<string> = new Set();
      const gradesSnapshot = await getUserCollection('grades').get();
      
      // Use Promise.all to wait for all subject queries
      const allSubjectsPromises = gradesSnapshot.docs.map(async (gradeDoc) => {
        const subjectsSnapshot = await gradeDoc.ref.collection('subjects').get();
        subjectsSnapshot.docs.forEach(subjectDoc => {
          const subjectName = subjectDoc.data().name;
          if (subjectName) {
            subjects.add(subjectName);
          }
        });
      });
      
      await Promise.all(allSubjectsPromises);
      const sortedSubjects = Array.from(subjects).sort();
      setAvailableSubjects(sortedSubjects);
      console.log('✅ Loaded', sortedSubjects.length, 'subjects from Firestore');
    } catch (error) {
      console.log('Error loading subjects from Firestore:', error);
    }
  };

  // Handle paper mark input with max 100 validation
  const handlePaperMarkChange = (value: string, setPaper: (val: string) => void) => {
    if (value === '') {
      setPaper('');
      return;
    }
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0 && numValue <= 100) {
      setPaper(value);
    }
  };

  // Calculate total marks automatically from papers
  const calculatedTotalMarks = (() => {
    const p1 = parseFloat(formPaper1) || 0;
    const p2 = parseFloat(formPaper2) || 0;
    const p3 = parseFloat(formPaper3) || 0;
    return p1 + p2 + p3;
  })();

  // Calculate percentage
  const calculatePercentage = (obtained: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((obtained / total) * 100);
  };

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  const handleSubmit = () => {
    if (!formPaper1.trim() && !formPaper2.trim() && !formPaper3.trim()) {
      showAlert('error', 'Input Required', 'Please enter marks for at least one paper');
      return;
    }

    if (calculatedTotalMarks === 0) {
      showAlert('error', 'No Marks', 'Please enter marks for at least one paper');
      return;
    }

    const p1 = parseFloat(formPaper1) || 0;
    const p2 = parseFloat(formPaper2) || 0;
    const p3 = parseFloat(formPaper3) || 0;
    const obtained = p1 + p2 + p3;
    const percentage = calculatePercentage(obtained, 100); // Changed to 100

    const newMark: Mark = {
      id: Date.now().toString(),
      subject: formSubject,
      year: formYear,
      paper1Mark: formPaper1 || '0',
      paper2Mark: formPaper2 || '0',
      paper3Mark: formPaper3 || '0',
      totalMarks: '100',
      obtainedMarks: obtained,
      percentage,
      date: new Date().toISOString().split('T')[0],
      notes: formNotes,
    };

    // Save to Firebase
    getUserCollection('marks')
      .doc(newMark.id)
      .set(newMark)
      .then(() => {
        setMarks([...marks, newMark]);
        showAlert('success', 'Marks Added!', 'Marks added successfully to Firestore!');
        setActiveTab('history');
        console.log('✅ Marks saved to Firestore with ID:', newMark.id);

        // Reset form
        setFormPaper1('');
        setFormPaper2('');
        setFormPaper3('');
        setFormNotes('');
      })
      .catch((error) => {
        showAlert('error', 'Error', 'Failed to save marks to Firestore');
        console.log('Error saving marks:', error);
      });
  };

  const handleNew = () => {
    setFormPaper1('');
    setFormPaper2('');
    setFormPaper3('');
    setFormNotes('');
    setFormSubject(availableSubjects[0] || '');
    setFormYear('2025');
  };

  const handleEdit = (mark: Mark) => {
    setFormSubject(mark.subject);
    setFormYear(mark.year);
    setFormPaper1(mark.paper1Mark);
    setFormPaper2(mark.paper2Mark);
    setFormPaper3(mark.paper3Mark);
    setFormNotes(mark.notes);
    setActiveTab('form');
    setMarks(marks.filter(m => m.id !== mark.id));
  };

  const handleDelete = (markId: string) => {
    Alert.alert(
      'Delete Mark',
      'Are you sure you want to delete this mark?',
      [
        { text: 'Cancel', onPress: () => {}, style: 'cancel' },
        {
          text: 'Delete',
          onPress: () => {
            // Delete from Firebase
            getUserCollection('marks')
              .doc(markId)
              .delete()
              .then(() => {
                setMarks(marks.filter(m => m.id !== markId));
                showAlert('success', 'Deleted!', 'Mark deleted from Firestore!');
                console.log('✅ Mark deleted from Firestore');
              })
              .catch((error) => {
                showAlert('error', 'Error', 'Failed to delete mark from Firestore');
                console.log('Error deleting mark:', error);
              });
          },
          style: 'destructive',
        },
      ]
    );
  };

  // Get grade based on percentage
  const getGrade = (percentage: number) => {
    if (percentage >= 85) return { grade: 'A+', label: 'Excellent', color: '#22c55e' };
    if (percentage >= 75) return { grade: 'A', label: 'Very Good', color: '#10b981' };
    if (percentage >= 65) return { grade: 'B', label: 'Good', color: '#3b82f6' };
    if (percentage >= 55) return { grade: 'C', label: 'Average', color: '#f59e0b' };
    if (percentage >= 35) return { grade: 'S', label: 'Pass', color: '#8b5cf6' };
    return { grade: 'W', label: 'Weak', color: '#ef4444' };
  };

  const percentage = calculatePercentage(calculatedTotalMarks, 100);
  const gradeInfo = getGrade(percentage);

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
          <FileText color={timeBasedColor} size={20} />
        </View>
        <View>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            Add New Marks
          </Text>
          <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
            Track your academic performance
          </Text>
        </View>
      </View>

      <View style={[styles.formCard, { backgroundColor: cardBgColor }]}>
        {/* Subject & Year Row */}
        <View style={styles.rowGroup}>
          <View style={[styles.formGroup, { flex: 1 }]}>
            <SelectBox
              label="Subject"
              value={formSubject}
              options={availableSubjects}
              onSelect={setFormSubject}
              textColor={textColor}
              cardBgColor={cardBgColor}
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
                <ChevronDown color={timeBasedColor} size={14} />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Paper Marks - Modern Grid */}
        <View style={styles.paperMarksContainer}>
          <View style={styles.paperMarkBox}>
            <Text style={[styles.formLabel, { color: textColor }]}>1st Paper</Text>
            <View style={[styles.paperMarkInputContainer, { backgroundColor: cardBgColor, borderColor: timeBasedColor + '30' }]}>
              <TextInput
                style={[
                  styles.paperMarkInput,
                  { color: textColor }
                ]}
                placeholder="0"
                placeholderTextColor={COLORS.light.textSecondary}
                keyboardType="numeric"
                maxLength={3}
                value={formPaper1}
                onChangeText={(value) => handlePaperMarkChange(value, setFormPaper1)}
              />
              <Text style={[styles.paperMarkSuffix, { color: COLORS.light.textSecondary }]}>/100</Text>
            </View>
          </View>

          <View style={styles.paperMarkBox}>
            <Text style={[styles.formLabel, { color: textColor }]}>2nd Paper</Text>
            <View style={[styles.paperMarkInputContainer, { backgroundColor: cardBgColor, borderColor: timeBasedColor + '30' }]}>
              <TextInput
                style={[
                  styles.paperMarkInput,
                  { color: textColor }
                ]}
                placeholder="0"
                placeholderTextColor={COLORS.light.textSecondary}
                keyboardType="numeric"
                maxLength={3}
                value={formPaper2}
                onChangeText={(value) => handlePaperMarkChange(value, setFormPaper2)}
              />
              <Text style={[styles.paperMarkSuffix, { color: COLORS.light.textSecondary }]}>/100</Text>
            </View>
          </View>

          <View style={styles.paperMarkBox}>
            <Text style={[styles.formLabel, { color: textColor }]}>3rd Paper</Text>
            <View style={[styles.paperMarkInputContainer, { backgroundColor: cardBgColor, borderColor: timeBasedColor + '30' }]}>
              <TextInput
                style={[
                  styles.paperMarkInput,
                  { color: textColor }
                ]}
                placeholder="0"
                placeholderTextColor={COLORS.light.textSecondary}
                keyboardType="numeric"
                maxLength={3}
                value={formPaper3}
                onChangeText={(value) => handlePaperMarkChange(value, setFormPaper3)}
              />
              <Text style={[styles.paperMarkSuffix, { color: COLORS.light.textSecondary }]}>/100</Text>
            </View>
          </View>
        </View>

        {/* Results Summary - Modern Cards */}
        {calculatedTotalMarks > 0 && (
          <View style={styles.resultsContainer}>
            {/* Total Marks */}
            <View style={[styles.resultCard, { backgroundColor: timeBasedColor + '15', borderLeftColor: timeBasedColor, borderLeftWidth: 4 }]}>
              <Text style={[styles.resultLabel, { color: textColor }]}>Total Marks</Text>
              <Text style={[styles.resultValue, { color: timeBasedColor }]}>
                {calculatedTotalMarks}
                <Text style={styles.resultUnit}>/100</Text>
              </Text>
            </View>

            {/* Percentage */}
            <View style={[styles.resultCard, { backgroundColor: timeBasedColor + '15', borderLeftColor: timeBasedColor, borderLeftWidth: 4 }]}>
              <Text style={[styles.resultLabel, { color: textColor }]}>Percentage</Text>
              <Text style={[styles.resultValue, { color: timeBasedColor }]}>
                {percentage}
                <Text style={styles.resultUnit}>%</Text>
              </Text>
            </View>

            {/* Grade */}
            <View style={[styles.resultCard, { backgroundColor: gradeInfo.color + '15', borderLeftColor: gradeInfo.color, borderLeftWidth: 4 }]}>
              <Text style={[styles.resultLabel, { color: textColor }]}>Grade</Text>
              <View style={styles.gradeDisplayContainer}>
                <View style={[styles.gradeBadge, { backgroundColor: gradeInfo.color }]}>
                  <Text style={styles.gradeText}>{gradeInfo.grade}</Text>
                </View>
                <Text style={[styles.gradeLabel, { color: gradeInfo.color }]}>
                  {gradeInfo.label}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Notes */}
        <View style={styles.formGroup}>
          <Text style={[styles.formLabel, { color: textColor }]}>Notes (Optional)</Text>
          <TextInput
            style={[
              styles.notesInput,
              {
                backgroundColor: cardBgColor,
                color: textColor,
                borderColor: COLORS.light.border,
              },
            ]}
            placeholder="e.g., Good performance, needs improvement in paper 3..."
            placeholderTextColor={COLORS.light.textSecondary}
            value={formNotes}
            onChangeText={setFormNotes}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Modern Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.secondaryButton, { backgroundColor: COLORS.light.border }]}
            onPress={handleNew}
            activeOpacity={0.8}
          >
            <RotateCcw color={COLORS.light.text} size={18} />
            <Text style={[styles.buttonLabel, { color: COLORS.light.text }]}>Clear</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: timeBasedColor }]}
            onPress={handleSubmit}
            activeOpacity={0.8}
          >
            <Check color={COLORS.white} size={18} />
            <Text style={styles.buttonLabel}>Add Marks</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );

  const renderHistorySection = () => {
    // helper to apply quick or custom filters
    const getFilteredMarks = (marksList: Mark[]) => {
      if (customFilterActive && customYear) {
        if (customDay && customMonth) {
          const mm = String(customMonth).padStart(2, '0');
          const dd = String(customDay).padStart(2, '0');
          const targetStr = `${customYear}-${mm}-${dd}`;
          return marksList.filter(m => m.date === targetStr);
        }
        if (customMonth && !customDay) {
          const mm = String(customMonth).padStart(2, '0');
          const prefix = `${customYear}-${mm}`;
          return marksList.filter(m => m.date.startsWith(prefix));
        }
        return marksList.filter(m => m.date.startsWith(`${customYear}-`) || m.year === customYear);
      }

      if (filterDay === 'All') return marksList;
      const today = new Date();
      const target = filterDay === 'Today' ? today : new Date(today.getTime() - 24 * 60 * 60 * 1000);
      const targetStr = target.toISOString().split('T')[0];
      return marksList.filter(m => m.date === targetStr);
    };

    const filtered = getFilteredMarks(marks);
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const reversedMarks = [...filtered].reverse();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const visibleMarks = reversedMarks.slice(startIndex, startIndex + itemsPerPage);

    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
            <BarChart2 color={timeBasedColor} size={20} />
          </View>
          <View>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Marks History</Text>
            <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>{filtered.length} records found</Text>
          </View>
        </View>

        {/* Filters (modern pill UI) */}
        <View style={styles.filterWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContainer}>
            {(['Today','Yesterday','All'] as const).map(opt => (
              <TouchableOpacity
                key={opt}
                style={[styles.filterButton, !customFilterActive && filterDay === opt && { borderColor: timeBasedColor, backgroundColor: timeBasedColor + '12' }]}
                onPress={() => { setFilterDay(opt); setCustomFilterActive(false); setCurrentPage(1); }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {opt === 'Today' ? (
                    <Calendar color={!customFilterActive && filterDay === opt ? timeBasedColor : textColor} size={14} />
                  ) : opt === 'Yesterday' ? (
                    <Clock color={!customFilterActive && filterDay === opt ? timeBasedColor : textColor} size={14} />
                  ) : (
                    <Folder color={!customFilterActive && filterDay === opt ? timeBasedColor : textColor} size={14} />
                  )}
                  <Text style={[styles.filterText, { color: !customFilterActive && filterDay === opt ? timeBasedColor : textColor }]}>
                    {opt}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}

            <TouchableOpacity style={[styles.filterButton, customFilterActive && { borderColor: timeBasedColor, backgroundColor: timeBasedColor + '12' }]} onPress={() => setShowCustomFilter(true)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Calendar color={customFilterActive ? timeBasedColor : textColor} size={14} />
                <Text style={[styles.filterText, { color: customFilterActive ? timeBasedColor : textColor }]}>Custom</Text>
              </View>
            </TouchableOpacity>

            {customFilterActive ? (
              <TouchableOpacity style={[styles.filterButton, { marginLeft: SPACING.sm } ]} onPress={() => { setCustomFilterActive(false); setCustomDay(null); setCustomMonth(null); setCustomYear(null); setCurrentPage(1); }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <X color={textColor} size={14} />
                  <Text style={[styles.filterText, { color: textColor }]}>Clear</Text>
                </View>
              </TouchableOpacity>
            ) : null}
          </ScrollView>

          <View style={styles.activeFilterContainer}>
            <Text style={[styles.activeFilterText, { color: textColor }]}>
              {customFilterActive
                ? (customDay && customMonth ? `${String(customDay).padStart(2,'0')}-${String(customMonth).padStart(2,'0')}-${customYear}` : customMonth && customYear ? `${customYear}-${String(customMonth).padStart(2,'0')}` : `Year: ${customYear}`)
                : `Filter: ${filterDay}`}
            </Text>
          </View>
        </View>

        {/* Pagination Info */}
        {filtered.length > 0 && (
          <Text style={[styles.paginationInfo, { color: COLORS.light.textSecondary }]}>Showing {Math.min((currentPage - 1) * itemsPerPage + 1, filtered.length)} - {Math.min(currentPage * itemsPerPage, filtered.length)} of {filtered.length} records</Text>
        )}

        {/* Marks Table */}
        <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScrollContainer}>
          <View style={[styles.tableContainer, { borderColor: COLORS.light.border }]}>
            {/* Table Header */}
            <View style={[styles.tableHeader, { backgroundColor: timeBasedColor }]}>
              <Text style={[styles.tableHeaderCell, { width: 100 }]}>Subject</Text>
              <Text style={[styles.tableHeaderCell, { width: 80 }]}>Year</Text>
              <Text style={[styles.tableHeaderCell, { width: 70 }]}>Paper 1</Text>
              <Text style={[styles.tableHeaderCell, { width: 70 }]}>Paper 2</Text>
              <Text style={[styles.tableHeaderCell, { width: 70 }]}>Paper 3</Text>
              <Text style={[styles.tableHeaderCell, { width: 90 }]}>Total</Text>
              <Text style={[styles.tableHeaderCell, { width: 80 }]}>Grade</Text>
              <Text style={[styles.tableHeaderCell, { width: 100 }]}>Actions</Text>
            </View>

            {/* Table Body */}
            {visibleMarks.map((mark, index) => {
              const markGrade = getGrade(mark.percentage);
              return (
                <View key={mark.id} style={[styles.tableRow, { backgroundColor: index % 2 === 0 ? cardBgColor : cardBgColor + '80', borderBottomColor: COLORS.light.border }]}> 
                  <Text style={[styles.tableCell, { width: 100, color: textColor }]}>{mark.subject}</Text>
                  <Text style={[styles.tableCell, { width: 80, color: textColor }]}>{mark.year}</Text>
                  <Text style={[styles.tableCell, { width: 70, color: textColor }]}>{mark.paper1Mark}</Text>
                  <Text style={[styles.tableCell, { width: 70, color: textColor }]}>{mark.paper2Mark}</Text>
                  <Text style={[styles.tableCell, { width: 70, color: textColor }]}>{mark.paper3Mark}</Text>
                  <Text style={[styles.tableCell, { width: 90, color: textColor, fontWeight: '600' }]}>{mark.obtainedMarks}/100</Text>
                  <View style={[styles.tableCell, { width: 80 }]}>
                    <View style={[styles.gradeBadgeSmall, { backgroundColor: markGrade.color }]}>
                      <Text style={styles.gradeTextSmall}>{markGrade.grade}</Text>
                    </View>
                  </View>
                  <View style={[styles.actionCell, { width: 100 }]}>
                    <TouchableOpacity style={[styles.editBtn, { backgroundColor: timeBasedColor }]} onPress={() => handleEdit(mark)}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Edit2 color={COLORS.white} size={12} />
                        <Text style={styles.editBtnText}>Edit</Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.deleteBtn, { backgroundColor: COLORS.danger }]} onPress={() => handleDelete(mark.id)}>
                      <Trash2 color={COLORS.white} size={14} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>

        {/* Pagination Controls */}
        {filtered.length > 0 && totalPages > 1 && (
          <View style={[styles.paginationContainer, { backgroundColor: cardBgColor }]}>
            <TouchableOpacity style={[styles.paginationButton, currentPage === 1 && styles.paginationButtonDisabled]} onPress={() => currentPage > 1 && setCurrentPage(currentPage - 1)} disabled={currentPage === 1}>
              <Text style={[styles.paginationButtonText, currentPage === 1 && styles.paginationButtonTextDisabled]}>← Previous</Text>
            </TouchableOpacity>

            <Text style={[styles.pageIndicator, { color: textColor }]}>Page {currentPage} of {totalPages}</Text>

            <TouchableOpacity style={[styles.paginationButton, currentPage === totalPages && styles.paginationButtonDisabled]} onPress={() => currentPage < totalPages && setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages}>
              <Text style={[styles.paginationButtonText, currentPage === totalPages && styles.paginationButtonTextDisabled]}>Next →</Text>
            </TouchableOpacity>
          </View>
        )}

        {filtered.length === 0 && (
          <Text style={[styles.emptyText, { color: COLORS.light.textSecondary }]}>No marks recorded yet. Add your first marks above!</Text>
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
                      <TouchableOpacity key={d} style={[styles.customPickerItem, customDay === d && { backgroundColor: timeBasedColor + '10' }]} onPress={() => setCustomDay(d)}>
                        <Text style={[styles.customPickerText, { color: customDay === d ? timeBasedColor : textColor }]}>{d}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.customPickerColumn}>
                  <Text style={[styles.customPickerLabel, { color: textColor }]}>Month</Text>
                  <ScrollView style={{ maxHeight: 140 }}>
                    {[{ n: 1, label: 'Jan' },{ n: 2, label: 'Feb' },{ n: 3, label: 'Mar' },{ n: 4, label: 'Apr' },{ n: 5, label: 'May' },{ n: 6, label: 'Jun' },{ n: 7, label: 'Jul' },{ n: 8, label: 'Aug' },{ n: 9, label: 'Sep' },{ n: 10, label: 'Oct' },{ n: 11, label: 'Nov' },{ n: 12, label: 'Dec' }].map(m => (
                      <TouchableOpacity key={m.n} style={[styles.customPickerItem, customMonth === m.n && { backgroundColor: timeBasedColor + '10' }]} onPress={() => setCustomMonth(m.n)}>
                        <Text style={[styles.customPickerText, { color: customMonth === m.n ? timeBasedColor : textColor }]}>{m.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.customPickerColumn}>
                  <Text style={[styles.customPickerLabel, { color: textColor }]}>Year</Text>
                  <ScrollView style={{ maxHeight: 140 }}>
                    {YEARS.map(y => (
                      <TouchableOpacity key={y} style={[styles.customPickerItem, customYear === y && { backgroundColor: timeBasedColor + '10' }]} onPress={() => setCustomYear(y)}>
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
                <TouchableOpacity style={[styles.button, { backgroundColor: timeBasedColor }]} onPress={() => { if (!customYear) return; setCustomFilterActive(true); setShowCustomFilter(false); setCurrentPage(1); }}>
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
            <ArrowLeft color={COLORS.white} size={24} />
          </TouchableOpacity>
          <View style={styles.headerContentModern}>
            <Text style={styles.headerTitleModern}>academic marks</Text>
            <Text style={styles.headerSubtitleModern}>track your performance</Text>
          </View>
        </View>
        <View style={styles.headerChipsRow}>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>records</Text>
            <Text style={styles.headerChipValue}>{marks.length}</Text>
          </View>
          <View style={styles.headerChip}>
            <Text style={styles.headerChipLabel}>avg grade</Text>
            <Text style={styles.headerChipValue}>{marks.length > 0 ? (marks.reduce((sum, m) => sum + (Number(m.percentage) || 0), 0) / marks.length).toFixed(0) : '0'}%</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: cardBgColor }]}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'form' && { backgroundColor: timeBasedColor + '15' }]}
          onPress={() => setActiveTab('form')}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FileText color={activeTab === 'form' ? timeBasedColor : COLORS.light.textSecondary} size={16} />
            <Text style={[styles.tabText, { color: activeTab === 'form' ? timeBasedColor : COLORS.light.textSecondary }]}>
              Add Marks
            </Text>
          </View>
          {activeTab === 'form' && <View style={[styles.activeTabIndicator, { backgroundColor: timeBasedColor }]} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'history' && { backgroundColor: timeBasedColor + '15' }]}
          onPress={() => setActiveTab('history')}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BarChart2 color={activeTab === 'history' ? timeBasedColor : COLORS.light.textSecondary} size={16} />
            <Text style={[styles.tabText, { color: activeTab === 'history' ? timeBasedColor : COLORS.light.textSecondary }]}>
              History
            </Text>
          </View>
          {activeTab === 'history' && <View style={[styles.activeTabIndicator, { backgroundColor: timeBasedColor }]} />}
        </TouchableOpacity>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {activeTab === 'form' ? renderFormSection() : renderHistorySection()}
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
                        fontWeight: formYear === year ? '600' : '400',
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  statBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    minWidth: 60,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  backButtonText: {
    fontSize: 18,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  headerContent: {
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
  headerTitle: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.85)',
  },
  headerStats: {
    alignItems: 'flex-end',
  },
  sessionCount: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  sessionLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 1,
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
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: 2,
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
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.sm,
  },
  rowGroup: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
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
  paperMarksContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  paperMarkBox: {
    flex: 1,
  },
  paperMarkInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.light.border,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
  },
  paperMarkInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    textAlign: 'center',
  },
  paperMarkSuffix: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginLeft: SPACING.sm,
  },
  resultsContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  resultCard: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  resultLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultValue: {
    fontSize: TYPOGRAPHY.h3.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    letterSpacing: -0.5,
  },
  resultUnit: {
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
    opacity: 0.8,
  },
  gradeDisplayContainer: {
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  gradeBadge: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    ...SHADOWS.sm,
  },
  gradeText: {
    fontSize: TYPOGRAPHY.h4.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
  },
  gradeLabel: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  notesInput: {
    borderWidth: 2,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.xl,
  },
  primaryButton: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOWS.md,
  },
  primaryButtonText: {
    fontSize: 16,
    fontFamily: FONTS.families.poppinsBold,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    ...SHADOWS.sm,
  },
  secondaryButtonText: {
    fontSize: 18,
  },
  buttonLabel: {
    fontSize: TYPOGRAPHY.button.fontSize,
    fontFamily: FONTS.families.poppinsBold,
    color: COLORS.white,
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
    fontFamily: FONTS.families.poppinsBold,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.light.border,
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
    fontFamily: FONTS.families.poppinsRegular,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  paginationInfo: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
    marginBottom: SPACING.sm,
    textAlign: 'right',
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
    fontFamily: FONTS.families.poppinsBold,
    fontSize: TYPOGRAPHY.caption1.fontSize,
    textAlign: 'center',
    paddingHorizontal: 4,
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
    fontFamily: FONTS.families.poppinsRegular,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  gradeBadgeSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'center',
  },
  gradeTextSmall: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: FONTS.families.poppinsBold,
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
    fontFamily: FONTS.families.poppinsSemiBold,
    color: COLORS.primary,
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
    fontFamily: FONTS.families.poppinsRegular,
    fontStyle: 'italic',
  },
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
    fontFamily: FONTS.families.poppinsBold,
    marginBottom: SPACING.lg,
    textAlign: 'center',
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
    fontFamily: FONTS.families.poppinsSemiBold,
    marginBottom: SPACING.sm,
    textAlign: 'center',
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
    fontFamily: FONTS.families.poppinsBold,
    fontSize: TYPOGRAPHY.body2.fontSize,
  },
});

export default AddMarkScreen;