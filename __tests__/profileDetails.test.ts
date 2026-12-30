const mockRequests: { url: string; body: any }[] = [];
jest.mock('../src/service/baseQueryWithReauth', () => ({
  baseQueryWithReauth: async (args: any) => {
    mockRequests.push({ url: args.url, body: args.body });
    return { data: { success: true, data: args.body } };
  },
}));

import { combineReducers, configureStore } from '@reduxjs/toolkit';
import userReducer, { setUser } from '../src/redux/userSlice';
import { userApi } from '../src/service/userApi';
import { changesFrom, checkProfile, dayOf, formFromUser, nextEditDate, saveProblem } from '../src/utils/profileDetails';

const user = {
  id: 'u1', first_name: 'Asha', last_name: 'Rao', email: 'asha@example.com', gender: 'Female',
  date_of_birth: '1999-12-31T18:30:00.000Z', profile_url: 'https://files.test/me.jpg',
};
const saved = formFromUser(user);

// The store still has a short timer running when the last save returns.
afterAll(() => new Promise<void>(resolve => setTimeout(resolve, 100)));

const save = async (signedIn: any, changes: any) => {
  mockRequests.length = 0;
  const store = configureStore({
    reducer: combineReducers({ userSlice: userReducer, [userApi.reducerPath]: userApi.reducer }),
    middleware: getDefault => getDefault().concat(userApi.middleware) as any,
  });
  store.dispatch(setUser(signedIn));
  await store.dispatch(userApi.endpoints.updateUser.initiate({ id: 'u1', ...changes }) as any);
  return mockRequests[0];
};

test('saving one detail keeps the photo', async () => {
  expect(await save(user, { gender: 'male' })).toEqual({
    url: '/users/update/u1', body: { gender: 'male', profile_url: user.profile_url },
  });
});

test('removing the photo still removes it', async () => {
  expect((await save(user, { profile_url: '' })).body).toEqual({ profile_url: '' });
});

test('someone without a last name can save other details', async () => {
  expect((await save({ ...user, last_name: null }, { gender: 'male' })).body.last_name).toBe('');
});

test('reads the birthday the same from a server in India or in UTC', () => {
  expect(dayOf('1999-12-31T18:30:00.000Z')).toBe('2000-01-01');
  expect(dayOf('2000-01-01T00:00:00.000Z')).toBe('2000-01-01');
  expect(dayOf('2000-01-01')).toBe('2000-01-01');
  expect(dayOf(null)).toBe('');
});

test('sends only what changed, tidied up', () => {
  expect(changesFrom(saved, saved)).toEqual({});
  expect(changesFrom({ ...saved, firstName: ' Asha ' }, saved)).toEqual({});
  expect(changesFrom({ ...saved, lastName: '', email: ' New@Example.com ' }, saved)).toEqual({ last_name: '', email: 'new@example.com' });
});

test('explains each mistake', () => {
  const nextYear = `${new Date().getFullYear() - 17}-01-01`;
  expect(checkProfile({ firstName: 'Al', lastName: 'R4o', email: 'nope', dob: nextYear, gender: '' }, saved)).toEqual({
    firstName: 'Use at least 3 letters', lastName: 'Use letters only', email: 'Enter a valid email',
    dob: 'You must be at least 18 years old', gender: 'Select your gender',
  });
});

test('an older detail that breaks today’s rules does not block another change', () => {
  const old = formFromUser({ ...user, first_name: 'Om', email: null });
  expect(checkProfile({ ...old, gender: 'other' }, old)).toEqual({});
});

test('explains why the server refused', () => {
  expect(saveProblem({ status: 'FETCH_ERROR' })).toMatch(/internet/);
  expect(saveProblem({ status: 500, data: { message: 'duplicate key value violates unique constraint' } })).toMatch(/already used/);
  expect(saveProblem({ status: 400, data: { error: { details: { body: ['Please enter a valid email address'] } } } })).toBe('Please enter a valid email address');
  expect(saveProblem({ status: 500, data: { message: 'boom', error: { details: 'boom' } } })).toMatch(/our side/);
});

test('details open again 7 days after the last save', () => {
  const at = (time: string) => new Date(time).getTime();
  const last = '2026-12-29T10:00:00.000Z';
  expect(nextEditDate([null, undefined])).toBeNull();
  expect(nextEditDate([last], at('2027-01-05T09:59:00.000Z'))).toEqual(new Date('2027-01-05T10:00:00.000Z'));
  expect(nextEditDate([last], at('2027-01-05T10:00:00.000Z'))).toBeNull();
  // Whichever of the phone and the server remembers the later save counts.
  expect(nextEditDate(['2026-12-01T10:00:00.000Z', last], at('2026-12-30T10:00:00.000Z'))).toEqual(new Date('2027-01-05T10:00:00.000Z'));
});
