import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  login as authLogin, 
  getRememberedEmail, 
  isRemembered, 
  requestPasswordReset, 
  resetPassword 
} from '../../services/authService.js';
import { useApp } from '../../context/AppContext.jsx';
import {
  Building2,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  CircleX,
  FileText,
  UserCheck,
  TrendingUp,
  Users,
  CheckCircle2,
  KeyRound,
  X,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import furkoLogo from '../../assets/furko-logo.jpg';
import jimmaCityImage from '../../assets/jimma-city.gif';

const DEMO_INSTITUTIONS = [
  {
    name: 'Road & Infrastructure Bureau',
    code: 'JIMA-ROAD',
    email: 'staff.road@jimma.gov.et',
    password: 'Password123!',
    role: 'Infrastructure Staff',
    badge: 'Roads',
  },
  {
    name: 'Water & Sewerage Authority',
    code: 'JIMA-WATER',
    email: 'staff.water@jimma.gov.et',
    password: 'Password123!',
    role: 'Water Operations Staff',
    badge: 'Water',
  },
  {
    name: 'Sanitation & Waste Management Office',
    code: 'JIMA-WASTE',
    email: 'staff.waste@jimma.gov.et',
    password: 'Password123!',
    role: 'Sanitation Staff',
    badge: 'Waste',
  },
  {
    name: 'Ethiopian Electric Utility (EEU)',
    code: 'EEU-JIMMA',
    email: 'staff.eeu@jimma.gov.et',
    password: 'Password123!',
    role: 'Power Grid Staff',
    badge: 'Electric',
  },
  {
    name: 'Central Municipal Administration',
    code: 'JIMA-ADMIN',
    email: 'admin@jimma.gov.et',
    password: 'Password123!',
    role: 'City Super Admin',
    badge: 'Central Admin',
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useApp();

  const savedEmail = getRememberedEmail();
  const initialRemember = isRemembered() || Boolean(savedEmail);

  const [selectedInstCode, setSelectedInstCode] = useState(
    savedEmail
      ? DEMO_INSTITUTIONS.find((i) => i.email.toLowerCase() === savedEmail.toLowerCase())?.code || ''
      : DEMO_INSTITUTIONS[0].code
  );
  const [email, setEmail] = useState(savedEmail || DEMO_INSTITUTIONS[0].email);
  const [password, setPassword] = useState(DEMO_INSTITUTIONS[0].password);
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(initialRemember);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  // ── Forgot Password Modal States ──
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 = Request code, 2 = Enter code & new pass
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [devCodePreview, setDevCodePreview] = useState('');

  function handleDropdownChange(e) {
    const code = e.target.value;
    setSelectedInstCode(code);
    setError('');
    setSuccessBanner('');

    const matched = DEMO_INSTITUTIONS.find((i) => i.code === code);
    if (matched) {
      setEmail(matched.email);
      setPassword(matched.password);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessBanner('');
    setLoading(true);
    try {
      const { user } = await authLogin(email, password, remember);
      login(user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openForgotPassword() {
    setForgotEmail(email || DEMO_INSTITUTIONS[0].email);
    setForgotCode('');
    setNewPass('');
    setConfirmPass('');
    setForgotStep(1);
    setForgotError('');
    setForgotSuccess('');
    setDevCodePreview('');
    setShowForgotModal(true);
  }

  async function handleSendRecoveryCode(e) {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotError('Please enter your email address.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await requestPasswordReset(forgotEmail);
      setForgotSuccess(res.message || 'Recovery code generated successfully.');
      if (res.dev_code_preview) {
        setDevCodePreview(res.dev_code_preview);
        setForgotCode(res.dev_code_preview); // auto-fill for frictionless testing
      }
      setForgotStep(2);
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (!forgotCode.trim()) {
      setForgotError('Please enter the 6-digit recovery code.');
      return;
    }
    if (newPass.length < 8) {
      setForgotError('New password must be at least 8 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      setForgotError('Passwords do not match.');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    try {
      const res = await resetPassword({
        email: forgotEmail,
        code: forgotCode,
        new_password: newPass,
      });

      // Update the main login form fields with the updated credentials
      setEmail(forgotEmail);
      setPassword(newPass);
      setShowForgotModal(false);
      setSuccessBanner(res.message || 'Password updated successfully! You can now sign in.');
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="flex w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl bg-white">

        {/* ── Left: Form ── */}
        <div className="w-full md:w-[420px] flex-shrink-0 p-10 flex flex-col justify-center">
          {/* Logo */}
          <div className="mb-6 flex justify-center">
            <img 
              src={furkoLogo} 
              alt="FURKO" 
              className="h-14 w-auto object-contain"
            />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-1">Institution Portal</h1>
          <p className="text-sm text-gray-500 mb-6">Sign in with your municipal or department credentials.</p>

          {/* Success Banner (e.g. after password reset) */}
          {successBanner && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-200 mb-4 text-sm text-green-800">
              <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
              <p>{successBanner}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Institution / Department Selector Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Department Preset
                </label>
                <span className="text-[10px] text-gray-400">Demo Persona</span>
              </div>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <select
                  value={selectedInstCode}
                  onChange={handleDropdownChange}
                  className="w-full pl-9 pr-9 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-sm text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/20 focus:border-[#1a6b3c] focus:bg-white transition-colors appearance-none cursor-pointer"
                >
                  <option value="">-- Custom / Direct Credentials --</option>
                  {DEMO_INSTITUTIONS.map((inst) => (
                    <option key={inst.code} value={inst.code}>
                      {inst.name} ({inst.badge})
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="email">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSelectedInstCode('');
                  }}
                  placeholder="name@jimma.gov.et"
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me / Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-[#1a6b3c] focus:ring-[#1a6b3c] accent-[#1a6b3c] cursor-pointer"
                />
                <span className="text-xs text-gray-600">Remember me</span>
              </label>
              <button 
                type="button" 
                onClick={openForgotPassword}
                className="text-xs font-semibold text-[#1a6b3c] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
                <CircleX className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p className="text-xs text-red-700">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#1a6b3c] hover:bg-[#145230] text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-2 shadow-sm transition-all hover:shadow disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="animate-spin w-4 h-4" />
              ) : (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Simple essential footer */}
          <p className="mt-8 text-center text-xs text-gray-400">
            FURKO CivicTech · Jimma City Administration
          </p>
        </div>

        {/* ── Right: Visual panel ── */}
        <div className="hidden md:flex flex-1 relative overflow-hidden bg-[#1a6b3c]">
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#1a5c35] via-[#1a6b3c] to-[#22863a]" />

          {/* City image */}
          <div className="absolute inset-0">
            <img
              src={jimmaCityImage}
              alt="Jimma City"
              className="w-full h-full object-cover opacity-30"
            />
          </div>

          {/* Content overlay */}
          <div className="relative z-10 flex flex-col h-full p-10">
            <div className="flex-1 flex flex-col justify-center">
              <h2 className="text-3xl font-bold text-white leading-tight mb-3">
                Welcome Back,
              </h2>
              <p className="text-white/80 text-base leading-relaxed">
                Together we build safer, cleaner and<br />more responsive community
              </p>
            </div>

            {/* Bottom green wave section */}
            <div className="bg-[#145230]/70 backdrop-blur-sm rounded-2xl p-6">
              <div className="grid grid-cols-4 gap-4 text-center">
                {[
                  { icon: <FileText className="w-5 h-5" />, label: 'View\nReports' },
                  { icon: <UserCheck className="w-5 h-5" />, label: 'Assign &\nManage Tasks' },
                  { icon: <TrendingUp className="w-5 h-5" />, label: 'Track\nProgress' },
                  { icon: <Users className="w-5 h-5" />, label: 'Serve Your\nCommunity' },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center gap-2">
                    <div className="w-10 h-10 rounded-full border-2 border-white/30 bg-white/10 flex items-center justify-center text-white">
                      {item.icon}
                    </div>
                    <p className="text-white/80 text-[10px] leading-snug whitespace-pre-line">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Forgot Password Modal ── */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 relative border border-gray-100">
            {/* Close button */}
            <button
              onClick={() => setShowForgotModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#1a6b3c]/10 text-[#1a6b3c] flex items-center justify-center flex-shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Reset Your Password</h3>
                <p className="text-xs text-gray-500">
                  {forgotStep === 1
                    ? 'Step 1 of 2: Generate recovery code'
                    : 'Step 2 of 2: Enter code and new password'}
                </p>
              </div>
            </div>

            {forgotError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 mb-4 text-xs text-red-700">
                <CircleX className="w-4 h-4 text-red-500 flex-shrink-0" />
                <p>{forgotError}</p>
              </div>
            )}

            {forgotStep === 1 ? (
              <form onSubmit={handleSendRecoveryCode} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Account Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="e.g. staff.road@jimma.gov.et"
                      className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
                    />
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1.5">
                    We will generate a 6-digit verification code for this account.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 bg-[#1a6b3c] hover:bg-[#145230] text-white rounded-lg text-xs font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {forgotLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <span>Send Recovery Code</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                {/* Dev Code Helper Preview */}
                {devCodePreview && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">Demo Recovery Code:</p>
                      <p className="font-mono text-base font-bold tracking-widest text-[#1a6b3c]">
                        {devCodePreview}
                      </p>
                    </div>
                    <span className="text-[10px] bg-emerald-200/80 px-2 py-0.5 rounded text-emerald-800 font-semibold">
                      Auto-filled
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-gray-700">
                      6-Digit Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setForgotStep(1)}
                      className="text-[11px] text-[#1a6b3c] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Resend code
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-center font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    New Password
                  </label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full pl-9 pr-10 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 bg-[#1a6b3c] hover:bg-[#145230] text-white rounded-lg text-xs font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {forgotLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      'Update Password'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
