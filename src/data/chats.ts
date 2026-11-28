/** Mesajlar üçün mock data */
export type Chat = {
  id: string;
  name: string;
  productId: string;
  last: string;
  time: string;
  unread: number;
  role: 'buying' | 'selling';
  online?: boolean;
};

export type Msg = { id: string; from: 'me' | 'them'; text?: string; time: string; offer?: number };

export const chats: Chat[] = [
  { id: 'c1', name: 'Fərid Əliyev', productId: 'p1', last: 'Bəli, qutusu da var. Sabah göndərə bilərəm.', time: '14:32', unread: 2, role: 'buying', online: true },
  { id: 'c2', name: 'Aysel Məmmədova', productId: 'p2', last: 'Ölçüsü M-dir, boyum 168.', time: '12:10', unread: 0, role: 'buying' },
  { id: 'c3', name: 'Nərgiz Butik', productId: 'p8', last: 'Sifarişiniz göndərildi', time: 'Dünən', unread: 0, role: 'buying' },
  { id: 'c4', name: 'Gil Studio', productId: 'p5', last: 'Rəng seçimini təsdiqləyirsiniz?', time: 'Dünən', unread: 1, role: 'selling' },
  { id: 'c5', name: 'Leman Hüseynova', productId: 'p6', last: 'Təşəkkürlər, çox bəyəndim!', time: '25 Noy', unread: 0, role: 'selling' },
];

export const thread: Msg[] = [
  { id: 'm1', from: 'me', text: 'Salam! Hələ satılır?', time: '14:20' },
  { id: 'm2', from: 'them', text: 'Salam, bəli. Qutusu, kabeli və çeki də var.', time: '14:24' },
  { id: 'm3', from: 'me', text: 'Batareya neçə faizdir?', time: '14:25' },
  { id: 'm4', from: 'them', text: '91%. IMEI hesabatı elandadır.', time: '14:26' },
  { id: 'm5', from: 'me', offer: 1750, time: '14:30' },
];

/** Telefon nömrəsi, kart nömrəsi və ya ödəniş linki paylaşılırsa xəbərdarlıq göstəririk */
export function looksSensitive(text: string) {
  const digits = text.replace(/\D/g, '');
  return /(\+?994|\b0)\s?\d{2}/.test(text) || digits.length >= 9 || /kart|card|iban/i.test(text);
}
