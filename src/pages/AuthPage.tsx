import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, AtSign, ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { SheetCraftLogo } from '../components/ui/Logo';
import { RobotMascot, type MascotMood } from '../components/ui/RobotMascot';
import { ModernLoginSignup } from '../components/ui/modern-login-signup';
import { PricingSection, type PricingPlan } from '../components/ui/pricing';
import type { BillingCycle, PlanTier, ThemeMode, UserProfile } from '../types/sheetcraft';
import type { ConfirmationResult } from 'firebase/auth';
import {
  EmailNotVerifiedError,
  claimUsername,
  clearPhoneRecaptcha,
  confirmPhoneOtp,
  findAvailableHandle,
  getUserPlanFromCloud,
  normalizeHandle,
  saveUserProfile,
  sendPhoneOtp,
  signInEmailUser,
  signInWithGoogleUser,
  signUpEmailUser,
} from '../lib/firebase';
import {
  detectDefaultCountry,
  formatDisplayInternational,
  formatNationalPhone,
  toE164Phone,
  type CountryDialOption,
} from '../lib/phoneFormat';

const RECAPTCHA_CONTAINER_ID = 'sc-recaptcha-container';

function buildAuthOnlyProfile(
  fbUser: { uid: string; email: string | null; displayName: string | null; phoneNumber?: string | null },
  fallbackEmail = ''
): UserProfile {
  const resolvedEmail = fbUser.email || fallbackEmail.trim();
  const phoneLabel = fbUser.phoneNumber || '';
  const phoneDigits = phoneLabel.replace(/\D/g, '');
  const emailPrefix = resolvedEmail
    ? resolvedEmail.split('@')[0]?.replace(/[^a-zA-Z0-9._-]/g, '') || 'user'
    : phoneLabel || 'user';
  const username = resolvedEmail
    ? normalizeHandle(emailPrefix) || 'user'
    : phoneDigits
    ? normalizeHandle(`user_${phoneDigits.slice(-6)}`) || 'user'
    : 'user';
  return {
    uid: fbUser.uid,
    email: resolvedEmail || phoneLabel,
    displayName: fbUser.displayName?.trim() || emailPrefix,
    username,
    plan: 'free',
    onboardingComplete: true,
  };
}

const PROFESSION_OPTIONS = [
  'Student',
  'Analyst',
  'Accountant',
  'Business Owner',
  'Teacher',
  'Developer',
  'Designer',
  'Other',
];

export const SHEETCRAFT_PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    yearlyPrice: 0,
    period: 'month',
    description: 'Essential AI spreadsheets and real Excel export.',
    features: [
      'Up to 3 saved cloud workbook projects',
      'Up to 4 linked worksheets per workbook',
      'Live Excel formulas (=SUM, =AVERAGE, =IF)',
      'Standard Data Bump organizing',
      'Receive spreadsheets via @username',
      'True binary .xlsx and .csv export',
    ],
    buttonText: 'Start Free',
    isPopular: false,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 1.33,
    yearlyPrice: 1.06,
    period: 'month',
    description: 'Unlimited workbooks, priority structuring, and full sharing (≈ NPR 199/mo).',
    features: [
      'Unlimited saved cloud workbook projects',
      'Up to 8 linked worksheets per workbook',
      'Priority AI Data Bump organizing',
      'Unlimited send & receive by @username',
      'Cross-sheet executive dashboard insights',
      'Priority support via email',
    ],
    buttonText: 'Choose Premium',
    isPopular: true,
  },
];

interface AuthPageProps {
  existingUser?: UserProfile | null;
  initialMode?: 'signin' | 'signup';
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  onBackToLanding: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onAuthComplete: (profile: UserProfile) => void;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type AuthStep = 'credentials' | 'profile' | 'pricing';

export function AuthPage({
  existingUser,
  initialMode = 'signup',
  theme = 'light',
  onToggleTheme,
  onBackToLanding,
  onNavigateSection,
  onAuthComplete,
  onOpenSupport,
  onOpenPrivacy,
  onToast,
}: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [step, setStep] = useState<AuthStep>(
    existingUser && !existingUser.onboardingComplete ? 'profile' : 'credentials'
  );
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  const [mood, setMood] = useState<MascotMood>('idle');
  const [lookX, setLookX] = useState(0);
  const [lookY, setLookY] = useState(0);

  // Credentials fields
  const [name, setName] = useState(existingUser?.displayName || '');
  const [email, setEmail] = useState(existingUser?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Phone sign-in fields
  const [phoneCountry, setPhoneCountry] = useState<CountryDialOption>(() => detectDefaultCountry());
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneConfirmation, setPhoneConfirmation] = useState<ConfirmationResult | null>(null);
  const [phoneSentTo, setPhoneSentTo] = useState<string | null>(null);
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneCooldown, setPhoneCooldown] = useState(0);

