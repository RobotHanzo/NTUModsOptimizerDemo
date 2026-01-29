import React, { useState, useMemo } from 'react';
import { TimetableVisualizer, TimetableEvent } from './TimetableVisualizer';
import { OptimizerResult, CourseFull } from '../types';

interface ResultViewerProps {
  result: OptimizerResult;
  courseDetails: Record<string, CourseFull>;
}

// Helper to format minutes from midnight to HHMM
const formatTime = (minutesFromMidnight: number): string => {
  let h = Math.floor(minutesFromMidnight / 60);
  const m = minutesFromMidnight % 60;
  // Handle overflow if necessary, though 2400 usually max
  if (h >= 24) h -= 24;
  return `${h.toString().padStart(2, '0')}${m.toString().padStart(2, '0')}`;
};

const DAYS_MAP = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const ResultViewer: React.FC<ResultViewerProps> = ({ result, courseDetails }) => {
  const [viewMode, setViewMode] = useState<'visual' | 'json'>('visual');
  const [currentSolutionIndex, setCurrentSolutionIndex] = useState(0);

  // Normalize result into a list of solutions.
  const solutions = useMemo(() => {
    let data: any = result;
    
    // Check if result has a 'results' property (paginated response or wrapper)
    if (result && typeof result === 'object' && 'results' in result && Array.isArray((result as any).results)) {
        data = (result as any).results;
    }
    
    if (!data) return [];

    if (Array.isArray(data)) {
        if (data.length === 0) return [];
        
        const firstItem = data[0];
        // Heuristic: If the array contains objects with 'code' and 'index', 
        // it is a single schedule (list of course assignments), not a list of separate schedules.
        // We wrap it in an outer array to make it a list containing one solution.
        if (firstItem && typeof firstItem === 'object' && 'code' in firstItem && 'index' in firstItem) {
            return [data];
        }
        
        // Otherwise, assume it is a list of independent schedules (e.g. list of objects or list of arrays)
        // returned by the optimizer if it supports multiple output options.
        return data;
    } 
    
    // If it's a single object (map), wrap it as one solution
    if (typeof data === 'object') {
        return [data];
    }

    return [];
  }, [result]);

  const currentSolutionEvents: TimetableEvent[] = useMemo(() => {
    const solution = solutions[currentSolutionIndex];
    if (!solution) return [];

    const events: TimetableEvent[] = [];
    const courseCodes = Object.keys(courseDetails);

    // Helper to find course details case-insensitively
    const findCourse = (code: string) => {
        const exact = courseDetails[code];
        if (exact) return exact;
        const key = courseCodes.find(k => k.toLowerCase() === code.toLowerCase());
        return key ? courseDetails[key] : undefined;
    };

    // Normalize the solution into a standard list of assignments
    let assignments: { courseCode: string; indexNo: string }[] = [];

    if (Array.isArray(solution)) {
        solution.forEach((item: any) => {
            if (item && item.code && item.index) {
                assignments.push({ courseCode: item.code, indexNo: String(item.index) });
            }
        });
    } else if (typeof solution === 'object') {
        if ('code' in solution && 'index' in solution) {
             assignments.push({ courseCode: solution.code, indexNo: String(solution.index) });
        } else {
             Object.entries(solution).forEach(([key, value]) => {
                 if (typeof value === 'string' || typeof value === 'number') {
                     assignments.push({ courseCode: key, indexNo: String(value) });
                 }
             });
        }
    }

    // Process assignments
    assignments.forEach(({ courseCode, indexNo }) => {
      const course = findCourse(courseCode);
      
      if (!course) return;

      let commonAdded = false;

      // 1. Process Common Schedule
      // Use get_common_information for precise timing (e.g., 0930-1020) if available
      if (course.get_common_information && course.get_common_information.length > 0) {
          course.get_common_information.forEach((info, i) => {
              if (info.day && info.time && info.time.includes('-')) {
                  const [start, end] = info.time.split('-').map(s => s.trim());
                  // Only add if we successfully parsed the time
                  if (start && end) {
                      events.push({
                          id: `${course.code}-common-info-${i}`,
                          courseCode: course.code,
                          index: 'Common',
                          type: info.type || 'Common', // e.g. LEC/STUDIO
                          venue: info.venue || '',
                          day: info.day,
                          startTime: start,
                          endTime: end
                      });
                      commonAdded = true;
                  }
              }
          });
      }

      // Fallback: If no detailed common info, try parsing the bitmask string
      if (!commonAdded && course.common_schedule) {
         const common = course.common_schedule;
         let slotsPerDay = 0;
         let startOffsetMinutes = 0;

         // Detect format
         if (common.length === 288) {
             // 6 days * 48 slots (30min) -> 00:00 start
             slotsPerDay = 48;
             startOffsetMinutes = 0;
         } else if (common.length === 192) {
             // 6 days * 32 slots (30min) -> 08:30 start
             slotsPerDay = 32;
             startOffsetMinutes = 8 * 60 + 30; // 510
         }

         if (slotsPerDay > 0) {
             for (let dayIdx = 0; dayIdx < 6; dayIdx++) {
                 let currentRunStart = -1;
                 
                 for (let slotIdx = 0; slotIdx < slotsPerDay; slotIdx++) {
                     const globalIdx = dayIdx * slotsPerDay + slotIdx;
                     const char = common[globalIdx];
                     const isOccupied = char !== 'O';

                     if (isOccupied) {
                         if (currentRunStart === -1) {
                             currentRunStart = slotIdx;
                         }
                     } else {
                         if (currentRunStart !== -1) {
                             // End of run
                             const startTime = startOffsetMinutes + currentRunStart * 30;
                             const endTime = startOffsetMinutes + slotIdx * 30;
                             
                             events.push({
                                 id: `${course.code}-common-${dayIdx}-${currentRunStart}`,
                                 courseCode: course.code,
                                 index: 'Common',
                                 type: 'Common',
                                 venue: '',
                                 day: DAYS_MAP[dayIdx],
                                 startTime: formatTime(startTime),
                                 endTime: formatTime(endTime)
                             });
                             currentRunStart = -1;
                         }
                     }
                 }
                 // Handle run ending at end of day
                 if (currentRunStart !== -1) {
                     const startTime = startOffsetMinutes + currentRunStart * 30;
                     const endTime = startOffsetMinutes + slotsPerDay * 30;
                     events.push({
                         id: `${course.code}-common-${dayIdx}-${currentRunStart}`,
                         courseCode: course.code,
                         index: 'Common',
                         type: 'Common',
                         venue: '',
                         day: DAYS_MAP[dayIdx],
                         startTime: formatTime(startTime),
                         endTime: formatTime(endTime)
                     });
                 }
             }
         }
      }

      // 2. Process Specific Index Schedule
      if (course.indexes) {
        const indexObj = course.indexes.find(idx => String(idx.index) === indexNo);
        
        if (indexObj) {
            // Support both 'schedules' and 'get_filtered_information'
            const lessons = (indexObj.schedules && indexObj.schedules.length > 0) 
                ? indexObj.schedules 
                : (indexObj.get_filtered_information || []);

            if (lessons) {
                lessons.forEach((lesson, i) => {
                    let start = '';
                    let end = '';
                    
                    if (lesson.time && lesson.time.includes('-')) {
                        const parts = lesson.time.split('-');
                        start = parts[0].trim();
                        end = parts[1].trim();
                    } else {
                        return;
                    }

                    const day = lesson.day || '';
                    const type = lesson.type || 'Class';
                    const venue = lesson.venue || 'TBA';

                    if (day && start && end) {
                    events.push({
                        id: `${course.code}-${indexNo}-${day}-${start}-${i}`,
                        courseCode: course.code,
                        index: indexNo,
                        type: type,
                        venue: venue,
                        day: day,
                        startTime: start,
                        endTime: end
                    });
                    }
                });
            }
        }
      }
    });

    return events;
  }, [solutions, currentSolutionIndex, courseDetails]);

  // Determine if visualization is possible
  const canVisualize = currentSolutionEvents.length > 0;

  // Debug info
  const debugSolution = solutions[currentSolutionIndex] ? JSON.stringify(solutions[currentSolutionIndex], null, 2) : 'None';

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">Optimization Results</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {solutions.length} potential schedule{solutions.length !== 1 ? 's' : ''} found.
          </p>
        </div>
        
        <div className="flex space-x-2 bg-gray-200 dark:bg-gray-700 rounded-lg p-1">
           <button
             onClick={() => setViewMode('visual')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
               viewMode === 'visual' 
               ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-white shadow-sm' 
               : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
             }`}
           >
             Visualizer
           </button>
           <button
             onClick={() => setViewMode('json')}
             className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
               viewMode === 'json' 
               ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-white shadow-sm' 
               : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
             }`}
           >
             JSON
           </button>
        </div>
      </div>

      <div className="p-0">
        {viewMode === 'visual' ? (
          <div className="p-6">
            {!canVisualize ? (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <p className="font-medium text-lg">No schedule to display.</p>
                <div className="text-sm mt-4 text-gray-400 max-w-lg mx-auto bg-gray-100 dark:bg-gray-900 p-4 rounded text-left font-mono overflow-auto max-h-48">
                   <p className="mb-2 font-bold text-gray-500">Debug Info:</p>
                   <p className="whitespace-pre-wrap">Current Solution: {debugSolution}</p>
                   <hr className="my-2 border-gray-300 dark:border-gray-700"/>
                   <p>Available Details for: {Object.keys(courseDetails).join(', ')}</p>
                </div>
                <p className="text-sm mt-4 text-gray-500">
                   If you see valid data above, ensure the indices match exactly with the course details.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                 {/* Pagination Controls */}
                 {solutions.length > 1 && (
                   <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-900/50 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                      <button
                        onClick={() => setCurrentSolutionIndex(i => Math.max(0, i - 1))}
                        disabled={currentSolutionIndex === 0}
                        className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"
                      >
                        <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      <span className="font-mono text-sm font-medium text-gray-700 dark:text-gray-300">
                        Schedule {currentSolutionIndex + 1} of {solutions.length}
                      </span>
                      <button
                        onClick={() => setCurrentSolutionIndex(i => Math.min(solutions.length - 1, i + 1))}
                        disabled={currentSolutionIndex === solutions.length - 1}
                        className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-30 transition-colors"
                      >
                         <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                   </div>
                 )}
                 
                 <TimetableVisualizer events={currentSolutionEvents} />
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full max-h-[600px]">
             <div className="bg-gray-900 text-gray-300 px-4 py-2 text-xs border-b border-gray-700 font-mono">
               Optimizer Result (First 3 items)
             </div>
             <pre className="bg-gray-900 text-gray-100 p-4 overflow-auto font-mono text-sm leading-relaxed flex-1 border-b border-gray-700">
               {JSON.stringify(solutions.slice(0, 3), null, 2)}
             </pre>
             <div className="bg-gray-900 text-gray-300 px-4 py-2 text-xs border-b border-gray-700 font-mono">
               Fetched Course Details (Debug)
             </div>
             <pre className="bg-gray-900 text-gray-400 p-4 overflow-auto font-mono text-xs leading-relaxed h-48">
               {JSON.stringify(courseDetails, null, 2)}
             </pre>
          </div>
        )}
      </div>
    </div>
  );
};