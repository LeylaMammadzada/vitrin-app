import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUp, ShieldAlert, Tag } from 'lucide-react-native';
import { Avatar, Button, NavBar, ProductImage, Screen, Text } from '@/components';
import { chats, looksSensitive, Msg, thread } from '@/data/chats';
import { formatPrice, products } from '@/data/mock';
import { colors, radius, type } from '@/theme';

/** 27 · Çat: yuxarıda məhsul kartı, qiymət təklifi balonu, nömrə/kart paylaşanda xəbərdarlıq */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chat = chats.find((c) => c.id === id) ?? chats[0];
  const p = products.find((x) => x.id === chat.productId) ?? products[0];
  const [messages, setMessages] = useState<Msg[]>(chat.id === 'c1' ? thread : thread.slice(0, 2));
  const [text, setText] = useState('');
  const [offerMode, setOfferMode] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null);
  const warn = !offerMode && looksSensitive(text);

  function send() {
    const t = text.trim();
    if (!t) return;
    const now = new Date();
    const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    const amount = Number(t.replace(/\D/g, ''));
    setMessages((m) => [...m, offerMode && amount ? { id: `m${m.length + 1}`, from: 'me', offer: amount, time } : { id: `m${m.length + 1}`, from: 'me', text: t, time }]);
    setText('');
    setOfferMode(false);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }

  return (
    <Screen scroll={false} padded={false}
      header={
        <NavBar right={<Avatar name={chat.name} size={36} />}
          title={chat.name} />
      }>
      <Text variant="caption" color={chat.online ? colors.brand.emerald : colors.text.tertiary} align="center" style={{ marginTop: -10 }}>
        {chat.online ? 'onlayn' : 'bir az əvvəl'}
      </Text>

      <View style={styles.product}>
        <ProductImage tint={p.tint} iconSize={0} style={styles.thumb} />
        <View style={{ flex: 1 }}>
          <Text variant="captionMedium" numberOfLines={1}>{p.title}</Text>
          <Text variant="title">{formatPrice(p.price)}</Text>
        </View>
        <View style={{ width: 84 }}>
          <Button label="Al" variant="emerald" onPress={() => router.push({ pathname: '/checkout/[id]', params: { id: p.id } })} />
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text variant="caption" color={colors.text.tertiary} align="center" style={{ marginBottom: 8 }}>Bu gün</Text>}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => (
          <View style={[styles.bubbleRow, item.from === 'me' ? styles.right : styles.left]}>
            {item.offer ? (
              <View style={styles.offer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Tag size={14} color={colors.brand.gold} strokeWidth={2} />
                  <Text variant="caption" color={colors.text.secondary}>Qiymət təklifiniz</Text>
                </View>
                <Text variant="h20">{formatPrice(item.offer)}</Text>
                <Text variant="caption" color={colors.status.warning}>Satıcının cavabı gözlənilir</Text>
              </View>
            ) : (
              <View style={[styles.bubble, item.from === 'me' ? styles.mine : styles.theirs]}>
                <Text variant="body" color={item.from === 'me' ? colors.text.inverse : colors.text.primary}>{item.text}</Text>
              </View>
            )}
            <Text variant="micro" color={colors.text.tertiary} style={{ marginTop: 2 }}>{item.time}</Text>
          </View>
        )}
      />

      <View style={styles.composer}>
        {warn ? (
          <View style={styles.warn} testID="chat-warning">
            <ShieldAlert size={16} color={colors.status.warning} strokeWidth={2} />
            <Text variant="caption" color={colors.text.primary} style={{ flex: 1 }}>
              Ödənişi yalnız tətbiqdə edin. Kart məlumatınızı çatda heç kimə yazmayın.
            </Text>
          </View>
        ) : null}
        <View style={styles.inputRow}>
          <Pressable onPress={() => setOfferMode((v) => !v)} style={[styles.offerBtn, offerMode && styles.offerBtnOn]} accessibilityLabel="Qiymət təklif et" testID="offer-mode">
            <Tag size={18} color={offerMode ? colors.text.inverse : colors.text.primary} strokeWidth={1.8} />
          </Pressable>
          <TextInput value={text} onChangeText={setText} placeholder={offerMode ? 'Təklif, ₼' : 'Mesaj yazın'}
            keyboardType={offerMode ? 'number-pad' : 'default'} placeholderTextColor={colors.text.tertiary}
            style={[type.body, styles.input]} onSubmitEditing={send} testID="chat-input" />
          <Pressable onPress={send} disabled={!text.trim()} style={[styles.send, !text.trim() && { opacity: 0.4 }]} accessibilityLabel="Göndər" testID="chat-send">
            <ArrowUp size={20} color={colors.text.inverse} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  product: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginTop: 10, padding: 10, borderRadius: radius.lg, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.default },
  thumb: { width: 44, height: 54, borderRadius: radius.sm },
  list: { padding: 16, gap: 10 },
  bubbleRow: { maxWidth: '80%' },
  left: { alignSelf: 'flex-start' },
  right: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  mine: { backgroundColor: colors.brand.ink, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.bg.surface, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: colors.border.default },
  offer: { padding: 14, borderRadius: 18, borderBottomRightRadius: 6, backgroundColor: colors.brand.goldSoft, gap: 4, minWidth: 200 },
  composer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, gap: 8, borderTopWidth: 1, borderTopColor: colors.border.default, backgroundColor: colors.bg.surface },
  warn: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 10, borderRadius: radius.md, backgroundColor: '#FBF1E1' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  offerBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg.muted, alignItems: 'center', justifyContent: 'center' },
  offerBtnOn: { backgroundColor: colors.brand.gold },
  input: { flex: 1, minWidth: 0, height: 44, borderRadius: 22, backgroundColor: colors.bg.muted, paddingHorizontal: 16, color: colors.text.primary },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand.ink, alignItems: 'center', justifyContent: 'center' },
});
