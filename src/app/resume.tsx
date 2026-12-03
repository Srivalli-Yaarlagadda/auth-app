import { AppButton } from '@/components/AppButton';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
  blankEducation,
  blankExperience,
  blankProject,
  canSaveToPhone,
  clearSavedResume,
  Education,
  emptyResume,
  Errors,
  Experience,
  fileExists,
  generateResumePdf,
  loadResume,
  loadSavedResume,
  normalizeResume,
  previewResumeData,
  Project,
  Resume,
  ResumeFile,
  SavedResume,
  saveResume,
  saveToPhone,
  shareResume,
  storeSavedResume,
  validateResume,
} from '@/services/resumeService';
import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  KeyboardTypeOptions,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

type TopKey =
  | 'fullName'
  | 'title'
  | 'email'
  | 'phone'
  | 'location'
  | 'linkedin'
  | 'portfolio'
  | 'summary'
  | 'programmingLanguages'
  | 'tools'
  | 'certifications'
  | 'spokenLanguages'
  | 'hobbies';

type ListKey = 'experience' | 'education' | 'projects';

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background },
  content: { padding: 20, paddingBottom: 60 },
  intro: { marginBottom: 16 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: c.danger + '14',
    borderWidth: 1,
    borderColor: c.danger + '55',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  cardTitle: { fontSize: 17, fontWeight: '800' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  badgeReq: { backgroundColor: c.danger + '22' },
  badgeOpt: { backgroundColor: c.surfaceAlt },
  badgeText: { fontSize: 11, fontWeight: '700' },
  fieldWrap: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: c.inputBorder,
    backgroundColor: c.inputBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: c.text,
  },
  inputMulti: { minHeight: 96, textAlignVertical: 'top' },
  inputError: { borderColor: c.danger },
  errorText: { color: c.danger, fontSize: 12, marginTop: 4 },
  hint: { fontSize: 12, marginTop: 4 },
  twoCols: { flexDirection: 'row', gap: 10 },
  item: {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  itemHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  itemTitle: { fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.primary,
  },
  addText: { color: c.primary, fontWeight: '700' },
  saved: {
    backgroundColor: c.success + '14',
    borderWidth: 1,
    borderColor: c.success + '66',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    gap: 10,
  },
  savedTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  savedTitle: { fontWeight: '800', fontSize: 16 },
  actionRow: { flexDirection: 'row', gap: 10 },
  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.primary,
  },
  secondaryText: { color: c.primary, fontWeight: '700' },
  deleteLink: { alignItems: 'center', paddingTop: 4 },
}));

// ---------- small building blocks ----------
type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  required?: boolean;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

function Field({
  label,
  value,
  onChangeText,
  error,
  required,
  multiline,
  placeholder,
  hint,
  keyboardType,
  autoCapitalize = 'sentences',
}: FieldProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.fieldWrap}>
      <Typography style={styles.label}>
        {label}
        {required ? <Typography style={{ color: colors.danger }}> *</Typography> : null}
      </Typography>
      <TextInput
        style={[styles.input, multiline && styles.inputMulti, !!error && styles.inputError]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
      />
      {!!error && <Typography style={styles.errorText}>{error}</Typography>}
      {!error && !!hint && (
        <Typography variant="caption" style={styles.hint}>
          {hint}
        </Typography>
      )}
    </View>
  );
}

function Card({
  title,
  required,
  error,
  children,
}: {
  title: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Typography style={styles.cardTitle}>{title}</Typography>
        <View style={[styles.badge, required ? styles.badgeReq : styles.badgeOpt]}>
          <Typography
            style={[styles.badgeText, { color: required ? colors.danger : colors.textMuted }]}
          >
            {required ? 'Required' : 'Optional'}
          </Typography>
        </View>
      </View>
      {!!error && <Typography style={[styles.errorText, { marginBottom: 10 }]}>{error}</Typography>}
      {children}
    </View>
  );
}

function ItemBox({
  title,
  onRemove,
  canRemove = true,
  children,
}: {
  title: string;
  onRemove: () => void;
  canRemove?: boolean;
  children: ReactNode;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.item}>
      <View style={styles.itemHeader}>
        <Typography style={styles.itemTitle}>{title}</Typography>
        {canRemove && (
          <Pressable onPress={onRemove} hitSlop={10}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

function AddButton({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.6 }]} onPress={onPress}>
      <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
      <Typography style={styles.addText}>{label}</Typography>
    </Pressable>
  );
}

const formatWhen = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

