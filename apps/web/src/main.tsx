import React from 'react';
import ReactDOM from 'react-dom/client';
import { bootstrapUptoSkillsSecurity } from '@uptoskills/ai-security-sdk';
import App from './App';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { db } from './services/databaseService';
import { getConfiguredAiGatewayBaseUrl } from './services/runtimeConfig';
import './index.css';

async function start(): Promise<void> {
  const gatewayBaseUrl = getConfiguredAiGatewayBaseUrl();
  if (gatewayBaseUrl) {
    try {
      // Await session/CSRF bootstrap so the first AI request cannot race it.
      await bootstrapUptoSkillsSecurity({
        gatewayBaseUrl,
        getAuthToken: () => {
          const session = db.getActiveSession();
          return session?.token && session.authMode === 'bearer' ? session.token : null;
        }
      });
    } catch {
      // The app must still render if the gateway is temporarily unavailable;
      // aiProvider falls back to the local grounded engine.
    }
  }

  const rootElement = document.getElementById('root');
  if (rootElement) {
    ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </React.StrictMode>
    );
  }
}

void start();
