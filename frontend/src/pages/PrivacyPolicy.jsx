function PrivacyPolicy({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="privacy-title" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="privacy-title" className="m-0 text-2xl font-extrabold">Privacy Policy</h2>
          <button className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-200" type="button" onClick={onClose}>Close</button>
        </div>
        <div className="mt-6 space-y-4 leading-7 text-slate-600">
          <p>The platform collects registration details, verified email addresses, addresses or pickup locations, optional latitude and longitude coordinates derived from those locations, and seller business documents to operate and secure the marketplace.</p>
          <p>Sensitive seller banking and identity documents are not included in public user API responses. Information may be processed by infrastructure and email providers required to deliver the service.</p>
          <p>Users may contact the platform administrator to request access, correction, or deletion of their information, subject to legal and operational requirements.</p>
        </div>
      </section>
    </div>
  )
}

export default PrivacyPolicy
