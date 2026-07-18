function PasswordToggle({ visible, onToggle }) {
  return (
    <button className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-500 hover:text-emerald-800" type="button" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'} title={visible ? 'Hide password' : 'Show password'}>
      {visible ? (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 002.8 2.8"/><path d="M9.9 4.2A10.8 10.8 0 0112 4c5.5 0 9 8 9 8a16.2 16.2 0 01-2.1 3.2M6.6 6.6C4.2 8.2 3 12 3 12s3.5 8 9 8a9.7 9.7 0 004.1-.9"/></svg>
      ) : (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12s3.5-8 9-8 9 8 9 8-3.5 8-9 8-9-8-9-8z"/><circle cx="12" cy="12" r="3"/></svg>
      )}
    </button>
  )
}

export default PasswordToggle
