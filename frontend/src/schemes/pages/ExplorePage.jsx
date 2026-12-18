import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Search, TrendingUp, Building2, Landmark, HelpCircle, ChevronRight } from 'lucide-react'
import { useT } from '../i18n/useT'
import { useLanguage } from '../../context/AppContext'
import schemesDataRaw from '../data/schemes.json'

const schemesData = schemesDataRaw.schemes

const ExplorePage = () => {
  const { t } = useT()
  const language = useLanguage()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('category')
  const [showAllMinistries, setShowAllMinistries] = useState(false)
  const [showAllDepartments, setShowAllDepartments] = useState(false)

  // Statistics
  const stats = useMemo(() => {
    const total = schemesData.length
    const central = schemesData.filter(s => s.level === 'central').length
    const state = schemesData.filter(s => s.level === 'state').length
    return { total, central, state }
  }, [])

  // Featured schemes
  const featuredSchemes = useMemo(() => {
    return schemesData.filter(s => s.featured === true).slice(0, 4)
  }, [])

  // Categories data
  const categories = useMemo(() => {
    const categoryMap = {
      agriculture: { icon: '🌱', key: 'category_agriculture' },
      banking: { icon: '🏦', key: 'category_banking_insurance' },
      business: { icon: '💼', key: 'category_business' },
      education: { icon: '📚', key: 'category_education' },
      health: { icon: '🏥', key: 'category_health' },
      housing: { icon: '🏠', key: 'category_housing' },
      law: { icon: '⚖️', key: 'category_law_justice' },
      'science-it': { icon: '💻', key: 'category_science_it' },
      skills: { icon: '🔧', key: 'category_skills_employment' },
      'social-welfare': { icon: '🤝', key: 'category_social_welfare' },
      'sports-culture': { icon: '🎨', key: 'category_sports_culture' },
      transport: { icon: '🚌', key: 'category_transport' },
      tourism: { icon: '✈️', key: 'category_travel_tourism' },
      utility: { icon: '💡', key: 'category_utility_sanitation' },
      'women-child': { icon: '👶', key: 'category_women_child' },
    }

    return Object.entries(categoryMap).map(([slug, data]) => {
      const count = schemesData.filter(s => s.category === slug).length
      return { slug, ...data, count, label: t(data.key) }
    }).sort((a, b) => b.count - a.count)
  }, [t])

  // Central Ministries
  const ministries = useMemo(() => {
    const ministryMap = {}
    schemesData.filter(s => s.level === 'central' && s.ministry).forEach(s => {
      if (!ministryMap[s.ministry]) ministryMap[s.ministry] = 0
      ministryMap[s.ministry]++
    })
    return Object.entries(ministryMap).sort((a, b) => b[1] - a[1])
  }, [])

  // Karnataka Departments
  const departments = useMemo(() => {
    const deptMap = {}
    schemesData.filter(s => s.level === 'state' && s.ministry).forEach(s => {
      if (!deptMap[s.ministry]) deptMap[s.ministry] = 0
      deptMap[s.ministry]++
    })
    return Object.entries(deptMap).sort((a, b) => b[1] - a[1])
  }, [])

  // Search Results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return []
    const query = searchQuery.toLowerCase()
    return schemesData.filter(s =>
      s.name_en.toLowerCase().includes(query) ||
      (s.name_kn && s.name_kn.includes(query)) ||
      s.tags.some(tag => tag.toLowerCase().includes(query))
    ).slice(0, 6)
  }, [searchQuery])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/schemes/results?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Featured Banner */}
      <section className="relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden shadow-sm">
        <FeaturedCarousel schemes={featuredSchemes} t={t} language={language} />
      </section>

      {/* Hero Strip */}
      <section className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8 text-center shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">
            {t('hero_title')}
          </h2>

          <div className="w-full max-w-2xl mt-2 flex flex-col md:flex-row gap-3">
            <Link
              to="/schemes/find"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium text-base transition-colors"
            >
              {t('hero_cta')}
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="flex-1 relative">
              <form onSubmit={handleSearchSubmit}>
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('search_by_keyword')}
                  className="w-full pl-11 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm"
                />
              </form>

              {searchQuery.trim() && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden text-left">
                  {searchResults.map(scheme => (
                    <Link
                      key={scheme.id}
                      to={`/schemes/results?scheme=${scheme.id}`}
                      className="flex items-center justify-between px-4 py-3 hover:bg-primary-50 transition-colors border-b border-gray-100 last:border-0"
                    >
                      <span className="text-gray-800 text-sm font-medium truncate">
                        {language === 'kn' ? (scheme.name_kn || scheme.name_en) : scheme.name_en}
                      </span>
                      <span className="text-xs px-2 py-0.5 bg-gray-100 rounded text-gray-500 uppercase">
                        {language === 'kn' ? (scheme.level === 'central' ? 'ಕೇಂದ್ರ' : 'ರಾಜ್ಯ') : scheme.level}
                      </span>
                    </Link>
                  ))}
                  <button
                    onClick={handleSearchSubmit}
                    className="w-full py-2.5 bg-gray-50 text-primary-600 text-xs font-semibold hover:bg-gray-100"
                  >
                    {t('view_all')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          title={t('stats_total_schemes')}
          value={stats.total}
          icon={<TrendingUp className="w-6 h-6" />}
          color="bg-primary-600"
          t={t}
          onClick={() => navigate('/schemes/results')}
        />
        <StatCard
          title={t('stats_central_schemes')}
          value={stats.central}
          icon={<Building2 className="w-6 h-6" />}
          color="bg-emerald-600"
          t={t}
          onClick={() => navigate('/schemes/results?level=central')}
        />
        <StatCard
          title={language === 'kn' ? 'ಕರ್ನಾಟಕ ಯೋಜನೆಗಳು' : 'Karnataka Schemes'}
          value={stats.state}
          icon={<Landmark className="w-6 h-6" />}
          color="bg-orange-600"
          t={t}
          onClick={() => navigate('/schemes/results?level=state')}
        />
      </section>

      {/* Tabs Section */}
      <section>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('category')}
              className={`flex-1 py-4 font-semibold text-sm sm:text-base transition-colors ${activeTab === 'category' ? 'text-primary-700 border-b-2 border-primary-600 bg-primary-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
            >
              {language === 'kn' ? 'ವರ್ಗಗಳು' : 'Categories'}
            </button>
            <button
              onClick={() => setActiveTab('ministry')}
              className={`flex-1 py-4 font-semibold text-sm sm:text-base transition-colors ${activeTab === 'ministry' ? 'text-primary-700 border-b-2 border-primary-600 bg-primary-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
            >
              {language === 'kn' ? 'ಕೇಂದ್ರ ಸಚಿವಾಲಯಗಳು' : 'Central Ministries'}
            </button>
            <button
              onClick={() => setActiveTab('department')}
              className={`flex-1 py-4 font-semibold text-sm sm:text-base transition-colors ${activeTab === 'department' ? 'text-primary-700 border-b-2 border-primary-600 bg-primary-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
            >
              {language === 'kn' ? 'ಕರ್ನಾಟಕ ಇಲಾಖೆಗಳು' : 'Karnataka Departments'}
            </button>
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 text-center">
              <h3 className="text-xl font-bold text-gray-800">
                {activeTab === 'category' && (language === 'kn' ? 'ವರ್ಗಗಳ ಆಧಾರದ ಮೇಲೆ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ' : 'Find schemes based on categories')}
                {activeTab === 'ministry' && (language === 'kn' ? 'ಕೇಂದ್ರ ಸಚಿವಾಲಯದ ಪ್ರಕಾರ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ' : 'Find schemes by Central Ministry')}
                {activeTab === 'department' && (language === 'kn' ? 'ಕರ್ನಾಟಕ ಇಲಾಖೆಯ ಪ್ರಕಾರ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ' : 'Find schemes by Karnataka Department')}
              </h3>
            </div>

            {activeTab === 'category' && <CategoryGrid categories={categories} t={t} />}
            {activeTab === 'ministry' && (
              <MinistryGrid
                ministries={ministries}
                showAll={showAllMinistries}
                setShowAll={setShowAllMinistries}
                t={t}
              />
            )}
            {activeTab === 'department' && (
              <DepartmentGrid
                departments={departments}
                showAll={showAllDepartments}
                setShowAll={setShowAllDepartments}
                t={t}
              />
            )}
          </div>
        </div>
      </section>

    </div>
  )
}

// Sub-components
const FeaturedCarousel = ({ schemes, t, language }) => {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % schemes.length)
    }, 6000)
    return () => clearInterval(timer)
  }, [schemes.length])

  if (!schemes.length) return null

  return (
    <div className="relative h-full w-full bg-gradient-to-r from-primary-600 to-primary-800">
      {schemes.map((scheme, index) => (
        <div
          key={scheme.id}
          className={`absolute inset-0 transition-all duration-700 ease-in-out flex items-center p-8 lg:p-14 ${
            index === current ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'
          }`}
          style={{ display: index === current ? 'flex' : 'none' }}
        >
          <div className="flex-1 max-w-2xl space-y-4 text-white relative z-10">
            <div className="inline-block px-3 py-1 bg-white/15 rounded-full text-xs font-semibold uppercase tracking-wider">
              {t('featured_scheme')}
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
              {language === 'kn' ? (scheme.name_kn || scheme.name_en) : scheme.name_en}
            </h2>
            <p className="text-base lg:text-lg text-primary-100 leading-relaxed max-w-xl">
              {language === 'kn' ? (scheme.benefits_kn || scheme.benefits_en) : scheme.benefits_en}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <Link
                to={`/schemes/results?scheme=${scheme.id}`}
                className="px-6 py-2.5 bg-white text-primary-700 rounded-lg font-medium hover:bg-primary-50 transition-colors"
              >
                {t('view_details')}
              </Link>
              <span className="px-4 py-2.5 border border-primary-400 text-white rounded-lg text-sm font-medium">
                {language === 'kn'
                  ? (scheme.level === 'central' ? 'ಕೇಂದ್ರ ಯೋಜನೆ' : 'ಕರ್ನಾಟಕ ರಾಜ್ಯ')
                  : (scheme.level === 'central' ? 'Central Scheme' : 'Karnataka State')}
              </span>
            </div>
          </div>

          <div className="hidden lg:block absolute right-14 top-1/2 -translate-y-1/2 opacity-15">
            <Building2 className="w-64 h-64 text-white" />
          </div>
        </div>
      ))}

      {/* Controls */}
      <div className="absolute bottom-6 left-8 lg:left-14 flex gap-2 z-30">
        {schemes.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`h-2 rounded-full transition-all duration-300 ${i === current ? 'w-10 bg-white' : 'w-2 bg-white/35 hover:bg-white/60'}`}
          />
        ))}
      </div>
    </div>
  )
}

const StatCard = ({ title, value, icon, color, t, onClick }) => (
  <button
    onClick={onClick}
    className="group flex items-center gap-5 p-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-primary-300 transition-all text-left w-full"
  >
    <div className={`flex-shrink-0 w-13 h-13 w-12 h-12 rounded-xl ${color} text-white flex items-center justify-center`}>
      {icon}
    </div>
    <div>
      <div className="text-3xl font-bold text-gray-800">{value}</div>
      <div className="text-gray-500 font-semibold uppercase tracking-wider text-xs mt-0.5">{title}</div>
      <div className="flex items-center text-primary-600 font-medium text-xs mt-2 group-hover:text-primary-700">
        {t('view_all')} <ChevronRight className="w-3.5 h-3.5 ml-1" />
      </div>
    </div>
  </button>
)

const CategoryGrid = ({ categories, t }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
    {categories.map((cat) => (
      <Link
        key={cat.slug}
        to={cat.count > 0 ? `/schemes/results?category=${cat.slug}` : '#'}
        className={`group p-5 rounded-xl border text-center transition-all ${
          cat.count > 0
            ? 'bg-white border-gray-200 hover:border-primary-300 hover:shadow-md'
            : 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
        }`}
      >
        <div className="w-14 h-14 mx-auto mb-3 rounded-xl flex items-center justify-center bg-primary-50 text-2xl group-hover:scale-105 transition-transform">
          {cat.icon}
        </div>
        <h4 className="font-semibold text-gray-800 text-sm leading-snug mb-2 min-h-[2.5rem] flex items-center justify-center">
          {cat.label}
        </h4>
        <div className="text-xs font-semibold text-primary-700 bg-primary-50 rounded-full px-3 py-1 inline-block">
          {cat.count} {t(cat.count === 1 ? 'scheme' : 'schemes')}
        </div>
      </Link>
    ))}
  </div>
)

const MinistryGrid = ({ ministries, showAll, setShowAll, t }) => {
  const visible = showAll ? ministries : ministries.slice(0, 10)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {visible.map(([name, count]) => (
          <Link
            key={name}
            to={`/schemes/results?ministry=${encodeURIComponent(name)}`}
            className="group relative p-5 bg-white rounded-xl border border-gray-200 border-l-4 border-l-primary-600 hover:border-primary-300 hover:shadow-md transition-all overflow-hidden"
          >
            <h4 className="font-semibold text-gray-800 text-sm mb-2 leading-snug pr-4">{name}</h4>
            <div className="text-xs font-semibold text-primary-600">
              {count} Schemes
            </div>
            <Building2 className="absolute -bottom-2 -right-2 w-10 h-10 text-gray-100 group-hover:text-primary-50 transition-colors" />
          </Link>
        ))}
      </div>

      {ministries.length > 10 && (
        <div className="text-center pt-2">
          <button
            onClick={() => setShowAll(!showAll)}
            className="px-6 py-2.5 border border-primary-600 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-600 hover:text-white transition-colors"
          >
            {showAll ? 'Show Less' : t('view_all')}
          </button>
        </div>
      )}
    </div>
  )
}

const DepartmentGrid = ({ departments, showAll, setShowAll, t }) => {
  const visible = showAll ? departments : departments.slice(0, 10)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {visible.map(([name, count]) => (
          <Link
            key={name}
            to={`/schemes/results?ministry=${encodeURIComponent(name)}&level=state`}
            className="group relative p-5 bg-white rounded-xl border border-gray-200 border-l-4 border-l-orange-500 hover:border-primary-300 hover:shadow-md transition-all overflow-hidden"
          >
            <h4 className="font-semibold text-gray-800 text-sm mb-2 leading-snug pr-4">{name}</h4>
            <div className="text-xs font-semibold text-orange-600">
              {count} Schemes
            </div>
            <Landmark className="absolute -bottom-2 -right-2 w-10 h-10 text-gray-100 group-hover:text-orange-50 transition-colors" />
          </Link>
        ))}
      </div>

      {departments.length > 10 && (
        <div className="text-center pt-2">
          <button
            onClick={() => setShowAll(!showAll)}
            className="px-6 py-2.5 border border-primary-600 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-600 hover:text-white transition-colors"
          >
            {showAll ? 'Show Less' : t('view_all')}
          </button>
        </div>
      )}
    </div>
  )
}

export default ExplorePage
