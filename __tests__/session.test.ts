const mockSecure: Record<string, string> = {};
const mockPlain: Record<string, string> = {};
const mockState = { secureBroken: false };

jest.mock('react-native', () => ({ Alert: { alert: jest.fn() }, ToastAndroid: { show: jest.fn(), SHORT: 0 } }));
jest.mock('react-native-config', () => ({ DEV_BACKEND_URL: 'https://api.test' }));
jest.mock('../src/service/utils/device', () => ({ getDeviceId: async () => 'device' }));
jest.mock('react-native-keychain', () => ({
  setGenericPassword: async (_: string, value: string, { service }: any) => {
    if (mockState.secureBroken) throw new Error('keystore broken');
    mockSecure[service] = value;
  },
  getGenericPassword: async ({ service }: any) => (mockSecure[service] ? { password: mockSecure[service] } : false),
  resetGenericPassword: async ({ service }: any) => { delete mockSecure[service]; },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: async (key: string, value: string) => { mockPlain[key] = value; },
    getItem: async (key: string) => mockPlain[key] ?? null,
    removeItem: async (key: string) => { delete mockPlain[key]; },
  },
}));

import { storage } from '../src/service/utils/storage';
import { validateSession } from '../src/service/validation';
import tripReducer, { setActiveTrips } from '../src/redux/tripSlice';
import notificationReducer, { addNotification } from '../src/redux/notificationSlice';
import { logout } from '../src/redux/userSlice';

const token = (secondsFromNow: number) => {
  const encode = (value: object) => (globalThis as any).btoa(JSON.stringify(value));
  return `${encode({ alg: 'none' })}.${encode({ exp: Math.floor(Date.now() / 1000) + secondsFromNow })}.x`;
};
const reply = (status: number, body: object = {}) => async () => ({
  ok: status < 400,
  status,
  json: async () => body,
});

beforeEach(async () => {
  mockState.secureBroken = false;
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await storage.clearAll();
});

describe('token storage', () => {
  test('tokens are not left in unencrypted storage', async () => {
    await storage.setAccessToken('a');
    expect(await storage.getAccessToken()).toBe('a');
    expect(mockPlain).toEqual({});
  });

  test('copies left by older versions are moved to secure storage', async () => {
    mockPlain.ACCESS_TOKEN = 'old';
    await storage.secureLegacyTokens();
    expect(mockPlain).toEqual({});
    expect(await storage.getAccessToken()).toBe('old');
  });

  test('login still works when secure storage is broken', async () => {
    mockState.secureBroken = true;
    await storage.setAccessToken('a');
    expect(await storage.getAccessToken()).toBe('a');
  });
});

describe('expired login', () => {
  beforeEach(async () => {
    await storage.setAccessToken(token(-60));
    await storage.setRefreshToken(token(3600));
  });

  test.each([
    ['no internet', async () => { throw new TypeError('Network request failed'); }, 'NETWORK_ERROR'],
    ['a server error', reply(503), 'NETWORK_ERROR'],
    ['a rejected refresh token', reply(401), 'TOKEN_EXPIRED'],
  ])('%s', async (_, fetchMock, code) => {
    (globalThis as any).fetch = jest.fn(fetchMock as any);
    expect((await validateSession()).code).toBe(code);
  });
});

test('logging out clears the previous user\'s trips and notifications', () => {
  const trips = tripReducer(undefined, setActiveTrips([{ trip_id: '1' } as any]));
  const notes = notificationReducer(undefined, addNotification({ messageId: '1' }));
  expect(tripReducer(trips, logout()).activeTrips).toEqual([]);
  expect(notificationReducer(notes, logout()).notifications).toEqual([]);
});