  // Profile onboarding fields (required after first verified login / signup)
  const [handle, setHandle] = useState(existingUser?.username || '');
  const [handleTouched, setHandleTouched] = useState(Boolean(existingUser?.username));
  const [generatingHandle, setGeneratingHandle] = useState(false);
  const [profession, setProfession] = useState(existingUser?.profession || '');
  const [referralSource, setReferralSource] = useState(existingUser?.referralSource || '');
  const [bio, setBio] = useState(existingUser?.bio || '');
  const [draftProfile, setDraftProfile] = useState<UserProfile | null>(existingUser || null);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (phoneCooldown <= 0) return;
    const t = window.setInterval(() => {
      setPhoneCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phoneCooldown]);

  useEffect(() => {
    return () => {
      clearPhoneRecaptcha();
    };
  }, []);

  useEffect(() => {
    if (existingUser && !existingUser.onboardingComplete) {
      setDraftProfile(existingUser);
      setStep('profile');
      if (existingUser.displayName) setName(existingUser.displayName);
      if (existingUser.username) {
        setHandle(existingUser.username);
        setHandleTouched(true);
      }
      if (existingUser.profession) setProfession(existingUser.profession);
      if (existingUser.referralSource) setReferralSource(existingUser.referralSource);
      if (existingUser.bio) setBio(existingUser.bio);
    }
  }, [existingUser]);

