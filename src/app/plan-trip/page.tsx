'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Calendar, DollarSign, Heart, ArrowRight, ArrowLeft, Sparkles, LogOut, Globe } from 'lucide-react'
import ThinkingAgentUI from '@/components/ThinkingAgentUI'

type Step = 'location' | 'budget' | 'preferences'

interface TripFormData {
  origin: string
  destination: string
  budget: string
  currency: string
  startDate: string
  endDate: string
  preferences: string
}

export default function PlanTripPage() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const [currentStep, setCurrentStep] = useState<Step>('location')
  const [formData, setFormData] = useState<TripFormData>({
    origin: '',
    destination: '',
    budget: '',
    currency: 'USD',
    startDate: '',
    endDate: '',
    preferences: '',
  })
  const [isPlanning, setIsPlanning] = useState(false)
  const [threadId, setThreadId] = useState<string | null>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (status === 'loading') {
    return (
      <div className="loading-screen">
        <Sparkles size={32} style={{ color: 'var(--primary)' }} />
        <p>Loading...</p>
        <style jsx>{`
          .loading-screen {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 16px;
            background: var(--bg-primary);
            color: var(--text-secondary);
          }
        `}</style>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    router.push('/')
    return null
  }

  const updateField = (field: keyof TripFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleStartPlanning = async () => {
    setIsPlanning(true)
    setDraft(null)
    setErrorMessage(null)

    try {
      const res = await fetch('/api/plan-trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!res.ok) {
        throw new Error('Failed to start planning')
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response stream')

      // Read SSE stream
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('event: draft_ready')) {
            // Read the data line
            const dataLine = lines[lines.indexOf(line) + 1]
            if (dataLine?.startsWith('data: ')) {
              try {
                const data = JSON.parse(dataLine.slice(6))
                if (data.draft) setDraft(data.draft)
                if (data.threadId) setThreadId(data.threadId)
              } catch { /* ignore parse errors */ }
            }
          } else if (line.startsWith('event: complete')) {
            setIsPlanning(false)
          } else if (line.startsWith('event: error')) {
            const dataLine = lines[lines.indexOf(line) + 1]
            if (dataLine?.startsWith('data: ')) {
              try {
                const data = JSON.parse(dataLine.slice(6))
                console.error('Planning error:', data.error)
                setErrorMessage(data.error || 'Planning failed. Please try again or check your API keys.')
              } catch { /* ignore */ }
            }
            setIsPlanning(false)
          }
        }
      }
    } catch (err) {
      console.error('Planning error:', err)
      setIsPlanning(false)
    }
  }

  const handleFeedback = async (feedback: string, action: 'approve' | 'revise') => {
    if (action === 'approve') {
      try {
        const res = await fetch('/api/plan-trip/resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            threadId,
            draft,
            action: 'approve',
            destination: formData.destination,
            budget: formData.budget,
            currency: formData.currency,
            startDate: formData.startDate,
            endDate: formData.endDate,
            preferences: formData.preferences,
          }),
        })

        if (res.ok) {
          router.push('/dashboard')
        }
      } catch (err) {
        console.error('Save error:', err)
      }
    } else if (action === 'revise' && feedback.trim()) {
      setDraft(null)
      setIsPlanning(true)

      try {
        const res = await fetch('/api/plan-trip/resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            threadId,
            draft,
            action: 'revise',
            feedback,
          }),
        })

        const reader = res.body?.getReader()
        if (!reader) throw new Error('No response stream')

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''

          for (const line of lines) {
            if (line.startsWith('event: draft_ready')) {
              const dataLine = lines[lines.indexOf(line) + 1]
              if (dataLine?.startsWith('data: ')) {
                try {
                  const data = JSON.parse(dataLine.slice(6))
                  if (data.draft) setDraft(data.draft)
                } catch { /* ignore */ }
              }
            } else if (line.startsWith('event: complete')) {
              setIsPlanning(false)
            }
          }
        }
      } catch (err) {
        console.error('Revision error:', err)
        setIsPlanning(false)
      }
    }
  }

  const canProceed = () => {
    switch (currentStep) {
      case 'location':
        return formData.destination && formData.startDate && formData.endDate
      case 'budget':
        return formData.budget && Number(formData.budget) > 0
      case 'preferences':
        return true
    }
  }

  const stepIndicator = (step: Step, label: string, icon: React.ReactNode) => {
    const steps: Step[] = ['location', 'budget', 'preferences']
    const idx = steps.indexOf(step)
    const curIdx = steps.indexOf(currentStep)
    const completed = curIdx > idx

    return (
      <div className={`step-indicator ${completed ? 'completed' : currentStep === step ? 'active' : ''}`}>
        <div className="step-circle">
          {completed ? '✓' : icon}
        </div>
        <span className="step-label">{label}</span>
        <style jsx>{`
          .step-indicator {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            flex: 1;
            opacity: ${currentStep === step || completed ? 1 : 0.4};
          }

          .step-circle {
            width: 44px;
            height: 44px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1rem;
            font-weight: 600;
            background: ${completed ? 'var(--gradient-primary)' : currentStep === step ? 'var(--bg-card)' : 'var(--bg-tertiary)'};
            border: 2px solid ${currentStep === step ? 'var(--primary)' : completed ? 'transparent' : 'var(--border-color)'};
            color: ${completed || currentStep === step ? 'var(--text-primary)' : 'var(--text-muted)'};
            transition: var(--transition);
          }

          .step-label {
            font-size: 0.8rem;
            color: var(--text-secondary);
            font-weight: 500;
          }
        `}</style>
      </div>
    )
  }

  // Logout handler
  const handleLogout = () => {
    router.push('/api/auth/signout')
  }

  return (
    <div className="plan-trip-container">
      {/* Header */}
      <nav className="nav">
        <div className="nav-inner container">
          <div className="logo" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
            <Sparkles size={20} />
            <span>Wanderlust AI</span>
          </div>
          <div className="nav-right">
            <button className="btn btn-ghost" onClick={() => router.push('/dashboard')}>
              My Trips
            </button>
            <button className="btn btn-ghost" onClick={handleLogout}>
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content container">
        {/* Error Banner */}
        {errorMessage && (
          <div className="error-banner">
            <Sparkles size={18} />
            <div>
              <strong>Planning failed</strong>
              <p>{errorMessage}</p>
            </div>
            <button className="btn btn-ghost" onClick={() => setErrorMessage(null)} style={{ marginLeft: 'auto', flexShrink: 0 }}>
              Dismiss
            </button>
          </div>
        )}

        {/* Planning UI */}
        <AnimatePresence mode="wait">
          {!draft && !isPlanning ? (
            <motion.div
              key="wizard"
              className="wizard-container"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <h1 className="section-title" style={{ textAlign: 'center' }}>Plan Your Dream Trip</h1>
              <p className="section-subtitle" style={{ textAlign: 'center' }}>
                Let our AI agents research and build the perfect itinerary for you
              </p>

              {/* Steps Indicator */}
              <div className="steps-row">
                {stepIndicator('location', 'Destination', <MapPin size={18} />)}
                <div className="step-connector" />
                {stepIndicator('budget', 'Budget', <DollarSign size={18} />)}
                <div className="step-connector" />
                {stepIndicator('preferences', 'Interests', <Heart size={18} />)}
              </div>

              {/* Step Content */}
              <motion.div
                key={currentStep}
                className="step-content card"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
              >
                {currentStep === 'location' && (
                  <div className="step-form">
                    <h2 className="step-title">Where to?</h2>

                    <div className="form-row">
                      <div className="form-group">
                        <label>From (Origin)</label>
                        <div className="input-wrapper">
                          <MapPin size={16} className="input-icon" />
                          <input
                            type="text"
                            placeholder="e.g., New York"
                            value={formData.origin}
                            onChange={(e) => updateField('origin', e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Destination</label>
                        <div className="input-wrapper">
                          <Globe size={16} className="input-icon" />
                          <input
                            type="text"
                            placeholder="e.g., Tokyo, Japan"
                            value={formData.destination}
                            onChange={(e) => updateField('destination', e.target.value)}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Start Date</label>
                        <input
                          type="date"
                          value={formData.startDate}
                          onChange={(e) => updateField('startDate', e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>End Date</label>
                        <input
                          type="date"
                          value={formData.endDate}
                          onChange={(e) => updateField('endDate', e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 'budget' && (
                  <div className="step-form">
                    <h2 className="step-title">What's your budget?</h2>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Currency</label>
                        <select
                          value={formData.currency}
                          onChange={(e) => updateField('currency', e.target.value)}
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="JPY">JPY (¥)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="CAD">CAD (C$)</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Daily Budget</label>
                        <div className="input-wrapper">
                          <DollarSign size={16} className="input-icon" />
                          <input
                            type="number"
                            placeholder="e.g., 200"
                            value={formData.budget}
                            onChange={(e) => updateField('budget', e.target.value)}
                            min={1}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="budget-tips">
                      <p>💡 Suggested budgets:</p>
                      <div className="budget-chips">
                        {['100', '200', '350', '500', '1000'].map((b) => (
                          <button
                            key={b}
                            className={`budget-chip ${formData.budget === b ? 'active' : ''}`}
                            onClick={() => updateField('budget', b)}
                          >
                            ${b}/day
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 'preferences' && (
                  <div className="step-form">
                    <h2 className="step-title">What do you love?</h2>
                    <div className="form-group">
                      <label>Interests & Preferences</label>
                      <textarea
                        placeholder="Tell us about your travel style! e.g., 'I love street food, outdoor adventures, historical sites, and relaxing on beaches. I prefer walking over taxis and want to avoid tourist traps.'"
                        value={formData.preferences}
                        onChange={(e) => updateField('preferences', e.target.value)}
                        rows={4}
                      />
                    </div>

                    <div className="preference-chips">
                      {['Adventure', 'Food & Dining', 'Culture & History', 'Relaxation', 'Shopping', 'Nature', 'Nightlife', 'Family-friendly'].map((p) => (
                        <button
                          key={p}
                          className={`pref-chip ${formData.preferences.includes(p) ? 'active' : ''}`}
                          onClick={() => {
                            const current = formData.preferences
                            const updated = current.includes(p)
                              ? current.replace(p, '').replace(/, ,/g, ',').replace(/^,|,$/g, '').trim()
                              : current ? `${current}, ${p}` : p
                            updateField('preferences', updated)
                          }}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Navigation */}
                <div className="step-nav">
                  {currentStep !== 'location' && (
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        if (currentStep === 'budget') setCurrentStep('location')
                        if (currentStep === 'preferences') setCurrentStep('budget')
                      }}
                    >
                      <ArrowLeft size={16} />
                      Back
                    </button>
                  )}
                  <div style={{ flex: 1 }} />
                  {currentStep !== 'preferences' ? (
                    <button
                      className="btn btn-primary"
                      disabled={!canProceed()}
                      onClick={() => {
                        if (currentStep === 'location') setCurrentStep('budget')
                        if (currentStep === 'budget') setCurrentStep('preferences')
                      }}
                    >
                      Next
                      <ArrowRight size={16} />
                    </button>
                  ) : (
                    <motion.button
                      className="btn btn-primary start-btn"
                      disabled={!canProceed()}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleStartPlanning}
                    >
                      <Sparkles size={18} />
                      Start AI Planning
                    </motion.button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              className="results-container"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <ThinkingAgentUI
                threadId={threadId}
                draft={draft}
                isPlanning={isPlanning}
                onFeedback={handleFeedback}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <style jsx>{`
        .plan-trip-container {
          min-height: 100vh;
          background: var(--bg-primary);
        }

        .nav {
          padding: 16px 0;
          border-bottom: 1px solid var(--border-color);
          background: var(--bg-secondary);
        }

        .nav-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 1.1rem;
          font-weight: 700;
          background: var(--gradient-primary);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .nav-right {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .main-content {
          padding-top: 40px;
          padding-bottom: 60px;
        }

        .wizard-container {
          max-width: 700px;
          margin: 0 auto;
        }

        .steps-row {
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 32px 0;
          max-width: 500px;
          margin-left: auto;
          margin-right: auto;
        }

        .step-connector {
          flex: 1;
          height: 2px;
          background: var(--border-color);
          margin: 0 8px;
        }

        .step-content {
          padding: 40px;
        }

        .step-title {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 24px;
        }

        .step-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .form-group label {
          color: var(--text-secondary);
          font-size: 0.85rem;
          font-weight: 500;
        }

        .input-wrapper {
          position: relative;
        }

        .input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
          pointer-events: none;
        }

        .input-wrapper input {
          padding-left: 38px;
        }

        .budget-tips {
          margin-top: 8px;
        }

        .budget-tips p {
          color: var(--text-muted);
          font-size: 0.85rem;
          margin-bottom: 8px;
        }

        .budget-chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .budget-chip {
          padding: 8px 16px;
          border-radius: 20px;
          border: 1px solid var(--border-color);
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          font-size: 0.85rem;
          cursor: pointer;
          transition: var(--transition);
        }

        .budget-chip:hover {
          border-color: var(--primary);
        }

        .budget-chip.active {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }

        .preference-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .pref-chip {
          padding: 8px 18px;
          border-radius: 20px;
          border: 1px solid var(--border-color);
          background: var(--bg-tertiary);
          color: var(--text-secondary);
          font-size: 0.85rem;
          cursor: pointer;
          transition: var(--transition);
        }

        .pref-chip:hover {
          border-color: var(--primary);
        }

        .pref-chip.active {
          background: var(--gradient-primary);
          color: white;
          border-color: transparent;
        }

        .step-nav {
          display: flex;
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid var(--border-color);
        }

        .start-btn {
          background: var(--gradient-primary);
          font-size: 1.05rem;
          padding: 14px 36px;
        }

        .results-container {
          max-width: 900px;
          margin: 0 auto;
        }

        .error-banner {
          max-width: 700px;
          margin: 0 auto 24px;
          padding: 16px 20px;
          background: rgba(239, 68, 68, 0.15);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 12px;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          color: #fca5a5;
          font-size: 0.9rem;
        }
        .error-banner strong {
          display: block;
          margin-bottom: 4px;
          color: #fca5a5;
        }
        .error-banner p {
          margin: 0;
          color: rgba(252, 165, 165, 0.8);
          line-height: 1.4;
        }

        @media (max-width: 640px) {
          .form-row {
            grid-template-columns: 1fr;
          }

          .step-content {
            padding: 24px;
          }
        }
      `}</style>
    </div>
  )
}
