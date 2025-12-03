import React, { useState } from 'react';
import { useGeminiLive } from './hooks/useGeminiLive';
import { ConnectionState, WorkStep } from './types';
import Visualizer from './components/Visualizer';
import StepsList from './components/StepsList';

const INITIAL_STEPS: WorkStep[] = [
  { id: 1, text: "Log into main computer", completed: false },
  { id: 2, text: "Check your emails", completed: false },
  { id: 3, text: "Print your route sheet", completed: false },
  { id: 4, text: "Log into scanner phone", completed: false },
  { id: 5, text: "Scan bar code for your route (located on shelf)", completed: false },
  { id: 6, text: "Verify location: 'Interpath 1' → 'Portland 1'", completed: false },
  { id: 7, text: "Scan all packages to be delivered", completed: false },
];

export default function App() {
  const { connectionState, error, connect, disconnect } = useGeminiLive();
  const [steps] = useState<WorkStep[]>(INITIAL_STEPS);
  
  // In a real app, the AI could trigger tool calls to update these steps.
  // For this demo, we'll just track the AI connection state.

  const isConnected = connectionState === ConnectionState.CONNECTED;
  const isConnecting = connectionState === ConnectionState.CONNECTING;

  const handleToggle = () => {
    if (isConnected || isConnecting) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col items-center p-4 sm:p-8 font-sans">
      <header className="w-full max-w-2xl mb-8 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
             </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">RouteAssistant</h1>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-medium border ${
          isConnected 
            ? 'bg-green-900/30 border-green-700 text-green-400' 
            : isConnecting
              ? 'bg-yellow-900/30 border-yellow-700 text-yellow-400'
              : 'bg-gray-800 border-gray-700 text-gray-400'
        }`}>
          {connectionState}
        </div>
      </header>

      <main className="w-full max-w-2xl space-y-8">
        {/* Error Display */}
        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-200 p-4 rounded-lg flex items-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <p>{error}</p>
          </div>
        )}

        {/* Control Center */}
        <section className="bg-gray-900 rounded-2xl p-8 shadow-xl border border-gray-800 flex flex-col items-center text-center space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold text-white">Voice Command Center</h2>
            <p className="text-gray-400 max-w-md">
              Tap the button below to start your shift briefing. The assistant will guide you through your route setup.
            </p>
          </div>

          <Visualizer state={connectionState} />

          <button
            onClick={handleToggle}
            disabled={isConnecting}
            className={`
              relative w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all duration-300
              ${isConnected 
                ? 'bg-red-500 hover:bg-red-600 shadow-red-500/50 animate-pulse' 
                : isConnecting
                  ? 'bg-yellow-500 cursor-wait'
                  : 'bg-blue-600 hover:bg-blue-500 shadow-blue-500/50 hover:scale-105'
              }
            `}
          >
             {isConnecting ? (
               <svg className="animate-spin h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
             ) : isConnected ? (
               <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" viewBox="0 0 20 20" fill="currentColor">
                 <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
               </svg>
             ) : (
               <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" viewBox="0 0 20 20" fill="currentColor">
                 <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
               </svg>
             )}
          </button>
          <span className="text-sm font-medium text-gray-400">
            {isConnected ? 'Tap to End Session' : isConnecting ? 'Connecting...' : 'Tap to Start'}
          </span>
        </section>

        {/* Procedures List */}
        <StepsList steps={steps} activeStepId={null} />

      </main>
      
      <footer className="mt-12 text-gray-600 text-sm">
        Powered by Gemini 2.5 Live API
      </footer>
    </div>
  );
}
