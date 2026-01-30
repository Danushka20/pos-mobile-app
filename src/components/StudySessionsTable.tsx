import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  SHADOWS,
  TYPOGRAPHY,
  FONTS,
} from '../theme';

export interface StudySession {
  id: string;
  type: string;
  grade: string;
  subject: string;
  lesson: string;
  year: string;
  startTime: string;
  endTime: string;
  date: string;
  dailyPlanId?: string;
  // optional duration fields (minutes and rounded hours)
  durationMinutes?: number;
  durationHours?: number;
}

interface StudySessionsTableProps {
  sessions: StudySession[];
  onEdit: (session: StudySession) => void;
  onDelete: (sessionId: string) => void;
  textColor: string;
  cardBgColor: string;
  headerColor?: string;
  pageSize?: number;
}

const StudySessionsTable: React.FC<StudySessionsTableProps> = ({
  sessions,
  onEdit,
  onDelete,
  textColor,
  cardBgColor,
  headerColor = COLORS.primary,
  pageSize = 10,
}) => {
  // Function to calculate duration between start and end time
  const calculateDuration = (startTime: string, endTime: string): string => {
    try {
      const parseTime = (timeStr: string): number => {
        const [time, period] = timeStr.split(' ');
        const [hours, minutes] = time.split(':').map(Number);
        let h = hours;
        
        if (period === 'PM' && h !== 12) h += 12;
        if (period === 'AM' && h === 12) h = 0;
        
        return h * 60 + minutes;
      };
      
      const startMinutes = parseTime(startTime);
      const endMinutes = parseTime(endTime);
      let diff = endMinutes - startMinutes;
      
      // Handle case where end time is next day
      if (diff < 0) {
        diff += 24 * 60;
      }
      
      const hours = Math.floor(diff / 60);
      const mins = diff % 60;
      
      if (hours > 0) {
        return `${hours}h ${mins}m`;
      }
      return `${mins}m`;
    } catch (error) {
      return '--';
    }
  };
  // Pagination state
  const [page, setPage] = React.useState<number>(1);
  const totalPages = Math.max(1, Math.ceil(sessions.length / pageSize));

  React.useEffect(() => {
    // reset page if sessions change and current page is out of range
    if (page > totalPages) setPage(1);
  }, [sessions.length, totalPages]);

  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const paginated = sessions.slice(start, end);

  return (
    <View>
      {/* Scrollable Table Container */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        style={styles.tableScrollContainer}
      >
        {/* Table Container */}
        <View style={[styles.tableContainer, { borderColor: COLORS.light.border }]}>
          {/* Table Header */}
          <View style={[styles.tableHeader, { backgroundColor: headerColor }]}>
            <Text style={[styles.tableHeaderCell, { width: 100 }]}>Type</Text>
            <Text style={[styles.tableHeaderCell, { width: 120 }]}>Subject</Text>
            <Text style={[styles.tableHeaderCell, { width: 150 }]}>Lesson</Text>
            <Text style={[styles.tableHeaderCell, { width: 80 }]}>Year</Text>
            <Text style={[styles.tableHeaderCell, { width: 110 }]}>Start</Text>
            <Text style={[styles.tableHeaderCell, { width: 110 }]}>End</Text>
            <Text style={[styles.tableHeaderCell, { width: 100 }]}>Duration</Text>
            <Text style={[styles.tableHeaderCell, { width: 120 }]}>Action</Text>
          </View>

          {/* Table Body */}
          {paginated.map((session, index) => (
            <View
              key={session.id}
              style={[
                styles.tableRow,
                {
                  backgroundColor: index % 2 === 0 ? cardBgColor : COLORS.white,
                  borderBottomColor: COLORS.light.border,
                },
              ]}
            >
              <View style={[styles.tableCellView, { width: 100 }]}>
                <View style={[styles.typeBadge, { backgroundColor: headerColor + '20' }]}>
                  <Text style={[styles.typeBadgeText, { color: headerColor }]}>
                    {session.type}
                  </Text>
                </View>
              </View>
              <Text style={[styles.tableCell, { width: 120, color: textColor }]}>
                {session.subject}
              </Text>
              <Text
                style={[styles.tableCell, { width: 150, color: textColor, fontSize: 11 }]}
              >
                {session.lesson}
              </Text>
              <Text style={[styles.tableCell, { width: 80, color: textColor }]}>
                {session.year}
              </Text>
              <Text style={[styles.tableCell, { width: 110, color: textColor }]}>
                {session.startTime}
              </Text>
              <Text style={[styles.tableCell, { width: 110, color: textColor }]}>
                {session.endTime}
              </Text>
              <Text
                style={[
                  styles.tableCell,
                  {
                    width: 100,
                    color: textColor,
                    fontWeight: '600',
                    backgroundColor: headerColor + '20',
                    paddingVertical: SPACING.xs,
                    paddingHorizontal: SPACING.sm,
                    borderRadius: BORDER_RADIUS.sm,
                    textAlignVertical: 'center',
                  },
                ]}
              >
                {calculateDuration(session.startTime, session.endTime)}
              </Text>
              {/* Action Buttons */}
              <View style={[styles.actionCell, { width: 120 }]}>
                <TouchableOpacity
                  style={[styles.editBtn, { backgroundColor: headerColor }, SHADOWS.sm]}
                  onPress={() => onEdit(session)}
                >
                  <Text style={styles.editBtnText}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deleteBtn, SHADOWS.sm]}
                  onPress={() => onDelete(session.id)}
                >
                  <Text style={styles.deleteBtnText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Empty State */}
      {sessions.length === 0 && (
        <Text style={[styles.emptyText, { color: COLORS.light.textSecondary }]}>
          No study sessions recorded yet
        </Text>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <View style={styles.paginationContainer}>
          <TouchableOpacity
            style={styles.paginationButton}
            onPress={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <Text style={styles.paginationText}>Prev</Text>
          </TouchableOpacity>

          <Text style={[styles.paginationInfo, { color: COLORS.light.textSecondary }]}>
            Page {page} of {totalPages}
          </Text>

          <TouchableOpacity
            style={styles.paginationButton}
            onPress={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            <Text style={styles.paginationText}>Next</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tableScrollContainer: {
    marginHorizontal: -SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  tableContainer: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.md,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  tableHeaderCell: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 12,
    textAlign: 'center',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  tableCell: {
    fontWeight: '500',
    fontSize: 12,
    textAlign: 'center',
    fontFamily: FONTS.families.poppinsMedium,
  },
  tableCellView: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONTS.families.poppinsBold,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: SPACING.lg,
    fontSize: TYPOGRAPHY.body1.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  paginationButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.light.border,
  },
  paginationText: {
    fontWeight: '600',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  paginationInfo: {
    fontSize: TYPOGRAPHY.body2.fontSize,
    fontFamily: FONTS.families.poppinsRegular,
  },
  actionCell: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  editBtn: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtnText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
  deleteBtn: {
    backgroundColor: COLORS.danger,
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: FONTS.families.poppinsSemiBold,
  },
});

export default StudySessionsTable;
