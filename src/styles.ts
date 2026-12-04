import { Platform, StyleSheet } from 'react-native';
import { C } from './theme';

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 110,
  },
  container: { width: '100%', maxWidth: 1050 },
  header: {
    minHeight: 56,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 8,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: {
    width: 38, height: 38, borderRadius: 16,
    backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center'
  },
  logoText: { color: '#10150B', fontSize: 23, fontWeight: '900' },
  brandName: { color: C.text, fontSize: 11, fontWeight: '800', letterSpacing: 1.3 },
  brandPro: { color: C.accent, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  avatar: {
    width: 38, height: 38, borderRadius: 20,
    backgroundColor: C.light, alignItems: 'center', justifyContent: 'center'
  },
  avatarText: { color: C.text, fontWeight: '700' },
  greeting: { paddingTop: 34, paddingBottom: 26 },
  eyebrow: {
    color: C.accent, fontSize: 10, fontWeight: '800',
    letterSpacing: 2, marginBottom: 10
  },
  heading: { color: C.text, fontSize: 31, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: C.muted, fontSize: 13, marginTop: 8 },
  sectionTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  sectionRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 25, marginBottom: 14
  },
  mutedSmall: { color: C.muted, fontSize: 9, letterSpacing: 1, fontWeight: '700' },
  grid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12,
    marginTop: 14, marginBottom: 24
  },
  statCard: {
    flexGrow: 1, flexBasis: '45%', minWidth: 140,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
    borderRadius: 16, padding: 17, minHeight: 100
  },
  statLabel: { color: C.muted, fontSize: 12, marginBottom: 13 },
  statValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  statValue: { color: C.text, fontSize: 25, fontWeight: '800' },
  statUnit: { color: C.accent, fontSize: 10, fontWeight: '700' },
  startButton: {
    backgroundColor: C.accent, borderRadius: 17, padding: 21,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 28
  },
  disabledButton: { opacity: 0.55 },
  startEyebrow: { color: '#344326', fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  startTitle: { color: '#11170D', fontSize: 20, fontWeight: '900', marginTop: 7 },
  startSubtitle: { color: '#344326', fontSize: 11, marginTop: 5 },
  plus: { color: '#18220F', fontSize: 35, fontWeight: '400' },
  list: {
    backgroundColor: C.surface, borderWidth: 1,
    borderColor: C.border, borderRadius: 16, padding: 17
  },
  empty: { color: C.muted, fontSize: 12 },
  recentItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, gap: 12, borderBottomWidth: 1,
    borderBottomColor: C.border
  },
  activityIcon: { color: C.accent, fontSize: 20 },
  activityInfo: { flex: 1, minWidth: 0 },
  activityName: { color: C.text, fontSize: 13, fontWeight: '700' },
  activityDate: { color: C.muted, fontSize: 10, marginTop: 5 },
  activityRight: { alignItems: 'flex-end', flexShrink: 0 },
  activityVolume: { color: C.text, fontSize: 12, fontWeight: '700' },
  activityUnit: { color: C.muted, fontSize: 9, marginTop: 4 },
  footer: {
    color: C.muted, fontSize: 9, letterSpacing: 0.8,
    textAlign: 'center', marginTop: 28, marginBottom: 10
  },
  back: { color: C.accent, fontSize: 13, fontWeight: '700' },
  label: {
    color: C.muted, fontSize: 10,
    fontWeight: '800', letterSpacing: 1.2, marginBottom: 9
  },
  input: {
    backgroundColor: C.surface, color: C.text,
    borderWidth: 1, borderColor: C.border,
    borderRadius: 16, padding: 14,
    fontSize: Platform.OS === 'web' ? 16 : 14, marginBottom: 18
  },
  exerciseCard: {
    backgroundColor: C.surface, borderWidth: 1,
    borderColor: C.border, borderRadius: 16,
    padding: 12, marginBottom: 14
  },
  exerciseHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: 12, gap: 8
  },
  exerciseTitleRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    gap: 10, flex: 1, minWidth: 0
  },
  exerciseNumber: { color: C.accent, fontSize: 11, fontWeight: '800', marginTop: 3 },
  exerciseTitle: { color: C.text, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  delete: { color: '#EF4444', fontSize: 11, fontWeight: '700', padding: 4 },
  tableHeader: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 8, gap: 5, width: '100%'
  },
  tableLabel: {
    color: C.muted, fontSize: 10,
    fontWeight: '800', flex: 1, minWidth: 0, textAlign: 'center',
    letterSpacing: 0.5
  },
  setRow: {
    flexDirection: 'row', alignItems: 'center',
    marginBottom: 8, gap: 5, width: '100%',
    borderRadius: 10, paddingVertical: 2
  },
  setRowCompleted: {
    backgroundColor: 'rgba(16, 185, 129, 0.10)',
  },
  setNumber: {
    color: C.accent, fontSize: 12,
    fontWeight: '800', width: 24, textAlign: 'center',
    flexShrink: 0
  },
  setInput: {
    flex: 1, minWidth: 0, backgroundColor: C.light,
    color: C.text, borderWidth: 1, borderColor: C.border,
    borderRadius: 10, paddingVertical: 9,
    paddingHorizontal: 4, textAlign: 'center',
    fontSize: Platform.OS === 'web' ? 16 : 14, fontWeight: '600'
  },
  setInputCompleted: {
    borderColor: 'rgba(16, 185, 129, 0.45)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  setCheckBtn: {
    width: 32, height: 36, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.light,
    borderWidth: 1, borderColor: C.border,
    flexShrink: 0
  },
  setCheckBtnDone: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  setCheckText: { color: C.muted, fontSize: 15, fontWeight: '900' },
  setCheckTextDone: { color: '#09110A' },
  setRemoveBtn: {
    width: 26, height: 36, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    flexShrink: 0
  },
  setRemoveText: { color: '#EF4444', fontSize: 12, fontWeight: '800' },
  exerciseActionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0
  },
  iconBtn: {
    width: 26, height: 26, borderRadius: 7,
    backgroundColor: C.light, borderWidth: 1, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center'
  },
  iconBtnText: { color: C.muted, fontSize: 12, fontWeight: '800' },
  notesInput: {
    backgroundColor: C.light, color: C.text,
    borderWidth: 1, borderColor: C.border,
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8,
    fontSize: Platform.OS === 'web' ? 16 : 13, marginBottom: 10
  },
  addSet: {
    borderTopWidth: 1, borderTopColor: C.border,
    paddingTop: 13, marginTop: 7
  },
  addSetText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  addExerciseCard: {
    backgroundColor: C.surface, borderWidth: 1,
    borderColor: C.border, borderRadius: 16,
    padding: 15, marginTop: 12
  },
  quickExercises: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 8, marginBottom: 15
  },
  chip: { backgroundColor: C.light, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 11 },
  chipText: { color: C.text, fontSize: 10 },
  secondaryButton: {
    borderWidth: 1, borderColor: C.accent,
    borderRadius: 11, padding: 13, alignItems: 'center'
  },
  secondaryButtonText: { color: C.accent, fontSize: 12, fontWeight: '700' },
  finishButton: {
    backgroundColor: C.accent, borderRadius: 13,
    padding: 17, alignItems: 'center', marginTop: 22
  },
  finishText: { color: '#11170D', fontSize: 14, fontWeight: '900' },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 8 },
  menuCard: {
    flexGrow: 1, flexBasis: '45%', minWidth: 140,
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
    borderRadius: 16, padding: 16
  },
  menuTitle: { color: C.text, fontSize: 14, fontWeight: '800' },
  menuSub: { color: C.muted, fontSize: 10, marginTop: 5 },
  chartBox: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 170 },
  chartCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  chartBar: { width: '70%', backgroundColor: C.accent, borderRadius: 5 },
  chartValue: { color: C.text, fontSize: 9, fontWeight: '700', marginBottom: 4 },
  chartDate: { color: C.muted, fontSize: 8, marginTop: 6 },
  cloudLine: { color: C.accent, fontSize: 11, fontWeight: '700', marginTop: 8 },
});
