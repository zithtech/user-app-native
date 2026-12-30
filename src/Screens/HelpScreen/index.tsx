import React, { useState } from 'react';
import { Alert, Keyboard, Linking, RefreshControl, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { mS } from '../../lib/responsive';
import { RootState } from '../../redux/store';
import { useGetMyTicketsQuery } from '../../service/ticketsApi';
import { BRAND, FONT_CAP } from '../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../HomeScreen/HomeScreenComponents/HomeUI';
import FaqChatbotModal from './FaqChatbotModal';
import { findQuestions, Question, TOPICS } from './helpTopics';
import { RequestList, RequestSheet, Ticket } from './Requests';

const SCENE = 176;
const EMAIL = 'support@t2drive.com';

/** A headset over two chat bubbles. */
const Scene = () => {
  const { isDark } = useHomePalette();
  return (
    <LinearGradient colors={isDark ? ['#071C48', '#0B3180'] : ['#0050D0', '#1F78FF']} style={styles.scene}>
      <Svg width="100%" height={SCENE} viewBox={`0 0 400 ${SCENE}`} preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill}>
        <G fill="#FFFFFF" opacity={isDark ? 0.05 : 0.09}>
          <Circle cx={310} cy={66} r={78} />
          <Circle cx={310} cy={66} r={56} />
        </G>
        <Path d="M262 72 V62 A48 48 0 0 1 358 62 V72" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" fill="none" />
        <Rect x={250} y={62} width={24} height={40} rx={12} fill="#FFC93C" />
        <Rect x={346} y={62} width={24} height={40} rx={12} fill="#FFC93C" />
        <Path d="M358 100 Q356 122 326 122" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />
        <Rect x={308} y={115} width={24} height={14} rx={7} fill="#FFFFFF" />
        <Path d="M290 48 H330 Q340 48 340 58 V80 Q340 90 330 90 H308 L296 101 V90 H290 Q280 90 280 80 V58 Q280 48 290 48 Z" fill="#FFFFFF" />
        <G fill={BRAND}>
          <Circle cx={297} cy={69} r={4} />
          <Circle cx={310} cy={69} r={4} />
          <Circle cx={323} cy={69} r={4} />
        </G>
        <Circle cx={236} cy={34} r={5} fill="#FF8FB1" />
        <Circle cx={386} cy={30} r={6} fill="#5EEAD4" />
      </Svg>
      <View style={styles.sceneText}>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneTitle}>
          How can we help?
        </Text>
        <Text maxFontSizeMultiplier={FONT_CAP} style={styles.sceneDetail}>
          Find an answer or talk to us
        </Text>
      </View>
    </LinearGradient>
  );
};

