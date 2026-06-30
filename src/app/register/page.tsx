'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { motion } from 'framer-motion'
import { ArrowLeft, UserPlus, Mail, Lock, User } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Registration failed')
      }

      // Auto-login after registration
      await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      router.push('/plan-trip')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
      setLoading(false)
    }
  }

  return (
    <div className="register-container">
      <div className="bg-glow" />

      <div className="register-card-wrapper">
        <motion.div
          className="register-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <button className="back-btn btn btn-ghost" onClick={() => router.push('/')}>
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="register-header">
            <UserPlus size={32} style={{ color: 'var(--primary)' }} />
            <h1 className="register-title">Create Account</h1>
            <p className="register-subtitle">Start planning AI-powered trips</p>
          </div>

          <form onSubmit={handleRegister} className="register-form">
            {error && (
              <motion.div className="form-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {error}
              </motion.div>
            )}

            <div className="input-group">
              <label htmlFor="name">Name</label>
              <div className="input-wrapper">
                <User size={16} className="input-icon" />
                <input
                  id="name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="email">Email</label>
              <div className="input-wrapper">
                <Mail size={16} className="input-icon" />
                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <Lock size={16} className="input-icon" />
                <input
                  id="password"
                  type="password"
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
            </div>

            <motion.button
              type="submit"
              className="btn btn-primary register-btn"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </motion.button>
          </form>

          <p className="register-footer">
            Already have an account?{' '}
            <a href="/" className="register-link">Sign in</a>
          </p>
        </motion.div>
      </div>

      <style jsx>{`
        .register-container {
          min-height: 100vh;
          background: var(--gradient-hero);
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .bg-glow {
          position: fixed;
          inset: 0;
          background: radial-gradient(circle at 50% 40%, rgba(139, 92, 246, 0.08) 0%, transparent 60%);
          pointer-events: none;
        }

        .register-card-wrapper {
          width: 100%;
          max-width: 440px;
          padding: 20px;
          position: relative;
          z-index: 10;
        }

        .register-card {
          background: var(--gradient-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          padding: 40px;
          box-shadow: var(--shadow-lg);
        }

        .back-btn {
          margin-bottom: 16px;
        }

        .register-header {
          text-align: center;
          margin-bottom: 32px;
        }

        .register-title {
          font-size: 1.6rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-top: 12px;
        }

        .register-subtitle {
          color: var(--text-secondary);
          margin-top: 4px;
        }

        .register-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-error {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.3);
          color: #ef4444;
          padding: 10px 16px;
          border-radius: 8px;
          font-size: 0.9rem;
        }

        .input-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .input-group label {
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
          padding-left: 42px;
        }

        .register-btn {
          width: 100%;
          margin-top: 8px;
        }

        .register-footer {
          margin-top: 24px;
          text-align: center;
          color: var(--text-muted);
          font-size: 0.9rem;
        }

        .register-link {
          color: var(--primary-light);
          font-weight: 500;
        }

        .register-link:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  )
}
