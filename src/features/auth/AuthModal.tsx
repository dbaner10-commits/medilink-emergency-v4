import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bike, Building2, MessageSquareCode, ShieldCheck, Smartphone, Store, User } from 'lucide-react';
import { toast } from 'sonner';
import type { UserRole } from '../../types/models';
import { DEMO_USERS } from '../../data/seed';
import { useAuthStore } from '../../store/useAuthStore';
import { Badge, Button, Modal } from '../../components/ui';

const phoneSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter valid 10-digit Indian mobile number'),
});

const ROLE_OPTIONS: { role: UserRole; label: string; mobile: string; Icon: typeof User }[] = [
  { role: 'PATIENT', label: 'Patient', mobile: '9820011220', Icon: User },
  { role: 'HOSPITAL', label: 'Hospital ER', mobile: '9820022330', Icon: Building2 },
  { role: 'PHARMACY', label: 'Pharmacy', mobile: '9820144120', Icon: Store },
  { role: 'RIDER', label: 'Rider', mobile: '9820411223', Icon: Bike },
  { role: 'ADMIN', label: 'Admin', mobile: '9820900101', Icon: ShieldCheck },
];

export function OtpAuthPanel({
  initialRole = 'PATIENT',
  initialMobile,
  onSuccess,
}: {
  initialRole?: UserRole;
  initialMobile?: string;
  onSuccess?: (role: UserRole) => void;
}) {
  const { signInWithOtp, findUserByMobile, registeredUsers } = useAuthStore();
  const [role, setRole] = useState<UserRole>(initialRole);
  const [step, setStep] = useState<'MOBILE' | 'OTP'>('MOBILE');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const defaultMobile = initialMobile?.replace(/\D/g, '').slice(-10) || DEMO_USERS.find((u) => u.role === initialRole)?.mobile.slice(-10) || '9820011220';
  const [mobileNum, setMobileNum] = useState(defaultMobile);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<{ mobile: string }>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { mobile: mobileNum },
  });
  const watchedMobile = watch('mobile');
  const matchedPartner = watchedMobile?.length === 10 ? findUserByMobile(watchedMobile) : undefined;

  useEffect(() => {
    if (step !== 'OTP' || timer <= 0) return;
    const id = window.setInterval(() => setTimer((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [step, timer]);

  const sendOtp = (rawMobile: string) => {
    const code = String(100000 + Math.floor(Math.random() * 899999));
    setMobileNum(rawMobile);
    setGeneratedOtp(code);
    setDigits(['', '', '', '', '', '']);
    setTimer(30);
    setStep('OTP');
    toast.info(`Simulated SMS to +91 ${rawMobile}: Your MediLink OTP is ${code}`, { duration: 10000 });
    window.setTimeout(() => refs.current[0]?.focus(), 80);
  };

  const handleRolePick = (r: UserRole, m: string) => {
    setRole(r);
    setValue('mobile', m, { shouldValidate: true });
    setMobileNum(m);
  };

  const handleDigitChange = (idx: number, val: string) => {
    const only = val.replace(/\D/g, '');
    if (!only) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    const next = [...digits];
    if (only.length > 1) {
      only.slice(0, 6).split('').forEach((ch, i) => { next[i] = ch; });
      setDigits(next);
      refs.current[Math.min(5, only.length - 1)]?.focus();
      return;
    }
    next[idx] = only;
    setDigits(next);
    if (idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = digits.join('');
    if (entered.length !== 6) {
      toast.error('Enter all 6 OTP digits');
      return;
    }
    if (entered !== generatedOtp) {
      toast.error(`Incorrect OTP. Simulated SMS code is ${generatedOtp}`);
      return;
    }
    const signed = signInWithOtp(`+91${mobileNum}`, role);
    toast.success(`Verified! Signed in as ${signed.name} (${signed.role})`);
    onSuccess?.(signed.role);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {ROLE_OPTIONS.map(({ role: r, label, mobile, Icon }) => {
          const active = role === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => handleRolePick(r, mobile)}
              className="p-2.5 rounded-xl border text-center space-y-1 cursor-pointer transition-colors"
              style={{
                background: active ? 'var(--brand-soft)' : 'var(--bg-surface)',
                borderColor: active ? 'var(--brand)' : 'var(--border-default)',
                color: active ? 'var(--brand)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="w-4 h-4 mx-auto" />
              <div className="text-[11px] font-bold">{label}</div>
            </button>
          );
        })}
      </div>

      {step === 'MOBILE' ? (
        <form onSubmit={handleSubmit((v) => sendOtp(v.mobile))} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Indian Mobile Number</label>
            <div className="flex items-center rounded-xl border overflow-hidden ml-input h-11">
              <span className="px-3 h-full flex items-center text-xs font-bold border-r tabular-nums" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                +91
              </span>
              <input
                type="tel"
                maxLength={10}
                placeholder="9820011220"
                className="flex-1 h-full px-3 bg-transparent outline-none text-sm font-mono tabular-nums"
                {...register('mobile')}
              />
            </div>
            {errors.mobile && <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--urgent)' }}>{errors.mobile.message}</p>}
            {matchedPartner && (
              <p className="text-[11px] font-bold mt-1.5" style={{ color: 'var(--ok)' }}>
                Recognized: {matchedPartner.orgName} ({matchedPartner.role})
              </p>
            )}
          </div>
          <Button type="submit" size="lg" className="w-full">
            <Smartphone className="w-4 h-4" /> Send 6-Digit OTP
          </Button>
          {registeredUsers.length > 0 && (
            <div className="rounded-xl p-2.5 border text-[11px] space-y-1" style={{ background: 'var(--ok-bg)', borderColor: 'var(--ok-border)' }}>
              <div className="font-bold" style={{ color: 'var(--ok)' }}>Approved Partner Logins:</div>
              <div className="flex flex-wrap gap-1.5">
                {registeredUsers.map((pu) => (
                  <button
                    key={pu.id}
                    type="button"
                    onClick={() => handleRolePick(pu.role, pu.mobile.slice(-10))}
                    className="px-2 py-0.5 rounded-full border font-mono font-bold cursor-pointer bg-white/80"
                    style={{ borderColor: 'var(--ok-border)', color: 'var(--ok)' }}
                  >
                    {pu.orgName} ({pu.mobile.slice(-10)})
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="text-[11px] text-center" style={{ color: 'var(--text-muted)' }}>
            Offline demo mode: OTP appears instantly in a simulated SMS banner.
          </p>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="rounded-xl p-3 border flex items-center justify-between gap-2 text-xs" style={{ background: 'var(--ok-bg)', borderColor: 'var(--ok-border)', color: 'var(--ok)' }}>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <MessageSquareCode className="w-4 h-4 shrink-0" /> Simulated SMS OTP: <strong className="font-mono text-sm tracking-widest">{generatedOtp}</strong>
            </span>
            <button type="button" onClick={() => setDigits(generatedOtp.split(''))} className="font-bold underline cursor-pointer shrink-0">
              Auto-fill
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span>Enter OTP sent to <strong className="font-mono">+91 {mobileNum}</strong></span>
              <button type="button" onClick={() => setStep('MOBILE')} className="underline cursor-pointer" style={{ color: 'var(--brand)' }}>Change</button>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { refs.current[i] = el; }}
                  value={d}
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); }}
                  className="h-12 rounded-xl text-center text-lg font-mono font-extrabold ml-input ml-otp-box transition-all tabular-nums"
                  aria-label={`OTP digit ${i + 1}`}
                />
              ))}
            </div>
          </div>

          <Button type="submit" size="lg" variant="ok" className="w-full">
            Verify &amp; Sign In as {role}
          </Button>

          <div className="text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
            {timer > 0 ? (
              <span className="tabular-nums">Resend OTP in <strong>00:{String(timer).padStart(2, '0')}</strong></span>
            ) : (
              <button type="button" onClick={() => sendOtp(mobileNum)} className="font-bold underline cursor-pointer" style={{ color: 'var(--brand)' }}>
                Resend OTP
              </button>
            )}
          </div>
        </form>
      )}
      <div className="flex justify-center">
        <Badge tone="neutral">5 Demo Numbers Ready · Zero Backend Needed</Badge>
      </div>
    </div>
  );
}

export function AuthModal() {
  const { authModalOpen, authModalRole, closeAuthModal } = useAuthStore();
  return (
    <Modal open={authModalOpen} onClose={closeAuthModal} title="Mobile + OTP Sign In" subtitle="Verify your Indian mobile number to continue checkout">
      <OtpAuthPanel initialRole={authModalRole} onSuccess={() => closeAuthModal()} />
    </Modal>
  );
}
