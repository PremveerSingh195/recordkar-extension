import React from 'react';
import ReactDOM from 'react-dom/client';
import { VideoEditor } from './pages/VideoEditor';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <VideoEditor />
  </React.StrictMode>
);
