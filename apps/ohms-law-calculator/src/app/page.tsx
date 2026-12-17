import { PageTitle } from "@battlewithbytes/ui";
import OhmsLawCalculator from "@/components/OhmsLawCalculator";

export default function Home() {
  return (
    <main className="px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <PageTitle lead="Enter any two of voltage, current, resistance and power to get the other two, with the working shown.">
          Ohm&apos;s Law Calculator
        </PageTitle>
        <OhmsLawCalculator />
      </div>
    </main>
  );
}
