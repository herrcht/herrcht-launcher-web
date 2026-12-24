import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/global.scss';
import '../styles/launch.scss';
import { LaunchPage } from '../pages/LaunchPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LaunchPage />
  </StrictMode>
);