import Hero from '../sections/Hero.jsx';
import TelemetryPreview from '../sections/TelemetryPreview.jsx';
import FeatureHighlights from '../sections/FeatureHighlights.jsx';
import FinalCallToAction from '../sections/FinalCallToAction.jsx';

export default function Home() {
  return (
    <div className="space-y-32 lg:space-y-36">
      <Hero />
      <TelemetryPreview />
      <FeatureHighlights />
      <FinalCallToAction />
    </div>
  );
}
