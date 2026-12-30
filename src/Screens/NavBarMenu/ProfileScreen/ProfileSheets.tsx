import React from 'react';
import { ActivityIndicator, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { mS } from '../../../lib/responsive';
import { BRAND, FONT_CAP } from '../../Auth/AuthUI';
import { GUTTER, useHomePalette } from '../../HomeScreen/HomeScreenComponents/HomeUI';

const COVERS = [
  { name: 'Pastel colours', id: 'photo-1579546929518-9e396f3cc809' },
  { name: 'Teal and purple', id: 'photo-1557683316-973673baf926' },
  { name: 'Colourful waves', id: 'photo-1618005182384-a83a8bd57fbe' },
  { name: 'Soft lights', id: 'photo-1519750783826-e2420f4d687f' },
  { name: 'Golden haze', id: 'photo-1508615039623-a25605d2b022' },
  { name: 'Dark smoke', id: 'photo-1478760329108-5c3ed9d495a0' },
].map(({ name, id }) => ({ name, url: `https://images.unsplash.com/${id}?w=800&q=80` }));

export const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => {
  const insets = useSafeAreaInsets();
  const { isDark, palette } = useHomePalette();
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.dismiss} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: isDark ? palette.surface : palette.background, paddingBottom: Math.max(insets.bottom, 12) + 12 },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: palette.fieldBorder }]} />
          <Text accessibilityRole="header" maxFontSizeMultiplier={FONT_CAP} style={[styles.title, { color: palette.heading }]}>
            {title}
          </Text>
          {children}
        </View>
      </View>
    </Modal>
  );
};

interface PhotoSheetProps {
  hasPhoto: boolean;
  onClose: () => void;
  onTake: () => void;
  onChoose: () => void;
  onRemove: () => void;
}

export const PhotoSheet: React.FC<PhotoSheetProps> = ({ hasPhoto, onClose, onTake, onChoose, onRemove }) => {
  const { isDark, palette } = useHomePalette();
  const red = isDark ? '#F87171' : '#DC2626';
  const options = [
    { label: 'Camera', icon: 'camera-outline', color: palette.link, onPress: onTake },
    { label: 'Gallery', icon: 'image-outline', color: isDark ? '#A78BFA' : '#7C3AED', onPress: onChoose },
    ...(hasPhoto ? [{ label: 'Remove', icon: 'trash-can-outline', color: red, onPress: onRemove }] : []),
  ];
  return (
    <Sheet title="Profile photo" onClose={onClose}>
      <View style={styles.options}>
        {options.map(({ label, icon, color, onPress }) => (
          <TouchableOpacity
            key={label}
            style={[styles.option, { backgroundColor: palette.surface, borderColor: palette.line }]}
            onPress={() => {
              onClose();
              onPress();
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <View style={[styles.optionIcon, { backgroundColor: color + (isDark ? '33' : '1F') }]}>
              <MaterialCommunityIcons name={icon} size={mS(24)} color={color} />
            </View>
            <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.optionText, { color: palette.heading }]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </Sheet>
  );
};

/** `selected` is a picture's address, or null for the app's own blue. */
export const CoverSheet: React.FC<{ selected: string | null; onClose: () => void; onSelect: (url: string | null) => void }> = ({
  selected,
  onClose,
  onSelect,
}) => (
  <Sheet title="Profile background" onClose={onClose}>
    <ScrollView style={styles.coversScroll} contentContainerStyle={styles.covers} showsVerticalScrollIndicator={false}>
      {[{ name: 'T2Drive blue', url: null }, ...COVERS].map(({ name, url }) => (
        <TouchableOpacity
          key={name}
          style={styles.cover}
          onPress={() => {
            onSelect(url);
            onClose();
          }}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityState={{ selected: url === selected }}
        >
          {url ? (
            <Image source={{ uri: url }} style={styles.fill} />
          ) : (
            <LinearGradient colors={['#0050D0', '#1F78FF']} style={styles.fill} />
          )}
          {url === selected && (
            <View style={styles.tick}>
              <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
      ))}
    </ScrollView>
  </Sheet>
);

export const PhotoViewer: React.FC<{ uri: string; onClose: () => void; onEdit: () => void }> = ({ uri, onClose, onEdit }) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.viewerBar}>
          <TouchableOpacity style={styles.viewerButton} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
            <MaterialCommunityIcons name="arrow-left" size={mS(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.viewerButton} onPress={onEdit} accessibilityRole="button" accessibilityLabel="Change photo">
            <MaterialCommunityIcons name="pencil" size={mS(22)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <Image source={{ uri }} style={styles.viewerPhoto} resizeMode="contain" accessibilityLabel="Your profile photo" />
      </View>
    </Modal>
  );
};

export const SavingOverlay: React.FC = () => {
  const { palette } = useHomePalette();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
      <View style={styles.saving}>
        <View style={[styles.savingBox, { backgroundColor: palette.surface }]}>
          <ActivityIndicator size="large" color={BRAND} />
          <Text maxFontSizeMultiplier={FONT_CAP} style={[styles.optionText, { color: palette.heading }]}>
            Saving your photo…
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2,8,19,0.55)', justifyContent: 'flex-end' },
  dismiss: { flex: 1 },
  sheet: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: GUTTER,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, marginTop: 10, borderRadius: 2 },
  title: { marginTop: 16, marginBottom: 14, fontSize: mS(20), lineHeight: mS(26), fontWeight: '800', letterSpacing: -0.3 },
  options: { flexDirection: 'row', gap: 10 },
  option: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 16, borderRadius: 18, borderWidth: 1 },
  optionIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontSize: mS(14), lineHeight: mS(19), fontWeight: '600' },
  coversScroll: { flexGrow: 0, maxHeight: 420 },
  covers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  cover: { width: '48.5%', height: 76, borderRadius: 16, overflow: 'hidden', backgroundColor: '#94A3B8' },
  fill: { width: '100%', height: '100%' },
  tick: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRAND,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  viewer: { flex: 1, backgroundColor: '#000000' },
  viewerBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  viewerButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  viewerPhoto: { flex: 1 },
  saving: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(2,8,19,0.6)' },
  savingBox: { alignItems: 'center', gap: 14, padding: 24, borderRadius: 20 },
});