export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const { isDark, palette } = useHomePalette();
  const userId = useSelector((state: RootState) => state.userSlice.user)?.id;
  const { data, refetch } = useGetMyTicketsQuery(userId, { skip: !userId, refetchOnMountOrArgChange: true });

  const [search, setSearch] = useState('');
  const [topicId, setTopicId] = useState(TOPICS[0].id);
  const [openId, setOpenId] = useState('');
  const [chatting, setChatting] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const tickets: Ticket[] = Array.isArray(data?.data) ? data.data : [];
  const searching = search.trim().length > 0;
  const topic = TOPICS.find(item => item.id === topicId) || TOPICS[0];
  const questions = searching ? findQuestions(search) : topic.questions;
  const card = { backgroundColor: palette.surface, borderColor: palette.line };

  const refresh = async () => {
    setRefreshing(true);
    if (userId) await refetch();
    setRefreshing(false);
  };

  const chat = () => {
    Keyboard.dismiss();
    setChatting(true);
  };
  const closeChat = () => {
    setChatting(false);
    if (userId) refetch();
  };
  const email = () =>
    Linking.openURL(`mailto:${EMAIL}?subject=${encodeURIComponent('Help request')}`).catch(() =>
      Alert.alert('No email app found', `Please write to us at ${EMAIL}`),
    );

  const heading = (title: string) => (
    <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.section, { color: palette.heading }]}>
      {title}
    </Text>
  );

  const answer = ({ id, question, answer: text, link }: Question, index: number) => {
    const open = openId === id;
    return (
      <View key={id} style={index > 0 && [styles.divided, { borderColor: palette.line }]}>
        <TouchableOpacity
          style={styles.question}
          onPress={() => setOpenId(open ? '' : id)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
        >
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.questionText, { color: palette.heading }]}>
            {question}
          </Text>
          <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={mS(22)} color={palette.link} />
        </TouchableOpacity>
        {open && (
          <View style={styles.answer}>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.answerText, { color: palette.body }]}>
              {text}
            </Text>
            {link && (
              <TouchableOpacity
                style={[styles.link, { backgroundColor: palette.tint }]}
                onPress={() => (link.screen ? navigation.navigate(link.screen, link.params) : chat())}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.linkText, { color: palette.link }]}>
                  {link.label}
                </Text>
                <MaterialCommunityIcons name={link.screen ? 'arrow-right' : 'chat-processing'} size={mS(18)} color={palette.link} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={[isDark ? styles.topDark : styles.topLight, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} style={styles.headerTitle}>
            Help and support
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[BRAND]} tintColor={palette.link} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        <Scene />
        <View style={styles.content}>
          <View style={[styles.search, card]}>
            <MaterialCommunityIcons name="magnify" size={mS(22)} color={palette.link} />
            <TextInput
              style={[styles.input, { color: palette.heading }]}
              value={search}
              onChangeText={setSearch}
              placeholder="Search for help"
              placeholderTextColor={palette.placeholder}
              returnKeyType="search"
              autoCorrect={false}
              maxFontSizeMultiplier={FONT_CAP}
              accessibilityLabel="Search for help"
            />
            {searching && (
              <TouchableOpacity style={styles.clear} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel="Clear search">
                <MaterialCommunityIcons name="close-circle" size={mS(20)} color={palette.body} />
              </TouchableOpacity>
            )}
          </View>

          {searching ? (
            <>
              {heading(questions.length ? 'Answers' : 'No answer found')}
              {questions.length > 0 ? (
                <View style={[styles.card, card]}>{questions.map(answer)}</View>
              ) : (
                <View style={[styles.card, styles.nothing, card]}>
                  <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.answerText, styles.centre, { color: palette.body }]}>
                    Try other words, or ask us in chat.
                  </Text>
                  <TouchableOpacity style={styles.button} onPress={chat} activeOpacity={0.85} accessibilityRole="button">
                    <MaterialCommunityIcons name="chat-processing" size={mS(20)} color="#FFFFFF" />
                    <Text maxFontSizeMultiplier={FONT_CAP} style={styles.buttonText}>
                      Chat with us
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : (
            <>
              <View style={styles.contact}>
                {[
                  { title: 'Chat with us', text: 'Bot first, then our team', icon: 'chat-processing', colors: ['#7C3AED', '#5B21B6'], onPress: chat },
                  { title: 'Email us', text: EMAIL, icon: 'email', colors: ['#04805D', '#065F46'], onPress: email },
                ].map(way => (
                  <TouchableOpacity key={way.title} style={styles.flex} onPress={way.onPress} activeOpacity={0.85} accessibilityRole="button">
                    <LinearGradient colors={way.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.way}>
                      <MaterialCommunityIcons name={way.icon} size={86} color="rgba(255,255,255,0.1)" style={styles.wayMark} />
                      <View style={styles.wayIcon}>
                        <MaterialCommunityIcons name={way.icon} size={mS(22)} color={way.colors[1]} />
                      </View>
                      <Text maxFontSizeMultiplier={FONT_CAP} style={styles.wayTitle}>
                        {way.title}
                      </Text>
                      <Text maxFontSizeMultiplier={FONT_CAP} numberOfLines={1} adjustsFontSizeToFit style={styles.wayText}>
                        {way.text}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                ))}
              </View>

              {tickets.length > 0 && (
                <>
                  {heading('Your requests')}
                  <RequestList tickets={tickets} onOpen={setTicket} />
                </>
              )}

              {heading('Browse by topic')}
              <View style={styles.topics} accessibilityRole="tablist">
                {TOPICS.map(item => {
                  const selected = item.id === topic.id;
                  const color = isDark ? item.darkColor : item.color;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.topic, card, selected && { borderColor: color, backgroundColor: color + (isDark ? '26' : '14') }]}
                      onPress={() => {
                        setTopicId(item.id);
                        setOpenId('');
                      }}
                      activeOpacity={0.7}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                    >
                      <View style={[styles.topicIcon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
                        <MaterialCommunityIcons name={item.icon} size={mS(22)} color={color} />
                      </View>
                      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={[styles.topicText, { color: palette.heading }]}>
                        {item.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={[styles.card, styles.answers, card]}>{questions.map(answer)}</View>
            </>
          )}
        </View>
      </ScrollView>

      {ticket && <RequestSheet ticket={ticket} onClose={() => setTicket(null)} />}
      <FaqChatbotModal visible={chatting} onClose={closeChat} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centre: { textAlign: 'center' },
  screen: { flex: 1 },
  topLight: { backgroundColor: '#0050D0' },
  topDark: { backgroundColor: '#071C48' },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: GUTTER },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#FFFFFF', fontSize: mS(22), lineHeight: mS(29), fontWeight: '800', letterSpacing: -0.5 },
  scene: { height: SCENE, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  sceneText: { width: '56%', height: SCENE - 40, justifyContent: 'center', paddingLeft: GUTTER },
  sceneTitle: { color: '#FFFFFF', fontSize: mS(24), lineHeight: mS(30), fontWeight: '800', letterSpacing: -0.5 },
  sceneDetail: { marginTop: 4, color: '#DCE9FF', fontSize: mS(14), lineHeight: mS(20) },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: GUTTER },
  // Sits over the foot of the scene.
  search: {
    minHeight: 56,
    marginTop: -28,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    borderWidth: 1,
    borderRadius: 28,
    elevation: 4,
    shadowColor: '#0B1F44',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  input: { flex: 1, minHeight: 54, marginLeft: 10, paddingVertical: 0, fontSize: mS(16) },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  contact: { flexDirection: 'row', gap: 10, marginTop: 16 },
  way: { minHeight: 126, padding: 14, borderRadius: 22, overflow: 'hidden' },
  wayMark: { position: 'absolute', right: -14, top: -10, transform: [{ rotate: '-12deg' }] },
  wayIcon: { width: 42, height: 42, marginBottom: 10, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  wayTitle: { color: '#FFFFFF', fontSize: mS(17), lineHeight: mS(23), fontWeight: '800', letterSpacing: -0.2 },
  wayText: { color: '#FFFFFF', fontSize: mS(13), lineHeight: mS(18) },
  section: { marginTop: 22, marginBottom: 10, fontSize: mS(17), lineHeight: mS(23), fontWeight: '700', letterSpacing: -0.2 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  topic: { flexBasis: '30%', flexGrow: 1, minHeight: 90, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderWidth: 1.5, borderRadius: 18 },
  topicIcon: { width: 42, height: 42, marginBottom: 6, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  topicText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 20 },
  answers: { marginTop: 12 },
  divided: { borderTopWidth: 1 },
  question: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  questionText: { flex: 1, fontSize: mS(15), lineHeight: mS(21), fontWeight: '600' },
  answer: { paddingHorizontal: 16, paddingBottom: 16 },
  answerText: { fontSize: mS(14), lineHeight: mS(21) },
  link: { minHeight: 48, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingHorizontal: 16, borderRadius: 24 },
  linkText: { fontSize: mS(14), fontWeight: '700' },
  nothing: { padding: 18 },
  button: {
    minHeight: 52,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 26,
    backgroundColor: BRAND,
  },
  buttonText: { color: '#FFFFFF', fontSize: mS(16), fontWeight: '700' },
});
