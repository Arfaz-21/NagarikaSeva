import {
  ArrowLeft,
  Bell,
  Bookmark,
  ClipboardList,
  Files,
  GraduationCap,
  LogOut,
  RefreshCw,
  Search,
  UserRound,
} from 'lucide-react'
import { pageLabels, useScholar } from './session'
import { useCopy } from './documentChecklist'

const knLabels = {
  Discover: 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು',
  Saved: 'ಉಳಿಸಿದವು',
  Tracker: 'ಅರ್ಜಿಗಳು',
  Documents: 'ನನ್ನ ದಾಖಲೆಗಳು',
  Profile: 'ಪ್ರೊಫೈಲ್',
}

const icons = {
  Discover: GraduationCap,
  Saved: Bookmark,
  Tracker: ClipboardList,
  Documents: Files,
  Profile: UserRound,
}

export function WorkspaceNav({
  alerts,
  busy,
  navigate,
  returnToFinder,
  refresh,
  signOut,
}) {
  const { page, returnPage, hasResults, award } = useScholar()
  const t = useCopy()
  const current =
    {
      Verify: 'Documents',
      AwardProfile: 'Profile',
      DraftProfile: 'Profile',
      Details: returnPage,
      Form: returnPage,
      Preview: returnPage,
    }[page] || page
  return (
    <fieldset className="sw-nav" disabled={busy}>
      <div className="sw-toolbar">
        <h1 className="sr-only">ScholarEase</h1>
        {returnToFinder && (
          <button className="sw-return" onClick={returnToFinder}>
            {hasResults ? <ArrowLeft /> : <Search />}
            {hasResults
              ? t('Back to results', 'ಫಲಿತಾಂಶಗಳಿಗೆ ಹಿಂತಿರುಗಿ')
              : t('Compare scholarships', 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹೋಲಿಸಿ')}
          </button>
        )}
        <div className="sw-tools">
          <button
            onClick={refresh}
            title={t('Refresh workspace', 'ಮರುಲೋಡ್ ಮಾಡಿ')}
            aria-label={t('Refresh', 'ಮರುಲೋಡ್ ಮಾಡಿ')}
          >
            <RefreshCw />
          </button>
          <button
            aria-label={t('Alerts', 'ಸೂಚನೆಗಳು') + ' (' + alerts + ')'}
            aria-current={page === 'Alerts' ? 'page' : undefined}
            onClick={() => navigate('Alerts')}
            title={t('Alerts', 'ಸೂಚನೆಗಳು')}
          >
            <Bell /> {alerts > 0 && <span>{alerts}</span>}
          </button>
          <button
            onClick={signOut}
            aria-label={t('Sign out', 'ಸೈನ್ ಔಟ್')}
            title={t('Sign out', 'ಸೈನ್ ಔಟ್')}
          >
            <LogOut /> <span>{t('Sign out', 'ಸೈನ್ ಔಟ್')}</span>
          </button>
        </div>
      </div>
      <nav aria-label="Scholarship workspace">
        {Object.entries(pageLabels).map(([key, label]) => {
          const Icon = icons[key]
          return (
            <button
              key={key}
              aria-current={current === key ? 'page' : undefined}
              onClick={() => navigate(key)}
            >
              <Icon aria-hidden="true" />
              {t(label, knLabels[key])}
            </button>
          )
        })}
      </nav>
      {['Documents', 'Verify'].includes(page) && (
        <div className="sw-context">
          {page === 'Verify' && (
            <button onClick={() => navigate('Documents')}>
              <ArrowLeft /> {t('Back to documents', 'ದಾಖಲೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ')}
            </button>
          )}
          {award && (
            <button onClick={() => navigate('Details')}>
              <ArrowLeft />{' '}
              {t('Return to ' + award.name, award.name + ' ಗೆ ಹಿಂತಿರುಗಿ')}
            </button>
          )}
        </div>
      )}
    </fieldset>
  )
}
