import { useEffect } from 'react';
import AppRouter from './app/router';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { useThemeStore } from './store/useThemeStore';

export default function App() {
  const theme = useThemeStore((s) => s.theme);
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);
  return <ErrorBoundary><AppRouter /></ErrorBoundary>;
}
