import { COLORS } from '../theme';

/**
 * Get background color based on time of day
 * Morning (00:00-11:59): Soft Sky Blue
 * Afternoon (12:00-16:59): Sage Green
 * Evening (17:00-20:59): Lavender
 * Night (21:00-23:59): Muted Navy
 */
export const getTimeBasedColor = (): string => {
  try {
    const hour = new Date().getHours();
    if (hour < 12) {
      return '#87CEEB'; // Soft Sky Blue for morning
    } else if (hour < 16) {
      return '#8FAF9F'; // Sage Green for afternoon
    } else if (hour < 20) {
      return '#B8A4D4'; // Lavender for evening
    } else {
      return '#5D7A8C'; // Muted Navy for night
    }
  } catch (error) {
    console.error('Error in getTimeBasedColor:', error);
    return '#87CEEB'; // Fallback to soft sky blue
  }
};

/**
 * Get greeting text based on time of day
 */
export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Good Morning!';
  } else if (hour < 16) {
    return 'Good Afternoon!';
  } else if (hour < 20) {
    return 'Good Evening!';
  } else {
    return 'Good Night!';
  }
};
