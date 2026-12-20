import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Building2, DollarSign, Eye, EyeOff, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthLayout } from '@/layouts/AuthLayout';
import { extractApiError } from '@/lib/api';
import { OtpVerifyView } from './OtpVerifyView';
import { useBusinessCategories, useRegisterMutation } from './useAuth';

export function RegisterPage() {
  const navigate = useNavigate();
  const categoriesQuery = useBusinessCategories();
  const registerMutation = useRegisterMutation();

  const [companyName, setCompanyName] = useState('');
  const [businessCategoryId, setBusinessCategoryId] = useState<number | ''>('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [shopOpeningBalance, setShopOpeningBalance] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpPending, setOtpPending] = useState<{ email: string; expiration: number } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await registerMutation.mutateAsync({
      companyName: companyName.trim(),
      business_category_id: businessCategoryId,
      phoneNumber: phoneNumber.trim(),
      email: email.trim(),
      password,
      address: address.trim() || undefined,
      shopOpeningBalance: shopOpeningBalance.trim() || undefined,
    });

    setOtpPending({ email: res.email, expiration: res.otp_expiration });
  };

  if (otpPending) {
    return (
      <AuthLayout title="Verify your store" subtitle="Enter the OTP sent to your email">
        <OtpVerifyView
          email={otpPending.email}
          initialCountdown={otpPending.expiration}
          onVerified={(isAdmin) => navigate({ to: isAdmin ? '/admin' : '/business' })}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create pharmacy store"
      subtitle="Register your business and start with the free trial plan"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {registerMutation.isError && (
          <Alert variant="error">
            {extractApiError(registerMutation.error, 'Could not complete registration.')}
          </Alert>
        )}

        <Input
          label="Store / Company Name"
          name="companyName"
          required
          placeholder="MedCare Pharmacy"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          leftIcon={<Building2 className="h-4 w-4" />}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="business_category_id"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300"
          >
            Business Category
          </label>
          <select
            id="business_category_id"
            required
            value={businessCategoryId}
            onChange={(e) => setBusinessCategoryId(e.target.value ? Number(e.target.value) : '')}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-100"
          >
            <option value="">
              {categoriesQuery.isLoading ? 'Loading categories...' : 'Select a category'}
            </option>
            {categoriesQuery.data?.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Phone"
            name="phoneNumber"
            required
            placeholder="+1 555 0100"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            leftIcon={<Phone className="h-4 w-4" />}
          />
          <Input
            label="Opening Balance"
            name="shopOpeningBalance"
            type="number"
            step="0.01"
            placeholder="0.00"
            value={shopOpeningBalance}
            onChange={(e) => setShopOpeningBalance(e.target.value)}
            leftIcon={<DollarSign className="h-4 w-4" />}
          />
        </div>

        <Input
          label="Email Address"
          name="email"
          type="email"
          required
          placeholder="owner@pharmacy.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        <Input
          label="Address (Optional)"
          name="address"
          placeholder="123 Main St, City"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          leftIcon={<MapPin className="h-4 w-4" />}
        />

        <Input
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          required
          minLength={6}
          placeholder="Minimum 6 characters"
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

        <Button type="submit" className="w-full" size="lg" loading={registerMutation.isPending}>
          Register Store
        </Button>

        <p className="pt-1 text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
