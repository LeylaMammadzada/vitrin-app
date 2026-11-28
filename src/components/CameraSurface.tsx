import { ReactNode, Ref, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { CameraOff } from 'lucide-react-native';
import { Text } from './Text';
import { colors, radius } from '@/theme';

export type CapturedPhoto = { uri: string; width: number; height: number };
export type CameraHandle = {
  /** Şəkil çəkir. Kamera yoxdursa/icazə verilməyibsə null (ekran demo rejimində davam edir). */
  capture: () => Promise<CapturedPhoto | null>;
};

type Props = {
  ref?: Ref<CameraHandle>;
  facing?: CameraType;
  style?: StyleProp<ViewStyle>;
  /** Kameranın üstündə çəkilən çərçivə/ipucu */
  children?: ReactNode;
};

/**
 * expo-camera üzərində ortaq kamera səthi: icazə, xəta və "kamera yoxdur" halları.
 * Web demo-da (iframe) kamera çox vaxt bağlıdır — onda sadəcə çərçivə göstərilir və
 * capture() null qaytarır, axın simulyasiya ilə davam edir.
 */
export function CameraSurface({ ref, facing = 'back', style, children }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const live = !!permission?.granted && !failed;

  useImperativeHandle(ref, () => ({
    async capture() {
      if (!live || !ready || !cam.current) return null;
      try {
        const p = await cam.current.takePictureAsync({ quality: 0.85 });
        return p ? { uri: p.uri, width: p.width, height: p.height } : null;
      } catch (e) {
        console.warn('takePictureAsync', e);
        return null;
      }
    },
  }), [live, ready]);

  return (
    <View style={[styles.root, style]}>
      {live ? (
        <CameraView
          ref={cam}
          style={StyleSheet.absoluteFill}
          facing={facing}
          mirror={facing === 'front'}
          onCameraReady={() => setReady(true)}
          onMountError={() => setFailed(true)}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.overlay]} pointerEvents="box-none">
        {children}
      </View>
      {!live && permission && !permission.granted && permission.canAskAgain && !failed ? (
        <Pressable onPress={requestPermission} style={styles.ask} testID="camera-permission">
          <Text variant="captionMedium" color={colors.brand.ink}>Kameraya icazə ver</Text>
        </Pressable>
      ) : null}
      {!live && (failed || (permission && !permission.granted && !permission.canAskAgain)) ? (
        <View style={styles.off}>
          <CameraOff size={14} color="rgba(255,255,255,0.7)" strokeWidth={1.8} />
          <Text variant="micro" color="rgba(255,255,255,0.7)">Kamera əlçatan deyil · demo rejimi</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.06)' },
  overlay: { alignItems: 'center', justifyContent: 'center' },
  ask: { position: 'absolute', bottom: 12, alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.text.inverse },
  off: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 },
});
