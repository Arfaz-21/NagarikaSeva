import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import ScholarshipDashboard from './pages/ScholarshipDashboard'
import CertificateDashboard from './certificates/CertificateDashboard'
import SchemesDashboard from './pages/SchemesDashboard'
import ExplorePage from './schemes/pages/ExplorePage'
import WizardPage from './schemes/pages/WizardPage'
import ResultsPage from './schemes/pages/ResultsPage'
import TrackerPage from './schemes/pages/TrackerPage'
import { WebsiteProvider } from './context/WebsiteContext'

function App() {
  return (
    <WebsiteProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="scholarship" element={<ScholarshipDashboard />} />
          <Route path="certificates" element={<CertificateDashboard />} />
          <Route path="schemes" element={<SchemesDashboard />}>
            <Route index element={<ExplorePage />} />
            <Route path="find" element={<WizardPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="tracker" element={<TrackerPage />} />
          </Route>
        </Route>
      </Routes>
    </WebsiteProvider>
  )
}

export default App
