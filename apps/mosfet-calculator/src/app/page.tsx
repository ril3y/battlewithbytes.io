import { PageTitle, Panel } from "@battlewithbytes/ui";
import MosfetCalculator from "@/components/MosfetCalculator";

export default function Home() {
  return (
    <main className="px-4 py-12">
      <div className="mx-auto max-w-6xl">
        <PageTitle lead="Work out whether an N-channel or P-channel MOSFET conducts for the voltages you apply, and what current and power follow.">
          MOSFET Calculator
        </PageTitle>

        <MosfetCalculator />

        <Panel title="About this tool" className="mt-6" bodyClassName="p-5">
          <div className="max-w-[70ch] space-y-3 text-sm text-ink-muted">
            <p>
              Pick a part or enter your own threshold voltage and on resistance,
              then the gate, source and supply voltages and the load. The
              calculator reports gate-source voltage (Vgs), drain current (Id)
              and the power the MOSFET dissipates.
            </p>
            <p>
              It models the device as a switch: off below the threshold, a fixed
              on resistance above it. Use it to check switching, power control
              and level-shifting circuits before building them.
            </p>
          </div>
        </Panel>
      </div>
    </main>
  );
}
