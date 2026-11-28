import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { OtpInput } from '@/components/OtpInput';

function Harness({ onDone }: { onDone?: (v: string) => void }) {
  const [v, setV] = useState('');
  return <OtpInput value={v} onChange={(x) => { setV(x); if (x.length === 6) onDone?.(x); }} />;
}

describe('OtpInput', () => {
  it('yalnız rəqəmləri qəbul edir və 6 simvolla məhdudlaşdırır', async () => {
    const onDone = jest.fn();
    await render(<Harness onDone={onDone} />);
    await fireEvent.changeText(screen.getByTestId('otp-input'), '12a3-45678');
    expect(onDone).toHaveBeenCalledWith('123456');
    expect(screen.getByText('6')).toBeTruthy();
    expect(screen.queryByText('7')).toBeNull();
  });

  it('Android SMS avtodoldurma və iOS kod təklifini dəstəkləyir', async () => {
    await render(<Harness />);
    const input = screen.getByTestId('otp-input');
    expect(input.props.autoComplete).toBe('sms-otp');
    expect(input.props.textContentType).toBe('oneTimeCode');
    expect(input.props.keyboardType).toBe('number-pad');
  });
});
