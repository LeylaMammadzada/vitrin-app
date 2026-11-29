import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import PhoneScreen from '@/app/(auth)/phone';
import { SessionProvider } from '@/store/session';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

const renderScreen = () => render(<SessionProvider><PhoneScreen /></SessionProvider>);

describe('02 · Telefon nömrəsi ekranı', () => {
  beforeEach(() => jest.clearAllMocks());

  it('nömrəni yazarkən formatlayır', async () => {
    await renderScreen();
    const input = screen.getByTestId('phone-input');
    await fireEvent.changeText(input, '501234567');
    expect(screen.getByTestId('phone-input').props.value).toBe('50 123 45 67');
  });

  it('yanlış nömrədə "Kod göndər" deaktivdir', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('phone-input'), '40123');
    expect(screen.getByTestId('send-code')).toBeDisabled();
  });

  it('düzgün nömrədə OTP ekranına keçir', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('phone-input'), '+994 55 765 43 21');
    await fireEvent.press(screen.getByTestId('send-code'));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/otp'));
  });
});
