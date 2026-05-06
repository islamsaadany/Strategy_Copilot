'use client'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* ============================================
          LEFT PANEL - Brand (43%)
          ============================================ */}
      <div
        className="hidden lg:flex lg:flex-col h-screen overflow-hidden relative text-white"
        style={{
          width: '43%',
          background: 'linear-gradient(160deg, #0a1f4e 0%, #0F2C69 40%, #1a3a7a 100%)',
          padding: '36px 40px 32px',
        }}
      >
        {/* Decorative circles */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            top: '-80px',
            right: '-80px',
            width: '320px',
            height: '320px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        />
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            bottom: '-120px',
            left: '-60px',
            width: '420px',
            height: '420px',
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.05)',
          }}
        />
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            top: '45%',
            right: '-40px',
            width: '180px',
            height: '180px',
            border: '1px solid rgba(255,255,255,0.05)',
          }}
        />

        {/* Brand Content */}
        <div className="relative z-10 flex-1 min-h-0" style={{ animation: 'fadeInUp 0.6s ease-out' }}>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div
              className="flex-shrink-0 bg-white flex items-center justify-center"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '11px',
                fontSize: '20px',
                fontWeight: 800,
                color: '#0F2C69',
              }}
            >
              F
            </div>
            <div>
              <h1 className="text-sm font-bold" style={{ letterSpacing: '1.2px', lineHeight: 1.3 }}>
                FOREFRONT CONSULTING
              </h1>
              <p className="text-xs mt-0.5" style={{ color: '#93b4f5' }}>Strategy Copilot</p>
            </div>
          </div>

          {/* Hero */}
          <div className="mb-7">
            <h2 className="text-[28px] font-bold leading-tight mb-2.5">
              Build strategies<br />that{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #93b4f5, #60a5fa)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                drive results
              </span>
            </h2>
            <p className="text-sm leading-relaxed max-w-[340px]" style={{ color: '#a3bffa' }}>
              AI-powered strategic planning<br />from foundation to execution.
            </p>
          </div>

          {/* Value Props */}
          <div className="flex flex-col gap-2.5">
            {/* Built by Consultants */}
            <div
              className="flex items-center gap-3.5 rounded-xl transition-all duration-250 hover:translate-x-1"
              style={{
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                animation: 'fadeInUp 0.5s ease-out 0.2s both',
              }}
            >
              <div
                className="flex-shrink-0 flex items-center justify-center"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  background: 'rgba(96, 165, 250, 0.2)',
                }}
              >
                <svg width="18" height="18" fill="none" stroke="#93b4f5" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-semibold">Built by Consultants</div>
                <div className="text-xs mt-0.5" style={{ color: '#7da2e8' }}>Real methodology, not theory</div>
              </div>
            </div>

            {/* AI-Powered Guidance */}
            <div
              className="flex items-center gap-3.5 rounded-xl transition-all duration-250 hover:translate-x-1"
              style={{
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                animation: 'fadeInUp 0.5s ease-out 0.3s both',
              }}
            >
              <div
                className="flex-shrink-0 flex items-center justify-center"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  background: 'rgba(96, 165, 250, 0.2)',
                }}
              >
                <svg width="18" height="18" fill="none" stroke="#93b4f5" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-semibold">AI-Powered Guidance</div>
                <div className="text-xs mt-0.5" style={{ color: '#7da2e8' }}>Gemini-driven insights & generation</div>
              </div>
            </div>

            {/* Multi-Phase Planning */}
            <div
              className="flex items-center gap-3.5 rounded-xl transition-all duration-250 hover:translate-x-1"
              style={{
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                animation: 'fadeInUp 0.5s ease-out 0.4s both',
              }}
            >
              <div
                className="flex-shrink-0 flex items-center justify-center"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  background: 'rgba(96, 165, 250, 0.2)',
                }}
              >
                <svg width="18" height="18" fill="none" stroke="#93b4f5" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-semibold">Multi-Phase Planning</div>
                <div className="text-xs mt-0.5" style={{ color: '#7da2e8' }}>Foundation to execution in 4 phases</div>
              </div>
            </div>

            {/* Secure & Collaborative */}
            <div
              className="flex items-center gap-3.5 rounded-xl transition-all duration-250 hover:translate-x-1"
              style={{
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.08)',
                animation: 'fadeInUp 0.5s ease-out 0.5s both',
              }}
            >
              <div
                className="flex-shrink-0 flex items-center justify-center"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  background: 'rgba(96, 165, 250, 0.2)',
                }}
              >
                <svg width="18" height="18" fill="none" stroke="#93b4f5" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-semibold">Secure & Collaborative</div>
                <div className="text-xs mt-0.5" style={{ color: '#7da2e8' }}>Role-based access with 2FA</div>
              </div>
            </div>
          </div>
        </div>

        {/* Brand Footer */}
        <div className="relative z-10 mt-auto pt-6 flex-shrink-0">
          <p
            className="text-sm italic leading-relaxed"
            style={{
              color: '#93b4f5',
              borderLeft: '3px solid #60a5fa',
              paddingLeft: '16px',
            }}
          >
            &ldquo;Transforming strategy into actionable plans&rdquo;
          </p>
        </div>
      </div>

      {/* ============================================
          RIGHT PANEL - Form
          ============================================ */}
      <div
        className="flex-1 flex items-center justify-center relative"
        style={{
          padding: '40px',
          background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
        }}
      >
        {/* Dot pattern background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle, #cbd5e1 0.8px, transparent 0.8px)',
            backgroundSize: '24px 24px',
            opacity: 0.25,
          }}
        />

        <div className="w-full max-w-[420px] relative z-10">
          {/* Mobile Header (hidden on desktop) */}
          <div
            className="lg:hidden flex items-center justify-center gap-3 mb-8 p-5 rounded-2xl"
            style={{ background: 'linear-gradient(135deg, #0F2C69, #1a3a7a)' }}
          >
            <div
              className="flex-shrink-0 bg-white flex items-center justify-center"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                fontSize: '18px',
                fontWeight: 700,
                color: '#0F2C69',
              }}
            >
              F
            </div>
            <div>
              <h1 className="text-sm font-bold text-white" style={{ letterSpacing: '0.8px' }}>
                FOREFRONT CONSULTING
              </h1>
              <p className="text-xs" style={{ color: '#93b4f5' }}>Strategy Copilot</p>
            </div>
          </div>

          {/* Content (login/register form injected here) */}
          {children}

          {/* Footer */}
          <p className="text-center text-xs mt-7" style={{ color: '#94a3b8' }}>
            &copy; 2026 Forefront Consulting. All rights reserved.
          </p>
        </div>
      </div>

      {/* Animations */}
      <style jsx global>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
