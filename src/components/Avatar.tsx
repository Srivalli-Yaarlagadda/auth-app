import { Image, StyleSheet, View } from 'react-native';
import { Typography } from './Typography';

type Props = { name?: string; uri?: string | null; size?: number };

export function Avatar({ name, uri, size = 46 }: Props) {
  const box = { width: size, height: size, borderRadius: size / 2 };

  if (uri) return <Image source={{ uri }} style={[box, styles.image]} />;

  return (
    <View style={[box, styles.fallback]}>
      <Typography style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.4 }}>
        {name?.[0]?.toUpperCase()}
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: '#E5E7EB' },
  fallback: { backgroundColor: '#4F46E5', alignItems: 'center', justifyContent: 'center' },
});