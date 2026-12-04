import React from 'react';
import { Pressable, Text } from 'react-native';
import { styles } from '../styles';
import { useTheme } from '../theme';

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? palette.accent : palette.light },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: active ? palette.accentText : palette.text },
          active && { fontWeight: '800' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
