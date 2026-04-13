export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#e0f2fe',
          100: '#bae6fd',
          200: '#7dd3fc',
          300: '#38bdf8',
          400: '#0ea5e9',
          500: '#2D9CDB',
          600: '#2D9CDB',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        'medical-blue': '#2D9CDB',
        'medical-green': '#27AE60',
        'ev-blue': '#2D9CDB',
        'ev-green': '#27AE60',
        'ev-gold': '#fbbf24',
        'ev-purple': '#8b5cf6',
      },
      backdropFilter: {
        'none': 'none',
        'blur': 'blur(10px)',
      },
    },
  },
  plugins: [],
}
