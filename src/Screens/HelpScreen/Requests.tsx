import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS, SCREEN_HEIGHT } from '../../lib/responsive';
import { useGetTicketMessagesQuery } from '../../service/ticketsApi';
import { BRAND, FONT_CAP } from '../Auth/AuthUI';
import { useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import { Sheet } from '../NavBarMenu/ProfileScreen/ProfileSheets';

export interface Ticket {
  id: string;
  category?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
}

const KINDS: Record<string, { title: string; icon: string }> = {
  payment: { title: 'Payment', icon: 'credit-card-outline' },
  lost_item: { title: 'Lost item', icon: 'magnify' },
  app_crash: { title: 'App problem', icon: 'bug-outline' },
  account: { title: 'Account', icon: 'account-outline' },
  driver_issue: { title: 'Driver', icon: 'steering' },
  safety: { title: 'Safety', icon: 'shield-check-outline' },
  rides: { title: 'Trip', icon: 'map-marker-path' },
};
const kindOf = (ticket: Ticket) => KINDS[ticket.category || ''] || { title: 'General help', icon: 'help-circle-outline' };

const STATUS = {
  open: { label: 'Sent', color: '#1D4ED8', darkColor: '#93C5FD' },
  in_progress: { label: 'In progress', color: '#B45309', darkColor: '#FBBF24' },
  resolved: { label: 'Solved', color: '#047857', darkColor: '#34D399' },
  closed: { label: 'Closed', color: '#475569', darkColor: '#CBD5E1' },
};

const dayAndTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const Status: React.FC<{ status: Ticket['status'] }> = ({ status }) => {
  const { isDark } = useHomePalette();
  const look = STATUS[status] || STATUS.open;
  const color = isDark ? look.darkColor : look.color;
  return (
    <View style={[styles.status, { backgroundColor: color + (isDark ? '26' : '1A') }]}>
      <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.statusText, { color }]}>
        {look.label}
      </Text>
    </View>
  );
};

/** Requests already sent to the support team, newest first. */
export const RequestList: React.FC<{ tickets: Ticket[]; onOpen: (ticket: Ticket) => void }> = ({ tickets, onOpen }) => {
  const { palette } = useHomePalette();
  const [all, setAll] = useState(false);
  const shown = all ? tickets : tickets.slice(0, 2);
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.line }]}>
      {shown.map((ticket, index) => (
        <TouchableOpacity
          key={ticket.id}
          style={[styles.row, index > 0 && [styles.divided, { borderColor: palette.line }]]}
          onPress={() => onOpen(ticket)}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <View style={[styles.icon, { backgroundColor: palette.tint }]}>
            <MaterialCommunityIcons name={kindOf(ticket).icon} size={mS(20)} color={palette.link} />
          </View>
          <View style={styles.flex}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
              {kindOf(ticket).title}
            </Text>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
              {dayAndTime(ticket.created_at)}
            </Text>
          </View>
          <Status status={ticket.status} />
          <MaterialCommunityIcons name="chevron-right" size={mS(20)} color={palette.link} />
        </TouchableOpacity>
      ))}
      {tickets.length > 2 && (
        <TouchableOpacity style={[styles.more, styles.divided, { borderColor: palette.line }]} onPress={() => setAll(!all)} accessibilityRole="button">
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.moreText, { color: palette.link }]}>
            {all ? 'Show fewer' : `Show all ${tickets.length}`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

/** What was said in one request. */
export const RequestSheet: React.FC<{ ticket: Ticket; onClose: () => void }> = ({ ticket, onClose }) => {
  const { isDark, palette } = useHomePalette();
  const { data, isError } = useGetTicketMessagesQuery(ticket.id, { refetchOnMountOrArgChange: true });
  const messages: any[] = Array.isArray(data?.data) ? data.data : [];

  const note = (text: string) => (
    <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.note, { color: palette.body }]}>
      {text}
    </Text>
  );

  return (
    <Sheet title={kindOf(ticket).title} onClose={onClose}>
      <View style={styles.summary}>
        <Status status={ticket.status} />
        <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.detail, { color: palette.body }]}>
          {dayAndTime(ticket.created_at)}
        </Text>
      </View>
      <ScrollView style={styles.messages} contentContainerStyle={styles.messagesContent} showsVerticalScrollIndicator={false}>
        {messages.map(message => {
          const mine = message.sender_type === 'user';
          return (
            <View
              key={message.id}
              style={[
                styles.bubble,
                mine ? styles.mine : [styles.theirs, { backgroundColor: isDark ? palette.background : palette.surface, borderColor: palette.line }],
              ]}
            >
              {!mine && (
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.sender, { color: palette.link }]}>
                  Support team
                </Text>
              )}
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.message, { color: mine ? '#FFFFFF' : palette.heading }]}>
                {message.message}
              </Text>
              <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.time, { color: mine ? '#E3EDFF' : palette.body }]}>
                {dayAndTime(message.created_at)}
              </Text>
            </View>
          );
        })}
        {!data && !isError && <ActivityIndicator color={palette.link} style={styles.loading} />}
        {!data && isError && note('Messages not loaded. Check your internet connection and try again.')}
        {!!data && messages.length === 0 && note('No messages in this request yet.')}
      </ScrollView>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: 20 },
  row: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 10, paddingVertical: 10 },
  divided: { borderTopWidth: 1 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: mS(15), lineHeight: mS(20), fontWeight: '700' },
  detail: { fontSize: mS(13), lineHeight: mS(18) },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 13 },
  statusText: { fontSize: mS(13), lineHeight: mS(17), fontWeight: '700' },
  more: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: mS(14), fontWeight: '700' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  messages: { flexGrow: 0, maxHeight: SCREEN_HEIGHT * 0.55, marginTop: 14 },
  messagesContent: { gap: 10 },
  bubble: { maxWidth: '84%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  mine: { alignSelf: 'flex-end', backgroundColor: BRAND, borderBottomRightRadius: 6 },
  theirs: { alignSelf: 'flex-start', borderWidth: 1, borderBottomLeftRadius: 6 },
  sender: { fontSize: mS(13), lineHeight: mS(18), fontWeight: '700' },
  message: { fontSize: mS(15), lineHeight: mS(21) },
  time: { marginTop: 2, fontSize: mS(12), lineHeight: mS(16) },
  loading: { marginVertical: 30 },
  note: { paddingVertical: 20, textAlign: 'center', fontSize: mS(14), lineHeight: mS(20) },
});
