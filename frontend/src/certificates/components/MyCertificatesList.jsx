import { Link } from 'react-router-dom'
import { CalendarClock, ChevronRight } from 'lucide-react'
import { useLanguage } from '../../context/AppContext'

export default function MyCertificatesList({ items, state }) {
  const kn = useLanguage() === 'kn'
  return (
    <aside className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-bold text-gray-900">
        <CalendarClock className="h-5 w-5 text-teal-700" />
        {kn ? 'ನನ್ನ ಪ್ರಮಾಣಪತ್ರಗಳು' : 'My Certificates'}
      </h2>
      <p className="mt-2 text-sm text-gray-600" role="status">
        {state === 'guest' ? (kn ? 'ದಿನಾಂಕಗಳನ್ನು ನೋಡಲು ScholarEase ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.' : 'Sign in to ScholarEase to see your expiry dates.')
          : state === 'loading' ? (kn ? 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…' : 'Checking ScholarEase…')
          : state === 'unavailable' ? (kn ? 'ದಿನಾಂಕಗಳು ಲಭ್ಯವಿಲ್ಲ.' : 'Could not load expiry dates from ScholarEase.')
          : items.length ? (kn ? 'ScholarEase ನಲ್ಲಿ ದೃಢೀಕರಿಸಿದ ದಿನಾಂಕಗಳು' : 'Dates confirmed in ScholarEase')
          : (kn ? 'ದೃಢೀಕರಿಸಿದ ಮುಕ್ತಾಯ ದಿನಾಂಕಗಳಿಲ್ಲ.' : 'No confirmed expiry dates in ScholarEase.')}
      </p>
      <ul className="mt-3 divide-y divide-gray-100">
        {items.map(item => (
          <li key={item.kind}>
            <Link to={item.href} className="flex items-center justify-between gap-2 py-3 hover:underline">
              <span>
                <span className="block font-semibold text-sm text-teal-800">{item.name}</span>
                <span className={item.alert ? 'text-xs text-orange-800' : 'text-xs text-gray-600'}>
                  {item.status} · <time dateTime={item.expires}>{item.expires}</time>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-teal-700" />
            </Link>
          </li>
        ))}
      </ul>
      {state !== 'loading' && (
        <Link to="/scholarship/workspace?vault" className="inline-block mt-3 text-sm font-semibold text-teal-800 underline">
          {kn ? 'ScholarEase ತೆರೆಯಿರಿ' : 'Open ScholarEase'}
        </Link>
      )}
    </aside>
  )
}
