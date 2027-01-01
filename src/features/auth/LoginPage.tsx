import { useNavigate, useSearchParams } from 'react-router-dom';
import type { UserRole } from '../../types/models';
import { Card } from '../../components/ui';
import { ROLE_META } from '../../components/common';
import { OtpAuthPanel } from './AuthModal';

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawRole = (params.get('role') || 'PATIENT').toUpperCase() as UserRole;
  const initialRole: UserRole = rawRole in ROLE_META ? rawRole : 'PATIENT';
  const redirect = params.get('redirect') || '';

  return (
    <div className="max-w-4xl mx-auto py-4">
      <Card className="overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 relative min-h-[200px]">
          <img src={`${import.meta.env.BASE_URL}images/medilink-pharmacy.jpg`} alt="Verified 24x7 Pharmacy" className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
          <div className="absolute inset-0 p-6 flex flex-col justify-end" style={{ background: 'linear-gradient(180deg, rgba(6,24,32,0.18), rgba(6,24,32,0.86))' }}>
            <h1 className="text-2xl font-extrabold text-white">MediLink v4.0</h1>
            <p className="text-xs text-white/85 mt-1">Fast, OTP-verified sign-in for patients, hospital ER desks, licensed pharmacies, and admins.</p>
          </div>
        </div>
        <div className="md:col-span-7 p-6 sm:p-7">
          <h2 className="text-lg font-extrabold mb-1">Sign In with Mobile + OTP</h2>
          <p className="text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>Select your role and tap Send OTP (simulated SMS works offline).</p>
          <OtpAuthPanel
            initialRole={initialRole}
            onSuccess={(role) => navigate(redirect || ROLE_META[role].route, { replace: true })}
          />
        </div>
      </Card>
    </div>
  );
}
