import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { mS } from '../../lib/responsive';
import { useRequestFeeRefundMutation } from '../../service/financeApi';
import { FONT_CAP, PrimaryButton } from '../Auth/AuthUI';
import { useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../NavBarMenu/ProfileScreen/ProfileSheets';

const OTHER = 'Something else';
const REASONS = ['The driver asked me to cancel', 'The driver was late or not moving', 'I was charged by mistake', OTHER];

/** Asks for a paid cancellation fee back. The team decides, so nothing is promised here. */
export const RefundRequestSheet: React.FC<{ fee: { id: string; amount: string }; onClose: () => void }> = ({ fee, onClose }) => {
  const { palette } = useHomePalette();
  const keyboard = useKeyboardHeight();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [ask, { isLoading }] = useRequestFeeRefundMutation();
  const said = reason === OTHER ? note.trim() : reason;

  const send = async () => {
    try {
      await ask({ id: fee.id, reason: said }).unwrap();
      onClose();
      Alert.alert('Request sent', "We'll check it and let you know. If approved, the money goes back the way you paid.");
    } catch (error: any) {
      Alert.alert("Couldn't send your request", error?.data?.message || 'Please check your internet and try again.');
    }
  };

  return (
    <Sheet title={`Ask for ${fee.amount} back`} onClose={onClose}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
        What went wrong? You can ask once for each fee.
      </Text>
      <View style={styles.list} accessibilityRole="radiogroup">
        {REASONS.map(text => (
          <Pressable key={text} style={styles.row} onPress={() => setReason(text)} accessibilityRole="radio" accessibilityState={{ checked: reason === text }}>
            <MaterialCommunityIcons
              name={reason === text ? 'radiobox-marked' : 'radiobox-blank'}
              size={mS(22)}
              color={reason === text ? palette.link : palette.body}
            />
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.reason, { color: palette.heading }]}>
              {text}
            </Text>
          </Pressable>
        ))}
      </View>
      {reason === OTHER && (
        <TextInput
          value={note}
          onChangeText={setNote}
          maxLength={300}
          multiline
          placeholder="Tell us what happened"
          placeholderTextColor={palette.body}
          accessibilityLabel="Tell us what happened"
          maxFontSizeMultiplier={FONT_CAP}
          style={[styles.note, { color: palette.heading, borderColor: palette.line }]}
        />
      )}
      <View style={{ marginBottom: keyboard }}>
        <PrimaryButton title="Send request" onPress={send} loading={isLoading} disabled={isLoading || said.length < 5} />
      </View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  detail: { fontSize: mS(13.5), lineHeight: mS(19) },
  list: { marginVertical: 8 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  reason: { flex: 1, fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  note: { minHeight: 88, marginBottom: 16, padding: 12, borderWidth: 1, borderRadius: 14, fontSize: mS(15), textAlignVertical: 'top' },
});
