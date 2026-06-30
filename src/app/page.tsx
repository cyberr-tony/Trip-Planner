'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Plane, MapPin, Sparkles, ArrowRight, Mail, Lock, UserPlus } from 'lucide-react'

export default function Home() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError('Invalid email or password')
      setLoading(false)
    } else {
      router.push('/plan-trip')
    }
  }

  return (
    <div className="landing-container">
      {/* Background Effects */}
      <div className="bg-glow" />
      <div className="bg-grid" />

      {/* Nav */}
      <nav className="nav">
        <div className="nav-inner container">
          <div className="logo">
            <Sparkles size={24} />
            <span>Wanderlust AI</span>
          </div>
          <a href="/register" className="btn btn-ghost">
            <UserPlus size={16} />
            Sign Up
          </a>
        </div>
      </nav>

      <main className="main-content container">
        <div className="hero-grid">
          {/* Hero Text */}
          <motion.div
            className="hero-left"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="hero-badge">
              <Sparkles size={14} />
              Powered by Multi-Agent AI
            </div>
            <h1 className="hero-title">
              Your AI Travel
              <br />
              <span className="hero-gradient">Wizard</span>
            </h1>
            <p className="hero-subtitle">
              Four specialized AI agents research hotels, flights, restaurants, and attractions in parallel — then craft a personalized itinerary just for you.
            </p>
            <div className="hero-features">
              <div className="hero-feature">
                <div className="feature-icon" style={{ background: 'rgba(139, 92, 246, 0.2)' }}>
                  <MapPin size={18} color="#8b5cf6" />
                </div>
                <div>
                  <strong>Parallel Research</strong>
                  <span>AI agents work simultaneously for speed</span>
                </div>
              </div>
              <div className="hero-feature">
                <div className="feature-icon" style={{ background: 'rgba(20, 184, 166, 0.2)' }}>
                  <Sparkles size={18} color="#14b8a6" />
                </div>
                <div>
                  <strong>Human Review</strong>
                  <span>Review and refine your itinerary</span>
                </div>
              </div>
              <div className="hero-feature">
                <div className="feature-icon" style={{ background: 'rgba(245, 158, 11, 0.2)' }}>
                  <Plane size={18} color="#f59e0b" />
                </div>
                <div>
                  <strong>Real-time Data</strong>
                  <span>Live web search for current info</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Login Card */}
          <motion.div
            className="hero-right"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="login-card">
              <h2 className="login-title">Welcome Back</h2>
              <p className="login-subtitle">Sign in to plan your next adventure</p>

              <form onSubmit={handleLogin} className="login-form">
                {error && (
                  <motion.div
                    className="login-error"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    {error}
                  </motion.div>
                )}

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
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <motion.button
                  type="submit"
                  className="btn btn-primary login-btn"
                  disabled={loading}
                  whileHover={{ scale: loading ? 1 : 1.02 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                >
                  {loading ? 'Signing in...' : (
                    <>
                      Sign In
                      <ArrowRight size={18} />
                    </>
                  )}
                </motion.button>
              </form>

              <p className="login-footer">
                Don&apos;t have an account?{' '}
                <a href="/register" className="login-link">Create one</a>
              </p>
            </div>
          </motion.div>
        </div>
      </main>

      <style jsx>{`
        .landing-container {
          min-height: 100vh;
          background: var(--gradient-hero);
          position: relative;
          overflow: hidden;
        }

        .bg-glow {
          position: fixed;
          top: -50%;
          left: -50%;
          width: 100%;
          height: 100%;
          background: radial-gradient(circle at 30% 40%, rgba(139, 92, 246, 0.08) 0%, transparent 60%),
                      radial-gradient(circle at 70% 60%, rgba(20, 184, 166, 0.06) 0%, transparent 50%);
          pointer-events: none;
          z-index: 0;
        }

        .bg-grid {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background-image:
            linear-gradient(rgba(139, 92, 246, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139, 92, 246, 0.03) 1px, transparent 1px);
          background-size: 60px 60px;
          pointer-events: none;
          z-index: 0;
        }

        .nav {
          position: relative;
          z-index: 10;
          padding: 20px 0;
        }

        .nav-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 1.3rem;
          font-weight: 700;
          background: var(--gradient-primary);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .main-content {
          position: relative;
          z-index: 10;
          padding-top: 60px;
          padding-bottom: 60px;
        }

        .hero-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
          align-items: center;
        }

        .hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(139, 92, 246, 0.15);
          border: 1px solid rgba(139, 92, 246, 0.3);
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 0.85rem;
          color: var(--primary-light);
          margin-bottom: 24px;
        }

        .hero-title {
          font-size: 3.5rem;
          font-weight: 800;
          line-height: 1.1;
          color: var(--text-primary);
          margin-bottom: 20px;
        }

        .hero-gradient {
          background: var(--gradient-primary);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .hero-subtitle {
          color: var(--text-secondary);
          font-size: 1.1rem;
          line-height: 1.7;
          margin-bottom: 32px;
          max-width: 480px;
        }

        .hero-features {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .hero-feature {
          display: flex;
          gap: 14px;
          align-items: flex-start;
        }

        .feature-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .hero-feature strong {
          display: block;
          color: var(--text-primary);
          font-size: 0.95rem;
          margin-bottom: 2px;
        }

        .hero-feature span {
          color: var(--text-muted);
          font-size: 0.85rem;
        }

        .login-card {
          background: var(--gradient-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          padding: 40px;
          box-shadow: var(--shadow-lg);
        }

        .login-title {
          font-size: 1.6rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-bottom: 4px;
        }

        .login-subtitle {
          color: var(--text-secondary);
          margin-bottom: 28px;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .login-error {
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

        .login-btn {
          width: 100%;
          margin-top: 8px;
        }

        .login-footer {
          margin-top: 24px;
          text-align: center;
          color: var(--text-muted);
          font-size: 0.9rem;
        }

        .login-link {
          color: var(--primary-light);
          font-weight: 500;
        }

        .login-link:hover {
          text-decoration: underline;
        }

        @media (max-width: 900px) {
          .hero-grid {
            grid-template-columns: 1fr;
            gap: 40px;
          }

          .hero-title {
            font-size: 2.5rem;
          }

          .hero-right {
            order: -1;
          }
        }
      `}</style>
    </div>
  )
}
