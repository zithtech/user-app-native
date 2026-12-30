const mockTokens: { access: string | null; refresh: string | null } = { access: null, refresh: null };
const mockSafeReset = jest.fn();

jest.mock('react-native', () => ({ Alert: { alert: jest.fn() } }));
jest.mock('react-native-config', () => ({ DEV_BACKEND_URL: 'https://api.test' }));
jest.mock('../src/service/utils/device', () => ({ getDeviceId: async () => 'device' }));
jest.mock('../src/Navigations/navigationRef', () => ({ navigationRef: {}, safeReset: (...args: any[]) => mockSafeReset(...args) }));
jest.mock('../src/service/utils/storage', () => ({
  storage: {
    getAccessToken: async () => mockTokens.access,
    getRefreshToken: async () => mockTokens.refresh,
    removeAccessToken: async () => { mockTokens.access = null; },
    removeRefreshToken: async () => { mockTokens.refresh = null; },
    getSocketId: () => null,
  },
}));

import { baseQueryWithReauth } from '../src/service/baseQueryWithReauth';

const run = (args: any = '/anything') => {
  const dispatch = jest.fn();
  const api: any = {
    dispatch,
    signal: new AbortController().signal,
    endpoint: 'test',
    type: 'query',
    getState: () => ({}),
    extra: undefined,
    abort: () => {},
  };
  return Promise.resolve(baseQueryWithReauth(args, api, {})).then(result => ({ result, dispatch }));
};

beforeEach(() => {
  mockSafeReset.mockClear();
  (globalThis as any).fetch = jest.fn(async () =>
    new Response(JSON.stringify({ code: 'NO_ACCESS_TOKEN' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
});

test('a 401 while nobody is logged in returns the error without resetting navigation', async () => {
  mockTokens.access = null;
  mockTokens.refresh = null;
  const { result, dispatch } = await run();
  expect((result as any).error.status).toBe(401);
  expect(mockSafeReset).not.toHaveBeenCalled();
  expect(dispatch).not.toHaveBeenCalled();
});

test('a 401 for a logged-in user whose session cannot be refreshed still logs out', async () => {
  mockTokens.access = 'expired';
  mockTokens.refresh = 'expired';
  const { dispatch } = await run();
  expect(mockSafeReset).toHaveBeenCalledTimes(1);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('losing the network while refreshing the session does not log the user out', async () => {
  mockTokens.access = 'expired';
  mockTokens.refresh = 'still-good';
  const unauthorized = (globalThis as any).fetch;
  (globalThis as any).fetch = jest.fn(async (request: any) => {
    if (String(request?.url ?? request).includes('/auth/refresh-token')) {
      throw new TypeError('Network request failed');
    }
    return unauthorized();
  });
  await run();
  expect(mockSafeReset).not.toHaveBeenCalled();
  expect(mockTokens.refresh).toBe('still-good');
});

test.each(['/auth/signup', '/auth/request-otp', '/auth/verify-otp'])('%s is sent only once when the network fails', async url => {
  (globalThis as any).fetch = jest.fn(async () => {
    throw new TypeError('Network request failed');
  });
  const { result } = await run({ url, method: 'POST', body: {} });
  expect((result as any).error.status).toBe('FETCH_ERROR');
  expect((globalThis as any).fetch).toHaveBeenCalledTimes(1);
});
