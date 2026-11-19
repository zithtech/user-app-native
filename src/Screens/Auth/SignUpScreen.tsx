import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ToastAndroid,
  Platform,
  Image,
  Dimensions,
  Alert,
  Modal,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../hooks/useAppTheme';

// --- Assets & Constants ---
import { Car, CheckedIcon, UnCheckedIcon } from '../../assets/svg';
import { Styles } from '../../lib/styles';
import colors from '../../constant/colors';
import fonts from '../../constant/fonts';
import { OTPScreen_Nav, TabNavigation_Nav, TermsAndConditions_Nav, PrivacyPolicy_Nav, LoginScreen_Nav } from '../../Navigations/navigations';
import { hS, vS, mS } from '../../lib/responsive';
import { ResponsiveContainer } from '../../Components/ResponsiveContainer'; // Assuming these are your responsive helpers

// --- Components ---
import Button from '../../Components/Button';
import { Input, DropDown } from '../../Components';
import DateTimePickerComponent from '../../Components/DateTimePicker';
import { countryList } from '../../constant/country';

// --- Redux & API ---
import { setUser } from '../../redux/userSlice';
import { getDeviceId } from '../../service/utils/device';
import { useSendOtpMutation, useSignUpMutation, useUpdateUserMutation } from '../../service/userApi';
import { useRequestOtpMutation } from '../../service/authApi';
import { RootState } from '../../redux/store';
import { OnboardingStatus } from '../../enums/user.enum';
import { useLogin } from '../../service/auth/login';
import { usePreValidateReferralCodeMutation } from '../../service/referralApi';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getEditDistance = (a: string, b: string): number => {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
};

const POPULAR_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
const POPULAR_EXT = ['com', 'in', 'org', 'net', 'edu', 'gov', 'co.in'];

const getEmailTypoError = (email: string) => {
  if (!email || !email.includes('@')) return null;
  const parts = email.split('@');
  if (parts.length !== 2) return null;
  const domainFull = parts[1].toLowerCase();

  // If exact match with a popular domain, it's valid
  if (POPULAR_DOMAINS.includes(domainFull)) return null;

  // Check if it's a typo of a popular domain (distance 1 or 2)
  for (const popular of POPULAR_DOMAINS) {
    const distance = getEditDistance(domainFull, popular);
    if (distance > 0 && distance <= 2) {
      return `Did you mean '${popular}'?`;
    }
  }

  // Check extensions
  const domainParts = domainFull.split('.');
  if (domainParts.length >= 2) {
    const ext = domainParts[domainParts.length - 1];
    if (!POPULAR_EXT.includes(ext)) {
      if (getEditDistance(ext, 'com') <= 1) {
        return "Did you mean '.com'?";
      }
    }
  }

  return null;
};

