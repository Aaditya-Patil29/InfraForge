import HeroSection from "../components/home/HeroSection";
import InfrastructurePreview from "../components/home/InfrastructurePreview";
import FeatureSection from "../components/home/FeatureSection";
import CTASection from "../components/home/CTASection";

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <InfrastructurePreview />
      <FeatureSection />
      <CTASection />
    </div>
  );
}