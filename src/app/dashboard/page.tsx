'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Sparkles, LogOut, Trash2, Eye, DollarSign } from 'lucide-react'
import Timeline, { type IDay } from '@/components/Timeline'

interface Trip {
  id: string
  destination: string
  budget: number
  currency: string
  startDate: string
  endDate: string
  preferences: string
  itinerary: string
  status: string
  totalEstimatedCost: number
  createdAt: string
}

export default function DashboardPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/')
      return
    }

    if (status === 'authenticated') {
      fetchTrips()
    }
  }, [status])

  const fetchTrips = async () => {
    try {
      const res = await fetch('/api/trips')
      if (res.ok) {
        const data = await res.json()
        setTrips(data.trips || [])
      }
    } catch (err) {
      console.error('Fetch trips error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (tripId: string) => {
    setDeleting(tripId)
    try {
      const res = await fetch(`/api/trips?id=${tripId}`, { method: 'DELETE' })
      if (res.ok) {
        setTrips((prev) => prev.filter((t) => t.id !== tripId))
        if (selectedTrip?.id === tripId) setSelectedTrip(null)
      }
    } catch (err) {
      console.error('Delete error:', err)
    } finally {
      setDeleting(null)
    }
  }

  const parseItinerary = (itineraryStr: string): IDay[] | null => {
    try {
      let json = itineraryStr.trim()
      const match = json.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (match) json = match[1].trim()
      const parsed = JSON.parse(json)
      return Array.isArray(parsed) ? (parsed as IDay[]) : null
    } catch {
      return null
    }
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="loading-screen">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity }}>
          <Sparkles size={32} style={{ color: 'var(--primary)' }} />
        </motion.div>
        <p>Loading your trips...</p>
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

  return (
    <div className="dashboard-container">
      <nav className="nav">
        <div className="nav-inner container">
          <div className="logo" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
            <Sparkles size={20} />
            <span>Wanderlust AI</span>
          </div>
          <div className="nav-right">
            <button className="btn btn-primary" onClick={() => router.push('/plan-trip')}>
              + New Trip
            </button>
            <button className="btn btn-ghost" onClick={() => router.push('/api/auth/signout')}>
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main className="main-content container">
        <h1 className="section-title">My Trips</h1>
        <p className="section-subtitle">All your AI-planned adventures</p>

        {trips.length === 0 ? (
          <motion.div
            className="empty-state"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Sparkles size={48} style={{ color: 'var(--text-muted)' }} />
            <h2>No trips yet</h2>
            <p>Plan your first AI-powered adventure!</p>
            <button className="btn btn-primary" onClick={() => router.push('/plan-trip')}>
              Plan a Trip
            </button>
          </motion.div>
        ) : (
          <div className="trips-layout">
            {/* Trip List */}
            <div className="trips-list">
              {trips.map((trip, i) => {
                const itinerary = parseItinerary(trip.itinerary)
                const totalCost = itinerary?.reduce((s, d) => s + d.totalCost, 0) || 0

                return (
                  <motion.div
                    key={trip.id}
                    className={`trip-card card ${selectedTrip?.id === trip.id ? 'selected' : ''}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    onClick={() => setSelectedTrip(trip)}
                  >
                    <div className="trip-card-content">
                      <div className="trip-icon">
                        <MapPin size={20} />
                      </div>
                      <div className="trip-info">
                        <h3 className="trip-destination">{trip.destination}</h3>
                        <div className="trip-meta">
                          <span><Calendar size={14} /> {formatDate(trip.startDate)} — {formatDate(trip.endDate)}</span>
                          <span><DollarSign size={14} /> {trip.currency} {trip.budget}/day</span>
                        </div>
                        {totalCost > 0 && (
                          <div className="trip-total">Total: ${totalCost.toLocaleString()}</div>
                        )}
                      </div>
                      <div className="trip-status">
                        <span className={`status-badge ${trip.status.toLowerCase()}`}>{trip.status}</span>
                      </div>
                    </div>
                    <div className="trip-card-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn btn-ghost"
                        onClick={() => setSelectedTrip(trip)}
                        title="View itinerary"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="btn btn-ghost delete-btn"
                        onClick={() => handleDelete(trip.id)}
                        disabled={deleting === trip.id}
                        title="Delete trip"
                      >
                        {deleting === trip.id ? '...' : <Trash2 size={16} />}
                      </button>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            {/* Trip Detail */}
            <div className="trip-detail">
              {selectedTrip ? (
                <motion.div
                  key={selectedTrip.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="detail-header">
                    <div>
                      <h2 className="detail-destination">{selectedTrip.destination}</h2>
                      <div className="detail-meta">
                        <span>📅 {formatDate(selectedTrip.startDate)} — {formatDate(selectedTrip.endDate)}</span>
                        <span>💰 {selectedTrip.currency} {selectedTrip.budget}/day</span>
                        {selectedTrip.preferences && <span>🏷️ {selectedTrip.preferences}</span>}
                      </div>
                    </div>
                    <span className={`status-badge ${selectedTrip.status.toLowerCase()}`}>{selectedTrip.status}</span>
                  </div>

                  {(() => {
                    const itinerary = parseItinerary(selectedTrip.itinerary)
                    if (itinerary) {
                      return <Timeline itinerary={itinerary} />
                    }
                    return (
                      <div className="itinerary-raw card">
                        <pre>{selectedTrip.itinerary}</pre>
                      </div>
                    )
                  })()}
                </motion.div>
              ) : (
                <div className="no-selection">
                  <Eye size={32} style={{ color: 'var(--text-muted)' }} />
                  <p>Select a trip to view its detailed itinerary</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <style jsx>{`
        .dashboard-container {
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

        .empty-state {
          text-align: center;
          padding: 80px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .empty-state h2 {
          font-size: 1.5rem;
          color: var(--text-primary);
        }

        .empty-state p {
          color: var(--text-muted);
          margin-bottom: 8px;
        }

        .trips-layout {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 32px;
          align-items: start;
        }

        .trips-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .trip-card {
          padding: 20px;
          cursor: pointer;
        }

        .trip-card.selected {
          border-color: var(--primary);
          box-shadow: var(--shadow-glow);
        }

        .trip-card-content {
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }

        .trip-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: rgba(139, 92, 246, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--primary);
          flex-shrink: 0;
        }

        .trip-info {
          flex: 1;
          min-width: 0;
        }

        .trip-destination {
          font-size: 1.05rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .trip-meta {
          display: flex;
          flex-direction: column;
          gap: 2px;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .trip-meta span {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .trip-total {
          margin-top: 6px;
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--secondary);
        }

        .trip-status {
          flex-shrink: 0;
        }

        .status-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
        }

        .status-badge.finalized {
          background: rgba(34, 197, 94, 0.15);
          color: #22c55e;
        }

        .status-badge.draft {
          background: rgba(245, 158, 11, 0.15);
          color: #f59e0b;
        }

        .trip-card-actions {
          display: flex;
          gap: 4px;
          justify-content: flex-end;
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid var(--border-color);
        }

        .delete-btn {
          color: var(--text-muted);
        }

        .delete-btn:hover {
          color: #ef4444;
        }

        .trip-detail {
          min-height: 400px;
        }

        .detail-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 32px;
          gap: 16px;
          flex-wrap: wrap;
        }

        .detail-destination {
          font-size: 1.8rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 8px;
        }

        .detail-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          color: var(--text-secondary);
          font-size: 0.9rem;
        }

        .itinerary-raw {
          padding: 24px;
        }

        .itinerary-raw pre {
          font-family: var(--font-mono, monospace);
          font-size: 0.8rem;
          color: var(--text-secondary);
          white-space: pre-wrap;
          word-break: break-word;
        }

        .no-selection {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 400px;
          gap: 12px;
          color: var(--text-muted);
        }

        @media (max-width: 900px) {
          .trips-layout {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}
