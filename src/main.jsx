import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/syne/latin-ext-700.css';
import '@fontsource/syne/latin-700.css';
import '@fontsource/syne/latin-ext-800.css';
import '@fontsource/syne/latin-800.css';
import '@fontsource/space-grotesk/latin-ext-400.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-ext-500.css';
import '@fontsource/space-grotesk/latin-500.css';
import App from './App.jsx';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
