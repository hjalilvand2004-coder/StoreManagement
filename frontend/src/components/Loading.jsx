export function Loading({ message = 'در حال بارگذاری...' }) {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="inline-flex items-center gap-3 text-slate-400">
        <div className="w-6 h-6 border-2 border-teal-200 border-t-teal-600 rounded-full animate-spin"></div>
        <span className="text-sm">{message}</span>
      </div>
    </div>
  )
}

export function EmptyState({ message = 'داده‌ای یافت نشد', icon = '📭' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
      <div className="text-6xl mb-3 opacity-40">{icon}</div>
      <div className="text-sm">{message}</div>
    </div>
  )
}

export default Loading
