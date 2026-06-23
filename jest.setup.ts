import '@testing-library/jest-dom';

process.env.NEXT_PUBLIC_API_URL = 'http://test-api:3002';
process.env.NEXT_PUBLIC_WS_URL = 'http://test-api:3002';

beforeEach(() => {
  global.fetch = jest.fn();
});
