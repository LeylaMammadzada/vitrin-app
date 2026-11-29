import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router/tabs';
import { House, MessageCircle, Plus, Search, User } from 'lucide-react-native';
import { colors, fonts } from '@/theme';
import { t } from '@/i18n';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.ink,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.bg.surface, borderTopColor: colors.border.default, ...(Platform.OS === 'web' ? { height: 68, paddingBottom: 10 } : null) },
        sceneStyle: { backgroundColor: colors.bg.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Əsas'), tabBarIcon: ({ color }) => <House size={24} color={color} strokeWidth={1.8} /> }} />
      <Tabs.Screen name="search" options={{ title: t('Axtarış'), tabBarIcon: ({ color }) => <Search size={24} color={color} strokeWidth={1.8} /> }} />
      <Tabs.Screen
        name="sell"
        options={{
          title: '',
          tabBarAccessibilityLabel: 'Sat',
          tabBarIcon: () => (
            <View style={styles.sell}><Plus size={24} color={colors.text.inverse} strokeWidth={2.2} /></View>
          ),
        }}
      />
      <Tabs.Screen name="messages" options={{ title: t('Mesajlar'), tabBarIcon: ({ color }) => <MessageCircle size={24} color={color} strokeWidth={1.8} /> }} />
      <Tabs.Screen name="profile" options={{ title: t('Profil'), tabBarIcon: ({ color }) => <User size={24} color={color} strokeWidth={1.8} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sell: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand.ink, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});
