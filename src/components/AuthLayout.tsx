import { makeStyles } from '@/theme/makeStyles';
import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Typography } from './Typography';

type Props = { title: string; subtitle: string; children: ReactNode };

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.surface },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { marginBottom: 28 },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
}));

export function AuthLayout({ title, subtitle, children }: Props) {
  const styles = useStyles();

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.logo}>
              <Ionicons name="shield-checkmark" size={30} color="#fff" />
            </View>
            <Typography variant="title">{title}</Typography>
            <Typography variant="subtitle" style={{ marginTop: 6 }}>
              {subtitle}
            </Typography>
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}