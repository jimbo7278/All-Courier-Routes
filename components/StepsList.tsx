import React from 'react';
import { WorkStep } from '../types';

interface StepsListProps {
  steps: WorkStep[];
  activeStepId: number | null;
}

const StepsList: React.FC<StepsListProps> = ({ steps, activeStepId }) => {
  return (
    <div className="bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-700">
      <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
        Current Route Procedures
      </h2>
      <div className="space-y-3">
        {steps.map((step) => (
          <div 
            key={step.id} 
            className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
              step.id === activeStepId 
                ? 'bg-blue-900/30 border border-blue-500/50' 
                : 'bg-gray-700/30 border border-transparent'
            }`}
          >
            <div className={`mt-1 h-5 w-5 rounded-full flex items-center justify-center border ${
              step.completed 
                ? 'bg-green-500 border-green-500 text-white' 
                : step.id === activeStepId 
                  ? 'border-blue-400 text-blue-400' 
                  : 'border-gray-500 text-gray-500'
            }`}>
              {step.completed ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <span className="text-xs font-bold">{step.id}</span>
              )}
            </div>
            <p className={`text-sm ${
              step.completed ? 'text-gray-400 line-through' : 'text-gray-200'
            }`}>
              {step.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StepsList;
