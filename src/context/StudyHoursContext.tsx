import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import firestore from '@react-native-firebase/firestore';
import { getDailyHoursByType, getGradePlan, GradePlan, saveDailyTargetRecord } from '../services/firebaseService';

interface StudyHoursContextType {
  activeGradeId: string | null;
  setActiveGradeId: (gradeId: string | null) => void;
  gradePlan: GradePlan | null;
  durationDays: number; // Direct access to durationDays for easy display
  
  // Totals for all hour types
  dailyTarget: number;
  completed: number;
  remaining: number;
  
  // Breakdown by hour type
  dailyTargets: {
    classTarget: number;
    selfStudyTarget: number;
    pastPaperTarget: number;
  };
  completedByType: {
    classHours: number;
    selfStudyHours: number;
    pastPaperHours: number;
  };
  remainingByType: {
    classRemaining: number;
    selfStudyRemaining: number;
    pastPaperRemaining: number;
  };
  
  daysElapsed: number;
  daysRemaining: number;
  loading: boolean;
  error: string | null;
  refreshFromFirestore: () => Promise<void>;
}

const StudyHoursContext = createContext<StudyHoursContextType | undefined>(undefined);

interface StudyHoursProviderProps {
  children: ReactNode;
}

export const StudyHoursProvider: React.FC<StudyHoursProviderProps> = ({ children }) => {
  const [activeGradeId, setActiveGradeId] = useState<string | null>(null);
  const [gradePlan, setGradePlan] = useState<GradePlan | null>(null);
  const [dailyTarget, setDailyTarget] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [dailyTargets, setDailyTargets] = useState({ classTarget: 0, selfStudyTarget: 0, pastPaperTarget: 0 });
  const [completedByType, setCompletedByType] = useState({ classHours: 0, selfStudyHours: 0, pastPaperHours: 0 });
  const [daysElapsed, setDaysElapsed] = useState(0);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remaining = Math.max(0, dailyTarget - completed);
  const durationDays = gradePlan?.durationDays || 0;
  const remainingByType = {
    classRemaining: Math.max(0, dailyTargets.classTarget - completedByType.classHours),
    selfStudyRemaining: Math.max(0, dailyTargets.selfStudyTarget - completedByType.selfStudyHours),
    pastPaperRemaining: Math.max(0, dailyTargets.pastPaperTarget - completedByType.pastPaperHours),
  };

  const refreshFromFirestore = async () => {
    if (!activeGradeId) {
      setGradePlan(null);
      setDailyTarget(0);
      setCompleted(0);
      setDailyTargets({ classTarget: 0, selfStudyTarget: 0, pastPaperTarget: 0 });
      setCompletedByType({ classHours: 0, selfStudyHours: 0, pastPaperHours: 0 });
      return;
    }

    setLoading(true);
    try {
      // Get grade plan
      const plan = await getGradePlan(activeGradeId);
      if (plan) {
        setGradePlan(plan);
        setDailyTarget(plan.dailyTargetHours);
        setDailyTargets({
          classTarget: plan.dailyClassTarget,
          selfStudyTarget: plan.dailySelfStudyTarget,
          pastPaperTarget: plan.dailyPastPaperTarget,
        });

        // Calculate days elapsed and remaining
        const startDate = new Date(plan.startDate);
        const today = new Date();
        const daysElapsedCalc = Math.floor(
          (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        const daysRemainingCalc = plan.durationDays - daysElapsedCalc;

        setDaysElapsed(Math.max(0, daysElapsedCalc));
        setDaysRemaining(Math.max(0, daysRemainingCalc));
      } else {
        setGradePlan(null);
        setDailyTarget(0);
        setDaysElapsed(0);
        setDaysRemaining(0);
        setDailyTargets({ classTarget: 0, selfStudyTarget: 0, pastPaperTarget: 0 });
      }

      // Get today's completed hours by type
      const today = new Date().toISOString().split('T')[0];
      const hoursByType = await getDailyHoursByType(activeGradeId, today);
      setCompletedByType(hoursByType);
      setCompleted(hoursByType.classHours + hoursByType.selfStudyHours + hoursByType.pastPaperHours);
      
      // Auto-save daily target record if any hours were logged
      const totalHours = hoursByType.classHours + hoursByType.selfStudyHours + hoursByType.pastPaperHours;
      if (totalHours > 0) {
        await saveDailyTargetRecord(
          activeGradeId,
          today,
          hoursByType.classHours,
          hoursByType.selfStudyHours,
          hoursByType.pastPaperHours
        );
      }
      
      setError(null);
    } catch (err: any) {
      console.error('❌ Error refreshing study hours:', err.message);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Refresh when grade changes
  useEffect(() => {
    refreshFromFirestore();
  }, [activeGradeId]);

  const value: StudyHoursContextType = {
    activeGradeId,
    setActiveGradeId,
    gradePlan,
    durationDays,
    dailyTarget,
    completed,
    remaining,
    dailyTargets,
    completedByType,
    remainingByType,
    daysElapsed,
    daysRemaining,
    loading,
    error,
    refreshFromFirestore,
  };

  return (
    <StudyHoursContext.Provider value={value}>{children}</StudyHoursContext.Provider>
  );
};

export const useStudyHours = () => {
  const context = useContext(StudyHoursContext);
  if (!context) {
    throw new Error('useStudyHours must be used within StudyHoursProvider');
  }
  return context;
};

export default StudyHoursContext;
