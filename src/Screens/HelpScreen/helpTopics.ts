import {
  AboutVdriveScreen_Nav,
  BillingReportsScreen_Nav,
  FavouritelocationScreens_Nav,
  OffersScreen_Nav,
  PenaltiesScreen_Nav,
  ProfilescreenComponents_Nav,
  ProfileUpdateScreen_Nav,
  ReferAndEarnScreen_Nav,
  SafetyScreen_Nav,
  ScheduledTripsList_Nav,
  SettingsScreen_Nav,
} from '../../Navigations/navigations';

export interface Question {
  id: string;
  question: string;
  answer: string;
  /** Takes them to the page the answer talks about, or to the chat when there is no page. */
  link?: { label: string; screen?: string; params?: object };
}

export interface Topic {
  id: string;
  title: string;
  icon: string;
  color: string;
  darkColor: string;
  questions: Question[];
}

const inProfile = (screen: string) => ({ screen: ProfilescreenComponents_Nav, params: { screen } });

const CHAT = { label: 'Chat with us' };

/** Only say here what the app really does. */
export const TOPICS: Topic[] = [
  {
    id: 'booking',
    title: 'Booking',
    icon: 'steering',
    color: '#2563EB',
    darkColor: '#60A5FA',
    questions: [
      {
        id: 'book',
        question: 'How do I book a driver?',
        answer: 'On Home, set your pickup and destination, add your car, then choose a driver and confirm. The driver comes to you and drives your own car.',
      },
      {
        id: 'later',
        question: 'Can I book for later?',
        answer: 'Yes. Choose Schedule on Home, then pick your date and time.',
      },
      {
        id: 'own-car',
        question: 'Do I need my own car?',
        answer: 'Yes. T2Drive gives you a driver, not a taxi. The driver drives your own car.',
      },
      {
        id: 'trip-types',
        question: 'Which trip type should I choose?',
        answer: 'One way is for a single drop under 4 hours. Round trip is for 2 to 12 hours, and your driver waits and drives you back. Outstation is for another city, up to 5 days.',
      },
      {
        id: 'driver-types',
        question: 'What is the difference between Basic, Elite and Premium drivers?',
        answer: 'Basic has the lowest fare and suits errands. Elite suits highways, night drives and SUVs. Premium suits luxury cars, weddings and business guests.',
      },
      {
        id: 'places',
        question: 'Can I save my home and work address?',
        answer: 'Yes. Save them once, then pick them quickly when you book.',
        link: { label: 'Open Saved places', screen: FavouritelocationScreens_Nav },
      },
    ],
  },
  {
    id: 'trips',
    title: 'My trip',
    icon: 'map-marker-path',
    color: '#C2570C',
    darkColor: '#FB923C',
    questions: [
      {
        id: 'where',
        question: 'Where is my driver?',
        answer: 'Open your trip from Home. The map shows where your driver is, and you can call or message them from there.',
      },
      {
        id: 'contact',
        question: 'How do I call or message my driver?',
        answer: 'Use the call and message buttons on your trip page once a driver has accepted.',
      },
      {
        id: 'share',
        question: 'Can I share my trip with family?',
        answer: 'Yes. Tap Share Trip on your trip page and choose who to send it to.',
      },
      {
        id: 'upcoming',
        question: 'Where are my scheduled trips?',
        answer: 'Your next one shows on Home. You can also open the full list here.',
        link: { label: 'See scheduled trips', screen: ScheduledTripsList_Nav },
      },
      {
        id: 'otp',
        question: 'When do I share my OTP?',
        answer: 'Only when the driver is with you and matches the name and photo in the app.',
      },
      {
        id: 'unsafe',
        question: 'What if I feel unsafe?',
        answer: 'Tap SOS on your trip page to alert our safety team or call 112.',
        link: { label: 'Open Safety', screen: SafetyScreen_Nav },
      },
      {
        id: 'lost',
        question: 'I left something in my car or with the driver. What do I do?',
        answer: 'Check your car first. If you still need help, tell us in chat and choose Lost an item.',
        link: CHAT,
      },
      {
        id: 'complaint',
        question: 'How do I report a problem with a driver?',
        answer: 'Tell us in chat what happened and when the trip was.',
        link: CHAT,
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    icon: 'credit-card-outline',
    color: '#047857',
    darkColor: '#34D399',
    questions: [
      {
        id: 'pay',
        question: 'How can I pay?',
        answer: 'After the trip, pay online with a UPI app such as Google Pay or PhonePe, or give cash to your driver.',
      },
      {
        id: 'fare',
        question: 'How is my fare worked out?',
        answer: 'It is based on the travel time and the driver’s pickup allowance, plus any taxes. Trips with an overnight stop may also have a day halt charge.',
      },
      {
        id: 'changed',
        question: 'Why is my final fare different from the estimate?',
        answer: 'The estimate uses the expected travel time. The final fare uses the actual time, plus any day halt charge.',
      },
      {
        id: 'failed',
        question: 'Money left my bank but the payment failed. What now?',
        answer: 'Do not pay again yet. Check your bank statement, then send us the payment details in chat. Never share your UPI PIN or bank OTP.',
        link: CHAT,
      },
      {
        id: 'receipt',
        question: 'Where are my receipts?',
        answer: 'They are in Bills and reports. Open a bill to see its fare breakdown and receipt.',
        link: { label: 'Open Bills and reports', screen: BillingReportsScreen_Nav },
      },
    ],
  },
  {
    id: 'cancel',
    title: 'Cancelling',
    icon: 'calendar-remove',
    color: '#DC2626',
    darkColor: '#F87171',
    questions: [
      {
        id: 'cancel',
        question: 'How do I cancel a trip?',
        answer: 'Open the trip, tap the cancel button and choose a reason.',
      },
      {
        id: 'fee',
        question: 'Will I pay a cancellation fee?',
        answer: 'Cancelling is free for a short time after a driver accepts. After that, a fee may apply. You can see any fee or refund in the app.',
        link: { label: 'See fees and refunds', screen: PenaltiesScreen_Nav },
      },
      {
        id: 'unpaid',
        question: 'What if I have an unpaid cancellation fee?',
        answer: 'Pay it online with UPI, card or net banking. You can book again once it is paid.',
        link: { label: 'See fees and refunds', screen: PenaltiesScreen_Nav },
      },
      {
        id: 'scheduled-cancel',
        question: 'How do I cancel a scheduled trip?',
        answer: 'Open it from your scheduled trips, then cancel it there. Do this as early as you can.',
        link: { label: 'See scheduled trips', screen: ScheduledTripsList_Nav },
      },
      {
        id: 'why-fee',
        question: 'I was charged a fee by mistake. What do I do?',
        answer: 'Tell us in chat which trip it was and why you cancelled, and our team can check it.',
        link: CHAT,
      },
    ],
  },
  {
    id: 'offers',
    title: 'Offers',
    icon: 'ticket-percent-outline',
    color: '#7C3AED',
    darkColor: '#A78BFA',
    questions: [
      {
        id: 'code',
        question: 'How do I use an offer code?',
        answer: 'Copy the code, book a driver, then tap Offers on the fare page and apply it before you confirm.',
        link: { label: 'See my offers', screen: OffersScreen_Nav },
      },
      {
        id: 'code-fails',
        question: "Why doesn't my code work?",
        answer: 'It may have ended, already been used, or need a higher fare. Open the offer to see its rules.',
        link: { label: 'See my offers', screen: OffersScreen_Nav },
      },
      {
        id: 'refer',
        question: 'How do I earn by inviting friends?',
        answer: 'Share your referral code. You get ₹100 when your friend completes a ride, and they get ₹50 off their first one.',
        link: { label: 'Refer a friend', ...inProfile(ReferAndEarnScreen_Nav) },
      },
      {
        id: 'refer-when',
        question: 'When do I get my referral money?',
        answer: 'After your friend signs up with your code and completes their first ride.',
        link: { label: 'Refer a friend', ...inProfile(ReferAndEarnScreen_Nav) },
      },
    ],
  },
  {
    id: 'account',
    title: 'Account',
    icon: 'account-circle-outline',
    color: '#0E7490',
    darkColor: '#22D3EE',
    questions: [
      {
        id: 'details',
        question: 'How do I change my details?',
        answer: 'Open Edit profile. You can change your name, email, date of birth and gender once every 7 days.',
        link: { label: 'Edit profile', ...inProfile(ProfileUpdateScreen_Nav) },
      },
      {
        id: 'phone',
        question: 'Can I change my mobile number?',
        answer: 'You can’t change it in the app. Ask our team in chat.',
        link: CHAT,
      },
      {
        id: 'contacts',
        question: 'How do I add an emergency contact?',
        answer: 'Open Safety and add someone you trust. Our team can call them for you.',
        link: { label: 'Open Safety', screen: SafetyScreen_Nav },
      },
      {
        id: 'dark',
        question: 'How do I turn on dark mode?',
        answer: 'Open Settings, then choose light, dark or the same as your phone.',
        link: { label: 'Open Settings', ...inProfile(SettingsScreen_Nav) },
      },
      {
        id: 'delete',
        question: 'How do I delete my account?',
        answer: 'Open Settings, then About T2Drive, and tap Delete account at the bottom. You have 30 days to log back in and cancel the request.',
        link: { label: 'Open About T2Drive', screen: AboutVdriveScreen_Nav },
      },
    ],
  },
];

/** Every question whose words include all the words typed. */
export const findQuestions = (search: string): Question[] => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return TOPICS.flatMap(topic =>
    topic.questions.filter(({ question, answer }) => {
      const text = `${topic.title} ${question} ${answer}`.toLowerCase();
      return words.every(word => text.includes(word));
    }),
  );
};
