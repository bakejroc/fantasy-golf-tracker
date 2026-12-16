import React from 'react';
import ReactDOM from 'react-dom/client';
import PrivateTracker from './app/PrivateTracker';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PrivateTracker />
  </React.StrictMode>,
);
