import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme/makeStyles';
import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 12, marginBottom: 6 },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
}));

function Dot({ delay, color }: { delay: number; color: string }) {
  const value = useRef(new Animated.Value(0)).current;
  const styles = useStyles();

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(value, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(value, { toValue: 0, duration: 280, useNativeDriver: true }),
        Animated.delay(560 - delay),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [delay, value]);

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          backgroundColor: color,
          opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
          transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
        },
      ]}
    />
  );
}

export function TypingBubble() {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.bubble}>
        <Dot delay={0} color={colors.textMuted} />
        <Dot delay={160} color={colors.textMuted} />
        <Dot delay={320} color={colors.textMuted} />
      </View>
    </View>
  );
}