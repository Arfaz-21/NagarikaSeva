import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw, CheckCircle2 } from 'lucide-react'
import { useJobT } from '../i18n/useJobT'
import { saveGeneralProfile, getGeneralProfile } from '../services/profileStorage'

const ALL_STATES = [
  { code: 'AP', name: 'Andhra Pradesh' },
  { code: 'AR', name: 'Arunachal Pradesh' },
  { code: 'AS', name: 'Assam' },
  { code: 'BR', name: 'Bihar' },
  { code: 'CG', name: 'Chhattisgarh' },
  { code: 'GA', name: 'Goa' },
  { code: 'GJ', name: 'Gujarat' },
  { code: 'HR', name: 'Haryana' },
  { code: 'HP', name: 'Himachal Pradesh' },
  { code: 'JH', name: 'Jharkhand' },
  { code: 'KA', name: 'Karnataka' },
  { code: 'KL', name: 'Kerala' },
  { code: 'MP', name: 'Madhya Pradesh' },
  { code: 'MH', name: 'Maharashtra' },
  { code: 'MN', name: 'Manipur' },
  { code: 'ML', name: 'Meghalaya' },
  { code: 'MZ', name: 'Mizoram' },
  { code: 'NL', name: 'Nagaland' },
  { code: 'OD', name: 'Odisha' },
  { code: 'PB', name: 'Punjab' },
  { code: 'RJ', name: 'Rajasthan' },
  { code: 'SK', name: 'Sikkim' },
  { code: 'TN', name: 'Tamil Nadu' },
  { code: 'TS', name: 'Telangana' },
  { code: 'TR', name: 'Tripura' },
  { code: 'UP', name: 'Uttar Pradesh' },
  { code: 'UK', name: 'Uttarakhand' },
  { code: 'WB', name: 'West Bengal' }
].sort((a, b) => a.name.localeCompare(b.name))

const SPORTS_LIST = [
  'Athletics', 'Aquatics (Swimming, Diving, Water Polo)', 'Shooting', 'Kabaddi', 'Wrestling',
  'Football', 'Boxing', 'Volleyball', 'Water Sports (Kayaking, Canoeing, Rowing)', 'Wushu',
  'Weightlifting', 'Karate', 'Basketball', 'Judo', 'Hockey', 'Taekwondo', 'Gymnastics',
  'Handball', 'Yoga (Yogasana)', 'Body Building', 'Badminton', 'Archery', 'Table Tennis'
]

const CURRENT_YEAR = new Date().getFullYear()
const LAST_15_YEARS = Array.from({ length: 15 }, (_, i) => CURRENT_YEAR - i)

const getTodayAndYesterdayISO = () => {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  return {
    todayISO: today.toISOString().split('T')[0],
    yesterdayISO: yesterday.toISOString().split('T')[0],
  }
}

const DEFAULT_PROFILE = {
  gender: '',
  dob: '',
  state: '',
  kannadaKnown: null,
  socialCategory: '',
  disability: null,
  disabilityPercent: null,
  qualification: '',
  stream: '',
  hasSports: null,
  sportName: '',
  sportsLevel: '',
  sportsResult: '',
  sportsYear: ''
}

