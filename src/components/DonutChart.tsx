import { useTheme } from '@/context/ThemeContext';
import { makeStyles } from '@/theme/makeStyles';
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Typography } from './Typography';

type Segment = { value: number; color: string };

type Props = {
  size?: number;
  stroke?: number;
  segments: Segment[];
  centerValue: string;
  centerLabel: string;
};

const useStyles = makeStyles(() => ({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', top: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 30, fontWeight: '800' },
}));

export function DonutChart({ size = 150, stroke = 18, segments, centerValue, centerLabel }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [progress, setProgress] = useState(0); // 0 -> 1 sweep animation

  useEffect(() => {
    const anim = new Animated.Value(0);
    const id = anim.addListener(({ value }) => setProgress(value));
    Animated.timing(anim, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => {
      anim.stopAnimation();
      anim.removeListener(id);
    };
  }, []);

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const visible = segments.filter((s) => s.value > 0);
  const total = visible.reduce((sum, s) => sum + s.value, 0);
  const gap = visible.length > 1 ? 3 : 0; // small space between arcs
  const sweep = progress * circumference;

  let start = 0;
  const arcs = visible.map((seg) => {
    const slot = (seg.value / total) * circumference;
    const arcLength = Math.max(0, slot - gap);
    const drawn = Math.max(0, Math.min(arcLength, sweep - start));
    const node =
      drawn > 0 ? (
        <Circle
          key={seg.color}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={seg.color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${drawn} ${circumference}`}
          strokeDashoffset={-start}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      ) : null;
    start += slot;
    return node;
  });

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceAlt}
          strokeWidth={stroke}
          fill="none"
        />
        {total > 0 && arcs}
      </Svg>

      <View style={[styles.center, { width: size, height: size }]}>
        <Typography style={styles.value}>{centerValue}</Typography>
        <Typography variant="caption">{centerLabel}</Typography>
      </View>
    </View>
  );
}