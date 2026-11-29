import { Redirect } from 'expo-router';

/** vitrin://instagram?code=... — Instagram girişindən qayıdış (kod WebBrowser auth sessiyasında oxunur) */
export default function InstagramReturn() {
  return <Redirect href="/sell/instagram" />;
}
