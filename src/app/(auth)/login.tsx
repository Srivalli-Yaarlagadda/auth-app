import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { AuthLayout } from '@/components/AuthLayout';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useForm } from '@/hooks/useForm';
import { validateLogin } from '@/utils/validators';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { colors } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const { values, errors, setValue, submit } = useForm({ email: '', password: '' }, validateLogin);

  const onSubmit = () =>
    submit(async (v) => {
      setSubmitting(true);
      try {
        await signIn(v.email, v.password);
      } catch (e) {
        Alert.alert('Login failed', (e as Error).message);
      } finally {
        setSubmitting(false);
      }
    });

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue">
      <AppInput label="Email" placeholder="you@example.com" keyboardType="email-address"
        value={values.email} onChangeText={setValue('email')} error={errors.email} />
      <AppInput label="Password" placeholder="Your password" secureTextEntry
        value={values.password} onChangeText={setValue('password')} error={errors.password} />

      <Link href="/forgot-password" style={{ alignSelf: 'flex-end', color: colors.primary, marginBottom: 8 }}>
        Forgot password?
      </Link>

      <AppButton title="Log in" onPress={onSubmit} loading={submitting} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
        <Typography variant="caption">Don't have an account? </Typography>
        <Link href="/register" style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>Sign up</Link>
      </View>
    </AuthLayout>
  );
}