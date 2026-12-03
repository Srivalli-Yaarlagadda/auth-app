import { useTheme } from '@/context/ThemeContext';
import type { Colors } from '@/theme/colors';
import { useMemo } from 'react';
import { ImageStyle, TextStyle, ViewStyle } from 'react-native';

type AnyStyle = ViewStyle | TextStyle | ImageStyle;
type NamedStyles = Record<string, AnyStyle>;

// Usage:
//   const useStyles = makeStyles((c) => ({ box: { backgroundColor: c.surface } }));
//   const styles = useStyles(); // inside a component
//
// `T extends NamedStyles` gives the style object a contextual type, so values like
// fontWeight: '700' and flexDirection: 'row' keep their exact literal types.
export function makeStyles<T extends NamedStyles>(factory: (colors: Colors) => T) {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => factory(colors), [colors]);
  };
}