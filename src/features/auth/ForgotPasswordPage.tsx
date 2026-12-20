import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthLayout } from '@/layouts/AuthLayout';
import { extractApiError } from '@/lib/api';
import {
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyResetCodeMutation,
} from './useAuth';

type Step = 'email' | 'code' | 'reset';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const forgotMutation = useForgotPasswordMutation();
  const verifyCodeMutation = useVerifyResetCodeMutation();
  const resetMutation = useResetPasswordMutation();

  const handleSendEmail = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    const res = await forgotMutation.mutateAsync(email.trim());
    setSuccessMsg(res.message);
    setStep('code');
  };

  const handleVerifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    const res = await verifyCodeMutation.mutateAsync({ email: email.trim(), code: code.trim() });
    setSuccessMsg(res.message);
    setStep('reset');
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    await resetMutation.mutateAsync({
      email: email.trim(),
      code: code.trim(),
      password,
      password_confirmation: passwordConfirmation,
    });
    await navigate({ to: '/login' });
  };

  const activeError =
    (forgotMutation.isError && extractApiError(forgotMutation.error)) ||
    (verifyCodeMutation.isError && extractApiError(verifyCodeMutation.error)) ||
    (resetMutation.isError && extractApiError(resetMutation.error)) ||
    null;

  return (
    <AuthLayout
      title="Reset password"
      subtitle={
        step === 'email'
          ? 'Enter your account email to receive a 6-digit reset code'
          : step === 'code'
            ? 'Enter the verification code sent to your inbox'
            : 'Choose a new strong password for your account'
      }
    >
      <div className="space-y-4">
        {/* Step indicator */}
        <div className="grid grid-cols-3 gap-2">
          {(['email', 'code', 'reset'] as Step[]).map((s, idx) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${
                (['email', 'code', 'reset'] as Step[]).indexOf(step) >= idx
                  ? 'bg-teal-500'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {successMsg && <Alert variant="success">{successMsg}</Alert>}
        {activeError && <Alert variant="error">{activeError}</Alert>}

        {step === 'email' && (
          <form onSubmit={handleSendEmail} className="space-y-4">
            <Input
              label="Account Email"
              name="email"
              type="email"
              required
              placeholder="you@pharmacy.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
            />
            <Button type="submit" className="w-full" size="lg" loading={forgotMutation.isPending}>
              Send Reset Code
            </Button>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <Input
              label="6-Digit Reset Code"
              name="code"
              inputMode="numeric"
              required
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
            />
            <Button type="submit" className="w-full" size="lg" loading={verifyCodeMutation.isPending}>
              Verify Code
            </Button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <Input
              label="New Password"
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <Input
              label="Confirm Password"
              name="password_confirmation"
              type="password"
              required
              minLength={6}
              placeholder="Re-enter new password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              leftIcon={<Lock className="h-4 w-4" />}
            />
            <Button type="submit" className="w-full" size="lg" loading={resetMutation.isPending}>
              Update Password
            </Button>
          </form>
        )}

        <Link
          to="/login"
          className="inline-flex w-full items-center justify-center gap-1.5 pt-2 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </div>
    </AuthLayout>
  );
}
