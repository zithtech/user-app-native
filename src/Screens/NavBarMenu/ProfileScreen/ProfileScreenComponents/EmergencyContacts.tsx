import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import RelationshipSelectionModal from '../../../../Components/RelationshipSelectionModal';
import { mS } from '../../../../lib/responsive';
import { ContactScreen_Nav } from '../../../../Navigations/navigations';
import { RootState } from '../../../../redux/store';
import { updateUserStore } from '../../../../redux/userSlice';
import {
  useAddTrustedContactMutation,
  useGetTrustedContactsQuery,
  useRemoveTrustedContactMutation,
} from '../../../../service/sosApi';
import { useUpdateUserMutation } from '../../../../service/userApi';
import { saveProblem } from '../../../../utils/profileDetails';
import { BRAND, FONT_CAP } from '../../../Auth/AuthUI';
import { useHomePalette } from '../../../HomeScreen/HomeScreenComponents/HomeUI';

interface Contact {
  id?: string;
  name: string;
  phone: string;
  relationship?: string;
}

const LIMIT = 5;

const INVITE = [
  { icon: 'human-female', color: '#C81E63', darkColor: '#F472B6' },
  { icon: 'human-male', color: '#2563EB', darkColor: '#60A5FA' },
  { icon: 'heart', color: '#C2570C', darkColor: '#FB923C' },
];

const lastTen = (phone?: string) => (phone || '').replace(/\D/g, '').slice(-10);

/**
 * The people our safety team sees with an SOS. They are not messaged by the server, so nothing here may say so.
 * Each change is saved straight away. `invite` gives an empty list a card of its own.
 */
