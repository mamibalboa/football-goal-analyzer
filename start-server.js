#!/usr/bin/env node

/**
 * Start script for Football Goal Probability Analyzer
 * Runs both the backend API server and serves the frontend
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Football Goal Probability Analyzer...\n');

// Start the backend server
const serverPath = path.join(__dirname, 'server', 'index.js');
const backend = spawn('node', [serverPath], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production' }
});

backend.on('error', (err) => {
  console.error('Failed to start backend server:', err);
  process.exit(1);
});

console.log('✅ Backend server starting on port 3001');

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down servers...');
  backend.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  backend.kill('SIGTERM');
  process.exit(0);
});
