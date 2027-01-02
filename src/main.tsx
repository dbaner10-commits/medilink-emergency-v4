import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Toaster
      position="top-right"
      offset={{ top: 76, right: 16 }}
      richColors
      closeButton
      style={{ zIndex: 100 }}
    />
  </StrictMode>
);