export const EmergencyContacts: React.FC<{ invite?: boolean }> = ({ invite }) => {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const { isDark, palette } = useHomePalette();
  const user = useSelector((state: RootState) => state.userSlice.user);
  const { data: saved, refetch } = useGetTrustedContactsQuery(user?.id, { skip: !user?.id });
  const [addContact] = useAddTrustedContactMutation();
  const [removeContact] = useRemoveTrustedContactMutation();
  const [updateUser] = useUpdateUserMutation();

  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState<Contact | null>(null);

  const contacts: Contact[] = Array.isArray(saved?.data) ? saved.data : user?.emergency_contacts || [];
  const full = contacts.length >= LIMIT;

  /** SOS reads its own list; the copy on the profile is what the trip page shows. */
  const run = async (change: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await change();
    } catch (error) {
      Alert.alert('Contact not saved', saveProblem(error));
    }
    try {
      const { data } = await refetch();
      if (Array.isArray(data?.data)) {
        const list = (data.data as Contact[]).map(({ id, name, phone, relationship }) => ({
          id,
          name,
          phone,
          relationship: relationship || 'Emergency',
        }));
        dispatch(updateUserStore({ emergency_contacts: list }));
        AsyncStorage.setItem('@emergency_contacts', JSON.stringify(list)).catch(() => {});
        await updateUser({ id: user.id, emergency_contacts: list }).unwrap();
      }
    } catch {
      // The SOS list is already right; the copy is rewritten on the next change.
    } finally {
      setBusy(false);
    }
  };

  const add = () =>
    navigation.navigate(ContactScreen_Nav, {
      onSelectContact: (picked?: { name?: string; phone?: string }) => {
        if (!picked) return;
        const phone = lastTen(picked.phone);
        if (phone.length < 10) {
          Alert.alert('No mobile number', 'Choose a contact with a 10-digit mobile number.');
        } else if (contacts.some(contact => lastTen(contact.phone) === phone)) {
          Alert.alert('Already added', `${picked.name || 'This contact'} is already on your list.`);
        } else {
          setChoosing({ name: picked.name || phone, phone });
        }
      },
    });

  const chooseRelationship = (relationship: string) => {
    const contact = choosing;
    setChoosing(null);
    if (!contact) return;
    run(async () => {
      const { id, name, phone } = contact;
      const saveAs = (as?: string) =>
        addContact({ name, phone, relationship: as, user_type: 'customer' }).unwrap();

      // The server can't edit a contact, so add the new one before removing the old.
      if (!id || !full) {
        await saveAs(relationship);
        if (id) await removeContact({ id }).unwrap();
        return;
      }
      // It refuses a sixth, so a full list has to make room first.
      await removeContact({ id }).unwrap();
      try {
        await saveAs(relationship);
      } catch (error) {
        await saveAs(contact.relationship).catch(() => {});
        throw error;
      }
    });
  };

  const remove = (contact: Contact) =>
    Alert.alert('Remove contact?', `${contact.name} will be taken off your emergency contacts.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => run(async () => contact.id && removeContact({ id: contact.id }).unwrap()),
      },
    ]);

  return (
    <>
      <View style={styles.header}>
        <View style={styles.text}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
            Emergency contacts
          </Text>
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
            {contacts.length ? `${contacts.length} of ${LIMIT} added` : `Up to ${LIMIT} people our team can call for you`}
          </Text>
        </View>
        {busy ? (
          <ActivityIndicator color={BRAND} style={styles.busy} />
        ) : (
          !full &&
          !(invite && !contacts.length) && (
            <TouchableOpacity
              style={[styles.add, { backgroundColor: palette.tint }]}
              onPress={add}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Add emergency contact"
            >
              <MaterialCommunityIcons name="plus" size={mS(18)} color={palette.link} />
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.addText, { color: palette.link }]}>
                Add
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {invite && contacts.length === 0 && (
        <TouchableOpacity
          style={[styles.invite, { backgroundColor: palette.surface, borderColor: palette.line }]}
          onPress={add}
          disabled={busy}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Add someone you trust"
        >
          <View style={styles.people}>
            {INVITE.map(({ icon, color, darkColor }, index) => (
              <View
                key={icon}
                style={[styles.person, index > 0 && styles.overlap, { backgroundColor: palette.surface, borderColor: palette.surface }]}
              >
                <View style={[styles.personFill, { backgroundColor: (isDark ? darkColor : color) + (isDark ? '40' : '26') }]}>
                  <MaterialCommunityIcons name={icon} size={mS(22)} color={isDark ? darkColor : color} />
                </View>
              </View>
            ))}
          </View>
          <View style={styles.text}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.name, { color: palette.heading }]}>
              Add someone you trust
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
              Family or a close friend
            </Text>
          </View>
          <View style={styles.plus}>
            <MaterialCommunityIcons name="plus" size={mS(22)} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      )}

      {contacts.length > 0 && (
        <View style={[styles.list, { backgroundColor: palette.surface, borderColor: palette.line }]}>
          {contacts.map((contact, index) => (
            <View
              key={contact.id || contact.phone}
              style={[styles.contact, index > 0 && [styles.divided, { borderColor: palette.line }]]}
            >
              <View style={[styles.initial, { backgroundColor: palette.tint }]}>
                <Text allowFontScaling={false} style={[styles.initialText, { color: palette.link }]}>
                  {contact.name.trim().charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.text}>
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.name, { color: palette.heading }]}>
                  {contact.name}
                </Text>
                <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={[styles.detail, { color: palette.body }]}>
                  {[contact.relationship, contact.phone].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.icon}
                onPress={() => setChoosing(contact)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={`Change relationship of ${contact.name}`}
              >
                <MaterialCommunityIcons name="pencil-outline" size={mS(20)} color={palette.link} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.icon}
                onPress={() => remove(contact)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${contact.name}`}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={mS(20)} color={isDark ? '#F87171' : '#DC2626'} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <RelationshipSelectionModal
        visible={!!choosing}
        contact={choosing}
        onClose={() => setChoosing(null)}
        onSelectRelationship={chooseRelationship}
      />
    </>
  );
};

const styles = StyleSheet.create({
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1 },
  title: { fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  busy: { width: 48, height: 48 },
  add: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 14, paddingRight: 18, borderRadius: 24 },
  addText: { fontSize: mS(15), fontWeight: '700' },
  invite: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 14, borderWidth: 1, borderRadius: 20 },
  people: { flexDirection: 'row' },
  person: { width: 42, height: 42, borderWidth: 2, borderRadius: 21, overflow: 'hidden' },
  personFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  overlap: { marginLeft: -16 },
  plus: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND },
  list: { marginTop: 12, borderRadius: 20, borderWidth: 1 },
  contact: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4 },
  divided: { borderTopWidth: 1 },
  initial: { width: 40, height: 40, marginRight: 12, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  initialText: { fontSize: 17, fontWeight: '800' },
  name: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '600' },
  icon: { width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
});
