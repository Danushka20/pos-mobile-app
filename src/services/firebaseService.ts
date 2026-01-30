/**
 * Firebase Service
 * Initialize and manage Firestore database connection
 */

import firebase from '@react-native-firebase/app';
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

// Import Firebase Configuration
import firebaseConfig from '../config/firebaseConfig';

/**
 * Initialize Firebase if not already initialized
 */
export const initializeFirebase = async (): Promise<void> => {
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
      console.log('✅ Firebase initialized successfully');
      console.log('📍 Project ID:', firebaseConfig.projectId);
    } else {
      console.log('✅ Firebase already initialized');
    }

    // Anonymous Auth
    const user = auth().currentUser;
    if (!user) {
      console.log('👤 Signing in anonymously...');
      await auth().signInAnonymously();
      console.log('✅ Signed in anonymously with UID:', auth().currentUser?.uid);
    } else {
      console.log('👤 Already signed in with UID:', user.uid);
    }
  } catch (error: any) {
    console.error('❌ Firebase initialization error:', error.message);
  }
};

/**
 * Get Firestore instance
 */
export const getFirestoreDB = () => {
  return firestore();
};

/**
 * Get User Specific Collection
 */
export const getUserCollection = (collectionName: string) => {
  const uid = auth().currentUser?.uid;
  if (!uid) {
    throw new Error("User not authenticated");
  }
  return firestore().collection('users').doc(uid).collection(collectionName);
};

/**
 * Subject Data Interface
 */
