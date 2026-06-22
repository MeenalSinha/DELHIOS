/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // DELHIOS Design System — High-contrast command center aesthetic
        // Inspired by the forge.studio reference: near-black, off-white, acid yellow accent
        ink: {
          DEFAULT: '#0A0A0A',   // Near-black — primary backgrounds
          900: '#111111',
          800: '#1A1A1A',       // Card backgrounds
          700: '#242424',       // Elevated surfaces
          600: '#2E2E2E',       // Borders
          500: '#3A3A3A',       // Disabled states
        },
        ash: {
          DEFAULT: '#F2F0EB',   // Off-white — primary text on dark
          900: '#FFFFFF',
          800: '#F2F0EB',
          700: '#D4D0C9',       // Secondary text
          600: '#A09B92',       // Muted text
          500: '#6B6660',       // Placeholder
        },
        signal: {
          DEFAULT: '#CCFF00',   // Acid yellow — primary accent (forge-inspired)
          hover: '#B8E600',
          muted: '#1A2600',     // Dark yellow for subtle backgrounds
        },
        // Status colors — governance-grade
        status: {
          green: '#22C55E',
          'green-muted': '#052E16',
          yellow: '#EAB308',
          'yellow-muted': '#1C1900',
          red: '#EF4444',
          'red-muted': '#2A0000',
          blue: '#3B82F6',
          'blue-muted': '#0C1733',
          orange: '#F97316',
        },
        // Category colors
        category: {
          water: '#3B82F6',
          roads: '#F97316',
          electricity: '#EAB308',
          sanitation: '#22C55E',
          drainage: '#8B5CF6',
          public_safety: '#EF4444',
          environment: '#10B981',
          traffic: '#EC4899',
          healthcare: '#06B6D4',
          others: '#6B7280',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
        display: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
        'display-xl': ['clamp(2.5rem, 5vw, 5rem)', { lineHeight: '0.95', letterSpacing: '-0.03em' }],
        'display-lg': ['clamp(2rem, 4vw, 3.5rem)', { lineHeight: '1', letterSpacing: '-0.025em' }],
        'display-md': ['clamp(1.5rem, 3vw, 2.5rem)', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      borderRadius: {
        'none': '0',
        'sm': '2px',
        DEFAULT: '4px',
        'md': '6px',
        'lg': '8px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'blink': 'blink 1.5s step-end infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        blink: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0' } },
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.6)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.5)',
        'signal': '0 0 20px rgba(204, 255, 0, 0.3)',
      },
    },
  },
  plugins: [],
}
