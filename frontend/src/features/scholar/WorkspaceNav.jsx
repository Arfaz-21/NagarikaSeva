import {
  ArrowLeft,
  Bell,
  Bookmark,
  ClipboardList,
  Files,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  UserRound,
} from 'lucide-react'
import { pageLabels, useScholar } from './session'

const icons = {
  Overview: LayoutDashboard,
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
            {hasResults ? 'Back to results' : 'Find scholarships'}
          </button>
        )}
        <div className="sw-tools">
          <button
            onClick={refresh}
            title="Refresh workspace"
            aria-label="Refresh"
          >
            <RefreshCw />
          </button>
          <button
            aria-label={'Alerts (' + alerts + ')'}
            aria-current={page === 'Alerts' ? 'page' : undefined}
            onClick={() => navigate('Alerts')}
            title="Alerts"
          >
            <Bell /> {alerts > 0 && <span>{alerts}</span>}
          </button>
          <button onClick={signOut} aria-label="Sign out" title="Sign out">
            <LogOut /> <span>Sign out</span>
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
              {label}
            </button>
          )
        })}
      </nav>
      {['Documents', 'Verify'].includes(page) && (
        <div className="sw-context">
          {page === 'Verify' && (
            <button onClick={() => navigate('Documents')}>
              <ArrowLeft /> Back to documents
            </button>
          )}
          {award && (
            <button onClick={() => navigate('Details')}>
              <ArrowLeft /> Return to {award.name}
            </button>
          )}
        </div>
      )}
    </fieldset>
  )
}
