import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export type Experience = {
  id: string;
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  details: string;
};
export type Education = {
  id: string;
  degree: string;
  institution: string;
  year: string;
  grade: string;
};
export type Project = {
  id: string;
  name: string;
  tech: string;
  link: string;
  details: string;
};

export type Resume = {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
  summary: string;
  programmingLanguages: string;
  tools: string;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  certifications: string;
  spokenLanguages: string;
  hobbies: string;
};

export type Errors = Record<string, string>;
export type ResumeFile = { uri: string; name: string; html: string };

// The last resume the user created
export type SavedResume = { data: Resume; createdAt: number; fileName: string };

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const blankExperience = (): Experience => ({
  id: newId(), role: '', company: '', location: '', start: '', end: '', details: '',
});
export const blankEducation = (): Education => ({
  id: newId(), degree: '', institution: '', year: '', grade: '',
});
export const blankProject = (): Project => ({
  id: newId(), name: '', tech: '', link: '', details: '',
});

export const emptyResume = (): Resume => ({
  fullName: '',
  title: '',
  email: '',
  phone: '',
  location: '',
  linkedin: '',
  portfolio: '',
  summary: '',
  programmingLanguages: '',
  tools: '',
  experience: [],
  education: [blankEducation()],
  projects: [],
  certifications: '',
  spokenLanguages: '',
  hobbies: '',
});

// Makes sure old or partial saved data always has every field
export function normalizeResume(saved: Partial<Resume> | null | undefined): Resume {
  const merged: Resume = { ...emptyResume(), ...(saved ?? {}) };
  if (!Array.isArray(merged.education) || merged.education.length === 0) {
    merged.education = [blankEducation()];
  }
  if (!Array.isArray(merged.experience)) merged.experience = [];
  if (!Array.isArray(merged.projects)) merged.projects = [];
  return merged;
}

// ---------- saved draft (per user, the form while typing) ----------
const keyFor = (userId: string) => `resume:${userId}`;

export async function loadResume(userId: string): Promise<Resume | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return null;
    return normalizeResume(JSON.parse(raw));
  } catch {
    return null;
  }
}

export const saveResume = (userId: string, r: Resume) =>
  AsyncStorage.setItem(keyFor(userId), JSON.stringify(r)).catch(() => {});

// ---------- last created resume (per user) ----------
const savedKey = (userId: string) => `resume-created:${userId}`;

export async function loadSavedResume(userId: string): Promise<SavedResume | null> {
  try {
    const raw = await AsyncStorage.getItem(savedKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.data) return null;
    return {
      data: normalizeResume(parsed.data),
      createdAt: Number(parsed.createdAt) || Date.now(),
      fileName: String(parsed.fileName || 'My_Resume.pdf'),
    };
  } catch {
    return null;
  }
}

export async function storeSavedResume(userId: string, data: Resume): Promise<SavedResume> {
  const clean = cleanResume(data);
  const saved: SavedResume = {
    data: clean,
    createdAt: Date.now(),
    fileName: fileNameFor(clean),
  };
  await AsyncStorage.setItem(savedKey(userId), JSON.stringify(saved)).catch(() => {});
  return saved;
}

export const clearSavedResume = (userId: string) =>
  AsyncStorage.removeItem(savedKey(userId)).catch(() => {});

// ---------- validation ----------
const filled = (...v: string[]) => v.some((x) => x.trim().length > 0);

