import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
/* Google Sans is declared via @font-face in global.css (self-hosted in public/fonts/). */
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
