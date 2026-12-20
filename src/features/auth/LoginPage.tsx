import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthLayout } from '@/layouts/AuthLayout';
import { extractApiError } from '@/lib/api';
import { useSiteConfig } from '@/lib/siteConfig';
import { OtpVerifyView } from './OtpVerifyView';
import { useLoginMutation } from './useAuth';

export function LoginPage() {
  const navigate = useNavigate();
  const { general } = useSiteConfig();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpPending, setOtpPending] = useState<{ email: string; expiration: number } | null>(null);

  const loginMutation = useLoginMutation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await loginMutation.mutateAsync({ email: email.trim(), password });

    if ('needs_otp' in res) {
      setOtpPending({ email: res.email, expiration: res.otp_expiration });
      return;
    }

    await navigate({ to: res.user.is_admin ? '/admin' : '/business' });
  };

  if (otpPending) {
    return (
      <AuthLayout title="Verify your email" subtitle="Complete verification to access your store">
        <OtpVerifyView
          email={otpPending.email}
          initialCountdown={otpPending.expiration}
          onVerified={(isAdmin) => navigate({ to: isAdmin ? '/admin' : '/business' })}
          onBack={() => setOtpPending(null)}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle={`Sign in to your ${general.title || 'admin or pharmacy store'} account`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {loginMutation.isError && (
          <Alert variant="error">
            {extractApiError(loginMutation.error, 'Unable to sign in. Please check your credentials.')}
          </Alert>
        )}

        <Input
          label="Email Address"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@pharmacy.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        <Input
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="h-4 w-4" />}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">Sanctum Token Auth</span>
          <Link
            to="/forgot-password"
            className="font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" size="lg" loading={loginMutation.isPending}>
          Sign In
          <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="pt-2 text-center text-sm text-slate-500 dark:text-slate-400">
          Don&apos;t have a pharmacy store?{' '}
          <Link
            to="/register"
            className="font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
          >
            Create store account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
