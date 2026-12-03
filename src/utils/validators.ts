const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim());

export function validateLogin(v: { email: string; password: string }) {
  const e: Partial<Record<keyof typeof v, string>> = {};
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!isEmail(v.email)) e.email = 'Enter a valid email';
  if (!v.password) e.password = 'Password is required';
  return e;
}

export function validateRegister(v: { name: string; email: string; password: string; confirm: string }) {
  const e: Partial<Record<keyof typeof v, string>> = {};
  if (!v.name.trim()) e.name = 'Name is required';
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!isEmail(v.email)) e.email = 'Enter a valid email';
  if (!v.password) e.password = 'Password is required';
  else if (v.password.length < 6) e.password = 'Minimum 6 characters';
  if (v.confirm !== v.password) e.confirm = 'Passwords do not match';
  return e;
}

export function validateEmailOnly(v: { email: string }) {
  const e: Partial<Record<keyof typeof v, string>> = {};
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!isEmail(v.email)) e.email = 'Enter a valid email';
  return e;
}

export function validateProfile(v: { name: string; email: string }) {
  const e: Partial<Record<keyof typeof v, string>> = {};
  if (!v.name.trim()) e.name = 'Name is required';
  if (!v.email.trim()) e.email = 'Email is required';
  else if (!isEmail(v.email)) e.email = 'Enter a valid email';
  return e;
}

export function validateChangePassword(v: { current: string; password: string; confirm: string }) {
  const e: Partial<Record<keyof typeof v, string>> = {};
  if (!v.current) e.current = 'Current password is required';
  if (!v.password) e.password = 'New password is required';
  else if (v.password.length < 6) e.password = 'Minimum 6 characters';
  else if (v.password === v.current) e.password = 'New password must be different';
  if (!v.confirm) e.confirm = 'Please confirm the new password';
  else if (v.confirm !== v.password) e.confirm = 'Passwords do not match';
  return e;
}
export function validateTask(v: { title: string; description: string; priority: string }) {
  const e: Partial<Record<keyof typeof v, string>> = {};
  if (!v.title.trim()) e.title = 'Title is required';
  else if (v.title.trim().length > 60) e.title = 'Maximum 60 characters';
  if (v.description.trim().length > 200) e.description = 'Maximum 200 characters';
  return e;
}