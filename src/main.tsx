import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { ContentProvider } from './data/ContentContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode><ContentProvider><App /></ContentProvider></StrictMode>,
);