export function validateResume(r: Resume): Errors {
  const e: Errors = {};

  if (r.fullName.trim().length < 2) e.fullName = 'Enter your full name';
  if (!/^\S+@\S+\.\S+$/.test(r.email.trim())) e.email = 'Enter a valid email';
  const digits = r.phone.replace(/\D/g, '').length;
  if (digits < 7 || digits > 15) e.phone = 'Enter a valid phone number';
  if (r.summary.trim().length < 40) e.summary = 'Write at least 40 characters';
  if (!r.programmingLanguages.trim()) e.programmingLanguages = 'Add at least one skill';

  // Education: at least one complete entry
  const eduFilled = r.education.filter((x) => filled(x.degree, x.institution, x.year, x.grade));
  if (eduFilled.length === 0) {
    e.education = 'Add at least one education entry';
    const first = r.education[0];
    if (first) {
      e[`education:${first.id}:degree`] = 'Required';
      e[`education:${first.id}:institution`] = 'Required';
    }
  }
  eduFilled.forEach((x) => {
    if (!x.degree.trim()) e[`education:${x.id}:degree`] = 'Required';
    if (!x.institution.trim()) e[`education:${x.id}:institution`] = 'Required';
  });

  // Experience and projects are optional, but a started entry must be complete
  r.experience
    .filter((x) => filled(x.role, x.company, x.location, x.start, x.end, x.details))
    .forEach((x) => {
      if (!x.role.trim()) e[`experience:${x.id}:role`] = 'Required';
      if (!x.company.trim()) e[`experience:${x.id}:company`] = 'Required';
    });
  r.projects
    .filter((x) => filled(x.name, x.tech, x.link, x.details))
    .forEach((x) => {
      if (!x.name.trim()) e[`projects:${x.id}:name`] = 'Required';
    });

  return e;
}

// ---------- ATS-friendly HTML ----------
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const lines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim().replace(/^[-•*·–]\s*/, ''))
    .filter(Boolean);

const bulletList = (text: string) => {
  const items = lines(text);
  return items.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
};

const csv = (text: string) =>
  text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const range = (start: string, end: string) =>
  start.trim() ? `${start.trim()} – ${end.trim() || 'Present'}` : end.trim();

const section = (title: string, body: string) =>
  body ? `<h2>${title}</h2>${body}` : '';

