import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { AuthLayout } from '@/components/AuthLayout';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useForm } from '@/hooks/useForm';
import { validateEmailOnly } from '@/utils/validators';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const { values, errors, setValue, submit } = useForm({ email: '' }, validateEmailOnly);

  const onSubmit = () =>
    submit(async (v) => {
      setSubmitting(true);
      try {
        await resetPassword(v.email);
        Alert.alert('Check your email', 'A password reset link has been sent.', [
          { text: 'OK', onPress: () => router.replace('/login') },
        ]);
      } catch (e) {
        Alert.alert('Error', (e as Error).message);
      } finally {
        setSubmitting(false);
      }
    });

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email and we'll send a reset link">
      <AppInput label="Email" placeholder="you@example.com" keyboardType="email-address"
        value={values.email} onChangeText={setValue('email')} error={errors.email} />
      <AppButton title="Send reset link" onPress={onSubmit} loading={submitting} />
      <Link href="/login" style={{ alignSelf: 'center', color: colors.primary, marginTop: 20 }}>
        Back to login
      </Link>
    </AuthLayout>
  );
}