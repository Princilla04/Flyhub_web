function TermsAndConditions({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="terms-title" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="terms-title" className="m-0 text-2xl font-extrabold">Terms and Conditions</h2>
          <button className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-200" type="button" onClick={onClose}>Close</button>
        </div>
        <div className="mt-6 space-y-4 leading-7 text-slate-600">
          <p>By registering on the platform, you confirm that the information and documents you provide are accurate and that you are authorised to use them.</p>
          <p>Buyers and sellers must use the platform lawfully. Fraudulent listings, false documents, misuse of drone services, and activity that violates Indian law are prohibited.</p>
          <p>The platform administrator may review, suspend, or remove accounts and listings that breach these terms. Service availability may change as the platform develops.</p>
        </div>
      </section>
    </div>
  )
}

export default TermsAndConditions
