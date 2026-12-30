import React, { useState } from 'react';
import { View } from 'react-native';
import { useSelector } from 'react-redux';
import { DeleteAccountReasonScreen_Nav } from '../../../../../Navigations/navigations';
import { RootState } from '../../../../../redux/store';
import { useInitiateDeleteAccountMutation } from '../../../../../service/userApi';
import { useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { DeleteStep, problemWith, StepButton } from './DeleteAccountUI';
import { Icon, Note, shared, Words } from './SettingsUI';

const FACTS = [
  { icon: 'calendar-clock', title: 'You have 30 days', detail: 'Log back in before then to keep your account', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'account-remove-outline', title: 'Your details are removed', detail: 'Your name, mobile number and email', color: '#DC2626', darkColor: '#F87171' },
  { icon: 'file-document-outline', title: 'Some records stay', detail: 'Trips and payments we must keep by law', color: '#7C3AED', darkColor: '#A78BFA' },
];

const DeleteAccountInfo = ({ navigation }: any) => {
  const { palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const [checkAccount, { isLoading }] = useInitiateDeleteAccountMutation();
  const [problem, setProblem] = useState<string | null>(null);

  const next = async () => {
    setProblem(null);
    try {
      await checkAccount(user?.id).unwrap();
      navigation.navigate(DeleteAccountReasonScreen_Nav);
    } catch (error) {
      setProblem(problemWith(error, 'We couldn’t check your account. Please try again.'));
    }
  };

  return (
    <DeleteStep
      step={1}
      title="Before you go"
      detail="Here’s what happens when you delete your account."
      footer={
        <>
          <StepButton title="Continue" onPress={next} loading={isLoading} />
          <StepButton title="Keep my account" kind="outline" onPress={navigation.goBack} />
        </>
      }
    >
      <View style={[shared.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
        {FACTS.map((fact, index) => (
          <View key={fact.title} style={[shared.row, index > 0 && [shared.divided, { borderColor: palette.line }]]}>
            <Icon name={fact.icon} color={fact.color} darkColor={fact.darkColor} />
            <Words title={fact.title} detail={fact.detail} />
          </View>
        ))}
      </View>
      {problem && <Note icon="alert-circle-outline" tone="warning" text={problem} />}
    </DeleteStep>
  );
};

export default DeleteAccountInfo;
