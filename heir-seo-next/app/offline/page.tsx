import React from 'react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Offline - Heir Digital Inheritance',
  description: 'You are currently offline. Please check your internet connection.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 flex items-center justify-center px-4">
      <div className="text-center max-w-md mx-auto">
        {/* Offline Icon */}
        <div className="mb-8">
          <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center">
            <svg 
              className="w-12 h-12 text-white/70"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M18.364 5.636l-12.728 12.728m0-12.728l12.728 12.728M12 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="w-16 h-1 bg-white/20 mx-auto rounded-full">
            <div className="w-4 h-1 bg-red-400 rounded-full animate-pulse"></div>
          </div>
        </div>

        {/* Content */}
        <h1 className="text-3xl font-bold text-white mb-4">
          You're Offline
        </h1>
        
        <p className="text-white/70 mb-8 leading-relaxed">
          It looks like you've lost your internet connection. 
          Don't worry, your digital inheritance planning can continue once you're back online.
        </p>

        {/* Features available offline */}
        <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6 mb-8 text-left">
          <h2 className="text-lg font-semibold text-white mb-4">
            What you can do offline:
          </h2>
          <ul className="space-y-2 text-white/70">
            <li className="flex items-center">
              <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Review previously loaded content
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 text-green-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Access cached pages and resources
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 text-yellow-400 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Form data will be saved when connection returns
            </li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
          >
            Try Again
          </button>
          
          <button
            onClick={() => history.back()}
            className="w-full bg-white/10 hover:bg-white/20 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200"
          >
            Go Back
          </button>
        </div>

        {/* Connection Status */}
        <div className="mt-8 text-sm text-white/50">
          <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
            <span>No internet connection</span>
          </div>
        </div>

        {/* PWA Install Prompt */}
        <div className="mt-6 text-xs text-white/40 max-w-xs mx-auto">
          💡 Install our app for better offline experience and faster loading
        </div>
      </div>

      {/* Background Pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl"></div>
        <div className="absolute top-3/4 left-1/2 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl"></div>
      </div>

      {/* Auto-retry script */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            // Auto-retry connection every 30 seconds
            setInterval(function() {
              if (navigator.onLine) {
                // Connection is back, reload the page
                window.location.href = '/';
              }
            }, 30000);

            // Listen for online event
            window.addEventListener('online', function() {
              // Show connection restored message briefly
              const message = document.createElement('div');
              message.innerHTML = '✅ Connection restored! Redirecting...';
              message.style.cssText = \`
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background: #10b981;
                color: white;
                padding: 12px 24px;
                border-radius: 8px;
                z-index: 1000;
                font-family: system-ui, -apple-system, sans-serif;
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              \`;
              document.body.appendChild(message);
              
              // Redirect after 2 seconds
              setTimeout(function() {
                window.location.href = '/';
              }, 2000);
            });
          `
        }}
      />
    </div>
  );
}