  // Auto-generate a unique @nameNNN handle whenever the user enters their name
  useEffect(() => {
    if (step !== 'profile' || handleTouched) return;
    const seed = name.trim() || draftProfile?.displayName || '';
    if (seed.length < 2) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setGeneratingHandle(true);
      findAvailableHandle(seed, draftProfile?.uid)
        .then((candidate) => {
          if (active) setHandle(candidate);
        })
        .finally(() => {
          if (active) setGeneratingHandle(false);
        });
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [step, name, handleTouched, draftProfile?.displayName, draftProfile?.uid]);

  const handleRegenerateUsername = async () => {
    const seed = name.trim() || draftProfile?.displayName || 'sheet';
    setGeneratingHandle(true);
    setHandleTouched(false);
    try {
      const candidate = await findAvailableHandle(seed, draftProfile?.uid);
      setHandle(candidate);
    } finally {
      setGeneratingHandle(false);
    }
  };

  const updateLookFromText = (text: string) => {
    const ratio = Math.min(1, text.length / 26);
    setLookX(ratio * 2 - 1);
    setLookY(0.25);
  };

  const handleSubmitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      setMood('error');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      setMood('error');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match. Please check and try again.');
      setMood('error');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const user = await signInEmailUser(email, password);
        const profile = buildAuthOnlyProfile(user, email);
        setMood('success');
        onToast('success', 'Signed in', 'Welcome back to SheetCraft.');
        onAuthComplete(profile);
      } else {
        // Strict Firebase Auth-only flow: sends verification email, signs out immediately,
        // and does NOT create any Firestore document or enter the workspace.
        const result = await signUpEmailUser(email, password, name.trim());
        setMood('success');
        setPassword('');
        setConfirmPassword('');
        setVerificationEmail(result.email);
      }
    } catch (err: unknown) {
      if (err instanceof EmailNotVerifiedError) {
        setPassword('');
        setError(null);
        setMood('idle');
        setVerificationEmail(err.email);
        return;
      }

      const code = (err as { code?: string })?.code || '';
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      console.error('Email/password auth error:', code || raw, err);
      let friendly = raw;
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email' ||
        raw.includes('auth/invalid-credential') ||
        raw.includes('auth/wrong-password') ||
        raw.includes('auth/user-not-found') ||
        raw.includes('auth/invalid-email')
      ) {
        friendly = 'Email or password is incorrect';
      } else if (
        code === 'auth/email-already-in-use' ||
        raw.includes('auth/email-already-in-use')
      ) {
        friendly = 'User already exists. Please sign in';
      } else if (
        code === 'auth/weak-password' ||
        raw.includes('auth/weak-password')
      ) {
        friendly = 'Password must be at least 6 characters.';
      } else if (
        code === 'auth/too-many-requests' ||
        raw.includes('auth/too-many-requests')
      ) {
        friendly = 'Too many attempts. Please wait a moment and try again.';
      } else if (
        code === 'auth/operation-not-allowed' ||
        raw.includes('auth/operation-not-allowed') ||
        raw.includes('PASSWORD_LOGIN_DISABLED')
      ) {
        friendly = 'Email/Password sign-in is disabled in Firebase Console (gen-lang-client-0724052206 → Authentication → Sign-in method → Email/Password → Enable).';
      } else if (
        code === 'auth/unauthorized-domain' ||
        raw.includes('auth/unauthorized-domain')
      ) {
        friendly = `This domain (${window.location.hostname}) is not allowed in Firebase Console → Authentication → Settings → Authorized domains.`;
      } else if (
        code === 'auth/network-request-failed' ||
        raw.includes('auth/network-request-failed')
      ) {
        friendly = 'Network error connecting to Firebase. Check your connection or disable blockers and try again.';
      } else if (
        code === 'auth/user-disabled' ||
        raw.includes('auth/user-disabled')
      ) {
        friendly = 'This account has been disabled in Firebase Authentication.';
      }
      setError(friendly);
      setMood('error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const user = await signInWithGoogleUser();
      const profile = buildAuthOnlyProfile(user);
      setMood('success');
      onToast('success', 'Signed in with Google', 'Welcome back to SheetCraft.');
      onAuthComplete(profile);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const raw = err instanceof Error ? err.message : 'Google sign-in failed.';
      console.error('Google sign-in error:', code || raw, err);
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        raw.includes('auth/popup-closed-by-user') ||
        raw.includes('auth/cancelled-popup-request')
      ) {
        setMood('idle');
      } else if (code === 'auth/operation-not-allowed' || raw.includes('auth/operation-not-allowed')) {
        setError('Google sign-in is disabled in Firebase Console (gen-lang-client-0724052206 → Authentication → Sign-in method → Google → Enable).');
        setMood('error');
      } else if (code === 'auth/unauthorized-domain' || raw.includes('auth/unauthorized-domain')) {
        setError(`This domain (${window.location.hostname}) is not listed in Firebase Authorized domains. Add it in Firebase Console → Authentication → Settings → Authorized domains.`);
        setMood('error');
      } else if (code === 'auth/popup-blocked' || raw.includes('auth/popup-blocked')) {
        setError('Your browser blocked the Google sign-in popup. Allow popups for this site or open the app in its own tab.');
        setMood('error');
      } else if (code === 'auth/internal-error' || raw.includes('auth/internal-error')) {
        setError('Google sign-in hit an internal browser error (common when third-party cookies are blocked in an embedded preview). Open the app in a new tab and try again.');
        setMood('error');
      } else if (code === 'auth/web-storage-unsupported' || raw.includes('auth/web-storage-unsupported')) {
        setError('Your browser is blocking storage/cookies needed for Google sign-in. Allow cookies or open the app in a regular tab.');
        setMood('error');
      } else if (code === 'auth/network-request-failed' || raw.includes('auth/network-request-failed')) {
        setError('Network error while connecting to Google sign-in. Check your connection or disable ad/tracker blockers and try again.');
        setMood('error');
      } else if (code === 'auth/account-exists-with-different-credential' || raw.includes('auth/account-exists-with-different-credential')) {
        setError('An account already exists with this email using a different sign-in method. Try signing in with email and password.');
        setMood('error');
      } else {
        setError(`Google sign-in failed (${code || 'unknown error'}). Please open the app in a new tab and try again.`);
        setMood('error');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const finalizeProfile = async (skipExtras: boolean) => {
    if (!draftProfile) return;
    setError(null);
    const emailFallback = (draftProfile.email || '').split('@')[0]?.replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
    const cleanName =
      name.trim() ||
      draftProfile.displayName?.trim() ||
      (emailFallback && emailFallback.length >= 2 ? emailFallback : 'SheetCraft User');

    setLoading(true);
    try {
      let targetHandle = normalizeHandle(handle);
      if (targetHandle.length < 3) {
        targetHandle = await findAvailableHandle(cleanName, draftProfile.uid);
        setHandle(targetHandle);
      }
      const claimed = await claimUsername(draftProfile.uid, cleanName, targetHandle, draftProfile.username);
      const completed: UserProfile = {
        ...draftProfile,
        displayName: cleanName,
        username: claimed,
        profession: skipExtras ? (draftProfile.profession || '') : profession.trim().slice(0, 80),
        referralSource: skipExtras ? (draftProfile.referralSource || '') : referralSource.trim().slice(0, 80),
        bio: skipExtras ? (draftProfile.bio || '') : bio.trim().slice(0, 400),
        plan: draftProfile.plan === 'premium' ? 'premium' : 'free',
        onboardingComplete: true,
        createdAt: draftProfile.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await saveUserProfile(completed);
      setDraftProfile(completed);
      setMood('success');
      onToast('success', 'Welcome to SheetCraft', `Your handle is @${claimed}.`);
      onAuthComplete(completed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not enter workspace right now.');
      setMood('error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfileStep = async (e: React.FormEvent) => {
    e.preventDefault();
    await finalizeProfile(false);
  };

  const finishOnboarding = async (planChoice: PlanTier, cycle: BillingCycle) => {
    if (!draftProfile) return;
    const completed: UserProfile = {
      ...draftProfile,
      plan: 'free',
      billingCycle: cycle,
      onboardingComplete: true,
      updatedAt: new Date().toISOString(),
    };
    await saveUserProfile(completed).catch(() => {});
    if (planChoice === 'premium') {
      onToast(
        'info',
        'Premium noted for your account',
        'In-app billing is not active yet. Your Free workspace is ready right now.'
      );
    } else {
      onToast('success', 'Workspace ready', 'Welcome to SheetCraft.');
    }
    onAuthComplete(completed);
  };

  const handleRestore = async () => {
    if (!draftProfile) return;
    setRestoring(true);
    try {
      const plan = await getUserPlanFromCloud(draftProfile.uid);
      onToast(
        'info',
        'Cloud plan checked',
        plan === 'premium' ? 'Active Premium plan found.' : 'Currently on the Free USD plan.'
      );
    } finally {
      setRestoring(false);
    }
  };

  const handleSendPhoneCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const e164 = toE164Phone(phoneNumber, phoneCountry);
    if (!e164) {
      setError(
        `Please enter a valid ${phoneCountry.name} phone number (${phoneCountry.minDigits === phoneCountry.maxDigits ? `${phoneCountry.minDigits} digits` : `${phoneCountry.minDigits}–${phoneCountry.maxDigits} digits`}).`
      );
      setMood('error');
      return;
    }

    setPhoneLoading(true);
    try {
      const confirmation = await sendPhoneOtp(e164, RECAPTCHA_CONTAINER_ID);
      const display = formatDisplayInternational(phoneNumber, phoneCountry);
      setPhoneConfirmation(confirmation);
      setPhoneSentTo(display);
      setPhoneCode('');
      setPhoneCooldown(30);
      setMood('success');
      onToast('success', 'Verification code sent', `Check your SMS at ${display}.`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const raw = err instanceof Error ? err.message : 'Could not send verification SMS.';
      console.error('Phone auth send error:', code || raw, err);
      if (raw.includes('SMS unable to be sent until this region enabled')) {
        setError(
          `SMS to ${phoneCountry.name} (${phoneCountry.dialCode}) is not enabled yet in Firebase Console (gen-lang-client-0724052206 → Authentication → Settings → SMS region policy).`
        );
      } else if (code === 'auth/operation-not-allowed' || raw.includes('auth/operation-not-allowed')) {
        setError(
          'Phone sign-in is disabled in Firebase Console (gen-lang-client-0724052206 → Authentication → Sign-in method → Phone → Enable).'
        );
      } else if (code === 'auth/invalid-phone-number' || raw.includes('auth/invalid-phone-number')) {
        setError('Please enter a valid phone number for the selected country.');
      } else if (code === 'auth/too-many-requests' || raw.includes('auth/too-many-requests')) {
        setError('Too many SMS attempts. Please wait a moment and try again.');
      } else if (code === 'auth/quota-exceeded' || raw.includes('auth/quota-exceeded')) {
        setError('SMS quota exceeded for this Firebase project. Try again later or add a test phone number in Firebase Console.');
      } else if (code === 'auth/billing-not-enabled' || raw.includes('auth/billing-not-enabled')) {
        setError('Firebase real SMS requires the Blaze plan (or use test phone numbers under Firebase Console → Authentication → Sign-in method → Phone).');
      } else if (code === 'auth/captcha-check-failed' || raw.includes('auth/captcha-check-failed')) {
        setError('Security check failed. Reload the page or open the app in its own tab and try again.');
      } else if (code === 'auth/unauthorized-domain' || raw.includes('auth/unauthorized-domain')) {
        setError(`This domain (${window.location.hostname}) is not allowed in Firebase Console → Authentication → Settings → Authorized domains.`);
      } else if (code === 'auth/network-request-failed' || raw.includes('auth/network-request-failed')) {
        setError('Network error sending SMS. Check your connection or disable blockers and try again.');
      } else if (code === 'auth/internal-error' || raw.includes('auth/internal-error')) {
        setError('Phone verification hit an internal browser error. Try opening the app in a new tab and allow cookies.');
      } else {
        setError(`Could not send SMS (${code || 'error'}). ${raw}`);
      }
      setMood('error');
    } finally {
      setPhoneLoading(false);
    }
  };

  const handleVerifyPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phoneConfirmation) {
      setError('Please request a verification code first.');
      setMood('error');
      return;
    }
    const cleanCode = phoneCode.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length < 6) {
      setError('Please enter the 6-digit code from your SMS message.');
      setMood('error');
      return;
    }

    setPhoneLoading(true);
    try {
      const user = await confirmPhoneOtp(phoneConfirmation, cleanCode);
      const profile = buildAuthOnlyProfile(user);
      setMood('success');
      onToast('success', 'Signed in', 'Phone verified successfully.');
      onAuthComplete(profile);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      const raw = err instanceof Error ? err.message : 'Verification failed.';
      console.error('Phone auth verify error:', code || raw, err);
      if (code === 'auth/invalid-verification-code' || raw.includes('auth/invalid-verification-code')) {
        setError('Incorrect verification code. Please check your SMS and try again.');
      } else if (code === 'auth/code-expired' || raw.includes('auth/code-expired')) {
        setError('This verification code has expired. Tap Resend code to get a new one.');
      } else if (code === 'auth/too-many-requests' || raw.includes('auth/too-many-requests')) {
        setError('Too many attempts. Please wait a moment and try again.');
      } else {
        setError(`Verification failed (${code || 'error'}). Please check the code and try again.`);
      }
      setMood('error');
    } finally {
      setPhoneLoading(false);
    }
  };

  if (step === 'credentials') {
    return (
      <ModernLoginSignup
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          setError(null);
          setMood('idle');
        }}
        authMethod={authMethod}
        onAuthMethodChange={(nextMethod) => {
          setAuthMethod(nextMethod);
          setError(null);
          setMood('idle');
          if (nextMethod !== 'phone') {
            clearPhoneRecaptcha();
            setPhoneSentTo(null);
            setPhoneConfirmation(null);
            setPhoneCode('');
          }
        }}
        name={name}
        email={email}
        password={password}
        confirmPassword={confirmPassword}
        onNameChange={(val) => {
          setName(val);
          updateLookFromText(val);
        }}
        onEmailChange={(val) => {
          setEmail(val);
          updateLookFromText(val);
        }}
        onPasswordChange={setPassword}
        onConfirmPasswordChange={setConfirmPassword}
        showPassword={showPassword}
        showConfirmPassword={showConfirmPassword}
        onTogglePassword={() => setShowPassword((prev) => !prev)}
        onToggleConfirmPassword={() => setShowConfirmPassword((prev) => !prev)}
        onSubmit={handleSubmitCredentials}
        onGoogleSignIn={handleGoogleSignIn}
        googleLoading={googleLoading}
        phoneCountry={phoneCountry}
        onPhoneCountryChange={(nextCountry) => {
          setPhoneCountry(nextCountry);
          setPhoneNumber((prev) => formatNationalPhone(prev, nextCountry));
          setError(null);
        }}
        phoneNumber={phoneNumber}
        onPhoneNumberChange={(val) => {
          const formatted = formatNationalPhone(val, phoneCountry);
          setPhoneNumber(formatted);
          updateLookFromText(formatted);
          if (error) setError(null);
        }}
        phoneSentTo={phoneSentTo}
        phoneCode={phoneCode}
        onPhoneCodeChange={(val) => {
          setPhoneCode(val.replace(/\D/g, '').slice(0, 6));
          if (error) setError(null);
        }}
        phoneLoading={phoneLoading}
        phoneCooldown={phoneCooldown}
        onSendPhoneCode={handleSendPhoneCode}
        onVerifyPhoneCode={handleVerifyPhoneCode}
        onChangePhoneNumber={() => {
          clearPhoneRecaptcha();
          setPhoneSentTo(null);
          setPhoneConfirmation(null);
          setPhoneCode('');
          setError(null);
          setMood('idle');
        }}
        loading={loading}
        error={error}
        mood={mood}
        lookX={lookX}
        lookY={lookY}
        onMoodChange={setMood}
        verificationEmail={verificationEmail}
        onBackToLogin={() => {
          setVerificationEmail(null);
          setAuthMethod('email');
          setMode('signin');
          setError(null);
          setMood('idle');
        }}
        onBackHome={onBackToLanding}
        onNavigateSection={onNavigateSection}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenSupport={onOpenSupport}
        onOpenPrivacy={onOpenPrivacy}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--sc-bg-subtle)] text-[var(--sc-text)] flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between border-b border-[var(--sc-border)] bg-[var(--sc-bg)]">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 sc-type-body font-medium text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </button>
        <div className="flex items-center gap-2">
          <SheetCraftLogo size={24} className="text-[var(--sc-text)]" />
          <span className="sc-type-body font-bold">SheetCraft</span>
        </div>
        <button
          type="button"
          onClick={onOpenSupport}
          className="sc-type-caption font-medium text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] cursor-pointer"
        >
          Support
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <AnimatePresence mode="wait">
          {step === 'pricing' ? (
            <motion.div
              key="pricing-step"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="w-full max-w-5xl py-8"
            >
              <div className="text-center mb-4">
                <div className="inline-flex items-center gap-2 sc-type-caption font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Profile & @{draftProfile?.username} reserved
                </div>
              </div>
              <PricingSection
                plans={SHEETCRAFT_PRICING_PLANS}
                title="Choose your SheetCraft plan"
                description="All pricing is shown in USD. No external payment gateway redirects."
                currentPlan="free"
                onSelectPlan={(plan, cycle) => finishOnboarding(plan, cycle)}
                onRestorePurchases={handleRestore}
                restoring={restoring}
                onOpenSupport={onOpenSupport}
                onOpenPrivacy={onOpenPrivacy}
              />
            </motion.div>
          ) : (
            <motion.div
              key="profile-step"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24 }}
              className="w-full max-w-[460px]"
            >
              <div className="relative z-10 -mb-5">
                <RobotMascot mood={mood} lookX={lookX} lookY={lookY} />
              </div>

              <div className="rounded-2xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-[0_14px_40px_-20px_rgba(17,19,24,0.12)] px-6 sm:px-8 pt-8 pb-7">
                <div className="text-center mb-5 space-y-1">
                  <h1 className="sc-type-title font-bold tracking-tight text-[#252422] dark:text-white">
                    Quick setup (optional)
                  </h1>
                  <p className="sc-type-caption text-[#77746F] dark:text-[var(--sc-text-muted)]">
                    Share whatever you like, or jump straight into your workspace.
                  </p>
                </div>

                <form onSubmit={handleSaveProfileStep} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="onboarding-display-name" className="block sc-type-caption font-semibold text-[#252422] dark:text-white">
                      Display name <span className="font-normal text-[#77746F]">(optional)</span>
                    </label>
                    <input
                      id="onboarding-display-name"
                      name="displayName"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        updateLookFromText(e.target.value);
                      }}
                      onFocus={() => setMood('tracking')}
                      onBlur={() => setMood('idle')}
                      placeholder="e.g. Mannu"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#252422] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#302A27]/12 focus:border-[#302A27] dark:focus:border-[#B77958]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="onboarding-username" className="block sc-type-caption font-semibold text-[#252422] dark:text-white">
                        Your @username
                      </label>
                      <button
                        type="button"
                        onClick={handleRegenerateUsername}
                        disabled={generatingHandle}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C65D38] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3 h-3 ${generatingHandle ? 'animate-spin' : ''}`} />
                        Shuffle
                      </button>
                    </div>
                    <div className="relative">
                      <AtSign className="w-4 h-4 text-[#77746F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="onboarding-username"
                        name="username"
                        type="text"
                        value={handle}
                        onChange={(e) => {
                          setHandleTouched(true);
                          setHandle(normalizeHandle(e.target.value));
                        }}
                        onFocus={() => setMood('tracking')}
                        onBlur={() => setMood('idle')}
                        placeholder="auto-generated"
                        className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] sc-type-caption font-mono text-[#252422] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#302A27]/12 focus:border-[#302A27] dark:focus:border-[#B77958]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block sc-type-caption font-semibold text-[#252422] dark:text-white">
                      What best describes you? <span className="font-normal text-[#77746F]">(optional)</span>
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PROFESSION_OPTIONS.map((option) => {
                        const selected = profession.toLowerCase() === option.toLowerCase();
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setProfession(selected ? '' : option)}
                            className={`px-3 h-8 rounded-full text-[12px] font-medium transition-all cursor-pointer border ${
                              selected
                                ? 'bg-[var(--sc-primary)] border-[var(--sc-primary)] text-[var(--sc-primary-ink)] shadow-sm'
                                : 'bg-[#FAF9F6] dark:bg-[var(--sc-bg)] border-[#E8E5DF] dark:border-[var(--sc-border)] text-[#66625D] dark:text-[var(--sc-text-muted)] hover:border-[#B77958] hover:text-[#252422] dark:hover:text-white'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      id="onboarding-profession"
                      name="profession"
                      type="text"
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      placeholder="Or type your own role..."
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#252422] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#302A27]/12 focus:border-[#302A27] dark:focus:border-[#B77958]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="onboarding-referral-source" className="block sc-type-caption font-semibold text-[#252422] dark:text-white">
                      How did you find us? <span className="font-normal text-[#77746F]">(optional)</span>
                    </label>
                    <select
                      id="onboarding-referral-source"
                      name="referralSource"
                      value={referralSource}
                      onChange={(e) => setReferralSource(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#252422] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#302A27]/12 focus:border-[#302A27] dark:focus:border-[#B77958]"
                    >
                      <option value="">Skip this</option>
                      <option value="Search engine">Search engine</option>
                      <option value="Friend or colleague">Friend or colleague</option>
                      <option value="Social media">Social media</option>
                      <option value="YouTube">YouTube</option>
                      <option value="School or university">School or university</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="onboarding-bio" className="block sc-type-caption font-semibold text-[#252422] dark:text-white">
                      Short note <span className="font-normal text-[#77746F]">(optional)</span>
                    </label>
                    <textarea
                      id="onboarding-bio"
                      name="bio"
                      rows={2}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Anything you'd like to share..."
                      maxLength={400}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#252422] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#302A27]/12 focus:border-[#302A27] dark:focus:border-[#B77958] resize-none"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 px-3 py-2 sc-type-caption text-red-700 dark:text-red-300">
                      {error}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full h-11 rounded-xl bg-[var(--sc-primary)] hover:bg-[var(--sc-primary-hover)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{loading ? 'Entering workspace...' : 'Enter Workspace'}</span>
                      {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => finalizeProfile(true)}
                      className="w-full h-9 rounded-xl sc-type-caption font-medium text-[#77746F] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white hover:bg-[#F5F6F8] dark:hover:bg-[var(--sc-surface-muted)] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      Skip for now
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
