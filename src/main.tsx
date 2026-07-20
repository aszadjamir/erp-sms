import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress MetaMask/Extension errors that leak into the iframe console from the browser environment
if (typeof window !== 'undefined') {
  const getDeepErrorString = (err: any): string => {
    if (!err) return '';
    try {
      let str = '';
      if (typeof err === 'string') {
        str = err;
      } else {
        if (err.message) str += ' ' + err.message;
        if (err.stack) str += ' ' + err.stack;
        if (err.description) str += ' ' + err.description;
        if (err.code) str += ' ' + err.code;
        if (err.reason) {
          if (typeof err.reason === 'string') str += ' ' + err.reason;
          else if (err.reason.message) str += ' ' + err.reason.message;
        }
        str += ' ' + JSON.stringify(err);
      }
      return str.toLowerCase();
    } catch {
      return String(err).toLowerCase();
    }
  };

  const isExtensionError = (err: any): boolean => {
    const term = getDeepErrorString(err);
    return term.includes('metamask') || 
           term.includes('ethereum') || 
           term.includes('wallet') || 
           term.includes('extension') ||
           term.includes('web3') ||
           term.includes('rpc error') ||
           term.includes('failed to connect');
  };

  // 1. Intercept console.error and console.warn
  const originalConsoleError = console.error;
  console.error = function (...args: any[]) {
    const errorStr = args.map(arg => getDeepErrorString(arg)).join(' ');
    if (isExtensionError(errorStr)) {
      return;
    }
    originalConsoleError.apply(console, args);
  };

  const originalConsoleWarn = console.warn;
  console.warn = function (...args: any[]) {
    const warnStr = args.map(arg => getDeepErrorString(arg)).join(' ');
    if (isExtensionError(warnStr)) {
      return;
    }
    originalConsoleWarn.apply(console, args);
  };

  // 2. Intercept window.onerror
  const originalOnError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    const msg = getDeepErrorString(message) + ' ' + getDeepErrorString(error);
    if (isExtensionError(msg)) {
      return true; // Prevents the firing of the default event handler
    }
    if (originalOnError) {
      return originalOnError.apply(window, arguments as any);
    }
    return false;
  };

  // 3. Intercept 'error' event listener
  window.addEventListener('error', (event) => {
    const msg = getDeepErrorString(event.message) + ' ' + getDeepErrorString(event.error);
    if (isExtensionError(msg)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  // 4. Intercept 'unhandledrejection' event listener
  window.addEventListener('unhandledrejection', (event) => {
    const msg = getDeepErrorString(event.reason);
    if (isExtensionError(msg)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

