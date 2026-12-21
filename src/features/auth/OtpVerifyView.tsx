import { useEffect, useState, type FormEvent } from 'react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { extractApiError } from '@/lib/api';
import type { AuthUser } from '@/types/auth';
import { useResendOtpMutation, useVerifyOtpMutation } from './useAuth';

interface OtpVerifyViewProps {
  email: string;
  initialCountdown?: number;
  onVerified: (user: AuthUser) => void;
  onBack?: () => void;
}

export function OtpVerifyView({
  email,
  initialCountdown = 180,
  onVerified,
  onBack,
}: OtpVerifyViewProps) {
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(initialCountdown);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const verifyMutation = useVerifyOtpMutation();
  const resendMutation = useResendOtpMutation();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setInfoMessage(null);
    const data = await verifyMutation.mutateAsync({ email, otp: otp.trim() });
    onVerified(data.user);
  };

  const handleResend = async () => {
    setInfoMessage(null);
    const res = await resendMutation.mutateAsync(email);
    setCountdown(res.otp_expiration || 180);
    setInfoMessage(res.message);
  };

  const minutes = Math.floor(countdown / 60);
  const seconds = String(countdown % 60).padStart(2, '0');

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Alert variant="info">
        We sent a 6-digit verification code to <span className="font-semibold">{email}</span>.
      </Alert>

      {infoMessage && <Alert variant="success">{infoMessage}</Alert>}
      {verifyMutation.isError && (
        <Alert variant="error">{extractApiError(verifyMutation.error, 'Invalid OTP code.')}</Alert>
      )}
      {resendMutation.isError && (
        <Alert variant="error">{extractApiError(resendMutation.error, 'Could not resend OTP.')}</Alert>
      )}

      <Input
        label="Verification Code"
        name="otp"
        inputMode="numeric"
        maxLength={10}
        required
        placeholder="Enter 6-digit OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        leftIcon={<KeyRound className="h-4 w-4" />}
      />

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          {countdown > 0 ? `Expires in ${minutes}:${seconds}` : 'Code expired — request a new one'}
        </span>
        <button
          type="button"
          disabled={countdown > 0 || resendMutation.isPending}
          onClick={handleResend}
          className="inline-flex items-center gap-1 font-semibold text-teal-600 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-teal-400 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${resendMutation.isPending ? 'animate-spin' : ''}`} />
          Resend OTP
        </button>
      </div>

      <Button type="submit" className="w-full" size="lg" loading={verifyMutation.isPending}>
        Verify &amp; Continue
      </Button>

      {onBack && (
        <Button type="button" variant="ghost" className="w-full" onClick={onBack}>
          Back
        </Button>
      )}
    </form>
  );
}
