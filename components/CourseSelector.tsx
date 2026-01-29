import React, { useState, useEffect, useRef } from 'react';
import { CoursePartial, CourseOptimizerInput, CourseFull } from '../types';
import { searchCourses, getCourse } from '../services/ntuModsService';

interface CourseSelectorProps {
  apiBaseUrl: string;
  selectedCourses: CourseOptimizerInput[];
  onAddCourse: (course: CoursePartial) => void;
  onRemoveCourse: (code: string) => void;
  onUpdateCourse: (course: CourseOptimizerInput) => void;
}

export const CourseSelector: React.FC<CourseSelectorProps> = ({
  apiBaseUrl,
  selectedCourses,
  onAddCourse,
  onRemoveCourse,
  onUpdateCourse,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CoursePartial[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // State for index filtering
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [courseDetails, setCourseDetails] = useState<Record<string, CourseFull>>({});
  const [loadingDetails, setLoadingDetails] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length >= 2) {
        setLoading(true);
        try {
          const data = await searchCourses(apiBaseUrl, query);
          setResults(data);
          setIsOpen(true);
        } catch (error) {
          console.error(error);
          setResults([]);
        } finally {
          setLoading(false);
        }
      } else {
        setResults([]);
        setIsOpen(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query, apiBaseUrl]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const handleSelect = (course: CoursePartial) => {
    onAddCourse(course);
    setQuery('');
    setIsOpen(false);
  };

  const handleExpand = async (code: string) => {
    if (expandedCode === code) {
      setExpandedCode(null);
      return;
    }
    
    setExpandedCode(code);
    
    // Fetch details if not already cached
    if (!courseDetails[code]) {
      setLoadingDetails(prev => ({ ...prev, [code]: true }));
      try {
        const details = await getCourse(apiBaseUrl, code);
        setCourseDetails(prev => ({ ...prev, [code]: details }));
      } catch (e) {
        console.error(`Failed to load details for ${code}`, e);
      } finally {
        setLoadingDetails(prev => ({ ...prev, [code]: false }));
      }
    }
  };

  const toggleIndexFilter = (courseCode: string, index: string, type: 'include' | 'exclude') => {
    const course = selectedCourses.find(c => c.code === courseCode);
    if (!course) return;

    const newCourse = { ...course };
    // Ensure arrays exist
    newCourse.include = newCourse.include ? [...newCourse.include] : [];
    newCourse.exclude = newCourse.exclude ? [...newCourse.exclude] : [];

    if (type === 'include') {
      if (newCourse.include.includes(index)) {
        newCourse.include = newCourse.include.filter(i => i !== index);
      } else {
        newCourse.include.push(index);
        // Remove from exclude if present
        newCourse.exclude = newCourse.exclude.filter(i => i !== index);
      }
    } else {
      if (newCourse.exclude.includes(index)) {
        newCourse.exclude = newCourse.exclude.filter(i => i !== index);
      } else {
        newCourse.exclude.push(index);
        // Remove from include if present
        newCourse.include = newCourse.include.filter(i => i !== index);
      }
    }
    onUpdateCourse(newCourse);
  };

  return (
    <div className="space-y-6">
      <div className="relative" ref={wrapperRef}>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Add Courses</label>
        <div className="relative">
          <input
            type="text"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors shadow-sm"
            placeholder="Search by course code (e.g., CZ2006)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => { if (results.length > 0) setIsOpen(true); }}
          />
          {loading && (
            <div className="absolute right-3 top-2.5">
              <div className="animate-spin h-5 w-5 border-2 border-blue-500 rounded-full border-t-transparent"></div>
            </div>
          )}
        </div>

        {isOpen && results.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
            {results.map((course) => (
              <button
                key={course.code}
                onClick={() => handleSelect(course)}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between items-center border-b border-gray-100 dark:border-gray-700 last:border-0 transition-colors"
              >
                <div>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{course.code}</span>
                  <span className="text-gray-600 dark:text-gray-400 ml-2 text-sm truncate block max-w-xs">{course.name}</span>
                </div>
                <span className="text-xs font-mono bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-2 py-1 rounded">
                  {course.academic_units} AU
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Selected Courses</h3>
        {selectedCourses.length === 0 ? (
          <p className="text-gray-400 dark:text-gray-500 text-sm italic">No courses selected.</p>
        ) : (
          <ul className="space-y-3">
            {selectedCourses.map((item) => (
              <li key={item.code} className="bg-white dark:bg-gray-750 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm transition-colors overflow-hidden">
                <div className="p-3 flex justify-between items-center">
                  <div className="flex-grow cursor-pointer" onClick={() => handleExpand(item.code)}>
                    <div className="flex items-center">
                      <div className="font-bold text-lg text-blue-900 dark:text-blue-300 mr-2">{item.code}</div>
                      <svg 
                        className={`w-4 h-4 text-gray-400 transform transition-transform ${expandedCode === item.code ? 'rotate-180' : ''}`} 
                        fill="none" viewBox="0 0 24 24" stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                       {courseDetails[item.code] ? (
                         <span>{courseDetails[item.code].name}</span>
                       ) : (
                         <span>Click to configure indices</span>
                       )}
                       <span className="ml-2 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                         {item.include?.length || 0} Included
                       </span>
                       <span className="ml-2 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                         {item.exclude?.length || 0} Excluded
                       </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onRemoveCourse(item.code)}
                    className="text-red-400 dark:text-red-300 hover:text-red-600 dark:hover:text-red-200 p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                    title="Remove Course"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>

                {expandedCode === item.code && (
                  <div className="bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-600 p-3">
                    {loadingDetails[item.code] ? (
                      <div className="text-sm text-gray-500 text-center py-2">Loading course details...</div>
                    ) : courseDetails[item.code] ? (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        <div className="text-xs font-semibold text-gray-500 uppercase flex justify-between px-2">
                          <span>Index</span>
                          <span className="space-x-4">
                            <span>Include</span>
                            <span>Exclude</span>
                          </span>
                        </div>
                        {courseDetails[item.code].indexes.map(idx => {
                          const isIncluded = item.include?.includes(idx.index);
                          const isExcluded = item.exclude?.includes(idx.index);
                          const lessonCount = (idx.schedules?.length > 0 ? idx.schedules.length : idx.get_filtered_information?.length) || 0;
                          
                          return (
                            <div key={idx.index} className="flex items-center justify-between p-2 bg-white dark:bg-gray-700 rounded border border-gray-100 dark:border-gray-600 text-sm">
                              <div>
                                <span className="font-mono font-bold dark:text-gray-200">{idx.index}</span>
                                <div className="text-[10px] text-gray-500 dark:text-gray-400">
                                   {lessonCount} lessons
                                </div>
                              </div>
                              <div className="flex space-x-6 mr-2">
                                <label className="flex items-center space-x-1 cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={isIncluded || false} 
                                    onChange={() => toggleIndexFilter(item.code, idx.index, 'include')}
                                    className="form-checkbox h-4 w-4 text-green-600 rounded focus:ring-green-500"
                                  />
                                </label>
                                <label className="flex items-center space-x-1 cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    checked={isExcluded || false} 
                                    onChange={() => toggleIndexFilter(item.code, idx.index, 'exclude')}
                                    className="form-checkbox h-4 w-4 text-red-600 rounded focus:ring-red-500"
                                  />
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-sm text-red-500">Failed to load details.</div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};