export default function EligibilityChooser() {
  const { t } = useJobT()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const { todayISO, yesterdayISO } = getTodayAndYesterdayISO()
  const [profile, setProfile] = useState(() => ({
    ...DEFAULT_PROFILE,
    ...(getGeneralProfile() || {}),
  }))

  useEffect(() => {
    saveGeneralProfile(profile)
  }, [profile])

  const updateField = (field, value) => {
    setProfile(prev => {
      const next = { ...prev, [field]: value }
      if (field === 'state' && value !== 'KA') {
        next.kannadaKnown = null
      }
      if (field === 'disability' && value === false) {
        next.disabilityPercent = null
      }
      if (field === 'hasSports' && value === false) {
        next.sportName = ''
        next.sportsLevel = ''
        next.sportsResult = ''
        next.sportsYear = ''
      }
      return next
    })
  }

  const handleReset = () => {
    setProfile({ ...DEFAULT_PROFILE })
    setStep(1)
  }

  const isStepValid = () => {
    if (step === 1) return Boolean(profile.gender && profile.dob && profile.dob < todayISO)
    if (step === 2) return Boolean(profile.state)
    if (step === 3) return Boolean(profile.socialCategory)
    if (step === 4) return Boolean(profile.qualification)
    return true
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 animate-fade-in">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 space-y-8 relative">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 pb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Check Your Eligibility</h2>
            <p className="text-gray-500 text-sm mt-1">Step {step} of 6 — Your answers stay on this device.</p>
          </div>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-red-600 transition-colors bg-gray-50 hover:bg-red-50 px-3.5 py-2 rounded-lg border border-gray-200"
            title="Reset Form"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Form</span>
          </button>
        </div>

        {/* 6-dot progress bar */}
        <div className="flex items-center justify-between px-2">
          {[1, 2, 3, 4, 5, 6].map(i => {
            const isDone = i < step
            const isCurrent = i === step
            return (
              <div key={i} className="flex items-center flex-1 last:flex-none">
                <button
                  onClick={() => i < step && setStep(i)}
                  disabled={i > step}
                  className={`w-10 h-10 rounded-full font-semibold text-sm flex items-center justify-center transition-colors ${
                    isCurrent
                      ? 'bg-primary-600 text-white ring-4 ring-primary-100 shadow-sm'
                      : isDone
                      ? 'bg-primary-100 text-primary-700 border border-primary-300'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {isDone && !isCurrent ? <CheckCircle2 className="w-5 h-5" /> : i}
                </button>
                {i < 6 && (
                  <div className={`flex-1 h-1 mx-2 rounded transition-colors ${i < step ? 'bg-primary-600' : 'bg-gray-200'}`} />
                )}
              </div>
            )
          })}
        </div>

        {/* Step Content */}
        <div className="py-2">
          {/* STEP 1: Personal */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">Step 1: Personal Information</h3>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">What is your gender? <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { id: 'male', label: 'Male', icon: '👨' },
                    { id: 'female', label: 'Female', icon: '👩' },
                    { id: 'transgender', label: 'Transgender', icon: '🧑' }
                  ].map(g => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => updateField('gender', g.id)}
                      className={`p-5 rounded-xl border-2 text-center transition-all flex flex-col items-center gap-2 ${
                        profile.gender === g.id
                          ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      <span className="text-4xl">{g.icon}</span>
                      <span className="font-bold">{g.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">What is your date of birth? <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  max={yesterdayISO}
                  value={profile.dob}
                  onChange={(e) => updateField('dob', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Location */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">Step 2: Location</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Which state do you live in? <span className="text-red-500">*</span></label>
                <select
                  value={profile.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="" disabled>Select state...</option>
                  {ALL_STATES.map(st => (
                    <option key={st.code} value={st.code}>{st.name}</option>
                  ))}
                </select>
              </div>

              {profile.state === 'KA' && (
                <div className="space-y-3 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Do you know Kannada (read and write)?</label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { val: true, label: 'Yes' },
                      { val: false, label: 'No' }
                    ].map(opt => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => updateField('kannadaKnown', opt.val)}
                        className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                          profile.kannadaKnown === opt.val
                            ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                            : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Category */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">Step 3: Category & Disability</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Your social category? <span className="text-red-500">*</span></label>
                <select
                  value={profile.socialCategory}
                  onChange={(e) => updateField('socialCategory', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="" disabled>Select category...</option>
                  <option value="general">General</option>
                  <option value="obc">OBC</option>
                  <option value="sc">SC</option>
                  <option value="st">ST</option>
                  <option value="ews">EWS</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">Do you have a disability?</label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { val: true, label: 'Yes' },
                    { val: false, label: 'No' }
                  ].map(opt => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => updateField('disability', opt.val)}
                      className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                        profile.disability === opt.val
                          ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {profile.disability === true && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Percentage of disability?</label>
                  <select
                    value={profile.disabilityPercent || ''}
                    onChange={(e) => updateField('disabilityPercent', e.target.value ? Number(e.target.value) : null)}
                    className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Select percentage (1% - 100%)...</option>
                    {Array.from({ length: 100 }, (_, i) => i + 1).map(p => (
                      <option key={p} value={p}>{p}%</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Education */}
          {step === 4 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">Step 4: Education</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Your highest qualification? <span className="text-red-500">*</span></label>
                <select
                  value={profile.qualification}
                  onChange={(e) => updateField('qualification', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="" disabled>Select qualification...</option>
                  <option value="below10">Below 10th</option>
                  <option value="10th">10th pass</option>
                  <option value="12th">12th pass</option>
                  <option value="iti_diploma">ITI / Diploma</option>
                  <option value="graduate">Graduate</option>
                  <option value="postgraduate">Postgraduate or above</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Your stream? (Optional)</label>
                <input
                  type="text"
                  value={profile.stream}
                  placeholder="e.g. Science, Commerce, Arts, Engineering"
                  onChange={(e) => updateField('stream', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 5: Sports */}
          {step === 5 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">Step 5: Sports (Optional)</h3>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">Do you have sports achievements?</label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { val: true, label: 'Yes' },
                    { val: false, label: 'No' }
                  ].map(opt => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => updateField('hasSports', opt.val)}
                      className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                        profile.hasSports === opt.val
                          ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {profile.hasSports === true && (
                <div className="space-y-4 animate-fade-in">
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">Which sport?</label>
                    <select
                      value={profile.sportName}
                      onChange={(e) => updateField('sportName', e.target.value)}
                      className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    >
                      <option value="">Select sport...</option>
                      {SPORTS_LIST.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">Highest level played?</label>
                    <select
                      value={profile.sportsLevel}
                      onChange={(e) => updateField('sportsLevel', e.target.value)}
                      className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    >
                      <option value="">Select level...</option>
                      <option value="international">International</option>
                      <option value="national">National</option>
                      <option value="state">State</option>
                      <option value="university">University / Inter-University</option>
                      <option value="school">School Games</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">Your best result?</label>
                    <select
                      value={profile.sportsResult}
                      onChange={(e) => updateField('sportsResult', e.target.value)}
                      className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    >
                      <option value="">Select result...</option>
                      <option value="Gold">Gold</option>
                      <option value="Silver">Silver</option>
                      <option value="Bronze">Bronze</option>
                      <option value="Participation">Participation</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">Year of that achievement?</label>
                    <select
                      value={profile.sportsYear}
                      onChange={(e) => updateField('sportsYear', e.target.value)}
                      className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    >
                      <option value="">Select year (last 15 years)...</option>
                      {LAST_15_YEARS.map(yr => (
                        <option key={yr} value={String(yr)}>{yr}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 6: Review */}
          {step === 6 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">Step 6: Review Your Profile</h3>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200 space-y-4">
                <h4 className="font-bold text-gray-900 border-b border-gray-200 pb-3 flex justify-between items-center">
                  <span>Summary of Answers</span>
                  <span className="text-xs font-normal text-gray-500">Click Edit to modify a section</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Personal</span>
                      <strong className="text-gray-800 capitalize">{profile.gender || '-'}, DOB: {profile.dob || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(1)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Location</span>
                      <strong className="text-gray-800 uppercase">State: {profile.state || '-'} {profile.kannadaKnown !== null ? `(Kannada: ${profile.kannadaKnown ? 'Yes' : 'No'})` : ''}</strong>
                    </div>
                    <button onClick={() => setStep(2)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Category & Disability</span>
                      <strong className="text-gray-800 uppercase">Cat: {profile.socialCategory || '-'}, Disab: {profile.disability === true ? `${profile.disabilityPercent ? `${profile.disabilityPercent}%` : 'Yes'}` : profile.disability === false ? 'No' : '-'}</strong>
                    </div>
                    <button onClick={() => setStep(3)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Education</span>
                      <strong className="text-gray-800 uppercase">Level: {profile.qualification || '-'} {profile.stream ? `(${profile.stream})` : ''}</strong>
                    </div>
                    <button onClick={() => setStep(4)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100 md:col-span-2">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Sports (Optional)</span>
                      <strong className="text-gray-800">
                        {profile.hasSports === true
                          ? [profile.sportName, profile.sportsLevel, profile.sportsResult, profile.sportsYear].filter(Boolean).join(' · ') || 'Yes'
                          : profile.hasSports === false
                          ? 'No'
                          : 'Not specified'}
                      </strong>
                    </div>
                    <button onClick={() => setStep(5)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center pt-6 border-t border-gray-100">
          <button
            type="button"
            onClick={() => setStep(prev => Math.max(1, prev - 1))}
            disabled={step === 1}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
              step === 1 ? 'opacity-40 cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {step < 6 ? (
            <button
              type="button"
              onClick={() => setStep(prev => Math.min(6, prev + 1))}
              disabled={!isStepValid()}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
                isStepValid()
                  ? 'bg-primary-600 text-white hover:bg-primary-700 shadow-md'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/jobs/results')}
              className="flex items-center gap-2 px-8 py-3 bg-primary-600 text-white rounded-xl font-bold shadow-lg hover:bg-primary-700 transition-all"
            >
              <span>Show matching jobs</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
