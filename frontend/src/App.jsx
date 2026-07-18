import { useState } from 'react'
import { geocodeLocation, registerBuyer, registerSeller, sendEmailOtp as requestEmailOtp, verifyEmailOtp } from './api/flyhubApi.js'
import PrivacyPolicy from './pages/PrivacyPolicy.jsx'
import TermsAndConditions from './pages/TermsAndConditions.jsx'
import BuyerMarketplace from './pages/BuyerMarketplace.jsx'
import SellerDashboard from './pages/SellerDashboard.jsx'
import Login from './pages/Login.jsx'
import PasswordToggle from './components/PasswordToggle.jsx'

function App() {
  const [form, setForm] = useState({
    role: 'buyer',
    name: '',
    email: '',
    password: '',
    deliveryAddress: '',
    pickupLocation: '',
    pincode: '',
    latitude: '',
    longitude: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    bankDocument: null,
    companyName: '',
    companyPan: '',
    companyGstNumber: '',
    companyPanCard: null,
    kycDocument: null,
    legalAccepted: false,
  })
  const [status, setStatus] = useState({ type: '', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [verification, setVerification] = useState({ active: false, verified: false, email: '', code: '' })
  const [legalDocument, setLegalDocument] = useState(null)
  const [currentUser, setCurrentUser] = useState(() => readStoredValue('flyhub-user', null))
  const [loginState, setLoginState] = useState(() => readStoredValue('flyhub-login-view', { active: false, email: '' }))
  const [showPassword, setShowPassword] = useState(false)

  const openLogin = (email = '') => {
    const nextState = { active: true, email }
    localStorage.setItem('flyhub-login-view', JSON.stringify(nextState))
    setLoginState(nextState)
  }

  const closeLogin = () => {
    const nextState = { active: false, email: '' }
    localStorage.setItem('flyhub-login-view', JSON.stringify(nextState))
    setLoginState(nextState)
  }

  const handleLoginSuccess = (user) => {
    localStorage.setItem('flyhub-user', JSON.stringify(user))
    localStorage.removeItem('flyhub-login-view')
    setCurrentUser(user)
  }

  const handleLogout = () => {
    localStorage.removeItem('flyhub-user')
    setCurrentUser(null)
  }

  const updateField = ({ target }) => {
    const value = target.type === 'checkbox'
      ? target.checked
      : target.name === 'pincode'
        ? target.value.replace(/\D/g, '').slice(0, 6)
        : target.value
    setForm((current) => ({ ...current, [target.name]: value, ...(['pickupLocation', 'deliveryAddress', 'pincode'].includes(target.name) ? { latitude: '', longitude: '' } : {}) }))
    if (target.name === 'email') {
      setVerification({ active: false, verified: false, email: '', code: '' })
    }
  }

  const handleSendEmailOtp = async () => {
    const email = form.email.trim().toLowerCase()
    if (!email) {
      setStatus({ type: 'error', message: 'Enter your email address first' })
      return
    }

    setSubmitting(true)
    setStatus({ type: '', message: '' })
    try {
      const data = await requestEmailOtp(email)

      setVerification({ active: true, verified: false, email, code: '' })
      setStatus({ type: 'success', message: data.message })
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  const register = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setStatus({ type: '', message: '' })

    try {
      let registrationForm = form
      if (form.latitude === '' || form.longitude === '') {
        const location = form.role === 'seller' ? form.pickupLocation : form.deliveryAddress
        setStatus({ type: 'success', message: `Confirming your ${form.role === 'seller' ? 'pickup' : 'delivery'} location…` })
        const coordinates = await geocodeLocation(`${location}, ${form.pincode}, India`)
        registrationForm = { ...form, latitude: coordinates.latitude, longitude: coordinates.longitude }
      }
      const data = form.role === 'seller' ? await registerSeller(registrationForm) : await registerBuyer(registrationForm)

      setStatus({ type: 'success', message: data.message })
      openLogin(data.user.email)
      setVerification({ active: false, verified: false, email: '', code: '' })
      setForm((current) => ({
        ...current,
        name: '', email: '', password: '', deliveryAddress: '', pickupLocation: '', pincode: '', latitude: '', longitude: '',
        bankName: '', accountNumber: '', ifscCode: '', bankDocument: null,
        companyName: '', companyPan: '', companyGstNumber: '', companyPanCard: null,
        kycDocument: null,
        legalAccepted: false,
      }))
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
      if (/verification has expired|verify your email/i.test(error.message)) {
        setVerification({ active: false, verified: false, email: '', code: '' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const verifyEmail = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setStatus({ type: '', message: '' })

    try {
      const data = await verifyEmailOtp(verification.email, verification.code)

      setStatus({ type: 'success', message: data.message })
      setVerification((current) => ({ ...current, active: false, verified: true, code: '' }))
    } catch (error) {
      setStatus({ type: 'error', message: error.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (currentUser?.role === 'seller') {
    return <SellerDashboard seller={currentUser} onLogout={handleLogout} />
  }

  if (currentUser?.role === 'buyer') {
    return <BuyerMarketplace buyer={currentUser} onLogout={handleLogout} />
  }

  if (loginState.active) {
    return <Login initialEmail={loginState.email} initialRole={form.role} onSuccess={handleLoginSuccess} onBack={(role) => { setForm((current) => ({ ...current, role })); closeLogin() }} />
  }

  return (
    <main className="grid min-h-screen min-w-80 overflow-x-clip bg-emerald-50 font-sans text-slate-900 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <section className="relative flex min-h-[520px] flex-col justify-center overflow-hidden bg-[radial-gradient(circle_at_15%_20%,#21775b_0,transparent_34%),linear-gradient(145deg,#071c15,#0c3326)] px-6 py-12 text-emerald-50 sm:px-12 lg:sticky lg:top-0 lg:h-screen lg:self-start lg:px-[clamp(3rem,7vw,7rem)]">
        <div className="pointer-events-none absolute -right-60 -bottom-56 h-[420px] w-[420px] rounded-full border-[70px] border-emerald-300/10" />
        <span className="w-fit rounded-full border border-emerald-200/30 px-3 py-2 text-xs font-extrabold tracking-[0.14em] text-emerald-300 uppercase">India's Drone Marketplace</span>
        <h1 className="my-7 max-w-2xl text-[clamp(3rem,5vw,5.7rem)] leading-[0.96] font-extrabold tracking-[-0.06em]">Join India's complete drone ecosystem.</h1>
        <p className="mb-12 max-w-xl text-lg leading-7 text-emerald-100/75">Connect with trusted buyers, skilled professionals, and drone businesses - all in one place.</p>
        <div className="my-2 flex items-center gap-3.5 text-emerald-50"><span className="text-xs font-extrabold text-emerald-300">01</span> Discover drone services and products</div>
        <div className="my-2 flex items-center gap-3.5 text-emerald-50"><span className="text-xs font-extrabold text-emerald-300">02</span> Grow your drone business nationwide</div>
        <div className="my-2 flex items-center gap-3.5 text-emerald-50"><span className="text-xs font-extrabold text-emerald-300">03</span> Build trusted industry connections</div>
      </section>

      <section className="flex min-w-0 flex-col justify-center bg-[#f8fbf9] px-5 py-10 sm:px-8 xl:px-12 2xl:px-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-extrabold tracking-[0.1em] text-emerald-700 uppercase">{verification.active ? 'Confirm your email' : 'Create your account'}</span>
            <h2 className="mt-2 text-[clamp(2rem,4vw,3rem)] font-bold tracking-[-0.04em]">{verification.active ? 'Enter verification code' : 'Create your account'}</h2>
          </div>
          {!verification.active && <button className="shrink-0 rounded-xl border border-emerald-700 px-4 py-2.5 text-sm font-extrabold text-emerald-800 hover:bg-emerald-50" type="button" onClick={() => openLogin(form.email.trim())}>Already registered? Login</button>}
        </div>

        {verification.active ? (
          <form className="grid max-w-xl gap-[18px]" onSubmit={verifyEmail}>
            <p className="m-0 leading-7 text-slate-600">We sent a six-digit code to <strong className="text-slate-900">{verification.email}</strong>. The code expires in 10 minutes.</p>
            <Field label="Verification code">
              <input
                className={`${inputStyles} text-center text-2xl font-extrabold tracking-[0.35em]`}
                value={verification.code}
                onChange={(event) => setVerification((current) => ({ ...current, code: event.target.value.replace(/\D/g, '').slice(0, 6) }))}
                placeholder="000000"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                required
                autoFocus
              />
            </Field>
            {status.message && <StatusMessage status={status} />}
            <button className={buttonStyles} type="submit" disabled={submitting}>{submitting ? 'Verifying...' : 'Verify email'}</button>
            <button className="text-sm font-bold text-emerald-800 hover:underline" type="button" onClick={() => { setVerification({ active: false, verified: false, email: '', code: '' }); setStatus({ type: '', message: '' }) }}>Use a different email</button>
          </form>
        ) : (
        <form className="grid w-full min-w-0 max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={register}>
          <fieldset className="grid grid-cols-1 gap-3 border-0 p-0 sm:col-span-2 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-bold text-slate-700">I want to register as</legend>
            {['buyer', 'seller'].map((role) => (
              <label className={`grid cursor-pointer grid-cols-[auto_1fr] gap-x-2.5 rounded-xl border bg-white p-3.5 transition ${form.role === role ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/10' : 'border-slate-300'}`} key={role}>
                <input className="row-span-2 mt-0.5 h-4 w-4 accent-emerald-700" type="radio" name="role" value={role} checked={form.role === role} onChange={updateField} />
                <span className="font-extrabold capitalize">{role}</span>
                <small className="mt-0.5 text-slate-500">{role === 'buyer' ? 'Find products & services' : 'Offer products & services'}</small>
              </label>
            ))}
          </fieldset>

          <Field label="Full name"><input className={inputStyles} name="name" value={form.name} onChange={updateField} placeholder="Enter your full name" autoComplete="name" required /></Field>
          <Field label="Email address">
            <div className="flex gap-2">
              <input className={inputStyles} type="email" name="email" value={form.email} onChange={updateField} placeholder="you@example.com" autoComplete="email" required readOnly={verification.verified} />
              <button className={`shrink-0 rounded-xl px-4 font-extrabold text-white ${verification.verified ? 'bg-emerald-500' : 'bg-emerald-800 hover:bg-emerald-900'}`} type="button" onClick={handleSendEmailOtp} disabled={submitting || verification.verified}>
                {verification.verified ? 'Verified' : 'Verify email'}
              </button>
            </div>
          </Field>
          <Field label="Password">
            <div className="relative">
              <input className={`${inputStyles} pr-12`} type={showPassword ? 'text' : 'password'} name="password" value={form.password} onChange={updateField} placeholder="Minimum 8 characters" minLength="8" autoComplete="new-password" required />
              <PasswordToggle visible={showPassword} onToggle={() => setShowPassword((current) => !current)} />
            </div>
          </Field>
          {form.role === 'seller' && (
            <>
              <Field label="PIN code"><input className={inputStyles} name="pincode" value={form.pincode} onChange={updateField} placeholder="6-digit PIN code" inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" required /></Field>
              <Field label="Pickup location" wide><textarea className={`${inputStyles} resize-y`} name="pickupLocation" value={form.pickupLocation} onChange={updateField} placeholder="Shop/warehouse, street, city and state for pickup" rows="3" autoComplete="street-address" required /></Field>

              <SectionTitle>Bank information</SectionTitle>
              <Field label="Bank name"><input className={inputStyles} name="bankName" value={form.bankName} onChange={updateField} placeholder="Enter bank name" required /></Field>
              <Field label="Account number"><input className={inputStyles} name="accountNumber" value={form.accountNumber} onChange={updateField} placeholder="9 to 18-digit account number" inputMode="numeric" pattern="[0-9]{9,18}" required /></Field>
              <Field label="IFSC code"><input className={`${inputStyles} uppercase`} name="ifscCode" value={form.ifscCode} onChange={updateField} placeholder="ABCD0123456" pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}" required /></Field>
              <Field label="Passbook photo / cancelled cheque">
                <input className={fileInputStyles} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setForm((current) => ({ ...current, bankDocument: event.target.files[0] || null }))} required />
              </Field>

              <SectionTitle>Company information</SectionTitle>
              <Field label="Company name"><input className={inputStyles} name="companyName" value={form.companyName} onChange={updateField} placeholder="Enter registered company name" required /></Field>
              <Field label="Company PAN"><input className={`${inputStyles} uppercase`} name="companyPan" value={form.companyPan} onChange={updateField} placeholder="ABCDE1234F" pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" required /></Field>
              <Field label="Company GST number"><input className={`${inputStyles} uppercase`} name="companyGstNumber" value={form.companyGstNumber} onChange={updateField} placeholder="22ABCDE1234F1Z5" pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]" required /></Field>
              <Field label="Company PAN card photo">
                <input className={fileInputStyles} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setForm((current) => ({ ...current, companyPanCard: event.target.files[0] || null }))} required />
              </Field>

              <SectionTitle>KYC / Identity</SectionTitle>
              <p className="-mt-2 text-sm text-slate-500 sm:col-span-2">Upload the owner/signatory's Aadhaar card or passport, plus a utility bill or lease agreement.</p>
              <Field label="KYC / Identity document" wide>
                <input className={fileInputStyles} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setForm((current) => ({ ...current, kycDocument: event.target.files[0] || null }))} required />
              </Field>
            </>
          )}
          {form.role === 'buyer' && (
            <>
              <Field label="PIN code"><input className={inputStyles} name="pincode" value={form.pincode} onChange={updateField} placeholder="6-digit PIN code" inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" required /></Field>
              <Field label="Delivery location" wide><textarea className={`${inputStyles} resize-y`} name="deliveryAddress" value={form.deliveryAddress} onChange={updateField} placeholder="House, street, locality, city and state" rows="3" autoComplete="street-address" required /></Field>
            </>
          )}

          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm whitespace-nowrap text-slate-700">
              <input className="h-4 w-4 shrink-0 accent-emerald-700" type="checkbox" name="legalAccepted" checked={form.legalAccepted} onChange={updateField} required />
              <span>I agree to the <button className="font-bold text-emerald-800 underline" type="button" onClick={() => setLegalDocument('terms')}>Terms and Conditions</button> and <button className="font-bold text-emerald-800 underline" type="button" onClick={() => setLegalDocument('privacy')}>Privacy Policy</button>.</span>
            </label>
          </div>

          {status.message && <StatusMessage status={status} wide />}
          <button className={`${buttonStyles} sm:col-span-2`} type="submit" disabled={submitting || !verification.verified || !form.legalAccepted}>{submitting ? 'Creating account...' : verification.verified ? `Create ${form.role} account` : 'Verify email to continue'}</button>
        </form>
        )}
      </section>
      {legalDocument === 'terms' && <TermsAndConditions onClose={() => setLegalDocument(null)} />}
      {legalDocument === 'privacy' && <PrivacyPolicy onClose={() => setLegalDocument(null)} />}
    </main>
  )
}

const inputStyles = 'w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/10'
const fileInputStyles = 'block w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-slate-300 bg-white text-sm text-slate-600 file:mr-3 file:border-0 file:bg-emerald-50 file:px-3 file:py-3 file:font-bold file:text-emerald-800 hover:file:bg-emerald-100'
const buttonStyles = 'rounded-xl bg-emerald-800 px-6 py-4 font-extrabold text-white transition hover:-translate-y-0.5 hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60'

function Field({ label, wide = false, children }) {
  return <label className={`flex min-w-0 flex-col gap-2 text-sm font-bold text-slate-700 ${wide ? 'sm:col-span-2' : ''}`}>{label}{children}</label>
}

function SectionTitle({ children }) {
  return <h3 className="mt-3 border-b border-emerald-200 pb-2 text-lg font-extrabold text-emerald-900 sm:col-span-2">{children}</h3>
}

function StatusMessage({ status, wide = false }) {
  return <p className={`rounded-lg p-3.5 text-sm ${wide ? 'sm:col-span-2' : ''} ${status.type === 'success' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`} role="alert">{status.message}</p>
}

export default App

function readStoredValue(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    localStorage.removeItem(key)
    return fallback
  }
}
