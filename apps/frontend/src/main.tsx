import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';

// GOOD: React Query configuration with sensible defaults
// - Stale time 30s (cache queries for 30s before refetching)
// - Retry 1 time on failure (infrastructure errors)
// - RefetchOnWindowFocus false (avoid unnecessary refetches during development)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000, // 30 seconds
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false, // Don't retry mutations by default
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
);

// BAD: No QueryClientProvider
// <App /> // React Query hooks won't work
