export default function StatCard({ label, value, icon: Icon, color = 'green' }) {
  const colors = {
    green:  'bg-primary-50 text-primary-700',
    blue:   'bg-blue-50 text-blue-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    red:    'bg-red-50 text-red-600',
  }
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5 flex items-center gap-3 sm:gap-4">
      <div className={`p-2.5 sm:p-3 rounded-lg shrink-0 ${colors[color] || colors.green}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 uppercase tracking-wide truncate">{label}</p>
        <p className="text-xl sm:text-2xl font-bold text-gray-800">{value ?? '—'}</p>
      </div>
    </div>
  )
}