export interface SubjectRecord {
  id?: string;
  name: string;
  totalMarks: number;
  averageMark: number;
  totalAttempts: number;
  lessonsCompleted: number;
  totalLessons: number;
  weakAreas: string[];
  strongAreas: string[];
  percentage: number;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Study Session Interface
 */
export interface StudySession {
  id?: string;
  type: string;
  grade: string;
  subject: string;
  lesson: string;
  year: string;
  startTime: string;
  endTime: string;
  date: string;
  dailyPlanId?: string;
}

/**
 * Daily Target Interface
 */
export interface DailyTarget {
  id?: string;
  date: string;
  targetHours: number | string;
  subject: string;
  notes: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Grade Plan Interface - Duration-based study plan for a grade
 */
export interface GradePlan {
  id?: string;
  gradeId: string;
  gradeName: string;
  duration: '3mo' | '4mo' | '6mo' | '8mo' | '1yr' | '2yr' | 'custom';
  durationDays: number;
  startDate: string; // ISO date string
  totalHours: number;
  totalClassHours: number;
  totalSelfStudyHours: number;
  totalPastPaperHours: number;
  dailyTargetHours: number;
  dailyClassTarget: number;
  dailySelfStudyTarget: number;
  dailyPastPaperTarget: number;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Add Subject to Firestore
 */
export const addSubject = async (subject: SubjectRecord): Promise<string> => {
  try {
    const docRef = await getUserCollection('subjects').add({
      ...subject,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Subject added with ID:', docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error('❌ Error adding subject:', error.message);
    throw error;
  }
};

/**
 * Get All Subjects
 */
export const getAllSubjects = async (): Promise<SubjectRecord[]> => {
  try {
    const snapshot = await getUserCollection('subjects').get();
    const subjects: SubjectRecord[] = [];

    snapshot.forEach((doc) => {
      subjects.push({
        id: doc.id,
        ...doc.data(),
      } as SubjectRecord);
    });

    console.log('✅ Retrieved', subjects.length, 'subjects');
    return subjects;
  } catch (error: any) {
    console.error('❌ Error getting subjects:', error.message);
    throw error;
  }
};

/**
 * Get Subject by ID
 */
export const getSubjectById = async (subjectId: string): Promise<SubjectRecord | null> => {
  try {
    const doc = await getUserCollection('subjects').doc(subjectId).get();

    if (doc.exists()) {
      console.log('✅ Subject found:', doc.id);
      return {
        id: doc.id,
        ...doc.data(),
      } as SubjectRecord;
    } else {
      console.log('⚠️ Subject not found');
      return null;
    }
  } catch (error: any) {
    console.error('❌ Error getting subject:', error.message);
    throw error;
  }
};

/**
 * Update Subject
 */
export const updateSubject = async (
  subjectId: string,
  updates: Partial<SubjectRecord>
): Promise<void> => {
  try {
    await getUserCollection('subjects').doc(subjectId).update({
      ...updates,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Subject updated:', subjectId);
  } catch (error: any) {
    console.error('❌ Error updating subject:', error.message);
    throw error;
  }
};

/**
 * Delete Subject
 */
export const deleteSubject = async (subjectId: string): Promise<void> => {
  try {
    await getUserCollection('subjects').doc(subjectId).delete();
    console.log('✅ Subject deleted:', subjectId);
  } catch (error: any) {
    console.error('❌ Error deleting subject:', error.message);
    throw error;
  }
};

/**
 * Add Study Session
 */
export const addStudySession = async (session: StudySession): Promise<string> => {
  try {
    const docRef = await getUserCollection('studySessions').add({
      ...session,
      createdAt: firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Study session added with ID:', docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error('❌ Error adding study session:', error.message);
    throw error;
  }
};

/**
 * Get All Study Sessions
 */
export const getAllStudySessions = async (): Promise<StudySession[]> => {
  try {
    const snapshot = await getUserCollection('studySessions')
      .orderBy('date', 'desc')
      .get();
    const sessions: StudySession[] = [];

    snapshot.forEach((doc) => {
      sessions.push({
        id: doc.id,
        ...doc.data(),
      } as StudySession);
    });

    console.log('✅ Retrieved', sessions.length, 'study sessions');
    return sessions;
  } catch (error: any) {
    console.error('❌ Error getting study sessions:', error.message);
    throw error;
  }
};

/**
 * Get Study Sessions for Subject
 */
export const getSessionsBySubject = async (subject: string): Promise<StudySession[]> => {
  try {
    const snapshot = await getUserCollection('studySessions')
      .where('subject', '==', subject)
      .orderBy('date', 'desc')
      .get();
    const sessions: StudySession[] = [];

    snapshot.forEach((doc) => {
      sessions.push({
        id: doc.id,
        ...doc.data(),
      } as StudySession);
    });

    console.log('✅ Retrieved', sessions.length, 'sessions for subject:', subject);
    return sessions;
  } catch (error: any) {
    console.error('❌ Error getting sessions by subject:', error.message);
    throw error;
  }
};

/**
 * Delete Study Session
 */
export const deleteStudySession = async (sessionId: string): Promise<void> => {
  try {
    await getUserCollection('studySessions').doc(sessionId).delete();
    console.log('✅ Study session deleted:', sessionId);
  } catch (error: any) {
    console.error('❌ Error deleting study session:', error.message);
    throw error;
  }
};

/**
 * Set up real-time listener for subjects
 */
export const listenToSubjects = (
  callback: (subjects: SubjectRecord[]) => void,
  onError: (error: any) => void
) => {
  try {
    const unsubscribe = getUserCollection('subjects').onSnapshot(
      (snapshot) => {
        const subjects: SubjectRecord[] = [];
        snapshot.forEach((doc) => {
          subjects.push({
            id: doc.id,
            ...doc.data(),
          } as SubjectRecord);
        });
        callback(subjects);
      },
      (error) => {
        console.error('❌ Error listening to subjects:', error.message);
        onError(error);
      }
    );

    console.log('✅ Real-time listener set up for subjects');
    return unsubscribe;
  } catch (error: any) {
    console.error('❌ Error setting up listener:', error.message);
    throw error;
  }
};

/**
 * Set up real-time listener for study sessions
 */
export const listenToStudySessions = (
  callback: (sessions: StudySession[]) => void,
  onError: (error: any) => void
) => {
  try {
    const unsubscribe = getUserCollection('studySessions')
      .orderBy('date', 'desc')
      .onSnapshot(
        (snapshot) => {
          const sessions: StudySession[] = [];
          snapshot.forEach((doc) => {
            sessions.push({
              id: doc.id,
              ...doc.data(),
            } as StudySession);
          });
          callback(sessions);
        },
        (error) => {
          console.error('❌ Error listening to study sessions:', error.message);
          onError(error);
        }
      );

    console.log('✅ Real-time listener set up for study sessions');
    return unsubscribe;
  } catch (error: any) {
    console.error('❌ Error setting up listener:', error.message);
    throw error;
  }
};

/**
 * Save Daily Target to Firestore
 */
export const saveDailyTargetToFirestore = async (target: DailyTarget): Promise<string> => {
  try {
    const docRef = await getUserCollection('dailyTargets').add({
      ...target,
      createdAt: firestore.FieldValue.serverTimestamp(),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Daily target added with ID:', docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error('❌ Error adding daily target:', error.message);
    throw error;
  }
};

/**
 * Get All Daily Targets from Firestore
 */
export const getDailyTargetsFromFirestore = async (): Promise<DailyTarget[]> => {
  try {
    const snapshot = await getUserCollection('dailyTargets')
      .orderBy('date', 'desc')
      .get();
    const targets: DailyTarget[] = [];

    snapshot.forEach((doc) => {
      targets.push({
        id: doc.id,
        ...doc.data(),
      } as DailyTarget);
    });

    console.log('✅ Retrieved', targets.length, 'daily targets');
    return targets;
  } catch (error: any) {
    console.error('❌ Error getting daily targets:', error.message);
    throw error;
  }
};

/**
 * Get Daily Targets for Specific Date
 */
export const getDailyTargetsByDate = async (date: string): Promise<DailyTarget[]> => {
  try {
    const snapshot = await getUserCollection('dailyTargets')
      .where('date', '==', date)
      .get();
    const targets: DailyTarget[] = [];

    snapshot.forEach((doc) => {
      targets.push({
        id: doc.id,
        ...doc.data(),
      } as DailyTarget);
    });

    console.log('✅ Retrieved', targets.length, 'daily targets for date:', date);
    return targets;
  } catch (error: any) {
    console.error('❌ Error getting daily targets by date:', error.message);
    throw error;
  }
};

/**
 * Delete Daily Target from Firestore
 */
export const deleteDailyTargetFromFirestore = async (targetId: string): Promise<void> => {
  try {
    await getUserCollection('dailyTargets').doc(targetId).delete();
    console.log('✅ Daily target deleted:', targetId);
  } catch (error: any) {
    console.error('❌ Error deleting daily target:', error.message);
    throw error;
  }
};

/**
 * Update Daily Target in Firestore
 */
export const updateDailyTarget = async (
  targetId: string,
  updates: Partial<DailyTarget>
): Promise<void> => {
  try {
    await getUserCollection('dailyTargets').doc(targetId).update({
      ...updates,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Daily target updated:', targetId);
  } catch (error: any) {
    console.error('❌ Error updating daily target:', error.message);
    throw error;
  }
};

/**
 * Set up real-time listener for daily targets
 */
export const listenToDailyTargets = (
  callback: (targets: DailyTarget[]) => void,
  onError: (error: any) => void
) => {
  try {
    const unsubscribe = getUserCollection('dailyTargets')
      .orderBy('date', 'desc')
      .onSnapshot(
        (snapshot) => {
          const targets: DailyTarget[] = [];
          snapshot.forEach((doc) => {
            targets.push({
              id: doc.id,
              ...doc.data(),
            } as DailyTarget);
          });
          callback(targets);
        },
        (error) => {
          console.error('❌ Error listening to daily targets:', error.message);
          onError(error);
        }
      );

    console.log('✅ Real-time listener set up for daily targets');
    return unsubscribe;
  } catch (error: any) {
    console.error('❌ Error setting up listener:', error.message);
    throw error;
  }
};

/**
 * Convert duration string to number of days
 */
export const durationToDays = (duration: string): number => {
  const durationMap: { [key: string]: number } = {
    '3mo': 90,
    '4mo': 120,
    '6mo': 180,
    '8mo': 240,
    '1yr': 365,
    '2yr': 730,
  };
  return durationMap[duration] || 90;
};

/**
 * Calculate daily targets per hour type
 */
export const calculateDailyTargets = (
  totalClassHours: number,
  totalSelfStudyHours: number,
  totalPastPaperHours: number,
  durationDays: number
) => {
  return {
    totalHours: totalClassHours + totalSelfStudyHours + totalPastPaperHours,
    dailyClassTarget: parseFloat((totalClassHours / durationDays).toFixed(2)),
    dailySelfStudyTarget: parseFloat((totalSelfStudyHours / durationDays).toFixed(2)),
    dailyPastPaperTarget: parseFloat((totalPastPaperHours / durationDays).toFixed(2)),
    dailyTargetHours: parseFloat(((totalClassHours + totalSelfStudyHours + totalPastPaperHours) / durationDays).toFixed(2)),
  };
};

/**
 * Save or update a GradePlan
 */
export const saveGradePlan = async (gradePlan: GradePlan): Promise<string> => {
  try {
    const gradePlanRef = getUserCollection('gradePlans').doc(gradePlan.gradeId);
    
    await gradePlanRef.set(
      {
        ...gradePlan,
        updatedAt: firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    
    console.log('✅ Grade plan saved for gradeId:', gradePlan.gradeId);
    return gradePlan.gradeId;
  } catch (error: any) {
    console.error('❌ Error saving grade plan:', error.message);
    throw error;
  }
};

/**
 * Get GradePlan by gradeId
 */
export const getGradePlan = async (gradeId: string): Promise<GradePlan | null> => {
  try {
    const doc = await getUserCollection('gradePlans').doc(gradeId).get();
    
    if (doc.exists()) {
      return doc.data() as GradePlan;
    }
    return null;
  } catch (error: any) {
    console.error('❌ Error getting grade plan:', error.message);
    throw error;
  }
};

/**
 * Calculate daily hours logged by type for a given date
 */
export const getDailyHoursByType = async (gradeId: string, date: string): Promise<{ classHours: number; selfStudyHours: number; pastPaperHours: number }> => {
  try {
    const snapshot = await getUserCollection('studySessions')
      .where('grade', '==', gradeId)
      .where('date', '==', date)
      .get();

    let classHours = 0;
    let selfStudyHours = 0;
    let pastPaperHours = 0;

    snapshot.forEach((doc) => {
      const session = doc.data();
      const hours = session.durationHours || 0;
      
      if (session.type === 'Class') {
        classHours += hours;
      } else if (session.type === 'Self Study') {
        selfStudyHours += hours;
      } else if (session.type === 'Past Paper') {
        pastPaperHours += hours;
      }
    });

    return {
      classHours: parseFloat(classHours.toFixed(2)),
      selfStudyHours: parseFloat(selfStudyHours.toFixed(2)),
      pastPaperHours: parseFloat(pastPaperHours.toFixed(2)),
    };
  } catch (error: any) {
    console.error('❌ Error getting daily hours by type:', error.message);
    throw error;
  }
};

/**
 * Save or update daily target record
 * Automatically saves daily hours breakdown to Firestore
 */
export const saveDailyTargetRecord = async (
  gradeId: string,
  date: string,
  classHours: number,
  selfStudyHours: number,
  pastPaperHours: number
): Promise<void> => {
  try {
    const totalHours = classHours + selfStudyHours + pastPaperHours;
    
    // Use gradeId_date as document ID for easy updates
    const docId = `${gradeId}_${date}`;
    
    await getUserCollection('dailyTargets').doc(docId).set({
      gradeId,
      date,
      classHours: parseFloat(classHours.toFixed(2)),
      selfStudyHours: parseFloat(selfStudyHours.toFixed(2)),
      pastPaperHours: parseFloat(pastPaperHours.toFixed(2)),
      totalHours: parseFloat(totalHours.toFixed(2)),
      updatedAt: firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
    
    console.log('✅ Daily target record saved:', { date, totalHours: totalHours.toFixed(2) });
  } catch (error: any) {
    console.error('❌ Error saving daily target record:', error.message);
    throw error;
  }
};

