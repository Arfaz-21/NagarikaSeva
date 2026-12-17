import React, { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw, CheckCircle2 } from 'lucide-react'
import { useT } from '../i18n/useT'
import { getProfile, saveProfile, resetProfile, isStepComplete } from '../services/profileStorage'
import statesDataRaw from '../data/states.json'

const ALL_STATES_AND_UTS = [
  { code: 'AP', name: 'Andhra Pradesh' },
  { code: 'AR', name: 'Arunachal Pradesh' },
  { code: 'AS', name: 'Assam' },
  { code: 'BA', name: 'Bihar' },
  { code: 'CT', name: 'Chhattisgarh' },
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
  { code: 'WB', name: 'West Bengal' },
  // UTs
  { code: 'AN', name: 'Andaman and Nicobar Islands' },
  { code: 'CH', name: 'Chandigarh' },
  { code: 'DN', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { code: 'DL', name: 'Delhi' },
  { code: 'JK', name: 'Jammu and Kashmir' },
  { code: 'LA', name: 'Ladakh' },
  { code: 'LD', name: 'Lakshadweep' },
  { code: 'PY', name: 'Puducherry' }
].sort((a, b) => a.name.localeCompare(b.name))

export default function WizardPage() {
  const { t } = useT()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [profile, setProfile] = useState(getProfile())
  const requestedStep = Number(searchParams.get('step'))
  const initialStep =
    requestedStep >= 1 && requestedStep <= 6 && (requestedStep === 1 || isStepComplete(requestedStep - 1, profile))
      ? requestedStep
      : 1
  const [step, setStep] = useState(initialStep)
  const [incomeInput, setIncomeInput] = useState(profile.familyIncome ? String(profile.familyIncome) : '')
  const [guardianIncomeInput, setGuardianIncomeInput] = useState(profile.guardianIncome ? String(profile.guardianIncome) : '')

  useEffect(() => {
    saveProfile(profile)
  }, [profile])

  const updateField = (field, value) => {
    setProfile(prev => {
      const next = { ...prev, [field]: value }
      // Dependent clear logic
      if (field === 'student' && value !== true) {
        next.guardianIncome = null
        setGuardianIncomeInput('')
      }
      if (field === 'bpl' && value !== false) {
        next.familyIncome = null
        setIncomeInput('')
      }
      if (field === 'bpl' && value !== true) {
        next.guardianIncome = null
        setGuardianIncomeInput('')
      }
      if (field === 'disability' && value !== true) {
        next.disabilityPercent = null
      }
      if (field === 'student' && value === true) {
        next.occupation = 'student'
      }
      return next
    })
  }

  const handleReset = () => {
    resetProfile()
    setProfile(getProfile())
    setIncomeInput('')
    setGuardianIncomeInput('')
    setStep(1)
  }

  const formatIndianNumber = (val) => {
    if (!val) return ''
    const digits = val.replace(/\D/g, '')
    if (!digits) return ''
    const num = Number(digits)
    return num.toLocaleString('en-IN')
  }

  const canProceed = isStepComplete(step, profile)

  return (
    <div className="max-w-3xl mx-auto py-6 px-4 animate-fade-in">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 space-y-8 relative">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 pb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Help us find the best schemes for you</h2>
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
            const isDone = i < step || isStepComplete(i, profile)
            const isCurrent = i === step
            return (
              <div key={i} className="flex items-center flex-1 last:flex-none">
                <button
                  onClick={() => (i < step || isDone || (i > 1 && isStepComplete(i - 1, profile))) && setStep(i)}
                  disabled={i > step && !isDone && !isStepComplete(i - 1, profile)}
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
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">1. Personal Information</h3>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">Gender <span className="text-red-500">*</span></label>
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
                <label className="block text-sm font-bold text-gray-700">Age (5 - 100) <span className="text-red-500">*</span></label>
                <select
                  value={profile.age}
                  onChange={(e) => updateField('age', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="" disabled>Select age...</option>
                  {Array.from({ length: 96 }, (_, i) => i + 5).map(age => (
                    <option key={age} value={age}>{age} years</option>
                  ))}
                </select>
              </div>

              {profile.gender === 'female' && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Marital Status</label>
                  <select
                    value={profile.maritalStatus}
                    onChange={(e) => updateField('maritalStatus', e.target.value)}
                    className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="" disabled>Select marital status...</option>
                    <option value="single">Single / Unmarried</option>
                    <option value="married">Married</option>
                    <option value="widow">Widow</option>
                    <option value="divorced">Divorced / Separated</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">2. Location</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">State / Union Territory <span className="text-red-500">*</span></label>
                <select
                  value={profile.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="" disabled>Select state/UT...</option>
                  {ALL_STATES_AND_UTS.map(st => (
                    <option key={st.code} value={st.code}>{st.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">Area of Residence <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: 'rural', label: 'Rural', icon: '🌾' },
                    { id: 'urban', label: 'Urban', icon: '🏙️' }
                  ].map(a => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => updateField('area', a.id)}
                      className={`p-6 rounded-xl border-2 text-center transition-all flex flex-col items-center gap-2 ${
                        profile.area === a.id
                          ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      <span className="text-3xl">{a.icon}</span>
                      <span className="font-bold text-lg">{a.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">3. Category, Minority & Disability</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Social Category <span className="text-red-500">*</span></label>
                <select
                  value={profile.socialCategory}
                  onChange={(e) => updateField('socialCategory', e.target.value)}
                  className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="" disabled>Select category...</option>
                  <option value="general">General</option>
                  <option value="obc">OBC (Other Backward Classes)</option>
                  <option value="sc">SC (Scheduled Caste)</option>
                  <option value="st">ST (Scheduled Tribe)</option>
                  <option value="ews">EWS (Economically Weaker Section)</option>
                </select>
              </div>

              {profile.socialCategory && (
                <div className="space-y-3 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Are you from a minority community? <span className="text-red-500">*</span></label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { val: true, label: 'Yes' },
                      { val: false, label: 'No' }
                    ].map(opt => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => updateField('minority', opt.val)}
                        className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                          profile.minority === opt.val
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

              {profile.minority !== null && profile.minority !== undefined && profile.minority !== '' && (
                <div className="space-y-3 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Do you have a disability? <span className="text-red-500">*</span></label>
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
              )}

              {profile.disability === true && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Percentage of disability <span className="text-red-500">*</span></label>
                  <select
                    value={profile.disabilityPercent || ''}
                    onChange={(e) => updateField('disabilityPercent', Number(e.target.value))}
                    className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="" disabled>Select percentage (1% - 100%)...</option>
                    {Array.from({ length: 100 }, (_, i) => i + 1).map(p => (
                      <option key={p} value={p}>{p}%</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">4. Student & Occupation</h3>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">Are you a student? <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { val: true, label: 'Yes' },
                    { val: false, label: 'No' }
                  ].map(opt => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => updateField('student', opt.val)}
                      className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                        profile.student === opt.val
                          ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {profile.student === false && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Occupation <span className="text-red-500">*</span></label>
                  <select
                    value={profile.occupation}
                    onChange={(e) => updateField('occupation', e.target.value)}
                    className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="" disabled>Select occupation...</option>
                    <option value="farmer">Farmer</option>
                    <option value="self_employed">Self-Employed / Business</option>
                    <option value="employed">Employed</option>
                    <option value="unemployed">Unemployed</option>
                    <option value="homemaker">Homemaker</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              )}

              {profile.student === true && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Current level (Optional)</label>
                  <select
                    value={profile.educationLevel || ''}
                    onChange={(e) => updateField('educationLevel', e.target.value)}
                    className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Select current level...</option>
                    <option value="school">School</option>
                    <option value="undergraduate">Undergraduate / Diploma</option>
                    <option value="postgraduate">Postgraduate / PhD</option>
                  </select>
                </div>
              )}

              {profile.student === false && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Highest qualification completed (Optional)</label>
                  <select
                    value={profile.educationLevel || ''}
                    onChange={(e) => updateField('educationLevel', e.target.value)}
                    className="w-full p-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Select qualification...</option>
                    <option value="below_10th">Below 10th</option>
                    <option value="10th">10th pass</option>
                    <option value="12th">12th pass</option>
                    <option value="diploma">Diploma</option>
                    <option value="graduate">Graduate</option>
                    <option value="postgraduate">Postgraduate or above</option>
                  </select>
                </div>
              )}

              {profile.occupation === 'farmer' && (
                <div className="space-y-3 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Do you own dairy animals? <span className="text-red-500">*</span></label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { val: true, label: 'Yes' },
                      { val: false, label: 'No' }
                    ].map(opt => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => updateField('dairyOwner', opt.val)}
                        className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                          profile.dairyOwner === opt.val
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

          {/* STEP 5 */}
          {step === 5 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">5. BPL & Income</h3>

              <div className="space-y-3">
                <label className="block text-sm font-bold text-gray-700">Do you belong to the BPL category (BPL ration card)? <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { val: true, label: 'Yes' },
                    { val: false, label: 'No' }
                  ].map(opt => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => updateField('bpl', opt.val)}
                      className={`py-3.5 px-6 rounded-xl border-2 font-bold transition-all ${
                        profile.bpl === opt.val
                          ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white text-gray-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {profile.bpl === false && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Family annual income (₹) <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={incomeInput}
                      placeholder="e.g. 2,50,000"
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '')
                        setIncomeInput(formatIndianNumber(raw))
                        updateField('familyIncome', raw ? Number(raw) : null)
                      }}
                      className="w-full pl-10 pr-4 py-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                  </div>
                  <p className="text-xs text-gray-500">Total yearly income of all family members (0 to 10,00,00,000)</p>
                </div>
              )}


              {profile.bpl === true && profile.student === true && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Parent/guardian annual income (₹) <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={guardianIncomeInput}
                      placeholder="e.g. 1,80,000"
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '')
                        setGuardianIncomeInput(formatIndianNumber(raw))
                        updateField('guardianIncome', raw ? Number(raw) : null)
                      }}
                      className="w-full pl-10 pr-4 py-3.5 border border-gray-300 rounded-xl bg-white text-base focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    />
                  </div>
                  <p className="text-xs text-gray-500">Total yearly income of parent or guardian</p>
                </div>
              )}
            </div>
          )}

          {/* STEP 6 */}
          {step === 6 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">6. Review Your Profile</h3>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200 space-y-4">
                <h4 className="font-bold text-gray-900 border-b border-gray-200 pb-3 flex justify-between items-center">
                  <span>Summary of Answers</span>
                  <span className="text-xs font-normal text-gray-500">Click Edit to modify a section</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Personal Info</span>
                      <strong className="text-gray-800 capitalize">{profile.gender || '-'}, {profile.age || '-'} yrs</strong>
                    </div>
                    <button onClick={() => setStep(1)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Location</span>
                      <strong className="text-gray-800 uppercase">{profile.state || '-'}, {profile.area || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(2)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Category & Disability</span>
                      <strong className="text-gray-800 uppercase">Cat: {profile.socialCategory || '-'}, Minority: {profile.minority ? 'Yes' : 'No'}, Disab: {profile.disability ? `${profile.disabilityPercent}%` : 'No'}</strong>
                    </div>
                    <button onClick={() => setStep(3)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">Education & Occupation</span>
                      <strong className="text-gray-800 capitalize">Student: {profile.student ? 'Yes' : 'No'}, Occ: {profile.occupation || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(4)} className="text-primary-600 font-semibold hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-4 rounded-xl border border-gray-100 md:col-span-2">
                    <div>
                      <span className="text-gray-400 block text-xs uppercase tracking-wider">BPL & Income</span>
                      <strong className="text-gray-800 uppercase">BPL: {profile.bpl ? 'Yes' : 'No'}, Income: {profile.familyIncome ? `₹${profile.familyIncome}` : (profile.guardianIncome ? `₹${profile.guardianIncome} (Guardian)` : 'N/A')}</strong>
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
              disabled={!canProceed}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
                canProceed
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
              onClick={() => navigate('/schemes/results')}
              className="flex items-center gap-2 px-8 py-3 bg-primary-600 text-white rounded-xl font-bold shadow-lg hover:bg-primary-700 transition-all"
            >
              <span>Show my schemes</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
