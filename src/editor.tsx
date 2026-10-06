import React from 'react';
import ReactDOM from 'react-dom/client';
import { VideoEditor } from './pages/VideoEditor';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <VideoEditor />
    </ErrorBoundary>
  </React.StrictMode>
);

