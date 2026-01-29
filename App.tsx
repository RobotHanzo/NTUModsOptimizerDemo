import React, { useState, useEffect } from 'react';
import { ApiEndpoint, CourseOptimizerInput, CoursePartial, CourseFull, OptimizerInputSerializer, OptimizerResult } from './types';
import { ApiSwitcher } from './components/ApiSwitcher';
import { CourseSelector } from './components/CourseSelector';
import { TimeBlocker } from './components/TimeBlocker';
import { ResultViewer } from './components/ResultViewer';
import { generateSchedule, getCourse } from './services/ntuModsService';

// Initialize with 192 'O's
const INITIAL_OCCUPIED = 'O'.repeat(192);

const App: React.FC = () => {
  // Default to Local as per requirement
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(ApiEndpoint.Production);
  const [selectedCourses, setSelectedCourses] = useState<CourseOptimizerInput[]>([]);
  const [occupied, setOccupied] = useState<string>(INITIAL_OCCUPIED);

  const [result, setResult] = useState<OptimizerResult | null>(null);
  // Store full course details to hydrate the optimizer result
  const [courseDetails, setCourseDetails] = useState<Record<string, CourseFull>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Dark mode state
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' ||
        (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  // Apply dark mode class to html element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const handleAddCourse = (course: CoursePartial) => {
    if (selectedCourses.some(c => c.code === course.code)) return;

    const newEntry: CourseOptimizerInput = {
      code: course.code,
      include: [],
      exclude: []
    };
    setSelectedCourses([...selectedCourses, newEntry]);
  };

  const handleRemoveCourse = (code: string) => {
    setSelectedCourses(selectedCourses.filter(c => c.code !== code));
  };

  const handleUpdateCourse = (updatedCourse: CourseOptimizerInput) => {
    setSelectedCourses(prev => prev.map(c => c.code === updatedCourse.code ? updatedCourse : c));
  };

  const handleOptimize = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    // Note: We don't clear courseDetails here to reuse cached data

    const payload: OptimizerInputSerializer = {
      courses: selectedCourses,
      occupied: occupied
    };

    try {
      // 1. Get raw optimizer result (indices)
      const response = await generateSchedule(apiBaseUrl, payload);
      setResult(response);

      // 2. Fetch full details for courses to get schedule info
      setLoadingDetails(true);

      const codesToFetch = selectedCourses.map(c => c.code);
      const missingCodes = codesToFetch.filter(code => !courseDetails[code]);

      if (missingCodes.length > 0) {
        const newDetails: Record<string, CourseFull> = {};
        // Fetch in parallel
        await Promise.all(
          missingCodes.map(async (code) => {
            try {
              const data = await getCourse(apiBaseUrl, code);
              newDetails[code] = data;
            } catch (e) {
              console.warn(`Could not fetch details for ${code}`, e);
            }
          })
        );
        setCourseDetails(prev => ({ ...prev, ...newDetails }));
      }

    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during optimization.');
    } finally {
      setLoading(false);
      setLoadingDetails(false);
    }
  };

  const handleClear = () => {
    setSelectedCourses([]);
    setOccupied(INITIAL_OCCUPIED);
    setResult(null);
    setError(null);
    setCourseDetails({});
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">N</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">NTUMods Optimizer</h1>
          </div>
          <div>
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {isDarkMode ? (
                /* Sun Icon */
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                /* Moon Icon */
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Step 1: Configuration */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">1. Configure Optimizer</h2>
            <ApiSwitcher currentEndpoint={apiBaseUrl} onChange={setApiBaseUrl} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Course Selection */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors duration-200">
                <CourseSelector
                  apiBaseUrl={apiBaseUrl}
                  selectedCourses={selectedCourses}
                  onAddCourse={handleAddCourse}
                  onRemoveCourse={handleRemoveCourse}
                  onUpdateCourse={handleUpdateCourse}
                />
              </div>
            </div>

            {/* Right Column: Time Blocker */}
            <div className="lg:col-span-2">
              <TimeBlocker occupied={occupied} onChange={setOccupied} />
            </div>
          </div>
        </section>

        {/* Step 2: Action */}
        <section className="border-t border-gray-200 dark:border-gray-700 pt-8 transition-colors duration-200">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex space-x-4">
              <button
                onClick={handleClear}
                disabled={loading}
                className="px-6 py-3 rounded-lg font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 transition-colors"
              >
                Reset All
              </button>
              <button
                onClick={handleOptimize}
                disabled={loading || selectedCourses.length === 0}
                className={`
                    px-8 py-3 rounded-lg font-bold text-white shadow-lg transform transition-all
                    ${loading || selectedCourses.length === 0
                    ? 'bg-gray-400 dark:bg-gray-600 cursor-not-allowed shadow-none'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 hover:shadow-xl focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800'}
                  `}
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Optimizing...
                  </span>
                ) : (
                  "Generate Schedules"
                )}
              </button>
            </div>
            {selectedCourses.length === 0 && (
              <p className="text-sm text-red-500 dark:text-red-400">Please select at least one course.</p>
            )}
          </div>
        </section>

        {/* Step 3: Results */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 p-4 rounded-r shadow-sm">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700 dark:text-red-200 font-bold">Optimization Error</p>
                <p className="text-sm text-red-600 dark:text-red-300 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {loadingDetails && (
          <div className="text-center py-4">
            <p className="text-gray-500 dark:text-gray-400 animate-pulse">Fetching course details...</p>
          </div>
        )}

        {result && !loadingDetails && <ResultViewer result={result} courseDetails={courseDetails} />}
      </main>

      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-auto transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 text-center text-gray-500 dark:text-gray-400 text-sm">
          NTUMods API Demo &copy; {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
};

export default App;