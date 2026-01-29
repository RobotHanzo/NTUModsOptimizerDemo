import React, { useMemo } from 'react';
import { DAYS, getDisplayTime, parseTimeToSlot, TOTAL_SLOTS, getCourseColor, RESOLUTION_MINUTES } from '../utils/timetableUtils';

export interface TimetableEvent {
  id: string;
  courseCode: string;
  index: string;
  type: string;
  day: string;
  startTime: string; // HHMM
  endTime: string;   // HHMM
  venue: string;
}

interface TimetableVisualizerProps {
  events: TimetableEvent[];
}

export const TimetableVisualizer: React.FC<TimetableVisualizerProps> = ({ events }) => {
  // Generate background grid markers every 30 minutes
  // 30 mins / RESOLUTION_MINUTES = steps
  const step = 30 / RESOLUTION_MINUTES;
  const gridMarkers = useMemo(() => {
      const markers = [];
      for (let i = 0; i < TOTAL_SLOTS; i += step) {
          markers.push(i);
      }
      return markers;
  }, [step]);

  // Position events
  const positionedEvents = useMemo(() => {
    return events.map(event => {
      const startSlot = parseTimeToSlot(event.startTime);
      const endSlot = parseTimeToSlot(event.endTime);
      const duration = endSlot - startSlot;
      
      const dayIndex = DAYS.indexOf(event.day.toUpperCase().substring(0, 3));
      
      if (startSlot < 0 || dayIndex < 0) return null;

      // Handle events extending beyond grid
      if (startSlot >= TOTAL_SLOTS) return null;
      
      return {
        ...event,
        style: {
          gridColumnStart: dayIndex + 2, // +1 for time col, +1 for 1-based index
          gridRowStart: startSlot + 2,   // +1 for header row, +1 for 1-based index
          gridRowEnd: `span ${Math.max(1, duration)}`, // Ensure at least 1 slot height
        },
        colorClass: getCourseColor(event.courseCode)
      };
    }).filter(Boolean);
  }, [events]);

  return (
    <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
      <div className="min-w-[800px] p-4">
        {/* Grid Container */}
        {/* auto-rows size: 5 mins. If 30 mins was ~32px (2rem), 5 mins is ~5.3px. Let's use 0.35rem (~5.6px) */}
        <div className="grid grid-cols-[60px_repeat(6,1fr)] gap-x-1 auto-rows-[minmax(0.35rem,auto)]">
          
          {/* Header Row */}
          <div className="font-bold text-gray-400 dark:text-gray-500 text-xs text-center self-end pb-2 sticky top-0 bg-white dark:bg-gray-800 z-20">Time</div>
          {DAYS.map(day => (
            <div key={day} className="font-bold text-gray-700 dark:text-gray-200 text-center pb-2 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-20">
              {day}
            </div>
          ))}

          {/* Background Grid Lines & Labels */}
          {gridMarkers.map((slot) => {
             const isHour = (slot * RESOLUTION_MINUTES) % 60 === 0;
             return (
                <React.Fragment key={`grid-${slot}`}>
                  {/* Time Label */}
                  <div 
                    className={`text-[10px] text-gray-400 dark:text-gray-500 text-right pr-2 -mt-2 transform -translate-y-1/2 h-0 ${isHour ? 'font-bold' : ''}`}
                    style={{ gridRowStart: slot + 2, gridColumnStart: 1 }}
                  >
                    {getDisplayTime(slot)}
                  </div>
                  
                  {/* Horizontal Lines */}
                  {DAYS.map((_, i) => (
                    <div 
                      key={`line-${slot}-${i}`}
                      className={`border-b pointer-events-none ${isHour ? 'border-gray-200 dark:border-gray-600' : 'border-gray-100 dark:border-gray-700 border-dashed'}`}
                      style={{ gridRowStart: slot + 2, gridColumnStart: i + 2 }}
                    />
                  ))}
                </React.Fragment>
             );
          })}

          {/* Render Events */}
          {positionedEvents.map((evt: any, i) => (
            <div
              key={`${evt.courseCode}-${evt.day}-${evt.startTime}-${i}`}
              className={`
                ${evt.colorClass}
                mx-0.5 rounded text-[10px] overflow-hidden flex flex-col justify-start border shadow-sm transition-all hover:scale-[1.02] hover:z-30 cursor-default
                ${parseInt(evt.style.gridRowEnd.split(' ')[1]) < 6 ? 'p-0.5 leading-tight' : 'p-1'}
              `}
              style={{
                  ...evt.style,
                  // Ensure specific indices sit on top of common blocks if they overlap
                  zIndex: evt.type === 'Common' ? 10 : 20
              }}
              title={`${evt.courseCode} ${evt.type} @ ${evt.venue} (${evt.startTime}-${evt.endTime})`}
            >
              <div className="font-bold truncate">{evt.courseCode}</div>
              {/* Only show details if event is tall enough (>= 20 mins approx) */}
              {parseInt(evt.style.gridRowEnd.split(' ')[1]) >= 4 && (
                  <>
                    <div className="truncate opacity-90">{evt.type}</div>
                    <div className="truncate opacity-75">{evt.venue}</div>
                    <div className="text-[9px] opacity-75 mt-auto">{evt.index}</div>
                  </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};