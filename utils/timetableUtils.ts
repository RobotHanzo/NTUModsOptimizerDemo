export const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
export const START_HOUR = 8;
export const START_MINUTE = 0;
export const END_HOUR = 23; // Grid runs until 23:00
export const RESOLUTION_MINUTES = 5;

// Calculated constants
// (23 - 8) * 60 = 900 minutes. 900 / 5 = 180 slots.
export const TOTAL_SLOTS = Math.ceil(((END_HOUR - START_HOUR) * 60) / RESOLUTION_MINUTES);

// Parses "HHMM", "H:MM", "HH:MM" to a grid slot index
export const parseTimeToSlot = (timeStr: string): number => {
  if (!timeStr) return -1;
  
  // Clean string: remove colons, spaces
  const clean = timeStr.toString().replace(/[:\s]/g, '');
  
  // Pad with leading zero if length is 3 (e.g. 930 -> 0930)
  const padded = clean.length === 3 ? '0' + clean : clean;
  
  if (padded.length !== 4) return -1;

  const hour = parseInt(padded.substring(0, 2), 10);
  const minute = parseInt(padded.substring(2, 4), 10);
  
  const totalMinutes = hour * 60 + minute;
  const startMinutes = START_HOUR * 60 + START_MINUTE;
  
  const diff = totalMinutes - startMinutes;
  // Floor to nearest slot
  return Math.floor(diff / RESOLUTION_MINUTES);
};

// Returns a consistent color class based on the course code string
const COLORS = [
  'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/50 dark:text-red-200 dark:border-red-800',
  'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-200 dark:border-blue-800',
  'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-200 dark:border-green-800',
  'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-200 dark:border-yellow-800',
  'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/50 dark:text-purple-200 dark:border-purple-800',
  'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-900/50 dark:text-pink-200 dark:border-pink-800',
  'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-200 dark:border-indigo-800',
  'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/50 dark:text-orange-200 dark:border-orange-800',
];

export const getCourseColor = (code: string): string => {
  let hash = 0;
  const safeCode = code || 'UNKNOWN';
  for (let i = 0; i < safeCode.length; i++) {
    hash = safeCode.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COLORS.length;
  return COLORS[index];
};

export const getDisplayTime = (slot: number): string => {
  const totalMinutes = slot * RESOLUTION_MINUTES;
  const date = new Date();
  date.setHours(START_HOUR, START_MINUTE + totalMinutes, 0, 0);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
};