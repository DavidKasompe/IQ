import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import TelemetryAnalysis from './pages/TelemetryAnalysis.jsx';
import TrackMapViewer from './pages/TrackMapViewer.jsx';
import DriverComparison from './pages/DriverComparison.jsx';
import RaceStrategy from './pages/RaceStrategy.jsx';
import SettingsAbout from './pages/SettingsAbout.jsx';
import Layout from './features/layout/Layout.jsx';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route index element={<Home />} />
        <Route path="/insights" element={<TelemetryAnalysis />} />
        <Route path="/telemetry" element={<TelemetryAnalysis />} />
        <Route path="/tracks/:id?" element={<TrackMapViewer />} />
        <Route path="/comparison" element={<DriverComparison />} />
        <Route path="/strategy" element={<RaceStrategy />} />
        <Route path="/settings" element={<SettingsAbout />} />
      </Routes>
    </Layout>
  );
}
