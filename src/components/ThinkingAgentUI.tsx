'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface AgentLog {
  agent: string
  message: string
  timestamp: Date
}

interface ThinkingAgentUIProps {
  threadId: string | null
  draft: string | null
  isPlanning: boolean
  onFeedback: (feedback: string, action: 'approve' | 'revise') => void
}

interface IActivity {
  time: string
  activity: string
  location: string
  cost: number
  category: 'food' | 'attraction' | 'transport' | 'accommodation' | 'other'
  notes?: string
}

interface IDay {
  day: number
  title: string
  activities: IActivity[]
  dailyBudget: number
  totalCost: number
}

export default function ThinkingAgentUI({ threadId, draft, isPlanning, onFeedback }: ThinkingAgentUIProps) {
  const [logs, setLogs] = useState<AgentLog[]>([
    { agent: 'system', message: 'Ready to plan your trip...', timestamp: new Date() },
  ])
  const [feedback, setFeedback] = useState('')
  const [viewDraft, setViewDraft] = useState(false)
  const logEndRef = useRef<HTMLDivElement>(null)
  const draftEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isPlanning) {
      const statuses = [
        { agent: 'hotelAgent', message: '🔍 Scanning for best hotel deals...' },
        { agent: 'flightAgent', message: '✈️ Comparing flight options...' },
        { agent: 'restaurantAgent', message: '🍽️ Curating dining experiences...' },
        { agent: 'attractionAgent', message: '🎯 Finding hidden gems and attractions...' },
        { agent: 'draftAgent', message: '📝 Compiling your personalized itinerary...' },
      ]

      let i = 0
      const interval = setInterval(() => {
        if (i < statuses.length) {
          addLog(statuses[i].agent, statuses[i].message)
          i++
        } else {
          clearInterval(interval)
        }
      }, 1500)

      return () => clearInterval(interval)
    }
  }, [isPlanning])

  useEffect(() => {
    if (draft) {
      addLog('system', '✅ Itinerary draft generated! Review it below.')
    }
  }, [draft])

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    draftEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs, draft])

  const addLog = (agent: string, message: string) => {
    setLogs((prev) => [...prev, { agent, message, timestamp: new Date() }])
  }

  const parseItinerary = (draftStr: string): IDay[] | null => {
    try {
      // Try to extract JSON from the string (it might have markdown fences)
      let json = draftStr.trim()
      const jsonMatch = json.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (jsonMatch) json = jsonMatch[1].trim()

      const parsed = JSON.parse(json)
      if (Array.isArray(parsed)) return parsed as IDay[]
      return null
    } catch {
      return null
    }
  }

  const itinerary = draft ? parseItinerary(draft) : null

  const getAgentColor = (agent: string) => {
    const colors: Record<string, string> = {
      system: '#8b5cf6',
      hotelAgent: '#f59e0b',
      flightAgent: '#3b82f6',
      restaurantAgent: '#14b8a6',
      attractionAgent: '#ef4444',
      draftAgent: '#ec4899',
    }
    return colors[agent] || '#8b5cf6'
  }

  const totalCost = itinerary?.reduce((sum, day) => sum + day.totalCost, 0) || 0

  return (
    <div className="thinking-ui">
      {/* Agent Terminal */}
      <motion.div
        className="terminal-window"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="terminal-header">
          <div className="terminal-dots">
            <span className="dot red" />
            <span className="dot yellow" />
            <span className="dot green" />
          </div>
          <span className="terminal-title">AI Trip Planner — Agent Terminal</span>
        </div>
        <div className="terminal-body">
          <AnimatePresence>
            {logs.map((log, i) => (
              <motion.div
                key={i}
                className="log-line"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
              >
                <span className="log-timestamp">
                  {log.timestamp.toLocaleTimeString()}
                </span>
                <span className="log-agent" style={{ color: getAgentColor(log.agent) }}>
                  [{log.agent}]
                </span>
                <span className="log-message">{log.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
          {isPlanning && (
            <motion.div className="log-line thinking-indicator" animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
              <span className="log-message">⏳ AI agents are working...</span>
            </motion.div>
          )}
          <div ref={logEndRef} />
        </div>
      </motion.div>

      {/* Draft Display */}
      <AnimatePresence>
        {draft && !isPlanning && (
          <motion.div
            className="draft-section"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="draft-header">
              <h2 className="section-title" style={{ fontSize: '1.5rem' }}>Your Trip Itinerary</h2>
              {totalCost > 0 && (
                <div className="total-cost-badge">
                  💰 Estimated Total: ${totalCost.toLocaleString()}
                </div>
              )}
            </div>

            {itinerary ? (
              <div className="itinerary-days">
                {itinerary.map((day) => (
                  <motion.div
                    key={day.day}
                    className="itinerary-day card"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: day.day * 0.1 }}
                  >
                    <div className="day-header">
                      <div className="day-badge">Day {day.day}</div>
                      <h3 className="day-title">{day.title}</h3>
                      {day.totalCost > 0 && <span className="day-cost">${day.totalCost.toLocaleString()}</span>}
                    </div>
                    <div className="day-activities">
                      {day.activities?.map((activity, ai) => (
                        <div key={ai} className={`activity ${activity.category}`}>
                          <div className="activity-time">{activity.time}</div>
                          <div className="activity-content">
                            <div className="activity-name">{activity.activity}</div>
                            <div className="activity-meta">
                              {activity.location && <span className="activity-location">📍 {activity.location}</span>}
                              {activity.cost > 0 && <span className="activity-cost">${activity.cost}</span>}
                              <span className={`activity-category ${activity.category}`}>{activity.category}</span>
                            </div>
                            {activity.notes && <div className="activity-notes">{activity.notes}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                    {day.dailyBudget > 0 && (
                      <div className="day-budget">Daily Budget: ${day.dailyBudget.toLocaleString()}</div>
                    )}
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="draft-raw">
                <pre>{draft}</pre>
              </div>
            )}

            {/* Feedback Section */}
            <motion.div
              className="feedback-section"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.6 }}
            >
              <h3 style={{ marginBottom: 16, color: 'var(--text-primary)' }}>
                How does this look?
              </h3>
              <div className="feedback-buttons">
                <motion.button
                  className="btn btn-primary"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onFeedback('', 'approve')}
                >
                  ✅ Looks Great — Save It!
                </motion.button>
                <motion.button
                  className="btn btn-secondary"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setViewDraft(!viewDraft)}
                >
                  📝 Request Changes
                </motion.button>
              </div>

              <AnimatePresence>
                {viewDraft && (
                  <motion.div
                    className="feedback-input-container"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <textarea
                      className="feedback-input"
                      placeholder="What would you like to change? (e.g., 'Make it cheaper', 'Add more outdoor activities', 'Swap restaurants')"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      rows={3}
                    />
                    <motion.button
                      className="btn btn-primary"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={!feedback.trim()}
                      onClick={() => onFeedback(feedback, 'revise')}
                    >
                      🔄 Revise Itinerary
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .thinking-ui {
          width: 100%;
          max-width: 900px;
          margin: 0 auto;
        }

        .terminal-window {
          background: #0d0d1a;
          border: 1px solid #2e2e4a;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
          margin-bottom: 32px;
        }

        .terminal-header {
          background: #1a1a2e;
          padding: 12px 20px;
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #2e2e4a;
        }

        .terminal-dots {
          display: flex;
          gap: 6px;
        }

        .dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }

        .dot.red { background: #ef4444; }
        .dot.yellow { background: #f59e0b; }
        .dot.green { background: #22c55e; }

        .terminal-title {
          color: #94a3b8;
          font-size: 0.85rem;
          font-family: var(--font-mono, monospace);
        }

        .terminal-body {
          padding: 16px 20px;
          max-height: 300px;
          overflow-y: auto;
          font-family: var(--font-mono, monospace);
          font-size: 0.8rem;
          line-height: 1.7;
        }

        .log-line {
          display: flex;
          gap: 8px;
          margin-bottom: 4px;
        }

        .log-timestamp {
          color: #64748b;
          flex-shrink: 0;
        }

        .log-agent {
          flex-shrink: 0;
          font-weight: 600;
        }

        .log-message {
          color: #e2e8f0;
        }

        .thinking-indicator {
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid #2e2e4a;
        }

        .draft-section {
          margin-top: 16px;
        }

        .draft-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 24px;
        }

        .total-cost-badge {
          background: var(--gradient-primary);
          padding: 10px 20px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 1.1rem;
          color: white;
        }

        .itinerary-days {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .itinerary-day {
          padding: 24px;
        }

        .day-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }

        .day-badge {
          background: var(--gradient-primary);
          color: white;
          padding: 6px 16px;
          border-radius: 20px;
          font-weight: 700;
          font-size: 0.85rem;
        }

        .day-title {
          flex: 1;
          color: var(--text-primary);
          font-size: 1.15rem;
        }

        .day-cost {
          color: var(--secondary);
          font-weight: 600;
        }

        .day-activities {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .activity {
          display: flex;
          gap: 16px;
          padding: 12px 16px;
          background: rgba(255, 255, 255, 0.03);
          border-radius: 12px;
          border-left: 3px solid var(--border-color);
          transition: var(--transition);
        }

        .activity:hover {
          background: rgba(255, 255, 255, 0.06);
        }

        .activity.food { border-left-color: #f59e0b; }
        .activity.attraction { border-left-color: #ef4444; }
        .activity.transport { border-left-color: #3b82f6; }
        .activity.accommodation { border-left-color: #8b5cf6; }

        .activity-time {
          color: var(--text-muted);
          font-family: var(--font-mono, monospace);
          font-size: 0.85rem;
          flex-shrink: 0;
          min-width: 50px;
          padding-top: 2px;
        }

        .activity-content {
          flex: 1;
        }

        .activity-name {
          color: var(--text-primary);
          font-weight: 500;
          margin-bottom: 4px;
        }

        .activity-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .activity-category {
          background: var(--bg-tertiary);
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          text-transform: capitalize;
        }

        .activity-notes {
          margin-top: 6px;
          font-size: 0.85rem;
          color: var(--text-muted);
          font-style: italic;
        }

        .day-budget {
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid var(--border-color);
          color: var(--text-muted);
          font-size: 0.85rem;
          text-align: right;
        }

        .draft-raw {
          background: #0d0d1a;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 20px;
          overflow-x: auto;
          margin-bottom: 24px;
        }

        .draft-raw pre {
          font-family: var(--font-mono, monospace);
          font-size: 0.8rem;
          color: var(--text-secondary);
          white-space: pre-wrap;
          word-break: break-word;
        }

        .feedback-section {
          margin-top: 32px;
          padding: 24px;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
        }

        .feedback-buttons {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .feedback-input-container {
          margin-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .feedback-input {
          width: 100%;
          resize: vertical;
          min-height: 80px;
        }
      `}</style>
    </div>
  )
}
