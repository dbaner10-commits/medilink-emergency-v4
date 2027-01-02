import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  FileUp,
  Search,
  ShieldCheck,
  Store,
  ThermometerSnowflake,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { HospitalType, PartnerApplication } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { normalizeIndianMobile } from '../../store/useAuthStore';
import { formatINR, formatTimeAgo } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

const pharmacySchema = z.object({
  orgName: z.string().min(3, 'Pharmacy name required'),
  ownerOrDirectorName: z.string().min(2, 'Owner name required'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile'),
  email: z.string().email('Valid email required'),
  pincode: z.string().regex(/^\d{6}$/, '6-digit pincode required'),
  address: z.string().min(6, 'Full address required'),
  drugLicenseNo: z.string().min(3, 'Drug license no. required'),
  form20No: z.string().min(3, 'Form 20 no. required'),
  form21No: z.string().min(3, 'Form 21 no. required'),
  gstin: z.string().regex(/^[0-9A-Z]{15}$/i, '15-character GSTIN required'),
  is24x7: z.boolean(),
  coldChainAvailable: z.boolean(),
});

const hospitalSchema = z.object({
  orgName: z.string().min(3, 'Hospital/clinic name required'),
  ownerOrDirectorName: z.string().min(2, 'Medical director name required'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit Indian mobile'),
  email: z.string().email('Valid email required'),
  hospitalType: z.enum(['Multispecialty', 'Trauma Center', 'Clinic']),
  clinicalRegNo: z.string().min(3, 'Clinical Est. / NABH no. required'),
  icuBeds: z.coerce.number().min(0, 'Enter valid bed count'),
  requestedCreditLimit: z.coerce.number().min(10000, 'Minimum ₹10,000 credit limit'),
  pincode: z.string().regex(/^\d{6}$/, '6-digit pincode required'),
  address: z.string().min(6, 'Full address required'),
  is24x7: z.boolean(),
  nabhAccredited: z.boolean(),
});

type PharmacyForm = z.infer<typeof pharmacySchema>;
type HospitalForm = z.infer<typeof hospitalSchema>;

export default function RegisterPartnerPage() {
  const [params] = useSearchParams();
  const initialTab = params.get('tab') === 'track' ? 'TRACK' : 'REGISTER';
  const initialType = params.get('type') === 'HOSPITAL' ? 'HOSPITAL' : 'PHARMACY';

  const { applications, submitPartnerApplication } = useMediLinkStore();
  const [mode, setMode] = useState<'REGISTER' | 'TRACK'>(initialTab);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [entityType, setEntityType] = useState<'PHARMACY' | 'HOSPITAL'>(initialType);
  const [docFileName, setDocFileName] = useState('');
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | undefined>(undefined);
  const [submittedApp, setSubmittedApp] = useState<PartnerApplication | null>(null);
  const [trackQuery, setTrackQuery] = useState('');

  const pForm = useForm<PharmacyForm>({
    resolver: zodResolver(pharmacySchema),
    defaultValues: { pincode: '400012', is24x7: true, coldChainAvailable: true },
  });

  const hForm = useForm<HospitalForm>({
    resolver: zodResolver(hospitalSchema),
    defaultValues: {
      hospitalType: 'Multispecialty',
      icuBeds: 24,
      requestedCreditLimit: 250000,
      pincode: '400012',
      is24x7: true,
      nabhAccredited: true,
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocFileName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setDocPreviewUrl(String(reader.result));
      reader.readAsDataURL(file);
    } else {
      setDocPreviewUrl(undefined);
    }
  };

  const onSubmitPharmacy = (v: PharmacyForm) => {
    const app = submitPartnerApplication({
      entityType: 'PHARMACY',
      orgName: v.orgName.trim(),
      ownerOrDirectorName: v.ownerOrDirectorName.trim(),
      mobile: normalizeIndianMobile(v.mobile),
      email: v.email.trim(),
      pincode: v.pincode.trim(),
      address: v.address.trim(),
      is24x7: v.is24x7,
      docFileName: docFileName || `${v.orgName.replace(/\s+/g, '_')}_Form20_21.pdf`,
      docPreviewUrl,
      drugLicenseNo: v.drugLicenseNo.trim().toUpperCase(),
      form20No: v.form20No.trim().toUpperCase(),
      form21No: v.form21No.trim().toUpperCase(),
      gstin: v.gstin.trim().toUpperCase(),
      coldChainAvailable: v.coldChainAvailable,
    });
    setSubmittedApp(app);
    setTrackQuery(app.id);
    setWizardStep(3);
    setDocFileName('');
    setDocPreviewUrl(undefined);
    pForm.reset();
    toast.success(`Application ${app.id} submitted! Admin notified.`);
  };

  const onSubmitHospital = (v: HospitalForm) => {
    const app = submitPartnerApplication({
      entityType: 'HOSPITAL',
      orgName: v.orgName.trim(),
      ownerOrDirectorName: v.ownerOrDirectorName.trim(),
      mobile: normalizeIndianMobile(v.mobile),
      email: v.email.trim(),
      pincode: v.pincode.trim(),
      address: v.address.trim(),
      is24x7: v.is24x7,
      docFileName: docFileName || `${v.orgName.replace(/\s+/g, '_')}_Clinical_Reg.pdf`,
      docPreviewUrl,
      hospitalType: v.hospitalType as HospitalType,
      clinicalRegNo: v.clinicalRegNo.trim().toUpperCase(),
      icuBeds: v.icuBeds,
      requestedCreditLimit: v.requestedCreditLimit,
      nabhAccredited: v.nabhAccredited,
    });
    setSubmittedApp(app);
    setTrackQuery(app.id);
    setWizardStep(3);
    setDocFileName('');
    setDocPreviewUrl(undefined);
    hForm.reset();
    toast.success(`Application ${app.id} submitted! Admin notified.`);
  };

  const matchedApps = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    if (!q) return applications;
    return applications.filter(
      (a) =>
        a.id.toLowerCase().includes(q) ||
        a.orgName.toLowerCase().includes(q) ||
        (digits.length >= 4 && a.mobile.replace(/\D/g, '').includes(digits))
    );
  }, [applications, trackQuery]);

  const copyId = (id: string) => {
    navigator.clipboard?.writeText(id).catch(() => {});
    toast.success(`Copied ${id}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 ml-animate-in">
      {/* Header Banner */}
      <section className="ml-login-mesh rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> MediLink Partner Onboarding
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight">
            Connect your Pharmacy or Hospital ER.
          </h1>
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            Submit your Form 20/21 Drug License or Clinical Est. / NABH credentials in 3 guided steps.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-2xl bg-black/25 border border-white/15 shrink-0 self-start md:self-center">
          {[
            ['REGISTER', 'Onboarding Wizard'],
            ['TRACK', `Track Status (${applications.length})`],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setMode(k as 'REGISTER' | 'TRACK'); if (k === 'REGISTER') setWizardStep(submittedApp ? 3 : 1); }}
              className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all"
              style={{
                background: mode === k ? '#FFFFFF' : 'transparent',
                color: mode === k ? '#4F46E5' : 'rgba(255,255,255,0.85)',
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      </section>

      {mode === 'REGISTER' && (
        <div className="flex items-center justify-between gap-2 max-w-3xl mx-auto">
          {[
            [1, 'Select Type'],
            [2, 'Organization & License'],
            [3, 'Submitted & Status'],
          ].map(([num, label], idx) => {
            const done = wizardStep > (num as number);
            const active = wizardStep === num;
            return (
              <div key={num as number} className="flex items-center flex-1 last:flex-none gap-2">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${active ? 'ml-cta-gradient' : ''}`}
                  style={
                    active
                      ? undefined
                      : done
                        ? { background: 'var(--ok)', color: '#fff' }
                        : { background: 'var(--bg-subtle)', color: 'var(--text-muted)', border: '1px solid var(--border-default)' }
                  }
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : num}
                </span>
                <span className="text-xs font-bold hidden sm:inline" style={{ color: active || done ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {label}
                </span>
                {idx < 2 && <div className="flex-1 h-0.5 rounded-full mx-1" style={{ background: done ? 'var(--ok)' : 'var(--border-default)' }} />}
              </div>
            );
          })}
        </div>
      )}

      {mode === 'REGISTER' && wizardStep === 3 && submittedApp && (
        <Card className="p-6 sm:p-8 text-center space-y-4">
          <span
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}
          >
            <CheckCircle2 className="w-7 h-7" />
          </span>
          <div className="space-y-1">
            <Badge tone="warn">Pending Admin Review</Badge>
            <h2 className="text-2xl font-extrabold pt-1">{submittedApp.orgName} Submitted!</h2>
            <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
              Our Compliance Desk has been notified via the live Admin Bell. Save your Application ID below to track approval status.
            </p>
          </div>
          <div
            className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl border mx-auto"
            style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
          >
            <span className="font-mono text-lg font-extrabold tracking-wide" style={{ color: 'var(--brand)' }}>
              {submittedApp.id}
            </span>
            <button type="button" onClick={() => copyId(submittedApp.id)} className="cursor-pointer" aria-label="Copy Application ID">
              <Copy className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Button onClick={() => setMode('TRACK')}>
              Track Application Status
            </Button>
            <Button variant="outline" onClick={() => { setSubmittedApp(null); setWizardStep(1); }}>
              Submit Another Partner
            </Button>
          </div>
        </Card>
      )}

      {mode === 'REGISTER' && wizardStep === 1 && (
        <Card className="p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-lg font-extrabold">Step 1 · Choose Partner Type</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Select whether you are onboarding a licensed pharmacy or a hospital / clinic ER desk.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                key: 'PHARMACY' as const,
                title: 'Register Pharmacy',
                desc: 'Form 20/21 retail or 24×7 hospital gate chemist with POS sync & cold-chain delivery.',
                Icon: Store,
              },
              {
                key: 'HOSPITAL' as const,
                title: 'Register Hospital / Clinic',
                desc: 'Multispecialty, Trauma Center, or Clinic ER desk with credit ledger & corridor GPS anchor.',
                Icon: Building2,
              },
            ].map(({ key, title, desc, Icon }) => {
              const active = entityType === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => { setEntityType(key); setDocFileName(''); setDocPreviewUrl(undefined); }}
                  className="ml-card-hover rounded-2xl p-5 text-left flex items-start gap-3.5 cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--brand)' : 'var(--border-default)',
                    background: active ? 'var(--brand-soft)' : 'var(--bg-surface)',
                    boxShadow: active ? '0 0 0 2px color-mix(in srgb, var(--brand) 22%, transparent)' : undefined,
                  }}
                >
                  <span
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: active ? 'var(--brand)' : 'var(--bg-subtle)', color: active ? '#fff' : 'var(--brand)' }}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold font-display flex items-center gap-2">
                      {title}
                      {active && <Badge tone="brand">Selected</Badge>}
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex justify-end">
            <Button size="lg" onClick={() => setWizardStep(2)}>
              Continue as {entityType === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'} →
            </Button>
          </div>
        </Card>
      )}

      {mode === 'REGISTER' && wizardStep === 2 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={() => setWizardStep(1)}>← Change Partner Type</Button>
            <Badge tone={entityType === 'HOSPITAL' ? 'blue' : 'brand'}>
              Step 2 · {entityType === 'HOSPITAL' ? 'Hospital / Clinic Form' : 'Pharmacy Form'}
            </Badge>
          </div>

          <Card className="p-5 sm:p-7">
            {entityType === 'PHARMACY' ? (
              <form onSubmit={pForm.handleSubmit(onSubmitPharmacy)} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold block mb-1">Pharmacy Name *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input" placeholder="e.g., CareFirst 24×7 Medicos" {...pForm.register('orgName')} />
                  {pForm.formState.errors.orgName && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.orgName.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Owner / Pharmacist Name *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input" placeholder="e.g., Vikram Mehta" {...pForm.register('ownerOrDirectorName')} />
                  {pForm.formState.errors.ownerOrDirectorName && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.ownerOrDirectorName.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Mobile (+91) *</label>
                  <div className="flex h-10 rounded-xl border overflow-hidden ml-input">
                    <span className="px-3 flex items-center font-bold border-r" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>+91</span>
                    <input className="flex-1 px-3 bg-transparent outline-none font-mono" maxLength={10} placeholder="9820334455" {...pForm.register('mobile')} />
                  </div>
                  {pForm.formState.errors.mobile && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.mobile.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Email *</label>
                  <input type="email" className="w-full h-10 px-3 rounded-xl ml-input" placeholder="ops@carefirst.in" {...pForm.register('email')} />
                  {pForm.formState.errors.email && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.email.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Drug License No. *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono uppercase" placeholder="DL-88421" {...pForm.register('drugLicenseNo')} />
                  {pForm.formState.errors.drugLicenseNo && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.drugLicenseNo.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">GSTIN (15 chars) *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono uppercase" maxLength={15} placeholder="27AABCC8842A1Z5" {...pForm.register('gstin')} />
                  {pForm.formState.errors.gstin && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.gstin.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Form 20 Number *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono uppercase" placeholder="MH-F20-88421" {...pForm.register('form20No')} />
                  {pForm.formState.errors.form20No && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.form20No.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Form 21 Number *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono uppercase" placeholder="MH-F21-88421" {...pForm.register('form21No')} />
                  {pForm.formState.errors.form21No && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.form21No.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Pincode *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono" maxLength={6} {...pForm.register('pincode')} />
                  {pForm.formState.errors.pincode && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.pincode.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Full Address *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input" placeholder="Shop 2, Dr. Ambedkar Rd, Parel, Mumbai" {...pForm.register('address')} />
                  {pForm.formState.errors.address && <span style={{ color: 'var(--urgent)' }}>{pForm.formState.errors.address.message}</span>}
                </div>

                <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input type="checkbox" {...pForm.register('is24x7')} /> Open 24×7 Emergency Counter
                  </label>
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input type="checkbox" {...pForm.register('coldChainAvailable')} />
                    <ThermometerSnowflake className="w-3.5 h-3.5" style={{ color: 'var(--brand)' }} /> Cold-Chain (2–8°C) Ready
                  </label>
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="font-bold block">Form 20/21 License PDF or Image</label>
                  <label
                    className="rounded-2xl border-2 border-dashed p-4 flex flex-col sm:flex-row items-center justify-center gap-3 cursor-pointer"
                    style={{ background: docFileName ? 'var(--ok-bg)' : 'var(--bg-subtle)', borderColor: docFileName ? 'var(--ok-border)' : 'var(--border-strong)' }}
                  >
                    {docPreviewUrl ? (
                      <img src={docPreviewUrl} alt="License preview" className="w-16 h-12 object-cover rounded-lg border" />
                    ) : (
                      <FileUp className="w-5 h-5" style={{ color: docFileName ? 'var(--ok)' : 'var(--brand)' }} />
                    )}
                    <span className="font-semibold">{docFileName || 'Click to upload license certificate (PDF, PNG, JPG)'}</span>
                    <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={handleFileChange} />
                  </label>
                </div>

                <div className="sm:col-span-2 pt-1">
                  <Button type="submit" size="lg" className="w-full sm:w-auto">
                    <ShieldCheck className="w-4 h-4" /> Submit Pharmacy for Approval
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={hForm.handleSubmit(onSubmitHospital)} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold block mb-1">Hospital / Clinic Name *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input" placeholder="e.g., Sion Heart & Trauma Institute" {...hForm.register('orgName')} />
                  {hForm.formState.errors.orgName && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.orgName.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Medical Director Name *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input" placeholder="e.g., Dr. Kavita Joshi" {...hForm.register('ownerOrDirectorName')} />
                  {hForm.formState.errors.ownerOrDirectorName && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.ownerOrDirectorName.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">ER Desk Mobile (+91) *</label>
                  <div className="flex h-10 rounded-xl border overflow-hidden ml-input">
                    <span className="px-3 flex items-center font-bold border-r" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>+91</span>
                    <input className="flex-1 px-3 bg-transparent outline-none font-mono" maxLength={10} placeholder="9820667788" {...hForm.register('mobile')} />
                  </div>
                  {hForm.formState.errors.mobile && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.mobile.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Official Email *</label>
                  <input type="email" className="w-full h-10 px-3 rounded-xl ml-input" placeholder="er@hospital.org" {...hForm.register('email')} />
                  {hForm.formState.errors.email && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.email.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Hospital Type</label>
                  <select className="w-full h-10 px-3 rounded-xl ml-input" {...hForm.register('hospitalType')}>
                    {['Multispecialty', 'Trauma Center', 'Clinic'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Clinical Est. / NABH Reg No. *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono uppercase" placeholder="MH-CEA-400012-901" {...hForm.register('clinicalRegNo')} />
                  {hForm.formState.errors.clinicalRegNo && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.clinicalRegNo.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">ICU Bed Count *</label>
                  <input type="number" className="w-full h-10 px-3 rounded-xl ml-input tabular-nums" {...hForm.register('icuBeds')} />
                  {hForm.formState.errors.icuBeds && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.icuBeds.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Requested ER Credit Limit (₹) *</label>
                  <input type="number" step={10000} className="w-full h-10 px-3 rounded-xl ml-input tabular-nums" {...hForm.register('requestedCreditLimit')} />
                  {hForm.formState.errors.requestedCreditLimit && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.requestedCreditLimit.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Pincode *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input font-mono" maxLength={6} {...hForm.register('pincode')} />
                  {hForm.formState.errors.pincode && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.pincode.message}</span>}
                </div>
                <div>
                  <label className="font-bold block mb-1">Full Address *</label>
                  <input className="w-full h-10 px-3 rounded-xl ml-input" placeholder="Tilak Rd, Dadar East, Mumbai" {...hForm.register('address')} />
                  {hForm.formState.errors.address && <span style={{ color: 'var(--urgent)' }}>{hForm.formState.errors.address.message}</span>}
                </div>

                <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input type="checkbox" {...hForm.register('is24x7')} /> 24×7 Emergency / Trauma Desk
                  </label>
                  <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                    <input type="checkbox" {...hForm.register('nabhAccredited')} /> NABH Accredited
                  </label>
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <label className="font-bold block">Registration Certificate (PDF / Image)</label>
                  <label
                    className="rounded-2xl border-2 border-dashed p-4 flex flex-col sm:flex-row items-center justify-center gap-3 cursor-pointer"
                    style={{ background: docFileName ? 'var(--ok-bg)' : 'var(--bg-subtle)', borderColor: docFileName ? 'var(--ok-border)' : 'var(--border-strong)' }}
                  >
                    {docPreviewUrl ? (
                      <img src={docPreviewUrl} alt="Certificate preview" className="w-16 h-12 object-cover rounded-lg border" />
                    ) : (
                      <FileUp className="w-5 h-5" style={{ color: docFileName ? 'var(--ok)' : 'var(--brand)' }} />
                    )}
                    <span className="font-semibold">{docFileName || 'Click to upload Clinical Est. / NABH certificate'}</span>
                    <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={handleFileChange} />
                  </label>
                </div>

                <div className="sm:col-span-2 pt-1">
                  <Button type="submit" size="lg" className="w-full sm:w-auto">
                    <ShieldCheck className="w-4 h-4" /> Submit Hospital for Approval
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      )}

      {mode === 'TRACK' && (
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold">Track Partner Application Status</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Enter your Application ID (e.g., <span className="font-mono">APP-2027-4101</span>) or registered mobile number.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand)' }} />
              <input
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Search APP-2027-… or mobile"
                className="w-full h-10 pl-10 pr-3 rounded-full text-xs ml-input"
              />
            </div>
          </div>

          {matchedApps.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
              No partner application found matching &ldquo;{trackQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {matchedApps.map((a) => {
                const statusTone = a.status === 'APPROVED' ? 'ok' : a.status === 'REJECTED' ? 'urgent' : 'warn';
                const statusLabel = a.status === 'APPROVED' ? 'Approved' : a.status === 'REJECTED' ? 'Rejected' : 'Pending Review';
                return (
                  <div
                    key={a.id}
                    className="rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="font-mono" style={{ color: 'var(--brand)' }}>{a.id}</strong>
                        <Badge tone={a.entityType === 'HOSPITAL' ? 'brand' : 'neutral'}>
                          {a.entityType === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'}
                        </Badge>
                        <Badge tone={statusTone}>
                          {a.status === 'APPROVED' ? <CheckCircle2 className="w-3 h-3" /> : a.status === 'REJECTED' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {statusLabel}
                        </Badge>
                      </div>
                      <div className="text-sm font-extrabold">{a.orgName}</div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        {a.ownerOrDirectorName} · <span className="font-mono">{a.mobile}</span> · {a.pincode} · Submitted {formatTimeAgo(a.submittedAt)}
                      </div>
                      {a.entityType === 'HOSPITAL' && a.requestedCreditLimit && (
                        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          Reg: <span className="font-mono">{a.clinicalRegNo}</span> · ICU Beds: {a.icuBeds} · Credit: {formatINR(a.requestedCreditLimit)}
                        </div>
                      )}
                      {a.entityType === 'PHARMACY' && (
                        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                          License: <span className="font-mono">{a.drugLicenseNo}</span> · Form 20/21: <span className="font-mono">{a.form20No} / {a.form21No}</span>
                        </div>
                      )}
                      {a.reviewNote && (
                        <div className="pt-1 font-semibold" style={{ color: a.status === 'REJECTED' ? 'var(--urgent)' : 'var(--ok)' }}>
                          Admin Note: {a.reviewNote}
                        </div>
                      )}
                    </div>
                    {a.status === 'APPROVED' && (
                      <Link to={`/login?role=${a.entityType}&mobile=${encodeURIComponent(a.mobile.slice(-10))}`} className="shrink-0">
                        <Button variant="ok" size="sm">Sign In with OTP →</Button>
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