// ---------- screen ----------
export default function ResumeScreen() {
  const { user } = useAuth();
  const styles = useStyles();
  const { colors } = useTheme();

  // Typed as any on purpose: newer React Native versions type the ScrollView ref
  // in a way that rejects every other type. It only calls scrollTo.
  const scrollRef = useRef<any>(null);
  const savedBottom = useRef(0); // where the saved card ends, so Edit can scroll below it

  const [resume, setResume] = useState<Resume>(() => emptyResume());
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false); // creating
  const [acting, setActing] = useState(false); // share / save
  const [saved, setSaved] = useState<SavedResume | null>(null);
  const [file, setFile] = useState<{ createdAt: number; file: ResumeFile } | null>(null);

  // Load the form draft and the last created resume
  useEffect(() => {
    if (!user) return;
    Promise.all([loadResume(user.id), loadSavedResume(user.id)]).then(([draft, last]) => {
      setResume(
        draft ?? { ...emptyResume(), fullName: user.name ?? '', email: user.email ?? '' }
      );
      setSaved(last);
      setLoaded(true);
    });
  }, [user?.id]);

  // Auto-save the draft while typing
  useEffect(() => {
    if (!loaded || !user) return;
    const timer = setTimeout(() => saveResume(user.id, resume), 600);
    return () => clearTimeout(timer);
  }, [resume, loaded, user?.id]);

  const clearErr = useCallback((key: string) => {
    setErrors((e) => {
      if (!e[key] && !(key.startsWith('education:') && e.education)) return e;
      const next = { ...e };
      delete next[key];
      if (key.startsWith('education:')) delete next.education;
      return next;
    });
  }, []);

  const bind = (k: TopKey) => ({
    value: resume[k],
    error: errors[k],
    onChangeText: (v: string) => {
      setResume((r) => ({ ...r, [k]: v }));
      clearErr(k);
    },
  });

  const bindItem = (list: ListKey, id: string, field: string) => {
    const key = `${list}:${id}:${field}`;
    const item = (resume[list] as any[]).find((x) => x.id === id);
    return {
      value: (item?.[field] ?? '') as string,
      error: errors[key],
      onChangeText: (v: string) => {
        setResume((r) => ({
          ...r,
          [list]: (r[list] as any[]).map((x) => (x.id === id ? { ...x, [field]: v } : x)),
        }));
        clearErr(key);
      },
    };
  };

  const removeItem = (list: ListKey, id: string) =>
    setResume((r) => ({ ...r, [list]: (r[list] as any[]).filter((x) => x.id !== id) }));

  // ----- create -----
  const onCreate = async () => {
    if (!user) return;
    const errs = validateResume(resume);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      Alert.alert('Missing details', 'Please fill the fields marked in red, then try again.');
      return;
    }

    setBusy(true);
    try {
      const out = await generateResumePdf(resume);
      const stored = await storeSavedResume(user.id, resume);
      setSaved(stored);
      setFile({ createdAt: stored.createdAt, file: out });
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      Alert.alert('Resume created', 'It is saved at the top of this screen. You can preview, edit or download it any time.');
    } catch {
      Alert.alert('Could not create resume', 'Something went wrong while making the PDF. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  // ----- saved resume actions -----
  // Reuses the PDF if it is still on the phone, otherwise builds it again
  const getFile = async (s: SavedResume): Promise<ResumeFile> => {
    if (file && file.createdAt === s.createdAt && (await fileExists(file.file.uri))) {
      return file.file;
    }
    const out = await generateResumePdf(s.data);
    setFile({ createdAt: s.createdAt, file: out });
    return out;
  };

  const onShare = async () => {
    if (!saved) return;
    setActing(true);
    try {
      const f = await getFile(saved);
      const ok = await shareResume(f);
      if (!ok) Alert.alert('Not available', 'Sharing is not available on this device.');
    } catch {
      Alert.alert('Error', 'Could not open the share sheet.');
    } finally {
      setActing(false);
    }
  };

  const onSave = async () => {
    if (!saved) return;
    setActing(true);
    try {
      const f = await getFile(saved);
      const result = await saveToPhone(f);
      if (result === 'saved') Alert.alert('Saved', `${f.name} was saved to the folder you chose.`);
    } catch {
      Alert.alert('Could not save', 'Try the Download / Share button instead.');
    } finally {
      setActing(false);
    }
  };

  const onPreview = async () => {
    if (!saved) return;
    try {
      await previewResumeData(saved.data);
    } catch {
      Alert.alert('Error', 'Could not open the preview.');
    }
  };

  const onEdit = () => {
    if (!saved) return;
    Alert.alert(
      'Edit this resume',
      'This loads your saved resume into the form. Anything currently typed in the form will be replaced.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Edit',
          onPress: () => {
            setResume(normalizeResume(saved.data));
            setErrors({});
            scrollRef.current?.scrollTo({ y: savedBottom.current + 10, animated: true });
          },
        },
      ]
    );
  };

  const onDeleteSaved = () =>
    Alert.alert('Delete saved resume', 'Remove your saved resume from this phone?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (user) await clearSavedResume(user.id);
          setSaved(null);
          setFile(null);
        },
      },
    ]);

  const onReset = () =>
    Alert.alert('Clear form', 'Remove everything you entered in the form? Your saved resume is kept.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          setResume({ ...emptyResume(), fullName: user?.name ?? '', email: user?.email ?? '' });
          setErrors({});
        },
      },
    ]);

  if (!user) return <Redirect href="/login" />;

  const errorCount = Object.keys(errors).length;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Saved resume */}
        {saved && (
          <View
            style={styles.saved}
            onLayout={(e) => {
              savedBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height;
            }}
          >
            <View style={styles.savedTop}>
              <Ionicons name="document-text" size={28} color={colors.success} />
              <View style={{ flex: 1 }}>
                <Typography style={styles.savedTitle}>Your saved resume</Typography>
                <Typography variant="caption" numberOfLines={1}>
                  {saved.fileName}
                </Typography>
                <Typography variant="caption">Created {formatWhen(saved.createdAt)}</Typography>
              </View>
            </View>

            <View style={styles.actionRow}>
              <Pressable style={[styles.secondary, { flex: 1 }]} onPress={onPreview}>
                <Ionicons name="eye-outline" size={20} color={colors.primary} />
                <Typography style={styles.secondaryText}>Preview</Typography>
              </Pressable>
              <Pressable style={[styles.secondary, { flex: 1 }]} onPress={onEdit}>
                <Ionicons name="create-outline" size={20} color={colors.primary} />
                <Typography style={styles.secondaryText}>Edit</Typography>
              </Pressable>
            </View>

            <AppButton title="Download / Share PDF" onPress={onShare} loading={acting} />

            {canSaveToPhone && (
              <Pressable style={styles.secondary} onPress={onSave} disabled={acting}>
                <Ionicons name="download-outline" size={20} color={colors.primary} />
                <Typography style={styles.secondaryText}>Save to phone</Typography>
              </Pressable>
            )}

            <Pressable style={styles.deleteLink} onPress={onDeleteSaved} hitSlop={8}>
              <Typography style={{ color: colors.danger, fontWeight: '600' }}>
                Delete saved resume
              </Typography>
            </Pressable>
          </View>
        )}

        <View style={styles.intro}>
          <Typography variant="subtitle">
            {saved
              ? 'Update the details below and tap Create resume to replace your saved one.'
              : 'Fill in your details and create a clean, ATS-friendly PDF resume. Fields marked * are required. Your answers are saved on this phone as you type.'}
          </Typography>
        </View>

        {errorCount > 0 && (
          <View style={styles.banner}>
            <Ionicons name="alert-circle" size={22} color={colors.danger} />
            <Typography style={{ flex: 1, color: colors.danger, fontWeight: '600' }}>
              {errorCount} field{errorCount === 1 ? '' : 's'} need your attention (marked in red).
            </Typography>
          </View>
        )}

        {/* Personal */}
        <Card title="Personal details" required>
          <Field label="Full name" required placeholder="e.g. Priya Sharma" autoCapitalize="words" {...bind('fullName')} />
          <Field label="Professional title" placeholder="e.g. Android Developer" autoCapitalize="words" {...bind('title')} />
          <Field label="Email" required placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" {...bind('email')} />
          <Field label="Phone" required placeholder="+91 98765 43210" keyboardType="phone-pad" {...bind('phone')} />
          <Field label="Location" placeholder="City, State" autoCapitalize="words" {...bind('location')} />
          <Field label="LinkedIn" placeholder="linkedin.com/in/yourname" autoCapitalize="none" {...bind('linkedin')} />
          <Field label="GitHub / Portfolio" placeholder="github.com/yourname" autoCapitalize="none" {...bind('portfolio')} />
        </Card>

        {/* Summary */}
        <Card title="Overview" required>
          <Field
            label="Professional summary"
            required
            multiline
            placeholder="2 to 4 lines about who you are, your strongest skills and what you are looking for."
            hint="At least 40 characters. Mention your key skills and years of experience."
            {...bind('summary')}
          />
        </Card>

        {/* Skills */}
        <Card title="Skills" required>
          <Field
            label="Coding languages"
            required
            placeholder="Kotlin, Java, JavaScript, Python, SQL"
            hint="Separate with commas."
            {...bind('programmingLanguages')}
          />
          <Field
            label="Frameworks & tools"
            placeholder="React Native, Android Studio, Git, Firebase"
            hint="Separate with commas."
            {...bind('tools')}
          />
        </Card>

        {/* Experience */}
        <Card title="Experience">
          {resume.experience.length === 0 && (
            <Typography variant="caption" style={{ marginBottom: 12 }}>
              No experience added. Fresher? You can skip this and add projects instead.
            </Typography>
          )}
          {resume.experience.map((x: Experience, i) => (
            <ItemBox key={x.id} title={`Experience ${i + 1}`} onRemove={() => removeItem('experience', x.id)}>
              <Field label="Job title" required placeholder="Software Engineer" autoCapitalize="words" {...bindItem('experience', x.id, 'role')} />
              <Field label="Company" required placeholder="Company name" autoCapitalize="words" {...bindItem('experience', x.id, 'company')} />
              <Field label="Location" placeholder="City" autoCapitalize="words" {...bindItem('experience', x.id, 'location')} />
              <View style={styles.twoCols}>
                <View style={{ flex: 1 }}>
                  <Field label="Start" placeholder="Jun 2022" autoCapitalize="words" {...bindItem('experience', x.id, 'start')} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="End" placeholder="Present" autoCapitalize="words" {...bindItem('experience', x.id, 'end')} />
                </View>
              </View>
              <Field
                label="What you did"
                multiline
                placeholder={'One point per line, for example:\nBuilt the login and payments screens\nReduced app crashes by 30%'}
                {...bindItem('experience', x.id, 'details')}
              />
            </ItemBox>
          ))}
          <AddButton label="Add experience" onPress={() => setResume((r) => ({ ...r, experience: [...r.experience, blankExperience()] }))} />
        </Card>

        {/* Education */}
        <Card title="Education" required error={errors.education}>
          {resume.education.map((x: Education, i) => (
            <ItemBox
              key={x.id}
              title={`Education ${i + 1}`}
              canRemove={resume.education.length > 1}
              onRemove={() => removeItem('education', x.id)}
            >
              <Field label="Degree / course" required placeholder="B.E. in Computer Science" autoCapitalize="words" {...bindItem('education', x.id, 'degree')} />
              <Field label="College / school" required placeholder="Institution name" autoCapitalize="words" {...bindItem('education', x.id, 'institution')} />
              <View style={styles.twoCols}>
                <View style={{ flex: 1 }}>
                  <Field label="Year" placeholder="2018 – 2022" {...bindItem('education', x.id, 'year')} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Grade / CGPA" placeholder="8.4 CGPA" {...bindItem('education', x.id, 'grade')} />
                </View>
              </View>
            </ItemBox>
          ))}
          <AddButton label="Add education" onPress={() => setResume((r) => ({ ...r, education: [...r.education, blankEducation()] }))} />
        </Card>

        {/* Projects */}
        <Card title="Projects">
          {resume.projects.length === 0 && (
            <Typography variant="caption" style={{ marginBottom: 12 }}>
              Add 2 or 3 projects that show your skills.
            </Typography>
          )}
          {resume.projects.map((x: Project, i) => (
            <ItemBox key={x.id} title={`Project ${i + 1}`} onRemove={() => removeItem('projects', x.id)}>
              <Field label="Project name" required placeholder="Taskly, a to-do app" autoCapitalize="words" {...bindItem('projects', x.id, 'name')} />
              <Field label="Technologies used" placeholder="React Native, Expo, Firebase" {...bindItem('projects', x.id, 'tech')} />
              <Field label="Link" placeholder="github.com/you/project" autoCapitalize="none" {...bindItem('projects', x.id, 'link')} />
              <Field
                label="Description"
                multiline
                placeholder={'One point per line, for example:\nBuilt reminders and a biometric lock\nUsed Google Maps for the commute screen'}
                {...bindItem('projects', x.id, 'details')}
              />
            </ItemBox>
          ))}
          <AddButton label="Add project" onPress={() => setResume((r) => ({ ...r, projects: [...r.projects, blankProject()] }))} />
        </Card>

        {/* Extras */}
        <Card title="Certifications">
          <Field
            label="Certifications & achievements"
            multiline
            placeholder={'One per line, for example:\nGoogle Associate Android Developer\nWon college hackathon 2023'}
            {...bind('certifications')}
          />
        </Card>

        <Card title="Languages you speak">
          <Field label="Spoken languages" placeholder="English, Hindi, Kannada" hint="Separate with commas." {...bind('spokenLanguages')} />
        </Card>

        <Card title="Hobbies & interests">
          <Field label="Hobbies" placeholder="Chess, Photography, Cycling" hint="Separate with commas." {...bind('hobbies')} />
        </Card>

        <AppButton
          title={saved ? 'Update resume' : 'Create resume'}
          onPress={onCreate}
          loading={busy}
        />

        <Pressable onPress={onReset} style={{ alignItems: 'center', paddingVertical: 14 }}>
          <Typography style={{ color: colors.danger, fontWeight: '600' }}>Clear form</Typography>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}