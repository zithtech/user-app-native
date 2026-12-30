import React, { useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../../../lib/responsive';
import { DeleteAccountVerifyScreen_Nav, HelpContactScreen_Nav } from '../../../../../Navigations/navigations';
import { useHomePalette } from '../../../../HomeScreen/HomeScreenComponents/HomeUI';
import { DeleteStep, StepButton } from './DeleteAccountUI';
import { Icon, Note, shared, Words } from './SettingsUI';

// `value` is what the server keeps.
const REASONS = [
  { value: 'Not using the service', title: 'I don’t need it now', detail: 'I rarely book a driver', icon: 'sleep', color: '#2563EB', darkColor: '#60A5FA' },
  { value: 'Found a better app', title: 'I use another app', detail: 'It suits me better', icon: 'cellphone-arrow-down', color: '#C2570C', darkColor: '#FB923C' },
  { value: 'Privacy concerns', title: 'Privacy', detail: 'I’m worried about my data', icon: 'shield-lock-outline', color: '#7C3AED', darkColor: '#A78BFA' },
  { value: 'Other', title: 'Something else', detail: 'None of these', icon: 'dots-horizontal', color: '#0E7490', darkColor: '#22D3EE' },
];

const DeleteAccountReason = ({ navigation }: any) => {
  const { palette } = useHomePalette();
  const [reason, setReason] = useState<string>();

  return (
    <DeleteStep
      step={2}
      title="Why are you leaving?"
      detail="It helps us do better. You can skip this."
      footer={
        <StepButton
          title={reason ? 'Continue' : 'Skip'}
          kind={reason ? 'danger' : 'outline'}
          onPress={() => navigation.navigate(DeleteAccountVerifyScreen_Nav, { reason })}
        />
      }
    >
      <View style={[shared.card, { backgroundColor: palette.surface, borderColor: palette.line }]} accessibilityRole="radiogroup">
        {REASONS.map((item, index) => {
          const selected = item.value === reason;
          return (
            <TouchableOpacity
              key={item.value}
              style={[shared.row, index > 0 && [shared.divided, { borderColor: palette.line }]]}
              onPress={() => setReason(selected ? undefined : item.value)}
              activeOpacity={0.7}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
            >
              <Icon name={item.icon} color={item.color} darkColor={item.darkColor} />
              <Words title={item.title} detail={item.detail} />
              <MaterialCommunityIcons
                name={selected ? 'radiobox-marked' : 'radiobox-blank'}
                size={mS(24)}
                color={selected ? palette.link : palette.body}
              />
            </TouchableOpacity>
          );
        })}
      </View>
      <Note icon="headset" text="Had a problem? Our team may be able to fix it." onPress={() => navigation.navigate(HelpContactScreen_Nav)} />
    </DeleteStep>
  );
};

export default DeleteAccountReason;
