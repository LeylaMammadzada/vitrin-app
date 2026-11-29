import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router/tabs';
import { House, MessageCircle, Plus, Search, User } from 'lucide-react-native';
import { colors, fonts } from '@/theme';
import { t, useLocale } from '@/i18n';

export default function TabsLayout() {
  useLocale(); // dil dəyişəndə tab adları yenilənsin
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.ink,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 10.5, letterSpacing: 0.3 },
        tabBarStyle: { backgroundColor: colors.bg.canvas, borderTopColor: colors.border.default, ...(Platform.OS === 'web' ? { height: 68, paddingBottom: 10 } : null) },
        sceneStyle: { backgroundColor: colors.bg.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ tabBarButtonTestID: 'tab-index', title: t('Əsas'), tabBarIcon: ({ color }) => <House size={23} color={color} strokeWidth={1.6} /> }} />
      <Tabs.Screen name="search" options={{ tabBarButtonTestID: 'tab-search', title: t('Axtarış'), tabBarIcon: ({ color }) => <Search size={23} color={color} strokeWidth={1.6} /> }} />
      <Tabs.Screen
        name="sell"
        options={{
          title: '',
          tabBarButtonTestID: 'tab-sell',
          tabBarAccessibilityLabel: t('Sat'),
          tabBarIcon: () => (
            <View style={styles.sell}><Plus size={22} color={colors.brand.foil[0]} strokeWidth={2} /></View>
          ),
        }}
      />
      <Tabs.Screen name="messages" options={{ tabBarButtonTestID: 'tab-messages', title: t('Mesajlar'), tabBarIcon: ({ color }) => <MessageCircle size={23} color={color} strokeWidth={1.6} /> }} />
      <Tabs.Screen name="profile" options={{ tabBarButtonTestID: 'tab-profile', title: t('Profil'), tabBarIcon: ({ color }) => <User size={23} color={color} strokeWidth={1.6} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sell: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.brand.ink, alignItems: 'center', justifyContent: 'center', marginTop: 12, borderWidth: 1.5, borderColor: colors.brand.gold },
});
