'use client'

import { motion } from 'framer-motion'

export interface IDay {
  day: number
  title: string
  activities: IActivity[]
  dailyBudget: number
  totalCost: number
}

export interface IActivity {
  time: string
  activity: string
  location: string
  cost: number
  category: 'food' | 'attraction' | 'transport' | 'accommodation' | 'other'
  notes?: string
}

interface TimelineProps {
  itinerary: IDay[]
}

export default function Timeline({ itinerary }: TimelineProps) {
  if (!itinerary || itinerary.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
        No itinerary data available.
      </div>
    )
  }

  return (
    <div className="timeline-container">
      <div className="timeline-line" />

      {itinerary.map((day, index) => (
        <motion.div
          key={day.day}
          className="timeline-day"
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: index * 0.15 }}
        >
          <div className="timeline-marker">
            <div className="timeline-dot" />
            <div className="timeline-day-number">Day {day.day}</div>
          </div>

          <div className="timeline-card card">
            <div className="timeline-card-header">
              <h3 className="timeline-title">{day.title}</h3>
              {day.totalCost > 0 && (
                <span className="timeline-cost">${day.totalCost.toLocaleString()}</span>
              )}
            </div>

            <div className="timeline-activities">
              {day.activities?.map((activity, ai) => (
                <motion.div
                  key={ai}
                  className="timeline-activity"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.15 + ai * 0.08 }}
                >
                  <div className="timeline-activity-time">{activity.time}</div>
                  <div className="timeline-activity-content">
                    <div className="timeline-activity-name">{activity.activity}</div>
                    <div className="timeline-activity-meta">
                      {activity.location && <span>📍 {activity.location}</span>}
                      {activity.cost > 0 && <span>💰 ${activity.cost}</span>}
                      <span className={`activity-tag ${activity.category}`}>{activity.category}</span>
                    </div>
                    {activity.notes && (
                      <div className="timeline-activity-notes">{activity.notes}</div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>

            {day.dailyBudget > 0 && (
              <div className="timeline-budget">
                Daily Budget: ${day.dailyBudget.toLocaleString()}
              </div>
            )}
          </div>
        </motion.div>
      ))}

      <style jsx>{`
        .timeline-container {
          position: relative;
          padding-left: 40px;
        }

        .timeline-line {
          position: absolute;
          left: 19px;
          top: 0;
          bottom: 0;
          width: 2px;
          background: linear-gradient(to bottom, var(--primary), var(--secondary), transparent);
        }

        .timeline-day {
          position: relative;
          margin-bottom: 32px;
        }

        .timeline-marker {
          position: absolute;
          left: -33px;
          top: 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .timeline-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--gradient-primary);
          box-shadow: 0 0 12px rgba(139, 92, 246, 0.5);
        }

        .timeline-day-number {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-muted);
          white-space: nowrap;
        }

        .timeline-card {
          padding: 24px;
        }

        .timeline-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          flex-wrap: wrap;
          gap: 8px;
        }

        .timeline-title {
          font-size: 1.2rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .timeline-cost {
          color: var(--secondary);
          font-weight: 700;
          font-size: 1.1rem;
        }

        .timeline-activities {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .timeline-activity {
          display: flex;
          gap: 12px;
          padding: 10px 12px;
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
          border-left: 3px solid var(--border-color);
          transition: var(--transition);
        }

        .timeline-activity:hover {
          background: rgba(255, 255, 255, 0.05);
        }

        .timeline-activity-time {
          color: var(--text-muted);
          font-family: var(--font-mono, monospace);
          font-size: 0.8rem;
          flex-shrink: 0;
          min-width: 44px;
        }

        .timeline-activity-content {
          flex: 1;
        }

        .timeline-activity-name {
          color: var(--text-primary);
          font-weight: 500;
          font-size: 0.95rem;
          margin-bottom: 2px;
        }

        .timeline-activity-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .activity-tag {
          background: var(--bg-tertiary);
          padding: 1px 8px;
          border-radius: 4px;
          font-size: 0.7rem;
          text-transform: capitalize;
        }

        .activity-tag.food { color: #f59e0b; }
        .activity-tag.attraction { color: #ef4444; }
        .activity-tag.transport { color: #3b82f6; }
        .activity-tag.accommodation { color: #8b5cf6; }

        .timeline-activity-notes {
          margin-top: 4px;
          font-size: 0.8rem;
          color: var(--text-muted);
          font-style: italic;
        }

        .timeline-budget {
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid var(--border-color);
          color: var(--text-muted);
          font-size: 0.85rem;
          text-align: right;
        }
      `}</style>
    </div>
  )
}
