/**
 * Test setup utility to start and stop mock API server for e2e tests
 */

import { app, server } from '../mocks/stripe-api-server.js';

let mockServer = null;

export const startMockServer = () => {
  return new Promise((resolve, reject) => {
    if (mockServer) {
      resolve(mockServer);
      return;
    }

    const port = process.env.TEST_API_PORT || 3002;
    mockServer = app.listen(port, (err) => {
      if (err) {
        reject(err);
      } else {
        console.log(`Mock server started on port ${port}`);
        resolve(mockServer);
      }
    });
  });
};

export const stopMockServer = () => {
  return new Promise((resolve) => {
    if (mockServer) {
      mockServer.close(() => {
        mockServer = null;
        console.log('Mock server stopped');
        resolve();
      });
    } else {
      resolve();
    }
  });
};