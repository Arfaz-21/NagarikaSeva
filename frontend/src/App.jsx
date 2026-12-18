import { Routes, Route } from 'react-router-dom'
import { ApplicationPortal } from './features/scholar/ApplicationPortal'
import Finder from './features/scholar/finder/Finder'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import ScholarEase from './pages/ScholarEase'
import CertificateDashboard from './certificates/CertificateDashboard'
import SchemesDashboard from './pages/SchemesDashboard'
import ExplorePage from './schemes/pages/ExplorePage'
import WizardPage from './schemes/pages/WizardPage'
import ResultsPage from './schemes/pages/ResultsPage'
import TrackerPage from './schemes/pages/TrackerPage'
import JobsHome from './jobs/pages/JobsHome'
import JobsDashboard from './jobs/pages/JobsDashboard'
import EligibilityChooser from './jobs/pages/EligibilityChooser'
import JobsResults from './jobs/pages/JobsResults'
import JobsTracker from './jobs/pages/JobsTracker'
import { WebsiteProvider } from './context/WebsiteContext'

function App() {
  return (
    <WebsiteProvider>
      <Routes>
        <Route path="/scholarship/portal/:id" element={<ApplicationPortal />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="onboarding" element={<ScholarEase />} />
          <Route
            path="scholarship/*"
            element={
              import.meta.env.VITE_SCHOLAR_FINDER === 'off' ? (
                <ScholarEase />
              ) : (
                <Finder />
              )
            }
          />
          <Route path="certificates" element={<CertificateDashboard />} />
          <Route path="schemes" element={<SchemesDashboard />}>
            <Route index element={<ExplorePage />} />
            <Route path="find" element={<WizardPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="tracker" element={<TrackerPage />} />
          </Route>
          <Route path="jobs" element={<JobsHome />} />
          <Route path="jobs/central" element={<JobsDashboard />} />
          <Route path="jobs/karnataka" element={<JobsDashboard />} />
          <Route path="jobs/eligibility" element={<EligibilityChooser />} />
          <Route path="jobs/eligibility/general" element={<EligibilityChooser />} />
          <Route path="jobs/eligibility/sports" element={<EligibilityChooser />} />
          <Route path="jobs/results" element={<JobsResults />} />
          <Route path="jobs/tracker" element={<JobsTracker />} />
        </Route>
      </Routes>
    </WebsiteProvider>
  )
}

export default App
