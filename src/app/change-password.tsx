import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { Typography } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { useForm } from '@/hooks/useForm';
import { makeStyles } from '@/theme/makeStyles';
import { validateChangePassword } from '@/utils/validators';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

const useStyles = makeStyles((c) => ({
  container: { padding: 24, backgroundColor: c.surface, flexGrow: 1 },
}));

export default function ChangePasswordScreen() {
  const { user, changePassword } = useAuth();
  const router = useRouter();
  const styles = useStyles();
  const [saving, setSaving] = useState(false);

  const { values, errors, setValue, submit } = useForm(
    { current: '', password: '', confirm: '' },
    validateChangePassword
  );

  if (!user) return <Redirect href="/login" />;

  const onSave = () =>
    submit(async (v) => {
      setSaving(true);
      try {
        await changePassword(v.current, v.password);
        Alert.alert('Password updated', 'Your password has been changed.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } catch (e) {
        Alert.alert('Update failed', (e as Error).message);
      } finally {
        setSaving(false);
      }
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Typography variant="subtitle" style={{ marginBottom: 20 }}>
          Choose a new password with at least 6 characters.
        </Typography>

        <AppInput
          label="Current password"
          placeholder="Your current password"
          secureTextEntry
          value={values.current}
          onChangeText={setValue('current')}
          error={errors.current}
        />
        <AppInput
          label="New password"
          placeholder="Min 6 characters"
          secureTextEntry
          value={values.password}
          onChangeText={setValue('password')}
          error={errors.password}
        />
        <AppInput
          label="Confirm new password"
          placeholder="Repeat new password"
          secureTextEntry
          value={values.confirm}
          onChangeText={setValue('confirm')}
          error={errors.confirm}
        />

        <AppButton title="Update password" onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}