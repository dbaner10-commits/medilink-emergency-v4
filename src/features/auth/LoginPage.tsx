import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bike, Building2, CheckCircle2, ShieldCheck, Store, ThermometerSnowflake, User } from 'lucide-react';
import type { UserRole } from '../../types/models';
import { AVG_DISPATCH_MIN } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { Card } from '../../components/ui';
import { ROLE_META } from '../../components/common';
import { OtpAuthPanel } from './AuthModal';

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { stores, hospitals, medicines } = useMediLinkStore();
  const rawRole = (params.get('role') || 'PATIENT').toUpperCase() as UserRole;
  const initialRole: UserRole = rawRole in ROLE_META ? rawRole : 'PATIENT';
  const initialMobile = params.get('mobile') || undefined;
  const redirect = params.get('redirect') || '';

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-6">
      <Card className="overflow-hidden rounded-3xl grid grid-cols-1 md:grid-cols-12">
        {/* Deep Clinical Teal-to-Emerald Mesh Gradient Panel */}
        <div className="md:col-span-5 ml-login-mesh p-7 sm:p-8 flex flex-col justify-between gap-6 text-white relative overflow-hidden">
          <div className="space-y-3 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold tracking-wide">
              <ThermometerSnowflake className="w-3.5 h-3.5 text-indigo-200" /> MediLink Emergency v5.0
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display leading-tight">
              One verified network for every emergency role.
            </h1>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              Fast, OTP-verified sign-in for patients, hospital ER desks, licensed pharmacies, cold-chain riders, and admins.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 relative z-10">
            {[
              { label: 'Verified Stores', val: stores.length },
              { label: 'Verified Hospitals', val: hospitals.length },
              { label: 'Live Medicines', val: medicines.length },
              { label: 'Avg. Dispatch', val: `${AVG_DISPATCH_MIN} min` },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/12 border border-white/15 p-3 backdrop-blur-sm">
                <div className="text-lg font-extrabold font-display tabular-nums leading-none">{s.val}</div>
                <div className="text-[11px] text-white/75 mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2 relative z-10">
            <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-200">5 Connected Workspaces</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Patient', Icon: User },
                { label: 'Hospital ER', Icon: Building2 },
                { label: 'Pharmacy', Icon: Store },
                { label: 'Rider', Icon: Bike },
                { label: 'Admin', Icon: ShieldCheck },
              ].map(({ label, Icon }) => (
                <span key={label} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold">
                  <Icon className="w-3 h-3" /> {label}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-200 pt-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Form 20/21 &amp; OTP Handover Ready
            </div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div>
            <h2 className="text-xl font-extrabold mb-1">Sign In with Mobile + OTP</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Select your role and tap Send OTP (simulated SMS works 100% offline).
            </p>
          </div>
          <OtpAuthPanel
            initialRole={initialRole}
            initialMobile={initialMobile}
            onSuccess={(role) => navigate(redirect || ROLE_META[role].route, { replace: true })}
          />
          <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs" style={{ borderColor: 'var(--border-default)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>New Pharmacy or Hospital ER?</span>
            <Link to="/register-partner" className="font-bold hover:underline" style={{ color: 'var(--brand)' }}>
              Partner With Us →
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
