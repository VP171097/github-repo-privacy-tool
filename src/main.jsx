import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

async function start() {
  // ?demo runs the whole UI against an in-memory fake GitHub API (no token, no network).
  if (new URLSearchParams(window.location.search).has('demo')) {
    const { installMockGithub } = await import('./demo/mockGithub.js');
    installMockGithub();
  }
  ReactDOM.createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

start();
