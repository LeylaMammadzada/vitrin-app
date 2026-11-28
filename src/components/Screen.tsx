import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { colors, screenPadding } from '@/theme';

type Props = {
  children: ReactNode;
  /** Ekranın altında sabit qalan hərəkət paneli (əsas düymə) */
  footer?: ReactNode;
  header?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  dark?: boolean;
  edges?: Edge[];
  contentStyle?: ViewStyle;
};

export function Screen({ children, footer, header, scroll = true, padded = true, dark, edges = ['top', 'bottom'], contentStyle }: Props) {
  const bg = dark ? colors.brand.ink : colors.bg.canvas;
  const inner = [padded && styles.padded, contentStyle];
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: bg }]} edges={edges}>
      {header}
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView contentContainerStyle={[styles.grow, ...inner]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.root, ...inner]}>{children}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  grow: { flexGrow: 1 },
  padded: { paddingHorizontal: screenPadding },
  footer: { paddingHorizontal: screenPadding, paddingTop: 12, paddingBottom: 8, gap: 12 },
});
