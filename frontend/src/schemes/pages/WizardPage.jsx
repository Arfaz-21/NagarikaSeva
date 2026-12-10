import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw, CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react'
import { useT } from '../i18n/useT'
import { getProfile, saveProfile, resetProfile, isStepComplete } from '../services/profileStorage'
import categoriesData from '../data/categories.json'

export default function WizardPage() {
  const { t } = useT()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [profile, setProfile] = useState(getProfile())

  useEffect(() => {
    saveProfile(profile)
  }, [profile])

  const updateField = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  const handleReset = () => {
    resetProfile()
    setProfile(getProfile())
    setStep(1)
  }

  const canProceed = isStepComplete(step, profile)

  return (
    <div className="max-w-3xl mx-auto py-4 px-2 animate-fade-in">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6 relative">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-200 pb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Help us find the best schemes for you</h2>
            <p className="text-gray-500 text-sm mt-1">Step {step} of 6 — Your answers stay on this device.</p>
          </div>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-red-600 transition-colors bg-gray-50 hover:bg-red-50 px-3 py-2 rounded-lg border border-gray-200"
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
                  onClick={() => i < step && setStep(i)}
                  disabled={i > step && !isStepComplete(i - 1, profile)}
                  className={`w-9 h-9 rounded-full font-semibold text-sm flex items-center justify-center transition-colors ${
                    isCurrent
                      ? 'bg-primary-600 text-white ring-4 ring-primary-100'
                      : isDone
                      ? 'bg-primary-100 text-primary-700 border border-primary-300'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {isDone && !isCurrent ? <CheckCircle2 className="w-4 h-4" /> : i}
                </button>
                {i < 6 && (
                  <div className={`flex-1 h-1 mx-2 rounded transition-colors ${i < step ? 'bg-primary-600' : 'bg-gray-200'}`} />
                )}
              </div>
            )
          })}
        </div>

        {/* Step Content */}
        <div className="py-4">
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
                          ? 'border-primary-500 bg-primary-50 text-primary-800'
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
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select your age</option>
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
                    className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Select marital status (optional)</option>
                    <option value="single">Single / Unmarried</option>
                    <option value="married">Married</option>
                    <option value="widow">Widow</option>
                    <option value="divorced">Divorced / Separated</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">2. Location & Residence</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">State / Union Territory <span className="text-red-500">*</span></label>
                <select
                  value={profile.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select State / UT</option>
                  <option value="KA">Karnataka</option>
                  <option value="other">Other State / UT</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Area of Residence <span className="text-red-500">*</span></label>
                <select
                  value={profile.area}
                  onChange={(e) => updateField('area', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select area</option>
                  <option value="rural">Rural</option>
                  <option value="urban">Urban</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">District (Karnataka)</label>
                <select
                  value={profile.district || ''}
                  onChange={(e) => updateField('district', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select district (optional)</option>
                  {['Bagalkot', 'Bangalore Urban', 'Bangalore Rural', 'Belgaum', 'Bellary', 'Bidar', 'Chamarajanagar', 'Chikkaballapur', 'Chikkamagaluru', 'Chitradurga', 'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Gulbarga', 'Hassan', 'Haveri', 'Kodagu', 'Kolar', 'Koppal', 'Mandya', 'Mysore', 'Raichur', 'Ramanagara', 'Shimoga', 'Tumkur', 'Udupi', 'Uttara Kannada', 'Vijayapura', 'Yadgir'].map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">3. Social Category & Disability</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Social Category <span className="text-red-500">*</span></label>
                <select
                  value={profile.socialCategory}
                  onChange={(e) => updateField('socialCategory', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select social category</option>
                  <option value="general">General</option>
                  <option value="obc">OBC (Other Backward Classes)</option>
                  <option value="sc">SC (Scheduled Caste)</option>
                  <option value="st">ST (Scheduled Tribe)</option>
                  <option value="ews">EWS (Economically Weaker Section)</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Minority Community <span className="text-red-500">*</span></label>
                <select
                  value={profile.minority}
                  onChange={(e) => updateField('minority', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select minority community</option>
                  <option value="none">None</option>
                  <option value="muslim">Muslim</option>
                  <option value="christian">Christian</option>
                  <option value="sikh">Sikh</option>
                  <option value="buddhist">Buddhist</option>
                  <option value="jain">Jain</option>
                  <option value="parsi">Parsi</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Disability Status <span className="text-red-500">*</span></label>
                <select
                  value={profile.disability}
                  onChange={(e) => updateField('disability', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select disability status</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              {profile.disability === 'yes' && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Disability Percentage</label>
                  <select
                    value={profile.disabilityPercentage}
                    onChange={(e) => updateField('disabilityPercentage', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Select disability percentage</option>
                    <option value="40-59%">40% - 59%</option>
                    <option value="60-79%">60% - 79%</option>
                    <option value="80% and above">80% and above</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">4. Education & Occupation</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Student Status <span className="text-red-500">*</span></label>
                <select
                  value={profile.studentStatus}
                  onChange={(e) => updateField('studentStatus', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select student status</option>
                  <option value="no">No</option>
                  <option value="school">School</option>
                  <option value="undergraduate">Undergraduate / Diploma</option>
                  <option value="postgraduate">Postgraduate / PhD</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Occupation <span className="text-red-500">*</span></label>
                <select
                  value={profile.occupation}
                  onChange={(e) => updateField('occupation', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select occupation</option>
                  <option value="farmer">Farmer</option>
                  <option value="student">Student</option>
                  <option value="self_employed">Self-Employed / Business</option>
                  <option value="employed">Employed</option>
                  <option value="unemployed">Unemployed</option>
                  <option value="homemaker">Homemaker</option>
                  <option value="retired">Retired</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              {profile.occupation === 'farmer' && (
                <div className="space-y-2 animate-fade-in">
                  <label className="block text-sm font-bold text-gray-700">Do you own dairy animals?</label>
                  <select
                    value={profile.dairyOwner}
                    onChange={(e) => updateField('dairyOwner', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  >
                    <option value="">Select option</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">5. Ration Card & Income</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Ration Card Type <span className="text-red-500">*</span></label>
                <select
                  value={profile.bpl}
                  onChange={(e) => updateField('bpl', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select ration card type</option>
                  <option value="no">No Ration Card</option>
                  <option value="apl">APL (Above Poverty Line)</option>
                  <option value="bpl">BPL (Below Poverty Line)</option>
                  <option value="antyodaya">Antyodaya / AAY</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Annual Family Income <span className="text-red-500">*</span></label>
                <select
                  value={profile.incomeBand}
                  onChange={(e) => updateField('incomeBand', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="">Select annual income band</option>
                  <option value="below 1 lakh">Below 1 lakh</option>
                  <option value="1-2.5 lakh">1 - 2.5 lakh</option>
                  <option value="2.5-5 lakh">2.5 - 5 lakh</option>
                  <option value="5-8 lakh">5 - 8 lakh</option>
                  <option value="above 8 lakh">Above 8 lakh</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800">6. Preferred Category & Review</h3>

              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Preferred Category (Optional - boosts ranking)</label>
                <select
                  value={profile.preferredCategory}
                  onChange={(e) => updateField('preferredCategory', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="no_preference">No Preference</option>
                  {categoriesData.categories.map(cat => (
                    <option key={cat} value={cat}>{cat.replace('-', ' ').toUpperCase()}</option>
                  ))}
                </select>
              </div>

              {/* Read-only Review Summary */}
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200 space-y-4 mt-6">
                <h4 className="font-bold text-gray-900 border-b border-gray-200 pb-3 flex justify-between items-center">
                  <span>Review Your Profile</span>
                  <span className="text-xs font-normal text-gray-500">Click Edit to modify a section</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="flex justify-between bg-white p-3 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs">Gender & Age</span>
                      <strong className="text-gray-800 capitalize">{profile.gender || 'Not specified'}, {profile.age || '-'} years</strong>
                    </div>
                    <button onClick={() => setStep(1)} className="text-primary-600 font-medium hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-3 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs">Residence</span>
                      <strong className="text-gray-800 uppercase">{profile.state || '-'}, {profile.area || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(2)} className="text-primary-600 font-medium hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-3 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs">Social Category & Disability</span>
                      <strong className="text-gray-800 uppercase">{profile.socialCategory || '-'}, Disability: {profile.disability || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(3)} className="text-primary-600 font-medium hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-3 rounded-xl border border-gray-100">
                    <div>
                      <span className="text-gray-400 block text-xs">Education & Occupation</span>
                      <strong className="text-gray-800 capitalize">{profile.occupation || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(4)} className="text-primary-600 font-medium hover:underline">Edit</button>
                  </div>

                  <div className="flex justify-between bg-white p-3 rounded-xl border border-gray-100 md:col-span-2">
                    <div>
                      <span className="text-gray-400 block text-xs">Ration Card & Income</span>
                      <strong className="text-gray-800 uppercase">Card: {profile.bpl || '-'}, Income: {profile.incomeBand || '-'}</strong>
                    </div>
                    <button onClick={() => setStep(5)} className="text-primary-600 font-medium hover:underline">Edit</button>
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
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-colors ${
                canProceed
                  ? 'bg-primary-600 text-white hover:bg-primary-700'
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
              className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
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
