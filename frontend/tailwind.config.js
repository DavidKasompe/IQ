/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1d4ed8',
          accent: '#60a5fa'
        },
        surface: {
          DEFAULT: '#f5f7ff',
          elevated: '#ffffff'
        },
        text: {
          DEFAULT: '#0f172a',
          subtle: '#64748b'
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 20px 45px rgba(37, 99, 235, 0.12)'
      }
    }
  },
  plugins: []
};
