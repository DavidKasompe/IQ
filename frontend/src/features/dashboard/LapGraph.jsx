import { Line } from 'react-chartjs-2';
import { defaultOptions } from '../../lib/chart.js';

export default function LapGraph({ data }) {
  return <Line data={data} options={defaultOptions} />;
}
