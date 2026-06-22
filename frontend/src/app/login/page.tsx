'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'

const DEMO_ACCOUNTS = [
  { label: 'CM Office', email: 'cm@delhi.gov.in' },
  { label: 'Department Head', email: 'head@pwd.delhi.gov.in' },
  { label: 'Field Officer', email: 'officer1@delhi.gov.in' },
  { label: 'Citizen', email: 'citizen@gmail.com' },
]

export default function LoginPage() {
  const [email, setEmail] = useState('cm@delhi.gov.in')
  const [password, setPassword] = useState('demo123')
  const [loading, setLoading] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const router = useRouter()
  const { login } = useAuthStore()

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({
        x: (window.innerWidth / 2 - e.pageX) / 50,
        y: (window.innerHeight / 2 - e.pageY) / 50,
      })
    }
    document.addEventListener('mousemove', handleMouseMove)
    return () => document.removeEventListener('mousemove', handleMouseMove)
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome to DELHIOS')
      router.push('/overview')
    } catch (err) {
      toast.error('Invalid credentials. Try demo123 as password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <style>{`
        .brutalist-input {
          border: 2px solid #000;
          background: #fff;
          padding: 12px 16px;
          color: #000;
          font-weight: 500;
          transition: all 0.2s ease;
        }
        .brutalist-input:focus {
          outline: none;
          box-shadow: 4px 4px 0px #000;
          transform: translate(-2px, -2px);
        }
        .brutalist-button {
          border: 2px solid #000;
          transition: all 0.2s ease;
          cursor: pointer;
        }
        .brutalist-button:active {
          transform: translate(2px, 2px);
          box-shadow: 0px 0px 0px #000;
        }
        .watermark {
          position: absolute;
          font-size: 25vw;
          font-weight: 900;
          color: rgba(0,0,0,0.03);
          white-space: nowrap;
          pointer-events: none;
          user-select: none;
          z-index: 0;
          left: 50%;
          top: 50%;
        }
      `}</style>
      
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#081425] text-[#d8e3fb] font-sans">
        {/* Global Header */}
        <header className="fixed top-0 w-full z-50 flex justify-between items-start px-10 py-8 pointer-events-none hidden lg:flex">
          <div className="max-w-xs pointer-events-auto">
            <h1 className="font-mono text-xs text-white leading-tight uppercase font-medium tracking-widest">
              DelhiOS AI-Powered<br />Governance Operating System
            </h1>
          </div>
          <div className="max-w-md text-right pointer-events-auto">
            <p className="font-mono text-[10px] text-white/50 uppercase leading-relaxed tracking-wider">
              We partner with departments across Delhi to build a smarter, more accountable city.
            </p>
          </div>
        </header>

        <main className="flex-grow flex flex-col lg:flex-row w-full min-h-screen">
          {/* Left Column: Branding & Info */}
          <section className="w-full lg:w-1/3 bg-[#EAFF00] p-10 flex flex-col justify-between relative overflow-hidden text-black min-h-screen lg:min-h-full">
            <div className="mt-24">
              <div className="text-[64px] 2xl:text-[80px] font-black leading-[0.9] tracking-tighter mb-12">
                DELHIOS
              </div>
              <div className="space-y-6 max-w-sm">
                <p className="text-2xl 2xl:text-3xl leading-tight font-bold">
                  One platform. Every complaint. Every citizen. A better Delhi.
                </p>
                <p className="text-base opacity-80 font-medium">
                  Let&apos;s build the future of governance.
                </p>
                <a className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-widest border-b-2 border-black pb-1 hover:gap-4 transition-all duration-300" href="#">
                  Learn more →
                </a>
              </div>
            </div>
            
            <div className="mt-12 space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-widest mb-2">Demo Accounts:</p>
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  onClick={() => { setEmail(acc.email); setPassword('demo123') }}
                  className="font-mono text-xs font-medium uppercase tracking-widest hover:underline block text-left"
                >
                  {acc.label}
                </button>
              ))}
            </div>

            <div className="font-mono text-xs font-bold uppercase tracking-widest mt-auto pt-8">
              EST. 2024
            </div>
            {/* Background Grid Accent */}
            <div className="absolute right-0 top-0 h-full w-px bg-black opacity-10"></div>
          </section>

          {/* Right Column: Login Form */}
          <section className="w-full lg:w-2/3 bg-[#F8F9FA] text-black relative flex flex-col items-center justify-center p-10 min-h-screen lg:min-h-full overflow-y-auto">
            <div 
              className="watermark font-black tracking-tighter"
              style={{
                transform: `translate(calc(-50% + ${mousePos.x}px), calc(-50% + ${mousePos.y}px))`
              }}
            >
              delhios
            </div>
            
            <div className="w-full max-w-md relative z-10">
              <div className="mb-12">
                <h2 className="text-[#000] text-[48px] xl:text-[64px] font-black leading-none mb-2 tracking-tight">
                  Welcome back
                </h2>
                <p className="text-[#444] text-base">
                  Sign in to continue to DelhiOS
                </p>
              </div>

              <form className="space-y-6" onSubmit={handleLogin}>
                <div className="space-y-2 relative group">
                  <label className="font-mono text-xs font-medium tracking-widest text-black block uppercase">Email or Mobile</label>
                  <input 
                    className="w-full brutalist-input font-mono" 
                    placeholder="admin@delhi.gov.in" 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2 relative group">
                  <label className="font-mono text-xs font-medium tracking-widest text-black block uppercase">Password</label>
                  <div className="relative">
                    <input 
                      className="w-full brutalist-input font-mono" 
                      placeholder="••••••••" 
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input className="w-5 h-5 border-2 border-black rounded-none focus:ring-0 text-black accent-black" type="checkbox" />
                    <span className="font-mono text-[10px] uppercase font-medium tracking-widest text-black group-hover:underline">Remember me</span>
                  </label>
                  <a className="font-mono text-[10px] uppercase font-medium tracking-widest text-black hover:underline" href="#">Forgot password?</a>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full brutalist-button bg-black text-white py-5 text-xl font-bold flex items-center justify-center gap-3 hover:shadow-[6px_6px_0px_rgba(234,255,0,1)] hover:-translate-x-1 hover:-translate-y-1 transition-all disabled:opacity-50"
                >
                  {loading ? 'Signing in...' : 'Sign in →'}
                </button>

                <div className="relative flex items-center py-4">
                  <div className="flex-grow border-t-2 border-black/10"></div>
                  <span className="flex-shrink mx-4 font-mono text-[10px] font-bold uppercase tracking-widest text-black/40">OR</span>
                  <div className="flex-grow border-t-2 border-black/10"></div>
                </div>

                <button type="button" className="w-full brutalist-button bg-white text-black py-4 font-mono text-xs font-medium uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-black hover:text-white transition-colors duration-300">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="currentColor"></path>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="currentColor"></path>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="currentColor"></path>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="currentColor"></path>
                  </svg>
                  Continue with Google
                </button>
              </form>

              {/* Footer Call to Action */}
              <div className="absolute bottom-0 right-0 py-8 translate-y-32">
                <p className="font-mono text-[10px] uppercase font-bold tracking-widest text-black flex items-center gap-4">
                  New to DelhiOS? 
                  <a className="bg-black text-white px-4 py-2 hover:bg-[#EAFF00] hover:text-black transition-colors" href="#">Request access</a>
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </>
  )
}
