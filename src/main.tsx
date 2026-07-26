import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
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
      } else if (typeof err === 'object') {
        if (err.message) str += ' ' + String(err.message);
        if (err.stack) str += ' ' + String(err.stack);
        if (err.description) str += ' ' + String(err.description);
        if (err.code) str += ' ' + String(err.code);
        if (err.reason) {
          if (typeof err.reason === 'string') str += ' ' + err.reason;
          else if (err.reason.message) str += ' ' + String(err.reason.message);
        }
        
        // Safely scan keys
        for (const key in err) {
          try {
            const val = err[key];
            if (val && (typeof val === 'string' || typeof val === 'number')) {
              str += ` ${key}:${val}`;
            }
          } catch {}
        }
        
        str += ' ' + String(err);
      } else {
        str = String(err);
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
           (term.includes('failed to connect') && (term.includes('metamask') || term.includes('extension') || term.includes('provider') || term.includes('rpc')));
  };

  // 1. Intercept all key console functions
  const consoleMethods = ['log', 'warn', 'error', 'info', 'debug'] as const;
  consoleMethods.forEach((method) => {
    const original = console[method];
    if (original) {
      console[method] = function (...args: any[]) {
        const errorStr = args.map(arg => getDeepErrorString(arg)).join(' ');
        if (isExtensionError(errorStr)) {
          return;
        }
        original.apply(console, args);
      };
    }
  });

  // 2. Intercept window.onerror
  const originalOnError = window.onerror;
  window.onerror = function (message, source, lineno, colno, error) {
    const msg = getDeepErrorString(message) + ' ' + getDeepErrorString(error) + ' ' + getDeepErrorString(source);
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
    const msg = getDeepErrorString(event.message) + ' ' + getDeepErrorString(event.error) + ' ' + getDeepErrorString(event.filename);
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
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);