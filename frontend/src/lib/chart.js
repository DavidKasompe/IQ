import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export const defaultOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      titleColor: '#fff',
      bodyColor: '#fff',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1
    }
  },
  scales: {
    x: {
      ticks: {
        color: 'rgba(255,255,255,0.7)'
      },
      grid: {
        color: 'rgba(255,255,255,0.05)'
      }
    },
    y: {
      ticks: {
        color: 'rgba(255,255,255,0.7)'
      },
      grid: {
        color: 'rgba(255,255,255,0.05)'
      }
    }
  }
};
