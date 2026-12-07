import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './components/pixelUi.css';

const PixelTheatrePreview = import.meta.env.DEV && new URLSearchParams(location.search).has('pixel-preview')
  ? React.lazy(() => import('./games/PixelTheatrePreview'))
  : null;

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {PixelTheatrePreview ? <React.Suspense fallback={null}><PixelTheatrePreview /></React.Suspense> : <App />}
  </React.StrictMode>
);
