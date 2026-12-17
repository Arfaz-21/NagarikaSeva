import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Home from './pages/Home'
import ScholarshipDashboard from './pages/ScholarshipDashboard'
import CertificateDashboard from './pages/CertificateDashboard'
import SchemesDashboard from './pages/SchemesDashboard'
import { WebsiteProvider } from './context/WebsiteContext'

function App() {
  return (
    <WebsiteProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="scholarship" element={<ScholarshipDashboard />} />
          <Route path="certificates" element={<CertificateDashboard />} />
          <Route path="schemes" element={<SchemesDashboard />} />
        </Route>
      </Routes>
    </WebsiteProvider>
  )
}

export default App