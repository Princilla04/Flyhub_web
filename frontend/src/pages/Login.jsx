import { useState } from 'react'
import { loginAccount } from '../api/flyhubApi.js'
import PasswordToggle from '../components/PasswordToggle.jsx'

function Login({ initialEmail = '', initialRole = 'buyer', onSuccess, onBack }) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(initialRole)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setStatus('')
    try {
      const data = await loginAccount(email, password)
      if (data.user.role !== role) {
        throw new Error(`This email is registered as a ${data.user.role}. Select ${data.user.role === 'buyer' ? 'Buyer' : 'Seller'} to continue.`)
      }
      onSuccess(data.user)
    } catch (error) {
      setStatus(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f8fbf9] font-sans text-slate-950 lg:grid-cols-[0.92fr_1.08fr]">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[radial-gradient(circle_at_18%_18%,#21775b_0,transparent_35%),linear-gradient(145deg,#071c15,#0c3326)] p-12 text-white lg:flex xl:p-16">
        <div className="pointer-events-none absolute -right-44 -bottom-48 h-[480px] w-[480px] rounded-full border-[70px] border-emerald-300/10" />
        <Brand />
        <div className="relative max-w-xl">
          <span className="inline-flex rounded-full border border-emerald-200/25 px-3 py-2 text-xs font-extrabold tracking-[0.14em] text-emerald-300 uppercase">Drone Marketplace · India</span>
          <h1 className="mt-7 text-[clamp(3.2rem,5vw,5.5rem)] leading-[0.98] font-extrabold tracking-[-0.055em]">Your drone ecosystem, one login away.</h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-emerald-100/70">Discover equipment, manage listings, and connect with verified participants across India.</p>
        </div>
        <div className="relative flex gap-8 border-t border-white/10 pt-6 text-sm text-emerald-100/55"><span>Verified sellers</span><span>Secure access</span><span>Pan-India network</span></div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center px-5 py-20 sm:px-10">
        <div className="absolute top-6 left-6 lg:hidden"><Brand dark /></div>
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_24px_70px_rgba(6,35,25,.10)] sm:p-10">
          <span className="text-xs font-extrabold tracking-[0.14em] text-emerald-700 uppercase">{role} account</span>
          <h2 className="mt-2 text-4xl font-extrabold tracking-[-0.04em]">Welcome back</h2>
          <p className="mt-3 mb-7 leading-7 text-slate-500">Choose your account type and enter your details.</p>
          <form className="grid gap-5" onSubmit={submit}>
            <fieldset className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
              <legend className="sr-only">Select account type</legend>
              {['buyer', 'seller'].map((accountRole) => (
                <button
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-extrabold capitalize transition ${role === accountRole ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-emerald-800'}`}
                  type="button"
                  onClick={() => { setRole(accountRole); setStatus('') }}
                  aria-pressed={role === accountRole}
                  key={accountRole}
                >
                  <span className={`h-2 w-2 rounded-full ${role === accountRole ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  {accountRole}
                </button>
              ))}
            </fieldset>
            <label className="grid gap-2 text-sm font-bold text-slate-700">Email address<input className={inputStyles} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
            <label className="grid gap-2 text-sm font-bold text-slate-700">Password<div className="relative"><input className={`${inputStyles} pr-12`} type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" placeholder="Enter your password" required /><PasswordToggle visible={showPassword} onToggle={() => setShowPassword((current) => !current)} /></div></label>
            {status && <p className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800" role="alert">{status}</p>}
            <button className="mt-1 rounded-xl bg-emerald-800 px-5 py-4 font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60" disabled={loading}>{loading ? 'Logging in…' : `Login as ${role}`}</button>
            <div className="flex items-center gap-3 text-xs text-slate-400 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">OR</div>
            <div className="grid grid-cols-2 gap-3">
              <button className="rounded-xl border border-emerald-700 px-3 py-3 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-50" type="button" onClick={() => onBack('buyer')}>Register as Buyer</button>
              <button className="rounded-xl border border-emerald-700 px-3 py-3 text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-50" type="button" onClick={() => onBack('seller')}>Register as Seller</button>
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}

function Brand({ dark = false }) {
  return <div className={`relative flex items-center gap-3 ${dark ? 'text-emerald-950' : 'text-white'}`}><div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-400 font-black text-emerald-950">D</div><div><strong className="block text-xl leading-none">Drone Marketplace</strong><span className={`text-xs ${dark ? 'text-emerald-700' : 'text-emerald-200/65'}`}>India's drone ecosystem</span></div></div>
}

const inputStyles = 'w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/10'
export default Login
