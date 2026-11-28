import { View } from 'react-native';
import { Screen } from './Screen';
import { Text } from './Text';
import { colors } from '@/theme';

export function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <Screen edges={['top']}>
      <Text variant="h24" style={{ marginTop: 16 }}>{title}</Text>
      <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 80 }}>
        <Text variant="body" color={colors.text.secondary} align="center">{text}</Text>
      </View>
    </Screen>
  );
}
