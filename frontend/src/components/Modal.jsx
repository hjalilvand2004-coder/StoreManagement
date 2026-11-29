export default function Modal({ open, onClose, title, children, size = 'md', icon = '📋' }) {
  if (!open) return null
  const sizes = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 modal-backdrop animate-fade-in overflow-y-auto" onClick={onClose}>
      <div className={`bg-white rounded-3xl shadow-2xl w-full ${sizes[size]} my-8 animate-scale-in overflow-hidden`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200"
             style={{ background: 'linear-gradient(135deg, #f0fdfa, #ccfbf1)' }}>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shadow-md"
                 style={{ background: 'linear-gradient(135deg, #14b8a6, #0d9488)' }}>
              {icon}
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">{title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">فرم را با دقت تکمیل کنید</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-xl hover:bg-red-50 text-slate-400 hover:text-red-500 flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 max-h-[65vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}
