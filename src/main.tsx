import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const LazyJansevaAbhiyanPage = lazy(
  () => import('./modules/janseva-abhiyan/pages/JansevaAbhiyanPage')
);

const isJansevaRoute =
  typeof window !== 'undefined' &&
  /^\/janseva-abhiyan(?:\/.*)?$/i.test(window.location.pathname);

interface ErrorBoundaryState {
  hasError: boolean;
}

class RootErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Website render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-stone-800 p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-amber-300 shadow-lg p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-[#0f4d3a]">प्रभु रामजी ट्रस्ट</h1>
            <p className="text-sm text-stone-600">
              वेबसाइट लोड करने में अस्थायी समस्या आई। कृपया पेज रीलोड करें।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#0f4d3a] text-white text-sm font-bold cursor-pointer hover:bg-[#145d47]"
            >
              पुनः लोड करें (Reload)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    {isJansevaRoute ? (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#FCFBF8] text-[#0A3B2C] text-sm font-semibold">
            प्रभु श्रीराम जी ट्रस्ट – जनसेवा महाअभियान लोड हो रहा है...
          </div>
        }
      >
        <LazyJansevaAbhiyanPage />
      </Suspense>
    ) : (
      <App />
    )}
  </RootErrorBoundary>
);
