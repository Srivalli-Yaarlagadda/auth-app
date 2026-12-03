export const lightColors = {
  background: '#F9FAFB', // screen background
  surface: '#FFFFFF', // cards, headers, form screens
  surfaceAlt: '#F3F4F6', // dividers, soft areas
  border: '#E5E7EB',
  inputBg: '#F9FAFB',
  inputBorder: '#D1D5DB',
  text: '#111827',
  textMuted: '#6B7280',
  placeholder: '#9CA3AF',
  icon: '#9CA3AF',
  primary: '#4F46E5',
  primarySoft: '#EEF2FF',
  danger: '#DC2626',
  success: '#16A34A',
  warning: '#D97706',
  chip: '#E5E7EB',
  chipText: '#374151',
  switchOff: '#D1D5DB',
  switchTrack: '#A5B4FC',
};

export type Colors = { [K in keyof typeof lightColors]: string };

export const darkColors: Colors = {
  background: '#0B0F19',
  surface: '#161B26',
  surfaceAlt: '#1F2533',
  border: '#2A3140',
  inputBg: '#1F2533',
  inputBorder: '#374151',
  text: '#F3F4F6',
  textMuted: '#9CA3AF',
  placeholder: '#6B7280',
  icon: '#6B7280',
  primary: '#6366F1',
  primarySoft: '#2A2D5E',
  danger: '#F87171',
  success: '#4ADE80',
  warning: '#FBBF24',
  chip: '#262D3D',
  chipText: '#D1D5DB',
  switchOff: '#374151',
  switchTrack: '#4338CA',
};