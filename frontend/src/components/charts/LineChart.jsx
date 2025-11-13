import { useMemo } from 'react';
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
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const BASE_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false
  },
  plugins: {
    legend: {
      labels: {
        color: '#1f2937',
        font: {
          size: 12,
          weight: '600'
        }
      }
    },
    tooltip: {
      backgroundColor: '#1f2937',
      titleFont: { size: 12, weight: '600' },
      bodyFont: { size: 12 },
      padding: 12,
      intersect: false,
      mode: 'index'
    }
  },
  scales: {
    x: {
      ticks: { color: '#6b7280', maxRotation: 0, autoSkip: true },
      grid: { color: 'rgba(148, 163, 184, 0.2)' }
    },
    y: {
      ticks: { color: '#6b7280' },
      grid: { color: 'rgba(148, 163, 184, 0.15)' }
    }
  }
};

export default function LineChart({ labels = [], datasets = [], height = 240, options = {} }) {
  const data = useMemo(() => ({ labels, datasets }), [labels, datasets]);
  const mergedOptions = useMemo(() => ({ ...BASE_OPTIONS, ...options }), [options]);

  return (
    <div style={{ height }}>
      <Line data={data} options={mergedOptions} updateMode="resize" />
    </div>
  );
}
