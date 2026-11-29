import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, NavBar, Screen, Text } from '@/components';
import { confirmHandover, parseHandover } from '@/services/delivery';
import { colors, radius } from '@/theme';

/** Görüşdə satıcının QR kodunu skan etmək (alıcı) */
export default function ScanHandover() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [permission, requestPermission] = useCameraPermissions();
  const [msg, setMsg] = useState<string | null>(null);
  const busy = useRef(false);

  async function onScan(data: string) {
    if (busy.current) return;
    const h = parseHandover(data);
    if (!h) { setMsg('Bu Vitrin təhvil kodu deyil'); return; }
    if (h.orderId !== id) { setMsg('Bu QR başqa sifarişə aiddir'); return; }
    busy.current = true;
    try {
      if (await confirmHandover(id, h.code)) router.back();
      else setMsg('Kod qəbul olunmadı');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Alınmadı');
    } finally {
      setTimeout(() => { busy.current = false; }, 1500);
    }
  }

  return (
    <Screen header={<NavBar title="QR kodu skan edin" />}>
      {permission?.granted ? (
        <View style={styles.frame}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={(r) => onScan(r.data)} />
          <View style={styles.target} />
        </View>
      ) : (
        <View style={[styles.frame, { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }]}>
          <Text variant="body" color={colors.text.inverse} style={{ textAlign: 'center' }}>Skan üçün kameraya icazə lazımdır</Text>
          <Button label="İcazə ver" variant="secondary" onPress={requestPermission} />
        </View>
      )}
      <Text variant="caption" color={msg ? colors.status.danger : colors.text.secondary} style={{ marginTop: 16, textAlign: 'center' }}>
        {msg ?? 'Satıcının ekranındakı QR kodu çərçivəyə salın'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  frame: { marginTop: 8, aspectRatio: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.brand.ink, alignItems: 'center', justifyContent: 'center' },
  target: { width: '60%', aspectRatio: 1, borderRadius: radius.md, borderWidth: 3, borderColor: colors.text.inverse },
});
