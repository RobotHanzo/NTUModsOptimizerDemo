import React from 'react';
import { ApiEndpoint } from '../types';

interface ApiSwitcherProps {
  currentEndpoint: string;
  onChange: (endpoint: string) => void;
}

export const ApiSwitcher: React.FC<ApiSwitcherProps> = ({ currentEndpoint, onChange }) => {
  return (
    <div className="flex items-center space-x-4 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors duration-200">
      <span className="font-medium text-gray-700 dark:text-gray-200">API Endpoint:</span>
      <div className="flex space-x-2">
        <button
          onClick={() => onChange(ApiEndpoint.Local)}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            currentEndpoint === ApiEndpoint.Local
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Localhost (8080)
        </button>
        <button
          onClick={() => onChange(ApiEndpoint.Production)}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            currentEndpoint === ApiEndpoint.Production
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Production (ntumods.org)
        </button>
      </div>
      <div className="text-xs text-gray-400 dark:text-gray-500 font-mono ml-auto hidden sm:block">
        {currentEndpoint}
      </div>
    </div>
  );
};