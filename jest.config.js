module.exports = {
  preset: 'react-native',
  // Redux Toolkit and its dependencies ship ES modules, which Jest must transform.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@reduxjs/toolkit|jwt-decode|immer|react-redux|redux|redux-thunk|reselect)/)',
  ],
};
