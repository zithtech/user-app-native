import { EMAIL_REGEX } from './email';
import { forServer } from './places';

/** What the customer can change about themselves. `dob` is YYYY-MM-DD. */
export interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  dob: string;
  gender: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileForm, string>>;

const MIN_AGE = 18;
const HALF_DAY = 12 * 60 * 60 * 1000;
const EDIT_WAIT = 14 * HALF_DAY;

/**
 * The server clears the photo when a save doesn't mention it, and fails when it doesn't mention
 * a last name that was never set. Repeat both so that saving one detail leaves the others alone.
 */
export const keepSavedDetails = (details: Record<string, any>, user: any): Record<string, any> => {
  const changes = details.favourite_places ? { ...details, favourite_places: forServer(details.favourite_places) } : details;
  if (!user) return changes;
  return {
    ...(user.profile_url ? { profile_url: user.profile_url } : {}),
    ...(user.last_name ? {} : { last_name: '' }),
    ...changes,
  };
};

/** The server sends midnight in its own time zone, which can fall on the day before in UTC. */
export const dayOf = (value: unknown): string => {
  const raw = String(value ?? '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const time = raw ? new Date(raw).getTime() : NaN;
  return isNaN(time) ? '' : new Date(time + HALF_DAY).toISOString().slice(0, 10);
};

export const toDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const fromDay = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

export const latestBirthday = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - MIN_AGE);
  return date;
};

export const formFromUser = (user: any): ProfileForm => ({
  firstName: user?.first_name || '',
  lastName: user?.last_name || '',
  email: user?.email || '',
  dob: dayOf(user?.date_of_birth),
  gender: (user?.gender || '').toLowerCase(),
});

const FIELDS: Record<keyof ProfileForm, string> = {
  firstName: 'first_name',
  lastName: 'last_name',
  email: 'email',
  dob: 'date_of_birth',
  gender: 'gender',
};

const clean = (key: keyof ProfileForm, value: string) => {
  const text = value.trim().replace(/\s+/g, ' ');
  return key === 'email' ? text.toLowerCase() : text;
};

const isChanged = (key: keyof ProfileForm, form: ProfileForm, saved: ProfileForm) =>
  clean(key, form[key]) !== clean(key, saved[key]);

/** Only what differs from the saved details, named as the server expects. */
export const changesFrom = (form: ProfileForm, saved: ProfileForm): Record<string, string> =>
  Object.fromEntries(
    (Object.keys(FIELDS) as (keyof ProfileForm)[])
      .filter(key => isChanged(key, form, saved))
      .map(key => [FIELDS[key], clean(key, form[key])]),
  );

const CHECKS: Record<keyof ProfileForm, (value: string) => string | null> = {
  firstName: value => {
    if (!value) return 'Enter your first name';
    if (value.length < 3) return 'Use at least 3 letters';
    return /^[a-zA-Z ]+$/.test(value) ? null : 'Use letters only';
  },
  lastName: value => (/^[a-zA-Z ]*$/.test(value) ? null : 'Use letters only'),
  email: value => {
    if (!value) return 'Enter your email';
    return EMAIL_REGEX.test(value) ? null : 'Enter a valid email';
  },
  dob: value => (value && fromDay(value) <= latestBirthday() ? null : `You must be at least ${MIN_AGE} years old`),
  gender: value => (value ? null : 'Select your gender'),
};

/** Checks only what was changed, so an older detail never blocks saving another. */
export const checkProfile = (form: ProfileForm, saved: ProfileForm): ProfileErrors => {
  const errors: ProfileErrors = {};
  (Object.keys(CHECKS) as (keyof ProfileForm)[]).forEach(key => {
    const problem = isChanged(key, form, saved) && CHECKS[key](clean(key, form[key]));
    if (problem) errors[key] = problem;
  });
  return errors;
};

/**
 * Details can be changed once every 7 days. Given when they were last saved, as far as the phone
 * and the server know, returns when they open again, or null if they can be changed now.
 */
export const nextEditDate = (savedAt: (string | null | undefined)[], now = Date.now()): Date | null => {
  const last = Math.max(0, ...savedAt.map(time => (time && new Date(time).getTime()) || 0));
  return last + EDIT_WAIT > now ? new Date(last + EDIT_WAIT) : null;
};

/** What to tell the customer when the server refuses a save. */
export const saveProblem = (error: any): string => {
  if (error?.status === 'FETCH_ERROR' || error?.status === 'TIMEOUT_ERROR') {
    return 'Check your internet connection and try again.';
  }
  const message = String(error?.data?.message || '');
  if (/duplicate|already (exists|used|registered)/i.test(message)) {
    return 'That email is already used by another account.';
  }
  const detail = Object.values(error?.data?.error?.details ?? {}).flat()[0];
  if (error?.status === 400 && typeof detail === 'string' && detail.length > 1) return detail;
  return 'Something went wrong on our side. Please try again.';
};
