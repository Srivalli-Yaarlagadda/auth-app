import { makeStyles } from '@/theme/makeStyles';
import { Text, TextProps } from 'react-native';

type Variant = 'title' | 'subtitle' | 'body' | 'caption';

const useStyles = makeStyles((c) => ({
  title: { fontSize: 28, fontWeight: '700', color: c.text },
  subtitle: { fontSize: 16, color: c.textMuted },
  body: { fontSize: 16, color: c.text },
  caption: { fontSize: 13, color: c.textMuted },
}));

export function Typography({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  const styles = useStyles();
  return <Text style={[styles[variant], style]} {...rest} />;
}