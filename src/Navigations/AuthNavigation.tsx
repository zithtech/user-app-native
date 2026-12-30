import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import {
  LoginScreen_Nav,
  OTPScreen_Nav,
  OTPSuccessScreen_Nav,
  SignUpScreen_Nav,
  WelcomeScreen_Nav,
  SuspensionScreen_Nav,
  TermsAndConditions_Nav,
  PrivacyPolicy_Nav,
} from './navigations';
import WelcomeScreen from '../Screens/Auth/WelcomeScreen';
import LoginScreen from '../Screens/Auth/LoginScreen';
import OTPScreen from '../Screens/Auth/OTPScreen';
import SignUpScreen from '../Screens/Auth/SignUpScreen';
import OTPSuccessScreen from '../Screens/Auth/OTPSuccessScreen';
import SuspensionScreen from '../Screens/Auth/SuspensionScreen';
import TermsAndConditionsScreen from '../Screens/Auth/TermsAndConditionsScreen';
import PrivacyPolicyScreen from '../Screens/Auth/PrivacyPolicyScreen';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';

const AuthNavigation: React.FC<ScreenProps> = () => {
  const suspensionData = useSelector((state: RootState) => state.userSlice.suspensionData);
  const Stack = createStackNavigator();

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={suspensionData ? SuspensionScreen_Nav : WelcomeScreen_Nav}
    >
      <Stack.Screen name={WelcomeScreen_Nav} component={WelcomeScreen} />
      <Stack.Screen name={LoginScreen_Nav} component={LoginScreen} />
      <Stack.Screen name={OTPScreen_Nav} component={OTPScreen} />
      <Stack.Screen name={OTPSuccessScreen_Nav} component={OTPSuccessScreen} />
      <Stack.Screen name={SignUpScreen_Nav} component={SignUpScreen} />
      <Stack.Screen name={SuspensionScreen_Nav} component={SuspensionScreen} />
      <Stack.Screen name={TermsAndConditions_Nav} component={TermsAndConditionsScreen} />
      <Stack.Screen name={PrivacyPolicy_Nav} component={PrivacyPolicyScreen} />
    </Stack.Navigator>
  );
};

export default AuthNavigation;
