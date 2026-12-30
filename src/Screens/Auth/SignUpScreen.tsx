import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  Keyboard,
  KeyboardAvoidingView,
  StyleSheet,
  ScrollView,
  ToastAndroid,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

import { OTPScreen_Nav, TabNavigation_Nav, TermsAndConditions_Nav, PrivacyPolicy_Nav, LoginScreen_Nav } from '../../Navigations/navigations';
import { hS, vS, mS } from '../../lib/responsive';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer';
import DateTimePickerComponent from '../../Components/DateTimePicker';
import {
  AuthField,
  AuthHeader,
  AuthLink,
  BRAND,
  FONT_CAP,
  FieldLabel,
  FieldMessage,
  PhoneField,
  PrimaryButton,
  authStyles,
  useAuthPalette,
} from './AuthUI';

// --- Redux & API ---
import { setUser } from '../../redux/userSlice';
import { getDeviceId } from '../../service/utils/device';
import { useSignUpMutation, useUpdateUserMutation } from '../../service/userApi';
import { useRequestOtpMutation } from '../../service/authApi';
import { RootState } from '../../redux/store';
import { OnboardingStatus } from '../../enums/user.enum';
import { EMAIL_REGEX, getEmailTypoError } from '../../utils/email';
import { usePreValidateReferralCodeMutation } from '../../service/referralApi';

// The server may return the number with its country code.
const toLocalNumber = (phone?: string) => (phone || '').replace(/[^0-9]/g, '').slice(-10);

