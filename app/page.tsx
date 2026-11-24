import { Governance, SiteFooter } from "@/components/Governance";
import { JourneySimulator } from "@/components/journey/JourneySimulator";
import { TrialSimulator } from "@/components/trial/TrialSimulator";

export default function Home() {
  return (
    <div className="app">
      <JourneySimulator />
      <TrialSimulator />
      <Governance />
      <SiteFooter />
    </div>
  );
}
