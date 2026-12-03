import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { AuthLayout } from '@/components/AuthLayout';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useForm } from '@/hooks/useForm';
import { validateRegister } from '@/utils/validators';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const { colors } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const { values, errors, setValue, submit } = useForm(
    { name: '', email: '', password: '', confirm: '' },
    validateRegister
  );

  const onSubmit = () =>
    submit(async (v) => {
      setSubmitting(true);
      try {
        await signUp(v.name, v.email, v.password);
      } catch (e) {
        Alert.alert('Registration failed', (e as Error).message);
      } finally {
        setSubmitting(false);
      }
    });

  return (
    <AuthLayout title="Create account" subtitle="Sign up to get started">
      <AppInput label="Full name" placeholder="Your name" autoCapitalize="words"
        value={values.name} onChangeText={setValue('name')} error={errors.name} />
      <AppInput label="Email" placeholder="you@example.com" keyboardType="email-address"
        value={values.email} onChangeText={setValue('email')} error={errors.email} />
      <AppInput label="Password" placeholder="Min 6 characters" secureTextEntry
        value={values.password} onChangeText={setValue('password')} error={errors.password} />
      <AppInput label="Confirm password" placeholder="Repeat password" secureTextEntry
        value={values.confirm} onChangeText={setValue('confirm')} error={errors.confirm} />

      <AppButton title="Create account" onPress={onSubmit} loading={submitting} />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
        <Typography variant="caption">Already have an account? </Typography>
        <Link href="/login" style={{ color: colors.primary, fontSize: 13, fontWeight: '600' }}>Log in</Link>
      </View>
    </AuthLayout>
  );
}