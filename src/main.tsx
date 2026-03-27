
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Get the root element
const rootElement = document.getElementById("root");

// Make sure root element exists
if (!rootElement) throw new Error("Root element not found");

// Create a root using React 18's createRoot
const root = createRoot(rootElement);

// Render the app
root.render(<App />);
