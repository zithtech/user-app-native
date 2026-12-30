import React, { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useKeyboardHeight } from '../../../hooks/useKeyboardHeight';
import { mS, SCREEN_HEIGHT } from '../../../lib/responsive';
import { formatMobile, mobileOf, Rider, riderProblem } from '../../../utils/rider';
import { AuthField, FONT_CAP, PhoneField, PrimaryButton } from '../../Auth/AuthUI';
import { useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../../NavBarMenu/ProfileScreen/ProfileSheets';

interface RiderSheetProps {
  /** `null` is the customer. */
  selected: Rider | null;
  riders: Rider[];
  ownName?: string;
  onSelect: (rider: Rider | null) => void;
  onRemove: (rider: Rider) => void;
  onContacts: () => void;
  onClose: () => void;
}

const RiderSheet: React.FC<RiderSheetProps> = ({ selected, riders, ownName, onSelect, onRemove, onContacts, onClose }) => {
  const { palette } = useHomePalette();
  const [typing, setTyping] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [tried, setTried] = useState(false);
  const keyboard = useKeyboardHeight();

  const problem = riderProblem(name, phone);

  const add = () => {
    setTried(true);
    const mobile = mobileOf(phone);
    if (!mobile || problem.name) return;
    Keyboard.dismiss();
    onSelect({ name: name.trim(), phone: mobile });
  };

  if (typing) {
    return (
      <Sheet title="Who is travelling?" onClose={() => setTyping(false)}>
        <ScrollView
          style={[styles.list, { maxHeight: SCREEN_HEIGHT * 0.74 - keyboard, marginBottom: keyboard }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AuthField
            label="Name"
            placeholder="Like Priya"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={40}
            autoFocus
            error={tried ? problem.name : null}
          />
          <PhoneField value={phone} onChangeText={setPhone} error={tried ? problem.phone : null} />
          <PrimaryButton title="Book for them" onPress={add} />
        </ScrollView>
      </Sheet>
    );
  }

  const person = (rider: Rider | null, first?: boolean) => {
    const chosen = rider ? rider.phone === selected?.phone : !selected;
    const title = rider ? rider.name : 'Myself';
    return (
      <View key={rider?.phone || 'me'} style={styles.row}>
        <TouchableOpacity
          style={styles.main}
          onPress={() => onSelect(rider)}
          activeOpacity={0.6}
          accessibilityRole="radio"
          accessibilityState={{ checked: chosen }}
          accessibilityLabel={rider ? `${rider.name}, ${formatMobile(rider.phone)}` : 'Myself'}
        >
          <View style={[styles.avatar, { backgroundColor: chosen ? palette.link : palette.tint }]}>
            {rider ? (
              <Text maxFontSizeMultiplier={1} style={[styles.initial, { color: chosen ? palette.surface : palette.link }]}>
                {[...rider.name.trim()][0]?.toUpperCase()}
              </Text>
            ) : (
              <MaterialCommunityIcons name="account" size={mS(22)} color={chosen ? palette.surface : palette.link} />
            )}
          </View>
          <View style={[styles.words, !first && [styles.divided, { borderColor: palette.line }]]}>
            <View style={styles.flex}>
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.name, { color: palette.heading }]}>
                {title}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
                {rider ? formatMobile(rider.phone) : ownName || 'Your profile'}
              </Text>
            </View>
            {chosen && <MaterialCommunityIcons name="check" size={mS(22)} color={palette.link} />}
          </View>
        </TouchableOpacity>
        {rider && (
          <TouchableOpacity
            style={styles.remove}
            onPress={() => onRemove(rider)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${rider.name} from this list`}
          >
            <MaterialCommunityIcons name="close" size={mS(19)} color={palette.body} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const way = (icon: string, title: string, onPress: () => void) => (
    <TouchableOpacity style={styles.way} onPress={onPress} activeOpacity={0.6} accessibilityRole="button">
      <View style={styles.wayIcon}>
        <MaterialCommunityIcons name={icon} size={mS(23)} color={palette.link} />
      </View>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.wayText, { color: palette.link }]}>
        {title}
      </Text>
      <MaterialCommunityIcons name="chevron-right" size={mS(22)} color={palette.link} />
    </TouchableOpacity>
  );

  return (
    <Sheet title="Who is travelling?" onClose={onClose}>
      <ScrollView style={[styles.list, { maxHeight: SCREEN_HEIGHT * 0.42 }]} showsVerticalScrollIndicator={false}>
        {person(null, true)}
        {riders.map(rider => person(rider))}
      </ScrollView>
      <View style={[styles.ways, { borderColor: palette.line }]}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, styles.waysTitle, { color: palette.body }]}>
          Book for someone else
        </Text>
        {way('contacts-outline', 'Choose from contacts', onContacts)}
        {way('account-plus-outline', 'Type a name and number', () => setTyping(true))}
      </View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { flexGrow: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: mS(17), fontWeight: '700' },
  words: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  divided: { borderTopWidth: 1 },
  name: { fontSize: mS(16), lineHeight: mS(21), fontWeight: '700' },
  detail: { fontSize: mS(13.5), lineHeight: mS(19) },
  remove: { width: 48, height: 48, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  ways: { marginTop: 6, paddingTop: 14, borderTopWidth: 1 },
  waysTitle: { fontWeight: '600' },
  way: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  wayIcon: { width: 42, alignItems: 'center' },
  wayText: { flex: 1, fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
});

export default RiderSheet;