const SignUpScreen: React.FC<any> = ({ navigation }) => {
  const [sendOtp, { isLoading: otpLoading }] = useSendOtpMutation();
  const [signUp, { isLoading: signUpLoading }] = useSignUpMutation();
  const [updateUser, { isLoading: updateLoading }] = useUpdateUserMutation();
  const [requestOtp] = useRequestOtpMutation();
  const [preValidateReferral, { isLoading: isValidatingReferral }] = usePreValidateReferralCodeMutation();
  const { handleRequestOtp } = useLogin(navigation);

  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { colors: appColors, isDark } = useAppTheme();
  const localuser = useSelector((state: RootState) => state.userSlice.user);

  // --- State ---
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGenderModal, setShowGenderModal] = useState(false);
  const [firstName, setFirstName] = useState(localuser?.first_name || '');
  const [lastName, setLastName] = useState(localuser?.last_name || '');
  const [mobileNumber, setMobileNumber] = useState(localuser?.phone_number || '');
  const [countryCode, setCountryCode] = useState('+91');
  const [email, setEmail] = useState(localuser?.email || '');
  const [dob, setDOB] = useState(localuser?.date_of_birth ? String(localuser.date_of_birth).split('T')[0] : '');
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [deviceid, setDeviceid] = useState('');
  const [gender, setGender] = useState(localuser?.gender ? localuser.gender.toLowerCase() : '');
  const [showValidation, setShowValidation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [isReferralApplied, setIsReferralApplied] = useState(false);
  const [referralError, setReferralError] = useState('');

  const options = [
    { label: 'Male', value: 'male', icon: 'gender-male' },
    { label: 'Female', value: 'female', icon: 'gender-female' },
    { label: 'Other', value: 'other', icon: 'gender-non-binary' },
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
    const defaultDate = new Date();
    defaultDate.setFullYear(defaultDate.getFullYear() - 18);
    return defaultDate;
  };

  useEffect(() => {
    if (!localuser) return;
    if (localuser.first_name && !firstName) setFirstName(localuser.first_name);
    if (localuser.last_name && !lastName) setLastName(localuser.last_name);
    if (localuser.phone_number && !mobileNumber) setMobileNumber(localuser.phone_number);
    if (localuser.email && !email) setEmail(localuser.email);
    if (localuser.gender && !gender) setGender(localuser.gender.toLowerCase());
    if (localuser.date_of_birth && !dob) {
      setDOB(String(localuser.date_of_birth).split('T')[0]);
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
    if (!firstName || !mobileNumber || !mobileValidation.valid || !EMAIL_REGEX.test(email) || !!getEmailTypoError(email) || !dob || !gender || !agreedToTerms) {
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
        errorMsg = "Please select your Date of Birth.";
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
        console.log("Submitting sign-up payload:", payload);
        const response: any = await signUp(payload).unwrap();
        console.log("Sign-up response:", response);

        if (response?.success || response?.statusCode === 201 || response?.data) {
          // 1. Show confirmation message
          if (Platform.OS === 'android') {
            ToastAndroid.show('Successfully Registered', ToastAndroid.SHORT);
          }

          // 2. Update registration status in Redux
          const registeredUser = response?.data || {
            first_name: payload.first_name,
            last_name: payload.last_name,
            phone_number: payload.phone_number,
            email: payload.email,
            gender: payload.gender,
            date_of_birth: payload.date_of_birth,
            onboarding_status: OnboardingStatus.PROFILE_COMPLETED,
          };

          dispatch(setUser({
            ...registeredUser,
            phone_number: mobileNumber.trim(),
            gender: payload.gender,
            date_of_birth: payload.date_of_birth,
            onboarding_status: OnboardingStatus.PROFILE_COMPLETED,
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

  const formatDatePretty = (dateInput: string): string => {
    if (!dateInput) return '';
    const datePart = dateInput.split('T')[0];
    const parts = datePart.split("-");
    if (parts.length === 3) {
      const [yyyy, mm, dd] = parts;
      return `${dd}/${mm}/${yyyy}`;
    }
    return dateInput;
  };

  const validateMobile = (number: string, code: string) => {
    if (!number) return { valid: false, message: "Mobile number is required" };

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
    console.log(referralCode, "referralCode 1")
    if (!referralCode.trim()) {
      setReferralError('Please enter a referral code');
      return;
    }

    try {
      console.log(referralCode, referralCode.trim(), "referralCode")
      const response = await preValidateReferral({ code: referralCode }).unwrap();
      console.log(response, "response")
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

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: isDark ? '#020813' : appColors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ResponsiveContainer>
        {/* --- PREMIUM HEADER SECTION --- */}
        <View style={[styles.headerContainer, isDark && { zIndex: 10 }]}>
          {isDark && (
            <View style={{ position: 'absolute', top: vS(-insets.top), right: hS(-24), width: '100%', height: vS(240), pointerEvents: 'none' }}>
              <Image
                source={require('../../assets/png/SignupBackground.png')}
                style={{ width: '100%', height: '100%', resizeMode: 'cover', position: 'absolute' }}
              />
              {/* <Image
                source={require('../../assets/png/LoginscreenLocation.png')}
                style={{ width: hS(40), height: vS(50), resizeMode: 'contain', position: 'absolute', right: hS(60), top: vS(80) }}
              /> */}
              {/* <Image
                source={require('../../assets/png/t2drive_car_transparent_hd.png')}
                style={{ width: hS(180), height: vS(100), resizeMode: 'contain', position: 'absolute', right: hS(-20), bottom: vS(40) }}
              /> */}
            </View>
          )}

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: vS(16), zIndex: 10 }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: mS(4), zIndex: 10 }}>
              <MaterialCommunityIcons name="arrow-left" size={mS(24)} color={isDark ? '#FFFFFF' : appColors.text} />
            </TouchableOpacity>
            <View style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center' }}>
              <Image source={isDark ? require('../../assets/png/T2DriveLogo.png') : require('../../assets/png/T2DriveDarkLogo.png')} style={{ width: hS(100), height: vS(24), resizeMode: 'contain' }} />
            </View>
          </View>

          <View style={{ zIndex: 10 }}>
            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.titleText, { color: isDark ? '#FFFFFF' : appColors.text }]}>Create Your Account</Text>
            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.descriptionText, { color: isDark ? '#FFFFFF' : appColors.lightTextColor, maxWidth: '60%' }]}>
              {isDark ? "Let's get you started on the road!" : "Join T2Drive and enjoy seamless travel experience."}
            </Text>
          </View>
        </View>

        <View style={isDark ? { zIndex: 20, backgroundColor: '#020813', borderWidth: 1, borderColor: '#152B4D', borderRadius: mS(24), padding: hS(16), paddingTop: vS(20), marginTop: vS(0) } : {}}>

          <FormInput
            required
            label="First Name"
            placeholder="First name"
            placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
            value={firstName}
            onChangeText={setFirstName}
            maxLength={30}
            icon="account-outline"
            appColors={appColors}
            isDark={isDark}
            hasError={(showValidation && (!firstName || firstName.trim().length < 2 || firstName.trim().length > 30)) || /[^a-zA-Z\s]/.test(firstName)}
            errorMessage={
              /[^a-zA-Z\s]/.test(firstName) ? "First Name should not contain numbers or special characters" :
                !firstName ? "First Name is required" :
                  (firstName.trim().length < 2 || firstName.trim().length > 30) ? "First Name must be 2-30 characters" : undefined
            }
          />

          <FormInput
            label="Last Name"
            placeholder="Last name"
            placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
            value={lastName}
            onChangeText={setLastName}
            maxLength={30}
            icon="account-outline"
            appColors={appColors}
            isDark={isDark}
            hasError={(showValidation && !!(lastName && (lastName.trim().length < 2 || lastName.trim().length > 30))) || !!(lastName && /[^a-zA-Z\s]/.test(lastName))}
            errorMessage={
              lastName && /[^a-zA-Z\s]/.test(lastName) ? "Last Name should not contain numbers or special characters" :
                lastName && (lastName.trim().length < 2 || lastName.trim().length > 30) ? "Last Name must be 2-30 characters" : undefined
            }
          />

          {/* Mobile Number Input */}
          <View style={styles.fieldContainer}>
            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.fieldLabel, { color: isDark ? '#FFFFFF' : appColors.text }]}>Mobile Number</Text>
            {/* 
              <View style={[styles.inputWrapper, {
              backgroundColor: isDark ? '#041026' : appColors.card,
              borderColor: (showValidation && (!mobileValidation.valid)) ? '#EF4444' : isDark ? '#152B4D' : appColors.border,
              shadowColor: isDark ? '#000' : '#64748B',
              borderRadius: isDark ? mS(12) : mS(8)
            }]}>
              <DropDown
                data={countryList}
                value={countryCode}
                onSelect={setCountryCode}
                renderTrigger={(selectedItem) => (
                  <View style={styles.countryPickerTrigger}>
                    <FastImage
                      source={{
                        uri: `https://flagcdn.com/w40/${selectedItem?.code?.toLowerCase() || 'in'}.png`,
                        priority: FastImage.priority.normal
                      }}
                      style={styles.flagIcon}
                    />
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.countryCode, { color: isDark ? '#FFFFFF' : appColors.text }]}>{selectedItem?.value || '+91'}</Text>
                    <MaterialCommunityIcons name="chevron-down" size={mS(20)} color={isDark ? '#9CA3AF' : appColors.lightTextColor} />
                  </View>
                )}
              />
              <View style={[styles.verticalDivider, { backgroundColor: isDark ? '#152B4D' : appColors.divider }]} />
              <TextInput allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.textInput, { color: isDark ? '#FFFFFF' : appColors.text }]}
                placeholder="1234567890"
                placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
                keyboardType="phone-pad"
                value={mobileNumber}
                onChangeText={(text) => setMobileNumber(text.replace(/[^0-9]/g, ""))}
                maxLength={10}
              />
            </View>
            */}
            <View style={[styles.inputWrapper, {
              backgroundColor: isDark ? '#041026' : appColors.card,
              borderColor: (showValidation && (!mobileValidation.valid)) ? '#EF4444' : isDark ? '#152B4D' : appColors.border,
              shadowColor: isDark ? '#000' : '#64748B',
              borderRadius: isDark ? mS(12) : mS(8)
            }]}>
              <TouchableOpacity
                style={styles.countryPickerTrigger}
                onPress={() => ToastAndroid.show('T2Drive is currently available in India only', ToastAndroid.SHORT)}
              >
                <FastImage
                  source={{
                    uri: `https://flagcdn.com/w40/in.png`,
                    priority: FastImage.priority.normal
                  }}
                  style={styles.flagIcon}
                />
                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.countryCode, { color: isDark ? '#FFFFFF' : appColors.text }]}>+91</Text>
                <MaterialCommunityIcons name="chevron-down" size={mS(20)} color={isDark ? '#9CA3AF' : appColors.lightTextColor} />
              </TouchableOpacity>
              <View style={[styles.verticalDivider, { backgroundColor: isDark ? '#152B4D' : appColors.divider }]} />
              <TextInput allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.textInput, { color: isDark ? '#FFFFFF' : appColors.text }]}
                placeholder="1234567890"
                placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
                keyboardType="phone-pad"
                value={mobileNumber}
                onChangeText={(text) => setMobileNumber(text.replace(/[^0-9]/g, ""))}
                maxLength={10}
              />
            </View>
            {showValidation && (!mobileValidation.valid) ? (
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: '#EF4444', fontSize: mS(12), marginTop: vS(4), marginLeft: hS(4) }}>{mobileValidation.message}</Text>
            ) : null}
          </View>

          {/* Email Input */}
          <FormInput
            required
            label="Email Address"
            placeholder="Enter your email address"
            placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            icon="email-outline"
            appColors={appColors}
            isDark={isDark}
            hasError={(showValidation && !email) || (email.length > 0 && !EMAIL_REGEX.test(email)) || !!getEmailTypoError(email)}
            errorMessage={
              !email && showValidation ? "Email Address is required" :
              getEmailTypoError(email) ? getEmailTypoError(email) :
              (email.length > 0 && !EMAIL_REGEX.test(email)) ? "Invalid email format" : undefined
            }
          />

          {/* Gender Field */}
          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabelRow}>
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.fieldLabel, { color: isDark ? '#FFFFFF' : appColors.text }]}>Gender</Text>
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.fieldAsterisk}>*</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowGenderModal(true)}
              style={[styles.premiumPickerContainer, {
                backgroundColor: isDark ? '#041026' : appColors.card,
                borderColor: (showValidation && !gender) ? '#EF4444' : isDark ? '#152B4D' : appColors.border,
                borderRadius: isDark ? mS(12) : mS(8)
              }]}
            >
              <MaterialCommunityIcons
                name={
                  gender === 'male' ? 'gender-male' :
                  gender === 'female' ? 'gender-female' :
                  gender === 'other' ? 'gender-non-binary' :
                  'gender-male-female'
                }
                size={mS(20)}
                color={gender ? (isDark ? '#007BFF' : '#0B3370') : (isDark ? '#FFFFFF' : appColors.lightTextColor)}
              />
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.premiumPickerText, {
                color: gender ? (isDark ? '#FFFFFF' : appColors.text) : (isDark ? '#9CA3AF' : appColors.lightTextColor),
                textTransform: 'capitalize'
              }]}>
                {gender ? (options.find(o => o.value === gender)?.label || gender) : "Select your gender"}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={mS(20)} color={isDark ? '#9CA3AF' : appColors.lightTextColor} />
            </TouchableOpacity>
            {showValidation && !gender ? (
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: '#EF4444', fontSize: mS(12), marginTop: vS(4), marginLeft: hS(4) }}>Gender is required</Text>
            ) : null}

            {/* Quick Segment Buttons */}
            <View style={styles.segmentedControl}>
              {options.map((item, index) => {
                const isSelected = gender === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={[
                      styles.segmentButton,
                      { backgroundColor: isDark ? '#041026' : appColors.card, borderColor: isDark ? '#152B4D' : appColors.border, borderRadius: isDark ? mS(12) : mS(8) },
                      isSelected && [styles.segmentButtonActive, { backgroundColor: isDark ? '#007BFF' : '#0B3370', borderColor: isDark ? '#007BFF' : '#0B3370' }],
                      index === 0 ? { marginLeft: 0 } : {},
                      index === options.length - 1 ? { marginRight: 0 } : {}
                    ]}
                    onPress={() => setGender(item.value)}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons
                      name={item.icon as any}
                      size={mS(18)}
                      color={isSelected ? '#FFFFFF' : isDark ? '#9CA3AF' : '#64748B'}
                    />
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                      styles.segmentText,
                      { color: isDark ? '#9CA3AF' : appColors.text },
                      isSelected && styles.segmentTextActive
                    ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* DOB Input */}
          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabelRow}>
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.fieldLabel, { color: isDark ? '#FFFFFF' : appColors.text }]}>Date of Birth</Text>
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.fieldAsterisk}>*</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowDatePicker(true)}
              style={[styles.premiumPickerContainer, {
                backgroundColor: isDark ? '#041026' : appColors.card,
                borderColor: (showValidation && !dob) ? '#EF4444' : isDark ? '#152B4D' : appColors.border,
                borderRadius: isDark ? mS(12) : mS(8)
              }]}
            >
              <MaterialCommunityIcons name="calendar-month-outline" size={mS(20)} color={isDark ? '#FFFFFF' : appColors.lightTextColor} />
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.premiumPickerText, { color: dob ? (isDark ? '#FFFFFF' : appColors.text) : (isDark ? '#9CA3AF' : appColors.lightTextColor) }]}>
                {dob ? formatDatePretty(dob) : "Select your birthday"}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={mS(20)} color={isDark ? '#9CA3AF' : appColors.lightTextColor} />
            </TouchableOpacity>
            {showValidation && !dob ? (
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: '#EF4444', fontSize: mS(12), marginTop: vS(4), marginLeft: hS(4) }}>Date of Birth is required</Text>
            ) : null}
          </View>

          {/* --- REFERRAL SECTION --- */}
          <View style={styles.fieldContainer}>
            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.fieldLabel, { color: isDark ? '#FFFFFF' : appColors.text }]}>Referral Code (Optional)</Text>
            <View style={[styles.inputWrapper, {
              backgroundColor: isDark ? '#041026' : appColors.card,
              borderColor: referralError ? '#EF4444' : isReferralApplied ? '#10B981' : isDark ? '#152B4D' : appColors.border,
              borderRadius: isDark ? mS(12) : mS(8)
            }]}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'transparent' : appColors.background }]}>
                <MaterialCommunityIcons
                  name="gift-outline"
                  size={mS(20)}
                  color={referralError ? '#EF4444' : isReferralApplied ? '#10B981' : isDark ? '#FFFFFF' : appColors.lightTextColor}
                />
              </View>
              <TextInput allowFontScaling={true} maxFontSizeMultiplier={1.2} placeholder="Enter referral code"
                placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
                style={[styles.textInput, { color: isDark ? '#FFFFFF' : appColors.text }]}
                value={referralCode}
                onChangeText={(text) => {
                  setReferralCode(text);
                  setIsReferralApplied(false);
                  setReferralError('');
                }}
                autoCapitalize="characters"
                editable={!isReferralApplied}
              />
              {isReferralApplied ? (
                <TouchableOpacity onPress={() => setIsReferralApplied(false)}>
                  <MaterialCommunityIcons name="close-circle" size={mS(24)} color="#EF4444" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={handleApplyReferral}
                  disabled={isValidatingReferral || !referralCode.trim()}
                  style={[styles.applyButton, { backgroundColor: isDark ? '#007BFF' : appColors.button }]}
                >
                  {isValidatingReferral ? (
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.applyButtonText}>...</Text>
                  ) : (
                    <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.applyButtonText}>Apply</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
            {referralError ? (
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.errorText}>{referralError}</Text>
            ) : isReferralApplied ? (
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.successText}>Code applied successfully!</Text>
            ) : null}
          </View>



          {/* Terms Section */}
          <View style={styles.termsRow}>
            <TouchableOpacity onPress={() => setAgreedToTerms(!agreedToTerms)}>
              {agreedToTerms ? <View style={{ backgroundColor: isDark ? '#007BFF' : 'transparent', borderRadius: 4 }}><CheckedIcon width={mS(18)} height={mS(18)} fill={isDark ? '#007BFF' : appColors.primary} /></View> : <UnCheckedIcon width={mS(18)} height={mS(18)} stroke={isDark ? '#9CA3AF' : appColors.lightTextColor} />}
            </TouchableOpacity>
            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.termsText, { color: isDark ? '#9CA3AF' : appColors.lightTextColor }]}>
              By signing up, you agree to T2Drive's
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} onPress={() => navigation.navigate(TermsAndConditions_Nav)} style={[fonts.bold, { color: isDark ? '#00BFFF' : appColors.text, textDecorationLine: 'underline' }]}> Terms & Conditions </Text>
              and <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} onPress={() => navigation.navigate(PrivacyPolicy_Nav)} style={[fonts.bold, { color: isDark ? '#00BFFF' : appColors.text, textDecorationLine: 'underline' }]}>Privacy Policy</Text>.
            </Text>
          </View>



          {/* Action Button */}
          <Button
            onPress={handleSignUp}
            disabled={isSubmitting || signUpLoading || updateLoading || otpLoading}
            loading={isSubmitting || signUpLoading || updateLoading || otpLoading}
            style={[styles.signUpButton, { backgroundColor: isDark ? '#007BFF' : '#0B3370', borderRadius: isDark ? mS(12) : mS(8) }]}
          >
            <View style={styles.buttonContentRow}>
              <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.signUpButtonText}>
                {isSubmitting || signUpLoading || updateLoading ? 'Registering...' : 'Sign Up'}
              </Text>
              {(!isSubmitting && !signUpLoading && !updateLoading && !otpLoading) && (
                <MaterialCommunityIcons name="arrow-right" size={mS(20)} color="#fff" style={styles.buttonIcon} />
              )}
            </View>
          </Button>
        </View>

        <View pointerEvents="none" style={[styles.taxiPosition, { marginHorizontal: -hS(24) }]}>
          {isDark ? (
            <View style={{ width: '100%', height: vS(220), justifyContent: 'flex-end', alignItems: 'center', marginTop: vS(20) }}>
              <Image
                source={require('../../assets/png/SignupBackground.png')}
                style={{ width: '100%', height: '100%', resizeMode: 'cover', position: 'absolute' }}
              />
              {/* <Image
                source={require('../../assets/png/LoginscreenLocation.png')}
                style={{ width: hS(40), height: vS(50), resizeMode: 'contain', position: 'absolute', bottom: vS(100), right: hS(100) }}
              /> */}
              <Image
                source={require('../../assets/png/SignupCar.png')}
                style={{ width: hS(280), height: vS(140), resizeMode: 'contain', position: 'absolute', bottom: vS(-10) }}
              />
            </View>
          ) : (
            <Image
              source={require('../../assets/png/t2drive_yellow_taxi.png')}
              style={{ width: '100%', height: vS(180), resizeMode: 'cover' }}
            />
          )}
        </View>
        </ResponsiveContainer>
      </ScrollView>

      {showDatePicker && (
        <DateTimePickerComponent
          value={getDobDate()}
          mode={'date'}
          isVisible={showDatePicker}
          onChange={(date: Date) => {
            const d = new Date(date);
            setDOB(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
            setShowDatePicker(false);
          }}
          onClose={() => setShowDatePicker(false)}
          maximumDate={maxDate}
          minimumDate={minDate}
        />
      )}

      {/* Gender Selection Modal */}
      <Modal
        visible={showGenderModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowGenderModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowGenderModal(false)}
        >
          <View
            style={[styles.genderModalCard, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF' }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.genderModalHeader}>
              <View style={styles.genderModalHeaderTitleRow}>
                <MaterialCommunityIcons
                  name="gender-male-female"
                  size={mS(22)}
                  color={isDark ? '#007BFF' : '#0B3370'}
                  style={{ marginRight: hS(8) }}
                />
                <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.genderModalTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
                  Select Gender
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowGenderModal(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <MaterialCommunityIcons name="close" size={mS(22)} color={isDark ? '#9CA3AF' : '#64748B'} />
              </TouchableOpacity>
            </View>

            <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.genderModalSubtitle, { color: isDark ? '#9CA3AF' : '#64748B' }]}>
              Please select your gender for personal profile identification
            </Text>

            <View style={styles.genderOptionsList}>
              {options.map((item) => {
                const isSelected = gender === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={[
                      styles.genderOptionRow,
                      {
                        backgroundColor: isSelected
                          ? (isDark ? 'rgba(0, 123, 255, 0.15)' : '#EFF6FF')
                          : (isDark ? '#0F172A' : '#F8FAFC'),
                        borderColor: isSelected
                          ? (isDark ? '#007BFF' : '#0B3370')
                          : (isDark ? '#334155' : '#E2E8F0'),
                      }
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      setGender(item.value);
                      setShowGenderModal(false);
                    }}
                  >
                    <View style={styles.genderOptionLeft}>
                      <View style={[
                        styles.genderOptionIconBox,
                        {
                          backgroundColor: isSelected
                            ? (isDark ? '#007BFF' : '#0B3370')
                            : (isDark ? '#1E293B' : '#E2E8F0'),
                        }
                      ]}>
                        <MaterialCommunityIcons
                          name={item.icon as any}
                          size={mS(20)}
                          color={isSelected ? '#FFFFFF' : (isDark ? '#9CA3AF' : '#64748B')}
                        />
                      </View>
                      <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[
                        styles.genderOptionLabel,
                        {
                          color: isSelected ? (isDark ? '#FFFFFF' : '#0B3370') : (isDark ? '#E2E8F0' : '#1E293B'),
                          fontWeight: isSelected ? '700' : '500',
                        }
                      ]}>
                        {item.label}
                      </Text>
                    </View>

                    <View style={[
                      styles.radioCircle,
                      { borderColor: isSelected ? (isDark ? '#007BFF' : '#0B3370') : (isDark ? '#64748B' : '#CBD5E1') }
                    ]}>
                      {isSelected && (
                        <View style={[styles.radioDot, { backgroundColor: isDark ? '#007BFF' : '#0B3370' }]} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const FormInput = ({ label, icon, required, appColors, isDark, hasError, errorMessage, ...props }: any) => (
  <View style={styles.fieldContainer}>
    {label && (
      <View style={styles.fieldLabelRow}>
        <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={[styles.fieldLabel, { color: isDark ? '#FFFFFF' : appColors.text }]}>{label}</Text>
        {required && <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={styles.fieldAsterisk}>*</Text>}
      </View>
    )}
    <View style={[styles.inputWrapper, {
      backgroundColor: isDark ? '#041026' : appColors.card,
      borderColor: hasError ? '#EF4444' : isDark ? '#152B4D' : appColors.border,
      borderRadius: isDark ? mS(12) : mS(8)
    }]}>
      <View style={[styles.iconBox, { backgroundColor: isDark ? 'transparent' : appColors.background }]}>
        <MaterialCommunityIcons name={icon} size={mS(20)} color={hasError ? '#EF4444' : isDark ? '#FFFFFF' : appColors.lightTextColor} />
      </View>
      <TextInput allowFontScaling={true} maxFontSizeMultiplier={1.2} placeholderTextColor={isDark ? '#9CA3AF' : appColors.lightTextColor}
        style={[styles.textInput, { color: isDark ? '#FFFFFF' : appColors.text }]}
        {...props}
      />
    </View>
    {hasError && errorMessage ? (
      <Text allowFontScaling={true} maxFontSizeMultiplier={1.2} style={{ color: '#EF4444', fontSize: mS(12), marginTop: vS(4), marginLeft: hS(4) }}>{errorMessage}</Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: hS(24),
    paddingBottom: vS(20),
  },
  headerContainer: {
    marginTop: vS(20),
    marginBottom: vS(16),
  },
  welcomeText: {
    fontSize: mS(14),
    fontWeight: '700',
    color: colors.button,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: vS(8),
  },
  titleText: {
    fontSize: mS(24),
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: vS(8),
  },
  descriptionText: {
    fontSize: mS(13),
    color: '#475569',
    lineHeight: vS(20),
    fontWeight: '400',
  },
  fieldContainer: {
    marginBottom: vS(12),
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: vS(6),
    marginLeft: hS(2),
  },
  fieldLabel: {
    fontSize: mS(13),
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: vS(6),
    marginLeft: hS(2),
  },
  fieldAsterisk: {
    color: '#EF4444',
    fontSize: mS(13),
    marginLeft: hS(2),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: mS(8),
    height: vS(48),
    paddingHorizontal: hS(12),
  },
  iconBox: {
    width: mS(40),
    height: mS(40),
    borderRadius: mS(12),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: hS(12),
  },
  textInput: {
    flex: 1,
    fontSize: mS(16),
    fontWeight: '700',
    color: '#1E293B',
    paddingVertical: 0,
  },
  countryPickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flagIcon: {
    width: hS(28),
    height: vS(18),
    borderRadius: 4,
    marginRight: hS(10),
  },
  countryCode: {
    fontSize: mS(16),
    fontWeight: '700',
    color: '#1E293B',
    marginRight: hS(6),
  },
  verticalDivider: {
    width: 1,
    height: vS(20),
    backgroundColor: '#E2E8F0',
    marginHorizontal: hS(8),
  },
  premiumPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: mS(8),
    paddingHorizontal: hS(12),
    height: vS(48),
  },
  premiumPickerText: {
    flex: 1,
    fontSize: mS(14),
    fontWeight: '500',
    marginLeft: hS(10),
  },
  segmentedControl: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    marginTop: vS(4),
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: vS(48),
    borderRadius: mS(8),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginHorizontal: hS(4),
  },
  segmentButtonActive: {
    backgroundColor: '#0B3370',
    borderColor: '#0B3370',
  },
  segmentText: {
    fontSize: mS(13),
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: hS(6),
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vS(10),
    marginBottom: vS(24),
    paddingHorizontal: hS(4),
  },
  termsText: {
    flex: 1,
    fontSize: mS(13),
    color: '#64748B',
    marginLeft: hS(12),
    lineHeight: vS(20),
    fontWeight: '500',
  },
  signUpButton: {
    backgroundColor: '#0B3370',
    height: vS(48),
    borderRadius: mS(8),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: vS(8),
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginLeft: hS(6),
  },
  signUpButtonText: {
    fontSize: mS(15),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  taxiPosition: {
    marginTop: vS(20),
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  applyButton: {
    paddingHorizontal: hS(12),
    paddingVertical: vS(6),
    borderRadius: mS(8),
    marginLeft: hS(8),
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: mS(12),
    fontWeight: '700',
  },
  errorText: {
    color: '#EF4444',
    fontSize: mS(12),
    marginTop: vS(4),
    marginLeft: hS(4),
    fontWeight: '600',
  },
  successText: {
    color: '#10B981',
    fontSize: mS(12),
    marginTop: vS(4),
    marginLeft: hS(4),
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: hS(20),
  },
  genderModalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: mS(16),
    padding: mS(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  genderModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vS(4),
  },
  genderModalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  genderModalTitle: {
    fontSize: mS(18),
    fontWeight: '700',
  },
  genderModalSubtitle: {
    fontSize: mS(13),
    marginBottom: vS(16),
  },
  genderOptionsList: {
    marginTop: vS(4),
  },
  genderOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: hS(14),
    paddingVertical: vS(12),
    borderRadius: mS(12),
    borderWidth: 1.5,
    marginBottom: vS(10),
  },
  genderOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  genderOptionIconBox: {
    width: mS(36),
    height: mS(36),
    borderRadius: mS(18),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: hS(12),
  },
  genderOptionLabel: {
    fontSize: mS(15),
  },
  radioCircle: {
    width: mS(22),
    height: mS(22),
    borderRadius: mS(11),
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioDot: {
    width: mS(12),
    height: mS(12),
    borderRadius: mS(6),
  },
});

export default SignUpScreen;