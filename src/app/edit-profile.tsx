import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { useAuth } from '@/context/AuthContext';
import { useForm } from '@/hooks/useForm';
import { makeStyles } from '@/theme/makeStyles';
import { validateProfile } from '@/utils/validators';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

const useStyles = makeStyles((c) => ({
  container: { padding: 24, backgroundColor: c.surface, flexGrow: 1 },
}));

export default function EditProfileScreen() {
  const { user, updateProfile } = useAuth();
  const router = useRouter();
  const styles = useStyles();
  const [saving, setSaving] = useState(false);

  const { values, errors, setValue, submit } = useForm(
    { name: user?.name ?? '', email: user?.email ?? '' },
    validateProfile
  );

  if (!user) return <Redirect href="/login" />;

  const onSave = () =>
    submit(async (v) => {
      setSaving(true);
      try {
        await updateProfile(v.name, v.email);
        Alert.alert('Saved', 'Your profile has been updated.', [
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
        <AppInput label="Full name" autoCapitalize="words"
          value={values.name} onChangeText={setValue('name')} error={errors.name} />
        <AppInput label="Email" keyboardType="email-address"
          value={values.email} onChangeText={setValue('email')} error={errors.email} />
        <AppButton title="Save changes" onPress={onSave} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}