export function buildResumeHtml(r: Resume): string {
  const contact = [r.location, r.phone, r.email, r.linkedin, r.portfolio]
    .map((x) => x.trim())
    .filter(Boolean)
    .map(esc)
    .join(' | ');

  const summary = r.summary.trim() ? `<p>${esc(r.summary.trim())}</p>` : '';

  const skillRows: string[] = [];
  const langs = csv(r.programmingLanguages);
  const tools = csv(r.tools);
  if (langs.length) skillRows.push(`<p><b>Programming Languages:</b> ${esc(langs.join(', '))}</p>`);
  if (tools.length) skillRows.push(`<p><b>Frameworks &amp; Tools:</b> ${esc(tools.join(', '))}</p>`);

  const experience = r.experience
    .map((x) => {
      const place = [x.company, x.location].map((s) => s.trim()).filter(Boolean).join(', ');
      const dates = range(x.start, x.end);
      const sub = [place, dates].filter(Boolean).map(esc).join(' | ');
      return `<div class="entry"><div class="head">${esc(x.role)}</div>${
        sub ? `<div class="sub">${sub}</div>` : ''
      }${bulletList(x.details)}</div>`;
    })
    .join('');

  const education = r.education
    .map((x) => {
      const sub = [x.institution, x.year, x.grade ? `Grade: ${x.grade}` : '']
        .map((s) => s.trim())
        .filter(Boolean)
        .map(esc)
        .join(' | ');
      return `<div class="entry"><div class="head">${esc(x.degree)}</div>${
        sub ? `<div class="sub">${sub}</div>` : ''
      }</div>`;
    })
    .join('');

  const projects = r.projects
    .map((x) => {
      const sub = [x.tech ? `Tech: ${x.tech}` : '', x.link]
        .map((s) => s.trim())
        .filter(Boolean)
        .map(esc)
        .join(' | ');
      return `<div class="entry"><div class="head">${esc(x.name)}</div>${
        sub ? `<div class="sub">${sub}</div>` : ''
      }${bulletList(x.details)}</div>`;
    })
    .join('');

  const spoken = csv(r.spokenLanguages);
  const hobbies = csv(r.hobbies);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #000; line-height: 1.4; margin: 0; padding: 0; }
  h1 { font-size: 21pt; margin: 0 0 2px 0; text-align: center; }
  .title { text-align: center; font-size: 11.5pt; margin-bottom: 4px; }
  .contact { text-align: center; font-size: 9.5pt; margin-bottom: 6px; }
  h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.5px; margin: 14px 0 6px 0; padding-bottom: 2px; border-bottom: 1px solid #000; }
  p { margin: 3px 0; }
  .entry { margin-bottom: 8px; page-break-inside: avoid; }
  .head { font-weight: bold; }
  .sub { font-size: 10pt; }
  ul { margin: 3px 0 0 0; padding-left: 18px; }
  li { margin-bottom: 2px; }
</style>
</head>
<body>
  <h1>${esc(r.fullName.trim())}</h1>
  ${r.title.trim() ? `<div class="title">${esc(r.title.trim())}</div>` : ''}
  <div class="contact">${contact}</div>
  ${section('Professional Summary', summary)}
  ${section('Technical Skills', skillRows.join(''))}
  ${section('Work Experience', experience)}
  ${section('Education', education)}
  ${section('Projects', projects)}
  ${section('Certifications', bulletList(r.certifications))}
  ${section('Languages', spoken.length ? `<p>${esc(spoken.join(', '))}</p>` : '')}
  ${section('Interests', hobbies.length ? `<p>${esc(hobbies.join(', '))}</p>` : '')}
</body>
</html>`;
}

// ---------- remove blank entries before building ----------
export function cleanResume(r: Resume): Resume {
  const t = (s: string) => s.trim();
  return {
    ...r,
    fullName: t(r.fullName),
    title: t(r.title),
    email: t(r.email),
    phone: t(r.phone),
    location: t(r.location),
    linkedin: t(r.linkedin),
    portfolio: t(r.portfolio),
    summary: t(r.summary),
    programmingLanguages: t(r.programmingLanguages),
    tools: t(r.tools),
    certifications: t(r.certifications),
    spokenLanguages: t(r.spokenLanguages),
    hobbies: t(r.hobbies),
    experience: r.experience.filter((x) =>
      filled(x.role, x.company, x.location, x.start, x.end, x.details)
    ),
    education: r.education.filter((x) => filled(x.degree, x.institution, x.year, x.grade)),
    projects: r.projects.filter((x) => filled(x.name, x.tech, x.link, x.details)),
  };
}

// ---------- PDF ----------
export function fileNameFor(r: Resume): string {
  const base = r.fullName.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'My';
  return `${base}_Resume.pdf`;
}

export async function generateResumePdf(r: Resume): Promise<ResumeFile> {
  const clean = cleanResume(r);
  const html = buildResumeHtml(clean);
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4
  const name = fileNameFor(clean);

  // Give the file a proper name (recruiters and ATS read the file name)
  try {
    const FS = await import('expo-file-system/legacy');
    const dest = `${FS.cacheDirectory ?? ''}${name}`;
    await FS.deleteAsync(dest, { idempotent: true });
    await FS.moveAsync({ from: uri, to: dest });
    return { uri: dest, name, html };
  } catch {
    return { uri, name, html };
  }
}

// True if a generated PDF is still on the phone (Android can clear its cache)
export async function fileExists(uri: string): Promise<boolean> {
  try {
    const FS = await import('expo-file-system/legacy');
    const info = await FS.getInfoAsync(uri);
    return info.exists;
  } catch {
    return false;
  }
}

export async function shareResume(file: ResumeFile): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Save or share your resume',
    UTI: 'com.adobe.pdf',
  });
  return true;
}

// Android: save straight into a folder the user picks (for example Downloads)
export async function saveToPhone(file: ResumeFile): Promise<'saved' | 'cancelled'> {
  const FS = await import('expo-file-system/legacy');
  const saf = FS.StorageAccessFramework;
  const perm = await saf.requestDirectoryPermissionsAsync();
  if (!perm.granted) return 'cancelled';

  const base64 = await FS.readAsStringAsync(file.uri, { encoding: FS.EncodingType.Base64 });
  const dest = await saf.createFileAsync(
    perm.directoryUri,
    file.name.replace(/\.pdf$/i, ''),
    'application/pdf'
  );
  await FS.writeAsStringAsync(dest, base64, { encoding: FS.EncodingType.Base64 });
  return 'saved';
}

// Opens the system preview from the saved data (no PDF file needed)
export const previewResumeData = (r: Resume) =>
  Print.printAsync({ html: buildResumeHtml(cleanResume(r)) });

export const canSaveToPhone = Platform.OS === 'android';