const SignUpScreen: React.FC<any> = ({ navigation }) => {
  const [signUp, { isLoading: signUpLoading }] = useSignUpMutation();
  const [updateUser, { isLoading: updateLoading }] = useUpdateUserMutation();
  const [requestOtp] = useRequestOtpMutation();
  const [preValidateReferral, { isLoading: isValidatingReferral }] = usePreValidateReferralCodeMutation();

  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { palette } = useAuthPalette();
  const localuser = useSelector((state: RootState) => state.userSlice.user);

  // --- State ---
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [firstName, setFirstName] = useState(localuser?.first_name || '');
  const [lastName, setLastName] = useState(localuser?.last_name || '');
  const [mobileNumber, setMobileNumber] = useState(toLocalNumber(localuser?.phone_number));
  const countryCode = '+91';
  const [email, setEmail] = useState(localuser?.email || '');
  const [dob, setDOB] = useState(localuser?.date_of_birth ? String(localuser.date_of_birth).split('T')[0] : '');
  const [isManualDob, setIsManualDob] = useState(false);
  const [dobText, setDobText] = useState(
    localuser?.date_of_birth ? String(localuser.date_of_birth).split('T')[0].split('-').reverse().join(' / ') : ''
  );
  const dobInputRef = useRef<TextInput>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [deviceid, setDeviceid] = useState('');
  const [gender, setGender] = useState(localuser?.gender ? localuser.gender.toLowerCase() : '');
  const [showValidation, setShowValidation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [isReferralApplied, setIsReferralApplied] = useState(false);
  const [referralError, setReferralError] = useState('');
  const [showReferral, setShowReferral] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  const options = [
    { label: 'Male', value: 'male' },
    { label: 'Female', value: 'female' },
    { label: 'Other', value: 'other' },
  ];

  const minDate = new Date();
  minDate.setFullYear(minDate.getFullYear() - 100);
  const maxDate = new Date(); // Future dates should not be accepted

  const getDobDate = (): Date => {
    if (dob) {
      const parts = dob.split('-');
      if (parts.length === 3) {
        const y = Number(parts[0]);
        const m = Number(parts[1]) - 1;
        const d = Number(parts[2]);
        const parsed = new Date(y, m, d);
        if (!isNaN(parsed.getTime())) return parsed;
      }
    }
    return new Date(2000, 0, 1);
  };

  const isUnderage = useMemo(() => {
    if (!dob) return false;
    const parts = dob.split('-');
    if (parts.length !== 3) return false;
    const birthDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age < 18;
  }, [dob]);

  const handleDateTextChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    let formatted = cleaned;

    if (cleaned.length > 4) {
      formatted = `${cleaned.substring(0, 2)} / ${cleaned.substring(2, 4)} / ${cleaned.substring(4, 8)}`;
    } else if (cleaned.length > 2) {
      formatted = `${cleaned.substring(0, 2)} / ${cleaned.substring(2, 4)}`;
    }

    setDobText(formatted);

    if (formatted.length === 14) { // "DD / MM / YYYY"
      const parts = formatted.split(' / ');
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);

      const parsedDate = new Date(year, month, day);

      if (
        parsedDate.getFullYear() === year &&
        parsedDate.getMonth() === month &&
        parsedDate.getDate() === day
      ) {
        setDOB(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
      } else {
        setDOB('');
      }
    } else {
      setDOB('');
    }
  };

  const handleEnableManualDob = () => {
    setIsManualDob(true);
    setTimeout(() => {
      dobInputRef.current?.focus();
    }, 100);
  };

  const handleDisableManualDob = () => {
    setIsManualDob(false);
    Keyboard.dismiss();
    setShowDatePicker(true);
  };

  const setAndFormatDate = (date: Date) => {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    setDobText(`${dd} / ${mm} / ${yyyy}`);
    setDOB(`${yyyy}-${mm}-${dd}`);
    setIsManualDob(false);
  };

  useEffect(() => {
    if (!localuser) return;
    if (localuser.first_name && !firstName) setFirstName(localuser.first_name);
    if (localuser.last_name && !lastName) setLastName(localuser.last_name);
    if (localuser.phone_number && !mobileNumber) setMobileNumber(toLocalNumber(localuser.phone_number));
    if (localuser.email && !email) setEmail(localuser.email);
    if (localuser.gender && !gender) setGender(localuser.gender.toLowerCase());
    if (localuser.date_of_birth && !dob) {
      const d = String(localuser.date_of_birth).split('T')[0];
      setDOB(d);
      setDobText(d.split('-').reverse().join(' / '));
    }
  }, [localuser]);

  useEffect(() => {
    const loadId = async () => {
      const DeviceId = await getDeviceId();
      setDeviceid(DeviceId);
    };
    loadId();
  }, []);

  // --- Logic ---
  const handleSignUp = async () => {
    // 1. Validate required fields with specific error messages
    if (!firstName || !mobileNumber || !mobileValidation.valid || !EMAIL_REGEX.test(email) || !!getEmailTypoError(email) || !dob || isUnderage || !gender || !agreedToTerms) {
      setShowValidation(true);
      let errorMsg = "Please fill all required fields correctly.";
      if (!agreedToTerms) {
        errorMsg = "Please agree to the Terms & Conditions.";
      } else if (!firstName.trim()) {
        errorMsg = "Please enter your First Name.";
      } else if (!mobileNumber) {
        errorMsg = "Please enter your Mobile Number.";
      } else if (!mobileValidation.valid) {
        errorMsg = mobileValidation.message || "Please enter a valid 10-digit mobile number.";
      } else if (!email.trim()) {
        errorMsg = "Please enter your Email address.";
      } else if (!EMAIL_REGEX.test(email.trim())) {
        errorMsg = "Please enter a valid Email address.";
      } else if (getEmailTypoError(email)) {
        errorMsg = getEmailTypoError(email) as string;
      } else if (!gender) {
        errorMsg = "Please select your Gender.";
      } else if (!dob) {
        errorMsg = "Please select or enter your Date of Birth.";
      } else if (isUnderage) {
        errorMsg = "You must be at least 18 years old to create an account.";
      }

      if (Platform.OS === 'android') {
        ToastAndroid.show(errorMsg, ToastAndroid.SHORT);
      } else {
        Alert.alert('Required Fields', errorMsg);
      }
      return;
    }

    if (dob) {
      const selectedDate = new Date(dob);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (isNaN(selectedDate.getTime()) || selectedDate > today) {
        setShowValidation(true);
        const msg = "Date of Birth cannot be in the future.";
        if (Platform.OS === 'android') {
          ToastAndroid.show(msg, ToastAndroid.SHORT);
        } else {
          Alert.alert('Validation Error', msg);
        }
        return;
      }
    }

    if (firstName.trim().length < 3 || firstName.trim().length > 30) {
      setShowValidation(true);
      const msg = "First Name must be between 3 and 30 characters.";
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        Alert.alert('Validation Error', msg);
      }
      return;
    }

    if (/[^a-zA-Z\s]/.test(firstName.trim())) {
      setShowValidation(true);
      const msg = "First Name should not contain numbers or special characters.";
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        Alert.alert('Validation Error', msg);
      }
      return;
    }

    if (lastName && lastName.trim() && (lastName.trim().length < 1 || lastName.trim().length > 30)) {
      setShowValidation(true);
      const msg = "Last Name must be under 30 characters.";
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        Alert.alert('Validation Error', msg);
      }
      return;
    }

    if (lastName && lastName.trim() && /[^a-zA-Z\s]/.test(lastName.trim())) {
      setShowValidation(true);
      const msg = "Last Name should not contain numbers or special characters.";
      if (Platform.OS === 'android') {
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        Alert.alert('Validation Error', msg);
      }
      return;
    }

    // 2. Ensure deviceId is populated
    let currentDeviceId = deviceid;
    if (!currentDeviceId) {
      try {
        currentDeviceId = await getDeviceId();
        setDeviceid(currentDeviceId);
      } catch (devErr) {
        currentDeviceId = 'unknown-device-' + Date.now();
      }
    }

    setIsSubmitting(true);

    const userId = localuser?.id;
    if (!userId) {
      const payload = {
        first_name: firstName.trim(),
        last_name: lastName ? lastName.trim() : '',
        phone_number: mobileNumber.trim(),
        role: 'customer',
        device_id: currentDeviceId,
        email: email.trim().toLowerCase(),
        date_of_birth: dob || null,
        gender: gender,
        onboarding_status: OnboardingStatus.PROFILE_COMPLETED,
        referral_code: isReferralApplied && referralCode.trim() ? referralCode.trim() : undefined,
      };

      try {
        const response: any = await signUp(payload).unwrap();

        if (response?.success || response?.statusCode === 201 || response?.data) {
          // 1. Show confirmation message
          if (Platform.OS === 'android') {
            ToastAndroid.show('Successfully Registered', ToastAndroid.SHORT);
          }

          // 2. Keep the typed details, but not the account id: an id in Redux means
          // "logged in" and triggers authenticated requests. The verified user and
          // tokens are saved together once the OTP is confirmed (useVerifyOtp).
          dispatch(setUser({
            first_name: payload.first_name,
            last_name: payload.last_name,
            phone_number: payload.phone_number,
            email: payload.email,
            gender: payload.gender,
            date_of_birth: payload.date_of_birth,
          }));

          // 3. Request OTP for mobile verification
          try {
            const res: any = await requestOtp({
              phone_number: mobileNumber.trim(),
              role: 'customer',
              device_id: currentDeviceId,
              allow_new_device: true,
            }).unwrap();

            if (Platform.OS === 'android') {
              ToastAndroid.show('OTP Sent Successfully', ToastAndroid.SHORT);
            }

            navigation.navigate(OTPScreen_Nav, {
              OTPdata: res?.data,
              userData: { phone_number: mobileNumber.trim() },
              device_id: currentDeviceId,
            });
          } catch (otpErr: any) {
            console.error('OTP request error after signup:', otpErr);
            Alert.alert(
              'Successfully Registered!',
              'Your account has been created. Click Verify to request your OTP code.',
              [
                {
                  text: 'Verify Mobile',
                  onPress: () => {
                    navigation.navigate(OTPScreen_Nav, {
                      OTPdata: null,
                      userData: { phone_number: mobileNumber.trim() },
                      device_id: currentDeviceId,
                    });
                  },
                },
                {
                  text: 'Go to Login',
                  onPress: () => navigation.navigate(LoginScreen_Nav),
                },
              ]
            );
          }
        } else {
          const errorMsg = response?.message || 'Registration failed. Please check your details and try again.';
          Alert.alert('Registration Failed', errorMsg);
        }
      } catch (err: any) {
        console.error('Sign up error:', err);
        const status = err?.status || err?.data?.statusCode;
        const serverMessage = err?.data?.message || err?.data?.error || err?.message;

        if (status === 409 || serverMessage?.toLowerCase()?.includes('already exists') || serverMessage?.toLowerCase()?.includes('duplicate')) {
          Alert.alert(
            'Account Already Exists',
            'An account with this mobile number or email already exists. Please log in instead.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Go to Login',
                onPress: () => navigation.navigate(LoginScreen_Nav),
              },
            ]
          );
        } else if (status === 400 || err?.name === 'ValidationError') {
          Alert.alert('Invalid Details', serverMessage || 'Please check your information and try again.');
        } else {
          Alert.alert(
            'Registration Failed',
            serverMessage || 'Could not complete registration. Please check your internet connection and try again.'
          );
        }
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Existing user updating profile
      const payload = {
        id: userId,
        first_name: firstName.trim(),
        last_name: lastName ? lastName.trim() : '',
        phone_number: mobileNumber.trim(),
        role: 'customer',
        device_id: currentDeviceId,
        email: email.trim().toLowerCase(),
        date_of_birth: dob || null,
        gender: gender,
        onboarding_status: OnboardingStatus.COMPLETED,
        referral_code: isReferralApplied && referralCode.trim() ? referralCode.trim() : undefined,
      };

      try {
        const response: any = await updateUser(payload).unwrap();
        if (response?.success || response?.data) {
          if (Platform.OS === 'android') {
            ToastAndroid.show('Profile Updated Successfully', ToastAndroid.SHORT);
          }
          dispatch(setUser({
            ...(localuser || {}),
            ...(response?.data || payload),
            onboarding_status: OnboardingStatus.COMPLETED,
          }));
          navigation.replace(TabNavigation_Nav);
        } else {
          Alert.alert('Update Failed', response?.message || 'Could not update profile.');
        }
      } catch (err: any) {
        console.error('Update profile error:', err);
        const serverMessage = err?.data?.message || err?.data?.error || err?.message || 'Profile update failed. Please try again.';
        Alert.alert('Update Failed', serverMessage);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const validateMobile = (number: string, code: string) => {
    if (!number) return { valid: false, message: "Enter your mobile number" };

    // India specific
    if (code === '+91') {
      if (number.startsWith('0')) return { valid: false, message: "Mobile number cannot start with zero" };
      if (number.length !== 10) return { valid: false, message: "Mobile number must be 10 digits" };
      return { valid: true };
    }

    // USA / Canada
    if (code === '+1') {
      if (number.length !== 10) return { valid: false, message: "Mobile number must be 10 digits" };
      return { valid: true };
    }

    // UK
    if (code === '+44') {
      if (number.length !== 10) return { valid: false, message: "Mobile number must be 10 digits" };
      return { valid: true };
    }

    // Default E.164 check (7-15 digits)
    if (number.length < 7 || number.length > 15) {
      return { valid: false, message: "Mobile number must be 7-15 digits" };
    }

    return { valid: true };
  };


  const handleApplyReferral = async () => {
    if (!referralCode.trim()) {
      setReferralError('Please enter a referral code');
      return;
    }

    try {
      const response = await preValidateReferral({ code: referralCode }).unwrap();
      if (response.success) {
        setIsReferralApplied(true);
        setReferralError('');
        ToastAndroid.show('Referral Code Applied!', ToastAndroid.SHORT);
      } else {
        setIsReferralApplied(false);
        setReferralError(response.error || 'Invalid referral code');
      }
    } catch (err: any) {
      setIsReferralApplied(false);
      setReferralError(err?.data?.error || 'Validation failed');
    }
  };

  const mobileValidation = validateMobile(mobileNumber, countryCode);
  const isBusy = isSubmitting || signUpLoading || updateLoading;
  const isCompletingProfile = !!localuser?.id;

  // These mirror the checks in handleSignUp. "Required" and length errors wait
  // for a submit; wrong characters show straight away.
  const getNameError = (name: string, min: number, required: boolean) => {
    const length = name.trim().length;
    if (/[^a-zA-Z\s]/.test(name)) return 'Letters only';
    if (!showValidation) return null;
    if (!length) return required ? 'Enter your first name' : null;
    if (length < min || length > 30) return `Use ${min}–30 letters`;
    return null;
  };

  const getEmailError = () => {
    if (!email.trim()) return showValidation ? 'Enter your email address' : null;
    if (!emailTouched && !showValidation) return null;
    return getEmailTypoError(email) || (EMAIL_REGEX.test(email) ? null : 'Enter a valid email address');
  };

  const getDobError = () => {
    if (dobText.length === 14 && !dob) return 'Enter a valid date';
    if (isUnderage) return 'You must be at least 18 years old';
    return showValidation && !dob ? 'Enter your date of birth' : null;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { paddingTop: insets.top + vS(8), backgroundColor: palette.background }]}
    >
      <AuthHeader />
      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 12) + vS(8) }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ResponsiveContainer maxWidth={560} contentContainerStyle={styles.content}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={FONT_CAP}
            style={[authStyles.title, styles.title, { color: palette.heading }]}
          >
            {isCompletingProfile ? 'Complete your profile' : 'Create your account'}
          </Text>
          <Text
            maxFontSizeMultiplier={FONT_CAP}
            style={[authStyles.body, styles.intro, { color: palette.body }]}
          >
            {isCompletingProfile
              ? 'Add your details to start booking drivers.'
              : 'We’ll send an OTP to verify your mobile number.'}
          </Text>

          <View style={styles.nameRow}>
            <View style={styles.nameCol}>
              <AuthField
                label="First name"
                placeholder="First name"
                value={firstName}
                onChangeText={setFirstName}
                maxLength={30}
                autoCapitalize="words"
                autoComplete="name-given"
                error={getNameError(firstName, 3, true)}
              />
            </View>
            <View style={styles.nameCol}>
              <AuthField
                label="Last name"
                optional
                placeholder="Last name"
                value={lastName}
                onChangeText={setLastName}
                maxLength={30}
                autoCapitalize="words"
                autoComplete="name-family"
                error={getNameError(lastName, 1, false)}
              />
            </View>
          </View>

          <PhoneField
            verified={isCompletingProfile && !!localuser?.phone_number}
            value={mobileNumber}
            onChangeText={setMobileNumber}
            error={showValidation && !mobileValidation.valid ? mobileValidation.message : null}
          />

          <AuthField
            label="Email"
            placeholder="name@example.com"
            value={email}
            onChangeText={setEmail}
            onFocus={() => setEmailTouched(false)}
            onBlur={() => setEmailTouched(true)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            error={getEmailError()}
          />

          <View>
            <AuthField
              label="Date of birth"
              inputRef={dobInputRef}
              value={dobText}
              onChangeText={handleDateTextChange}
              keyboardType="numeric"
              maxLength={14}
              editable={isManualDob}
              placeholder="DD / MM / YYYY"
              error={getDobError()}
              right={
                <TouchableOpacity
                  onPress={isManualDob ? handleDisableManualDob : handleEnableManualDob}
                  style={styles.fieldAction}
                  accessibilityRole="button"
                  accessibilityLabel={isManualDob ? 'Open calendar' : 'Type the date instead'}
                >
                  <MaterialCommunityIcons
                    name={isManualDob ? 'calendar-month-outline' : 'pencil-outline'}
                    size={22}
                    color={palette.link}
                  />
                </TouchableOpacity>
              }
            />
            {/* Tapping the field opens the calendar unless typing is switched on. */}
            {!isManualDob && (
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  setShowDatePicker(true);
                }}
                style={styles.dobOverlay}
                accessibilityRole="button"
                accessibilityLabel="Choose date of birth"
              />
            )}
          </View>

          <View style={styles.group}>
            <FieldLabel label="Gender" />
            <View style={styles.genderRow} accessibilityRole="radiogroup">
              {options.map(item => {
                const isSelected = gender === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={[
                      styles.genderOption,
                      { backgroundColor: palette.field, borderColor: palette.fieldBorder },
                      isSelected && styles.genderSelected,
                    ]}
                    onPress={() => setGender(item.value)}
                    activeOpacity={0.8}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <Text
                      maxFontSizeMultiplier={FONT_CAP}
                      style={[styles.genderText, { color: isSelected ? '#FFFFFF' : palette.heading }]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <FieldMessage text={showValidation && !gender ? 'Select your gender' : null} />
          </View>

          {showReferral ? (
            <AuthField
              label="Referral code"
              optional
              value={referralCode}
              onChangeText={text => {
                setReferralCode(text);
                setIsReferralApplied(false);
                setReferralError('');
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus
              editable={!isReferralApplied}
              error={referralError}
              success={isReferralApplied ? 'Referral code applied' : null}
              right={
                <TouchableOpacity
                  onPress={isReferralApplied ? () => setIsReferralApplied(false) : handleApplyReferral}
                  disabled={!isReferralApplied && (isValidatingReferral || !referralCode.trim())}
                  style={styles.fieldAction}
                  accessibilityRole="button"
                >
                  <Text
                    maxFontSizeMultiplier={FONT_CAP}
                    style={[
                      styles.actionText,
                      { color: referralCode.trim() ? palette.link : palette.placeholder },
                    ]}
                  >
                    {isReferralApplied ? 'Change' : isValidatingReferral ? 'Checking…' : 'Apply'}
                  </Text>
                </TouchableOpacity>
              }
            />
          ) : (
            <TouchableOpacity
              onPress={() => setShowReferral(true)}
              style={styles.referralToggle}
              accessibilityRole="button"
            >
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.actionText, { color: palette.link }]}>
                Have a referral code?
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.termsRow}>
            <TouchableOpacity
              onPress={() => setAgreedToTerms(!agreedToTerms)}
              style={styles.checkbox}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreedToTerms }}
              accessibilityLabel="I agree to the Terms & Conditions and Privacy Policy"
            >
              <MaterialCommunityIcons
                name={agreedToTerms ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={24}
                color={agreedToTerms ? palette.link : palette.placeholder}
              />
            </TouchableOpacity>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.termsText, { color: palette.body }]}>
              I agree to the{' '}
              <Text
                onPress={() => navigation.navigate(TermsAndConditions_Nav)}
                accessibilityRole="link"
                style={[styles.termsLink, { color: palette.link }]}
              >
                Terms & Conditions
              </Text>{' '}
              and{' '}
              <Text
                onPress={() => navigation.navigate(PrivacyPolicy_Nav)}
                accessibilityRole="link"
                style={[styles.termsLink, { color: palette.link }]}
              >
                Privacy Policy
              </Text>
            </Text>
          </View>

          <PrimaryButton
            title={isCompletingProfile ? 'Save and continue' : 'Create account'}
            onPress={handleSignUp}
            loading={isBusy}
          />
          {!isCompletingProfile && (
            <AuthLink
              prompt="Already have an account?"
              action="Log in"
              onPress={() => navigation.navigate(LoginScreen_Nav)}
            />
          )}
        </ResponsiveContainer>
      </ScrollView>

      {showDatePicker && (
        <DateTimePickerComponent
          value={getDobDate()}
          mode={'date'}
          isVisible={showDatePicker}
          onChange={(date: Date) => {
            setAndFormatDate(date);
            setShowDatePicker(false);
          }}
          onClose={() => setShowDatePicker(false)}
          maximumDate={maxDate}
          minimumDate={minDate}
        />
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: hS(24), paddingTop: vS(12) },
  title: { fontSize: mS(30), lineHeight: mS(38), textAlign: 'center' },
  intro: { marginTop: vS(4), marginBottom: vS(22), textAlign: 'center' },
  nameRow: { flexDirection: 'row', gap: 12 },
  nameCol: { flex: 1 },
  group: { marginBottom: vS(18) },
  fieldAction: {
    minWidth: 48,
    height: 48,
    marginRight: -10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { fontSize: mS(15), fontWeight: '700' },
  dobOverlay: { position: 'absolute', top: 0, left: 0, right: 56, height: 80 },
  genderRow: { flexDirection: 'row', gap: 10 },
  genderOption: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderSelected: { backgroundColor: BRAND, borderColor: BRAND },
  genderText: { fontSize: mS(15), fontWeight: '600' },
  referralToggle: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', marginTop: -vS(8) },
  termsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: vS(16) },
  checkbox: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  termsText: { flex: 1, fontSize: mS(14), lineHeight: mS(20) },
  termsLink: { fontWeight: '600' },
});

export default SignUpScreen;
