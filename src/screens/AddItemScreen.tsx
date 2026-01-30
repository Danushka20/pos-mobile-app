import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  FlatList,
  Animated,
  Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Menu, Book, ArrowRight, X, BookOpen, Clock, Edit3 } from 'lucide-react-native';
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
import { AlertComponent, Sidebar } from '../components';
import firestore from '@react-native-firebase/firestore';
import { getUserCollection } from '../services/firebaseService';

interface Grade {
  id: string;
  gradeNumber: number;
  gradeName: string;
  subjects: Subject[];
  totalHours?: number;
  createdAt: string;
}

interface Subject {
  id: string;
  gradeId: string;
  name: string;
  code: string;
  description: string;
  classHours: number;
  selfStudyHours: number;
  paperHours: number;
  lessons: Lesson[];
  createdAt: string;
}

interface Lesson {
  id: string;
  subjectId: string;
  gradeId: string;
  name: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  completed: boolean;
  createdAt: string;
}

interface AddItemScreenProps {
  onBack?: () => void;
  onNavigate?: (screen: string) => void;
}

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const AddItemScreen: React.FC<AddItemScreenProps> = ({ onBack, onNavigate }) => {
  const insets = useSafeAreaInsets();
  const themedStyles = createThemedStyles();
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [isSidebarVisible, setSidebarVisible] = useState(false);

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

  // STATE
  const [grades, setGrades] = useState<Grade[]>([]);
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  // FORM INPUTS
  const [gradeNumber, setGradeNumber] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [classHours, setClassHours] = useState('');
  const [selfStudyHours, setSelfStudyHours] = useState('');
  const [paperHours, setPaperHours] = useState('');
  const [lessonName, setLessonName] = useState('');
  const [lessonDifficulty, setLessonDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Easy');

  // Load grades from Firebase on mount
  React.useEffect(() => {
    loadGradesFromFirebase();
  }, []);

  const loadGradesFromFirebase = async () => {
    try {
      const snapshot = await getUserCollection('grades').get();
      const gradesData: Grade[] = [];
      
      for (const doc of snapshot.docs) {
        const gradeData = doc.data() as Grade;
        const subjectsSnapshot = await getUserCollection('grades')
          .doc(doc.id)
          .collection('subjects')
          .get();
        
        const subjectsData: Subject[] = [];
        for (const subDoc of subjectsSnapshot.docs) {
          const subjectData = subDoc.data() as Subject;
          const lessonsSnapshot = await getUserCollection('grades')
            .doc(doc.id)
            .collection('subjects')
            .doc(subDoc.id)
            .collection('lessons')
            .get();
          
          subjectData.lessons = lessonsSnapshot.docs.map(lDoc => ({
            ...lDoc.data(),
            id: lDoc.id,
          } as Lesson));
          
          subjectsData.push({
            ...subjectData,
            id: subDoc.id,
          });
        }
        
        // Calculate total hours from subjects if not stored
        const totalHours = subjectsData.reduce((sum, subj) => 
          sum + (subj.classHours + subj.selfStudyHours + subj.paperHours), 0
        );

        gradesData.push({
          ...gradeData,
          id: doc.id,
          subjects: subjectsData,
          totalHours: gradeData.totalHours || totalHours,
        });
      }
      
      setGrades(gradesData);
    } catch (error) {
      console.log('Error loading grades:', error);
    }
  };

  const showAlert = (type: 'success' | 'error', title: string, message: string) => {
    setAlertType(type);
    setAlertTitle(title);
    setAlertMessage(message);
    setAlertVisible(true);
  };

  // DELETE ALL SUBJECTS AND LESSONS IN A GRADE
  const deleteAllSubjectsAndLessons = async (gradeId: string) => {
    try {
      const subjectsSnapshot = await getUserCollection('grades')
        .doc(gradeId)
        .collection('subjects')
        .get();

      for (const subjectDoc of subjectsSnapshot.docs) {
        // Delete all lessons in this subject
        const lessonsSnapshot = await getUserCollection('grades')
          .doc(gradeId)
          .collection('subjects')
          .doc(subjectDoc.id)
          .collection('lessons')
          .get();

        for (const lessonDoc of lessonsSnapshot.docs) {
          await getUserCollection('grades')
            .doc(gradeId)
            .collection('subjects')
            .doc(subjectDoc.id)
            .collection('lessons')
            .doc(lessonDoc.id)
            .delete();
        }

        // Delete the subject
        await getUserCollection('grades')
          .doc(gradeId)
          .collection('subjects')
          .doc(subjectDoc.id)
          .delete();
      }
    } catch (error) {
      console.log('Error deleting subjects and lessons:', error);
      throw error;
    }
  };

  // DELETE ALL LESSONS IN A SUBJECT
  const deleteAllLessonsInSubject = async (gradeId: string, subjectId: string) => {
    try {
      const lessonsSnapshot = await getUserCollection('grades')
        .doc(gradeId)
        .collection('subjects')
        .doc(subjectId)
        .collection('lessons')
        .get();

      for (const lessonDoc of lessonsSnapshot.docs) {
        await getUserCollection('grades')
          .doc(gradeId)
          .collection('subjects')
          .doc(subjectId)
          .collection('lessons')
          .doc(lessonDoc.id)
          .delete();
      }
    } catch (error) {
      console.log('Error deleting lessons:', error);
      throw error;
    }
  };

  // ADD GRADE
  const handleAddGrade = async () => {
    if (!gradeNumber.trim()) {
      showAlert('error', 'Required', 'Please enter grade number');
      return;
    }

    const num = parseInt(gradeNumber);
    if (isNaN(num) || num < 1 || num > 13) {
      showAlert('error', 'Invalid', 'Grade must be 1-13');
      return;
    }

    if (grades.some(g => g.gradeNumber === num)) {
      showAlert('error', 'Exists', `Grade ${num} already exists`);
      return;
    }

    const newGrade: Grade = {
      id: `grade-${Date.now()}`,
      gradeNumber: num,
      gradeName: `Grade ${num}`,
      subjects: [],
      createdAt: new Date().toISOString(),
    };

    try {
      // Save to Firebase
      const docRef = await getUserCollection('grades').add({
        gradeNumber: num,
        gradeName: `Grade ${num}`,
        createdAt: new Date().toISOString(),
      });
      
      newGrade.id = docRef.id;
      setGrades([...grades, newGrade]);
      setSelectedGrade(newGrade);
      setGradeNumber('');
      showAlert('success', 'Success!', `Grade ${num} created!`);
    } catch (error) {
      showAlert('error', 'Error', 'Failed to save grade');
      console.log('Error adding grade:', error);
    }
  };

  // ADD SUBJECT
  const handleAddSubject = async () => {
    if (!selectedGrade) return;
    if (!subjectName.trim() || !subjectCode.trim()) {
      showAlert('error', 'Required', 'Fill all subject fields');
      return;
    }

    // Validate and parse hours
    const classHoursNum = parseFloat(classHours) || 0;
    const selfStudyHoursNum = parseFloat(selfStudyHours) || 0;
    const paperHoursNum = parseFloat(paperHours) || 0;

    if (classHoursNum < 0 || selfStudyHoursNum < 0 || paperHoursNum < 0) {
      showAlert('error', 'Invalid', 'Hours cannot be negative');
      return;
    }

    const totalHours = classHoursNum + selfStudyHoursNum + paperHoursNum;
    if (totalHours === 0) {
      showAlert('error', 'Required', 'Please add at least some hours');
      return;
    }

    try {
      // Save to Firebase
      const docRef = await getUserCollection('grades')
        .doc(selectedGrade.id)
        .collection('subjects')
        .add({
          gradeId: selectedGrade.id,
          name: subjectName,
          code: subjectCode,
          description: '',
          classHours: classHoursNum,
          selfStudyHours: selfStudyHoursNum,
          paperHours: paperHoursNum,
          createdAt: new Date().toISOString(),
        });

      const newSubject: Subject = {
        id: docRef.id,
        gradeId: selectedGrade.id,
        name: subjectName,
        code: subjectCode,
        description: '',
        classHours: classHoursNum,
        selfStudyHours: selfStudyHoursNum,
        paperHours: paperHoursNum,
        lessons: [],
        createdAt: new Date().toISOString(),
      };

      const updatedGrade = {
        ...selectedGrade,
        subjects: [...selectedGrade.subjects, newSubject],
      };

      // Calculate total hours for the grade
      const gradeTotalHours = updatedGrade.subjects.reduce((sum, subj) => 
        sum + (subj.classHours + subj.selfStudyHours + subj.paperHours), 0
      );
      updatedGrade.totalHours = gradeTotalHours;

      // Update grade document with total hours
      await getUserCollection('grades')
        .doc(selectedGrade.id)
        .update({ totalHours: gradeTotalHours });

      setGrades(grades.map(g => (g.id === selectedGrade.id ? updatedGrade : g)));
      setSelectedGrade(updatedGrade);
      setSelectedSubject(newSubject);
      setSubjectName('');
      setSubjectCode('');
      setClassHours('');
      setSelfStudyHours('');
      setPaperHours('');
      showAlert('success', 'Added!', `${subjectName} added (Total: ${totalHours}h)`);
    } catch (error) {
      showAlert('error', 'Error', 'Failed to save subject');
      console.log('Error adding subject:', error);
    }
  };

  // ADD LESSON
  const handleAddLesson = async () => {
    if (!selectedSubject) return;
    if (!lessonName.trim()) {
      showAlert('error', 'Required', 'Fill lesson name');
      return;
    }

    try {
      // Save to Firebase
      const docRef = await getUserCollection('grades')
        .doc(selectedGrade!.id)
        .collection('subjects')
        .doc(selectedSubject.id)
        .collection('lessons')
        .add({
          subjectId: selectedSubject.id,
          gradeId: selectedSubject.gradeId,
          name: lessonName,
          description: '',
          difficulty: lessonDifficulty,
          completed: false,
          createdAt: new Date().toISOString(),
        });

      const newLesson: Lesson = {
        id: docRef.id,
        subjectId: selectedSubject.id,
        gradeId: selectedSubject.gradeId,
        name: lessonName,
        description: '',
        difficulty: lessonDifficulty,
        completed: false,
        createdAt: new Date().toISOString(),
      };

      const updatedSubject = {
        ...selectedSubject,
        lessons: [...selectedSubject.lessons, newLesson],
      };

      const updatedGrade = {
        ...selectedGrade!,
        subjects: selectedGrade!.subjects.map(s =>
          s.id === selectedSubject.id ? updatedSubject : s
        ),
      };

      setGrades(grades.map(g => (g.id === selectedGrade?.id ? updatedGrade : g)));
      setSelectedGrade(updatedGrade);
      setSelectedSubject(updatedSubject);
      setLessonName('');
      setLessonDifficulty('Easy');
      showAlert('success', 'Added!', `${lessonName} added`);
    } catch (error) {
      showAlert('error', 'Error', 'Failed to save lesson');
      console.log('Error adding lesson:', error);
    }
  };

  // DELETE GRADE - WITH CASCADE DELETE (ALL SUBJECTS & LESSONS)
  const handleDeleteGrade = async (gradeId: string) => {
    try {
      // First delete all subjects and lessons
      await deleteAllSubjectsAndLessons(gradeId);

      // Then delete the grade itself
      await getUserCollection('grades').doc(gradeId).delete();
      
      setGrades(grades.filter(g => g.id !== gradeId));
      if (selectedGrade?.id === gradeId) {
        setSelectedGrade(null);
        setSelectedSubject(null);
      }
      showAlert('success', 'Deleted!', 'Grade and all subjects/lessons removed');
    } catch (error) {
      showAlert('error', 'Error', 'Failed to delete grade');
      console.log('Error deleting grade:', error);
    }
  };

  // DELETE SUBJECT - WITH CASCADE DELETE (ALL LESSONS)
  const handleDeleteSubject = async (subjectId: string) => {
    if (!selectedGrade) return;

    try {
      // First delete all lessons in this subject
      await deleteAllLessonsInSubject(selectedGrade.id, subjectId);

      // Then delete the subject itself
      await getUserCollection('grades')
        .doc(selectedGrade.id)
        .collection('subjects')
        .doc(subjectId)
        .delete();

      const updatedGrade = {
        ...selectedGrade,
        subjects: selectedGrade.subjects.filter(s => s.id !== subjectId),
      };

      // Recalculate total hours for the grade
      const gradeTotalHours = updatedGrade.subjects.reduce((sum, subj) => 
        sum + (subj.classHours + subj.selfStudyHours + subj.paperHours), 0
      );
      updatedGrade.totalHours = gradeTotalHours;

      // Update grade document with new total hours
      await getUserCollection('grades')
        .doc(selectedGrade.id)
        .update({ totalHours: gradeTotalHours });

      setGrades(grades.map(g => (g.id === selectedGrade.id ? updatedGrade : g)));
      setSelectedGrade(updatedGrade);
      if (selectedSubject?.id === subjectId) {
        setSelectedSubject(null);
      }
      showAlert('success', 'Deleted!', 'Subject and all lessons removed');
    } catch (error) {
      showAlert('error', 'Error', 'Failed to delete subject');
      console.log('Error deleting subject:', error);
    }
  };

  // DELETE LESSON (ONLY THE LESSON, NO CASCADE)
  const handleDeleteLesson = async (lessonId: string) => {
    if (!selectedSubject || !selectedGrade) return;

    try {
      // Delete from Firebase
      await getUserCollection('grades')
        .doc(selectedGrade.id)
        .collection('subjects')
        .doc(selectedSubject.id)
        .collection('lessons')
        .doc(lessonId)
        .delete();

      const updatedSubject = {
        ...selectedSubject,
        lessons: selectedSubject.lessons.filter(l => l.id !== lessonId),
      };

      const updatedGrade = {
        ...selectedGrade,
        subjects: selectedGrade.subjects.map(s =>
          s.id === selectedSubject.id ? updatedSubject : s
        ),
      };

      setGrades(grades.map(g => (g.id === selectedGrade.id ? updatedGrade : g)));
      setSelectedGrade(updatedGrade);
      setSelectedSubject(updatedSubject);
      showAlert('success', 'Deleted!', 'Lesson removed');
    } catch (error) {
      showAlert('error', 'Error', 'Failed to delete lesson');
      console.log('Error deleting lesson:', error);
    }
  };

  const handleNavigation = (screen: string) => {
    if (onNavigate) {
      onNavigate(screen);
    } else if (screen === 'Home' && onBack) {
      onBack();
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <Sidebar
        visible={isSidebarVisible}
        onClose={() => setSidebarVisible(false)}
        onNavigate={handleNavigation}
        activeScreen="AddItems"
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
            onPress={() => setSidebarVisible(true)}
            style={styles.backButtonModern}
            accessibilityRole="button"
            accessibilityLabel="Menu"
            activeOpacity={0.7}
          >
            <Menu color={COLORS.white} size={24} />
          </TouchableOpacity>
          <View style={styles.headerContentModern}>
            <Text style={styles.headerTitleModern}>manage curriculum</Text>
            <Text style={styles.headerSubtitleModern}>grades • subjects • lessons</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Animated.View 
          style={{ 
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}
        >
          {/* STEP 1: ADD GRADE */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
                <Book color={timeBasedColor} size={20} />
              </View>
              <View>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  Add Grade
                </Text>
                <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                  Create grade levels (1-13)
                </Text>
              </View>
            </View>

            <View style={[styles.formCard, { backgroundColor: cardBgColor }]}>
              <View style={styles.formGroup}>
                <Text style={[styles.formLabel, { color: textColor }]}>Grade Number</Text>
                <TextInput
                  style={[styles.inputModern, { color: textColor, backgroundColor: COLORS.white, borderColor: COLORS.light.border }]}
                  placeholder="Enter grade (1-13)"
                  placeholderTextColor={COLORS.light.textSecondary}
                  keyboardType="numeric"
                  value={gradeNumber}
                  onChangeText={setGradeNumber}
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, { backgroundColor: timeBasedColor }]}
                onPress={handleAddGrade}
                activeOpacity={0.85}
              >
                <Text style={styles.submitButtonText}>Create Grade</Text>
                <ArrowRight color={COLORS.white} size={20} />
              </TouchableOpacity>

              {/* Show grades list */}
              {grades.length > 0 && (
                <View style={styles.list}>
                  <Text style={[styles.listTitle, { color: COLORS.light.textSecondary }]}>Existing Grades</Text>
                  {grades.map(grade => (
                    <TouchableOpacity
                      key={grade.id}
                      style={[
                        styles.gradeCard,
                        selectedGrade?.id === grade.id ? { borderColor: timeBasedColor, backgroundColor: timeBasedColor + '10' } : { backgroundColor: cardBgColor, borderColor: COLORS.light.border },
                      ]}
                      onPress={() => { setSelectedGrade(grade); setSelectedSubject(null); }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.listItemText, { color: textColor }]}>{grade.gradeName}</Text>
                        <Text style={[styles.listItemSubtext, { color: COLORS.light.textSecondary }]}>
                          {grade.subjects.length} subjects • Total: {grade.totalHours || 0}h
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteGrade(grade.id)} style={styles.deleteBtnModern}>
                        <X color="#ef4444" size={14} />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>

          {/* STEP 2: ADD SUBJECT */}
          {selectedGrade && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
                  <BookOpen color={timeBasedColor} size={20} />
                </View>
                <View>
                  <Text style={[styles.sectionTitle, { color: textColor }]}>
                    Add Subject
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                    To {selectedGrade.gradeName}
                  </Text>
                </View>
              </View>

              <View style={[styles.formCard, { backgroundColor: cardBgColor }]}>
                <View style={styles.formGroup}>
                  <Text style={[styles.formLabel, { color: textColor }]}>Subject Name</Text>
                  <TextInput
                    style={[styles.inputModern, { color: textColor, borderColor: COLORS.light.border }]}
                    placeholder="e.g., Mathematics"
                    placeholderTextColor={COLORS.light.textSecondary}
                    value={subjectName}
                    onChangeText={setSubjectName}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={[styles.formLabel, { color: textColor }]}>Subject Code</Text>
                  <TextInput
                    style={[styles.inputModern, { color: textColor, borderColor: COLORS.light.border }]}
                    placeholder="e.g., MATH101"
                    placeholderTextColor={COLORS.light.textSecondary}
                    value={subjectCode}
                    onChangeText={setSubjectCode}
                  />
                </View>

                {/* Hours Section */}
                <View style={styles.hoursSection}>
                  <Text style={[styles.hoursLabel, { color: textColor }]}>Study Hours Allocation</Text>

                  <View style={styles.hoursContainer}>
                    <View style={styles.hourInput}>
                      <Text style={[styles.hoursFieldLabel, { color: COLORS.light.textSecondary }]}>Class</Text>
                      <TextInput
                        style={[styles.hourInputField, { color: textColor, borderColor: COLORS.light.border }]}
                        placeholder="0"
                        placeholderTextColor={COLORS.light.textSecondary}
                        keyboardType="decimal-pad"
                        value={classHours}
                        onChangeText={setClassHours}
                      />
                    </View>

                    <View style={styles.hourInput}>
                      <Text style={[styles.hoursFieldLabel, { color: COLORS.light.textSecondary }]}>Self-Study</Text>
                      <TextInput
                        style={[styles.hourInputField, { color: textColor, borderColor: COLORS.light.border }]}
                        placeholder="0"
                        placeholderTextColor={COLORS.light.textSecondary}
                        keyboardType="decimal-pad"
                        value={selfStudyHours}
                        onChangeText={setSelfStudyHours}
                      />
                    </View>

                    <View style={styles.hourInput}>
                      <Text style={[styles.hoursFieldLabel, { color: COLORS.light.textSecondary }]}>Papers</Text>
                      <TextInput
                        style={[styles.hourInputField, { color: textColor, borderColor: COLORS.light.border }]}
                        placeholder="0"
                        placeholderTextColor={COLORS.light.textSecondary}
                        keyboardType="decimal-pad"
                        value={paperHours}
                        onChangeText={setPaperHours}
                      />
                    </View>
                  </View>

                  {(classHours || selfStudyHours || paperHours) && (
                    <View style={[styles.totalHoursBox, { borderColor: timeBasedColor, backgroundColor: timeBasedColor + '10' }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Clock color={timeBasedColor} size={14} />
                        <Text style={[styles.totalHoursText, { color: timeBasedColor }]}>
                          Total: {((parseFloat(classHours) || 0) + (parseFloat(selfStudyHours) || 0) + (parseFloat(paperHours) || 0)).toFixed(1)} hours
                        </Text>
                      </View>
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: timeBasedColor }]}
                  onPress={handleAddSubject}
                >
                  <Text style={styles.submitButtonText}>Add Subject</Text>
                  <ArrowRight color={COLORS.white} size={20} />
                </TouchableOpacity>

                {/* Show subjects list */}
                {selectedGrade.subjects.length > 0 && (
                  <View style={styles.list}>
                    <Text style={[styles.listTitle, { color: COLORS.light.textSecondary }]}>Subjects in {selectedGrade.gradeName}</Text>
                    {selectedGrade.subjects.map(subject => (
                      <View
                        key={subject.id}
                        style={[
                          styles.listItem,
                          {
                            backgroundColor:
                              selectedSubject?.id === subject.id
                                ? timeBasedColor + '15'
                                : COLORS.light.background,
                            borderWidth: 1,
                            borderColor: selectedSubject?.id === subject.id ? timeBasedColor : COLORS.light.border,
                          },
                        ]}
                      >
                        <TouchableOpacity
                          style={{ flex: 1 }}
                          onPress={() => setSelectedSubject(subject)}
                        >
                          <Text style={[styles.listItemText, { color: textColor }]}>
                            {subject.name} ({subject.lessons.length} lessons)
                          </Text>
                          <Text style={[styles.listItemSubtext, { color: COLORS.light.textSecondary }]}>
                            Total: {subject.classHours + subject.selfStudyHours + subject.paperHours}h
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleDeleteSubject(subject.id)}
                          style={styles.deleteBtnModern}
                        >
                          <X color="#ef4444" size={14} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* STEP 3: ADD LESSON */}
          {selectedSubject && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={[styles.iconContainer, { backgroundColor: timeBasedColor + '20' }]}>
                  <Edit3 color={timeBasedColor} size={20} />
                </View>
                <View>
                  <Text style={[styles.sectionTitle, { color: textColor }]}>
                    Add Lesson
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: COLORS.light.textSecondary }]}>
                    To {selectedSubject.name}
                  </Text>
                </View>
              </View>

              <View style={[styles.formCard, { backgroundColor: cardBgColor }]}>
                <View style={styles.formGroup}>
                  <Text style={[styles.formLabel, { color: textColor }]}>Lesson Name</Text>
                  <TextInput
                    style={[styles.inputModern, { color: textColor, borderColor: COLORS.light.border }]}
                    placeholder="e.g., Algebra Basics"
                    placeholderTextColor={COLORS.light.textSecondary}
                    value={lessonName}
                    onChangeText={setLessonName}
                  />
                </View>

                <View style={styles.difficultyContainer}>
                  <Text style={[styles.formLabel, { color: textColor }]}>Difficulty Level</Text>
                  <View style={styles.difficultyButtons}>
                    {DIFFICULTIES.map(diff => (
                      <TouchableOpacity
                        key={diff}
                        style={[
                          styles.difficultyBtn,
                          {
                            backgroundColor:
                              lessonDifficulty === diff ? timeBasedColor : COLORS.light.background,
                            borderColor: lessonDifficulty === diff ? timeBasedColor : COLORS.light.border,
                          },
                        ]}
                        onPress={() => setLessonDifficulty(diff as any)}
                      >
                        <Text
                          style={[
                            styles.difficultyText,
                            { color: lessonDifficulty === diff ? COLORS.white : textColor },
                          ]}
                        >
                          {diff}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, { backgroundColor: timeBasedColor }]}
                  onPress={handleAddLesson}
                >
                  <Text style={styles.submitButtonText}>Add Lesson</Text>
                  <ArrowRight color={COLORS.white} size={20} />
                </TouchableOpacity>

                {/* Show lessons list */}
                {selectedSubject.lessons.length > 0 && (
                  <View style={styles.list}>
                    <Text style={[styles.listTitle, { color: COLORS.light.textSecondary }]}>Lessons in {selectedSubject.name}</Text>
                    <FlatList
                      scrollEnabled={false}
                      data={selectedSubject.lessons}
                      keyExtractor={item => item.id}
                      renderItem={({ item }) => (
                        <View
                          style={[
                            styles.listItem,
                            { backgroundColor: COLORS.light.background, borderWidth: 1, borderColor: COLORS.light.border },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.listItemText, { color: textColor }]}>
                              {item.name}
                            </Text>
                            <Text
                              style={[
                                styles.listItemSubtext,
                                { color: COLORS.light.textSecondary },
                              ]}
                            >
                              {item.difficulty}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => handleDeleteLesson(item.id)}
                            style={styles.deleteBtnModern}
                          >
                            <X color="#ef4444" size={14} />
                          </TouchableOpacity>
                        </View>
                      )}
                    />
                  </View>
                )}
              </View>
            </View>
          )}

          <View style={{ height: 40 }} />
        </Animated.View>
      </ScrollView>

      {/* Alert */}
      <AlertComponent
        visible={alertVisible}
        type={alertType}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setAlertVisible(false)}
      />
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
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: FONTS.families.poppinsBold,
  },
  headerContentModern: {
    flex: 1,
  },
  headerTitleModern: {
    fontSize: TYPOGRAPHY.h3.fontSize - 2,
    fontWeight: '700',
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
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  section: {
    marginBottom: SPACING.xl,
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
    fontWeight: '700',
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
    marginBottom: SPACING.lg,
  },
  formGroup: {
    marginBottom: SPACING.lg,
  },
  formLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.sm,
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  inputModern: {
    borderWidth: 2,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '500',
    fontFamily: FONTS.families.poppinsRegular,
  },
  submitButton: {
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: SPACING.sm,
    ...SHADOWS.lg,
  },
  submitButtonText: {
    color: COLORS.white,
    fontSize: TYPOGRAPHY.button.fontSize,
    fontWeight: '700',
    fontFamily: FONTS.families.poppinsBold,
  },
  list: {
    marginTop: SPACING.md,
  },
  listTitle: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '700',
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: FONTS.families.poppinsBold,
  },
  gradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  listItemText: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '600',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  listItemSubtext: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    marginTop: 2,
    fontFamily: FONTS.families.poppinsRegular,
  },
  deleteBtnModern: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  hoursSection: {
    marginBottom: SPACING.lg,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  hoursLabel: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontWeight: '700',
    marginBottom: SPACING.md,
    fontFamily: FONTS.families.poppinsBold,
  },
  hoursContainer: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  hourInput: {
    flex: 1,
  },
  hoursFieldLabel: {
    fontSize: TYPOGRAPHY.caption2.fontSize,
    fontWeight: '600',
    marginBottom: SPACING.xs,
    textAlign: 'center',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  hourInputField: {
    borderWidth: 2,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontWeight: '600',
    textAlign: 'center',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  totalHoursBox: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  totalHoursText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '700',
    fontFamily: FONTS.families.poppinsBold,
  },
  listItem: {
    flexDirection: 'row',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.xs,
    alignItems: 'center',
  },
  difficultyContainer: {
    marginBottom: SPACING.lg,
  },
  difficultyButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  difficultyBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  difficultyText: {
    fontSize: TYPOGRAPHY.caption1.fontSize,
    fontWeight: '700',
    fontFamily: FONTS.families.poppinsBold,
  },
});

export default AddItemScreen;
