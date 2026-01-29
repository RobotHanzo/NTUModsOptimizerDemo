import React, { useCallback, useMemo } from 'react';

interface TimeBlockerProps {
  occupied: string; // 192 chars of O or X
  onChange: (newOccupied: string) => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SLOTS_PER_DAY = 32;
const TOTAL_SLOTS = 192; // 6 * 32
const START_HOUR = 8;
const START_MINUTE = 30;

export const TimeBlocker: React.FC<TimeBlockerProps> = ({ occupied, onChange }) => {
  
  // Helper to generate time label for a slot index (0-31)
  const getTimeLabel = (slotIndex: number) => {
    const totalMinutes = slotIndex * 30;
    const hour = Math.floor(totalMinutes / 60) + START_HOUR;
    const minute = (totalMinutes % 60) + START_MINUTE;
    
    // Adjust for hour rollover if start minute > 0
    const finalDate = new Date();
    finalDate.setHours(START_HOUR, START_MINUTE, 0, 0);
    finalDate.setMinutes(START_MINUTE + totalMinutes);

    return finalDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const toggleSlot = (index: number) => {
    if (index < 0 || index >= TOTAL_SLOTS) return;
    
    const chars = occupied.split('');
    const currentChar = chars[index];
    chars[index] = currentChar === 'O' ? 'X' : 'O';
    onChange(chars.join(''));
  };

  // Generate rows for rendering
  const rows = useMemo(() => {
    const r = [];
    for (let i = 0; i < SLOTS_PER_DAY; i++) {
      r.push(i);
    }
    return r;
  }, []);

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto transition-colors duration-200">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Blocked Time Slots</h3>
        <div className="flex space-x-4 text-sm">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-100 dark:bg-green-900 border border-green-300 dark:border-green-700 mr-2 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Available (O)</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-red-500 dark:bg-red-600 border border-red-600 dark:border-red-500 mr-2 rounded"></div>
            <span className="text-gray-600 dark:text-gray-400">Occupied (X)</span>
          </div>
        </div>
      </div>

      <div className="min-w-[600px] select-none">
        <div className="grid grid-cols-[80px_repeat(6,1fr)] gap-px bg-gray-200 dark:bg-gray-600 border border-gray-200 dark:border-gray-600 rounded">
          {/* Header Row */}
          <div className="bg-gray-100 dark:bg-gray-700 p-2 text-xs font-bold text-center text-gray-500 dark:text-gray-300">Time</div>
          {DAYS.map(day => (
            <div key={day} className="bg-gray-100 dark:bg-gray-700 p-2 text-xs font-bold text-center text-gray-700 dark:text-gray-300">
              {day}
            </div>
          ))}

          {/* Time Slots */}
          {rows.map((slotIndex) => (
            <React.Fragment key={slotIndex}>
              {/* Time Label */}
              <div className="bg-white dark:bg-gray-800 p-1 text-xs text-gray-400 dark:text-gray-500 text-center flex items-center justify-center border-r border-gray-100 dark:border-gray-700">
                {getTimeLabel(slotIndex)}
              </div>

              {/* Days Columns */}
              {DAYS.map((_, dayIndex) => {
                const globalIndex = dayIndex * SLOTS_PER_DAY + slotIndex;
                const isOccupied = occupied[globalIndex] === 'X';

                return (
                  <div
                    key={`${dayIndex}-${slotIndex}`}
                    onMouseDown={() => toggleSlot(globalIndex)}
                    onMouseEnter={(e) => {
                       // Simplified drag logic
                       if (e.buttons === 1) toggleSlot(globalIndex);
                    }}
                    className={`
                      cursor-pointer transition-colors duration-75 h-8
                      ${isOccupied 
                        ? 'bg-red-500 dark:bg-red-600 hover:bg-red-400 dark:hover:bg-red-500' 
                        : 'bg-green-50 dark:bg-gray-900/40 hover:bg-green-100 dark:hover:bg-green-900/60'}
                    `}
                    title={`Toggle ${DAYS[dayIndex]} @ ${getTimeLabel(slotIndex)}`}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-right">Click or drag to toggle slots.</p>
    </div>
  );
};