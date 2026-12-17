"use client";

import { useState, useEffect, useCallback } from "react";
import { ArrowRight, Circle, Loader2, Zap } from "lucide-react";
import { Button, Dialog } from "@battlewithbytes/ui";
import type {
  PlatformRegistry,
  PlatformEntry,
  PlatformFamily,
  DeviceEntry,
  SelectedPlatform,
  FrameworkSupport,
  FrameworkId,
} from "../lib/platform/types";
import { GitHubRegistryFetcher } from "../lib/registry/GitHubRegistryFetcher";

interface PlatformSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (selection: SelectedPlatform) => void;
  currentSelection?: SelectedPlatform | null;
}

export function PlatformSelectorModal({
  isOpen,
  onClose,
  onSelect,
  currentSelection,
}: PlatformSelectorModalProps) {
  const [registry, setRegistry] = useState<PlatformRegistry | null>(null);
  const [families, setFamilies] = useState<Map<string, PlatformFamily>>(
    new Map(),
  );

  // Current selections
  const [selectedPlatform, setSelectedPlatform] =
    useState<PlatformEntry | null>(null);
  const [selectedFamily, setSelectedFamily] = useState<PlatformFamily | null>(
    null,
  );
  const [selectedDevice, setSelectedDevice] = useState<DeviceEntry | null>(
    null,
  );
  const [selectedFramework, setSelectedFramework] =
    useState<FrameworkSupport | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load registry on mount
  useEffect(() => {
    if (isOpen && !registry) {
      loadRegistry();
    }
  }, [isOpen, registry]);

  // Pre-populate from current selection when modal opens
  useEffect(() => {
    if (isOpen && registry && currentSelection) {
      const platform = registry.platforms.find(
        (p) => p.id === currentSelection.platformId,
      );
      if (platform) {
        setSelectedPlatform(platform);
        // Load families for this platform
        loadFamiliesForPlatform(platform).then(() => {
          setSelectedFamily(currentSelection.family);
          setSelectedDevice(currentSelection.device);
          // Set framework from current selection
          if (
            currentSelection.frameworkId &&
            currentSelection.family.frameworks
          ) {
            const fw = currentSelection.family.frameworks.find(
              (f) => f.frameworkId === currentSelection.frameworkId,
            );
            setSelectedFramework(fw || null);
          } else if (currentSelection.family.frameworks?.length) {
            // Default to native
            const native = currentSelection.family.frameworks.find(
              (f) => f.frameworkId === "native",
            );
            setSelectedFramework(
              native || currentSelection.family.frameworks[0],
            );
          }
        });
      }
    } else if (isOpen && !currentSelection) {
      // Reset to defaults
      setSelectedPlatform(null);
      setSelectedFamily(null);
      setSelectedDevice(null);
      setSelectedFramework(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- must not depend on `loadFamiliesForPlatform`: it is memoised on `families`, and this effect's own call to it populates `families`, so listing it would re-trigger the effect after every load (repeat network fetch loop). This should only run when the modal opens or the selection/registry changes.
  }, [isOpen, currentSelection, registry]);

  const loadRegistry = async () => {
    setLoading(true);
    setError(null);
    try {
      // Load registry from GitHub
      const fetcher = new GitHubRegistryFetcher();
      const registryData = await fetcher.fetchJson<{
        version: string;
        platforms: Array<{
          id: string;
          configPath: string;
          boardsPath: string;
        }>;
      }>("registry.json");

      // Load platform.json for each platform to build full registry
      const platforms: PlatformEntry[] = await Promise.all(
        (registryData.platforms || []).map(async (p) => {
          try {
            // Fetch platform config from GitHub
            const config = await fetcher.fetchJson<{
              id?: string;
              name?: string;
              description?: string;
              vendor?: string;
              icon?: string;
              color?: string;
              website?: string;
              families?: string[];
            }>(p.configPath);

            return {
              id: p.id,
              name: config.name || p.id.toUpperCase(),
              description: config.description,
              manufacturer: config.vendor,
              icon: config.icon,
              color: config.color,
              website: config.website,
              families: config.families || [],
              supported: true,
            } as PlatformEntry;
          } catch (err) {
            console.warn(`Failed to load platform ${p.id}:`, err);
            return {
              id: p.id,
              name: p.id.toUpperCase(),
              families: [],
              supported: true, // Still supported, just missing config
            } as PlatformEntry;
          }
        }),
      );

      const registry: PlatformRegistry = {
        version: registryData.version,
        platforms,
      };

      setRegistry(registry);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  // Memoised on `families` (the only reactive value it reads) so that callers
  // which depend on it stay referentially stable between family loads.
  const loadFamiliesForPlatform = useCallback(
    async (platform: PlatformEntry) => {
      setLoading(true);
      // Extract base platform from the entry
      const basePlatform =
        (platform as unknown as { platform?: string }).platform ||
        platform.id.split("-")[0];
      const familyIds = platform.families || [
        (platform as unknown as { family?: string }).family ||
          platform.id.split("-")[1],
      ];

      const fetcher = new GitHubRegistryFetcher();

      // Load frameworks.json for display metadata
      let frameworksData: Record<
        string,
        { name: string; description: string; supported: boolean }
      > = {};
      try {
        const fwJson = await fetcher.fetchJson<{
          frameworks?: Record<
            string,
            { name: string; description: string; supported: boolean }
          >;
        }>("frameworks.json");
        frameworksData = fwJson.frameworks || {};
      } catch {
        console.warn("Failed to load frameworks.json");
      }

      for (const familyId of familyIds) {
        if (!familyId) continue;
        const cacheKey = `${platform.id}/${familyId}`;
        if (!families.has(cacheKey)) {
          try {
            // Fetch manifest from GitHub (try v2 first, then v1)
            const manifest = await fetcher.fetchPlatformManifestByFamily(
              basePlatform,
              familyId,
            );
            if (manifest) {
              // Transform manifest frameworks object to FrameworkSupport array
              let frameworkSupports: FrameworkSupport[] = [];
              if (
                manifest.frameworks &&
                typeof manifest.frameworks === "object"
              ) {
                frameworkSupports = Object.entries(manifest.frameworks)
                  .filter(([fwId]) => {
                    // Only include supported frameworks from frameworks.json
                    const fwMeta = frameworksData[fwId];
                    return !fwMeta || fwMeta.supported !== false;
                  })
                  .map(([fwId, fwConfig]) => {
                    const fwMeta = frameworksData[fwId] || {
                      name: fwId,
                      description: "",
                    };
                    const config = fwConfig as Record<string, unknown>;
                    return {
                      frameworkId: fwId as FrameworkId,
                      enabled: true,
                      version: (config.version as string) || "1.0.0",
                      framework: {
                        id: fwId as FrameworkId,
                        name: fwMeta.name || fwId,
                        description: fwMeta.description || "",
                        version: (config.version as string) || "1.0.0",
                        compilerFlags: [],
                        linkerFlags: [],
                        defines: [],
                        includePaths: [],
                      },
                    };
                  });
              }

              // Transform manifest to PlatformFamily format
              // Use type assertions since registry types differ from platform types
              const familyData: PlatformFamily = {
                id: manifest.family || familyId,
                name: manifest.name,
                description: manifest.description,
                architecture:
                  manifest.architecture as unknown as import("../lib/platform/types").Architecture,
                devices: (manifest.devices ||
                  []) as unknown as import("../lib/platform/types").DeviceEntry[],
                headers: {
                  url: manifest.headers?.url || "",
                  size: 0, // Size not available in registry manifest
                  checksum: manifest.headers?.hash || "",
                  includes: manifest.headers?.includes || [],
                },
                libs: {
                  architecture:
                    manifest.architecture as unknown as import("../lib/platform/types").Architecture,
                  required: [],
                  optional: [],
                },
                compilerFlags: manifest.build?.compilerFlags || [],
                linkerFlags: manifest.build?.linkerFlags || [],
                frameworks:
                  frameworkSupports.length > 0 ? frameworkSupports : undefined,
              };
              setFamilies((prev) => new Map(prev).set(cacheKey, familyData));
            }
          } catch (err) {
            console.error("Failed to load family:", err);
          }
        }
      }
      setLoading(false);
    },
    [families],
  );

  const handlePlatformSelect = useCallback(
    async (platform: PlatformEntry) => {
      if (!platform.supported) return;

      setSelectedPlatform(platform);
      setSelectedFamily(null);
      setSelectedDevice(null);
      setSelectedFramework(null);

      await loadFamiliesForPlatform(platform);
    },
    [loadFamiliesForPlatform],
  );

  const handleFamilySelect = useCallback((family: PlatformFamily) => {
    setSelectedFamily(family);
    setSelectedDevice(null);
    // Auto-select native framework if available
    if (family.frameworks?.length) {
      const native = family.frameworks.find((f) => f.frameworkId === "native");
      setSelectedFramework(native || family.frameworks[0]);
    } else {
      setSelectedFramework(null);
    }
  }, []);

  const handleDeviceSelect = useCallback((device: DeviceEntry) => {
    setSelectedDevice(device);
  }, []);

  const handleFrameworkSelect = useCallback((framework: FrameworkSupport) => {
    setSelectedFramework(framework);
  }, []);

  const handleApply = useCallback(() => {
    if (!selectedPlatform || !selectedFamily || !selectedDevice) return;

    const archConfigs: Record<
      string,
      {
        target: string;
        cpu: string;
        fpu?: string;
        float?: string;
        libPath: string;
      }
    > = {
      "cortex-m0": {
        target: "thumbv6m-none-eabi",
        cpu: "cortex-m0",
        libPath: "cortex-m0",
      },
      "cortex-m0+": {
        target: "thumbv6m-none-eabi",
        cpu: "cortex-m0plus",
        libPath: "cortex-m0",
      },
      "cortex-m3": {
        target: "thumbv7m-none-eabi",
        cpu: "cortex-m3",
        libPath: "cortex-m3",
      },
      "cortex-m4": {
        target: "thumbv7em-none-eabi",
        cpu: "cortex-m4",
        libPath: "cortex-m4",
      },
      "cortex-m4f": {
        target: "thumbv7em-none-eabihf",
        cpu: "cortex-m4",
        fpu: "fpv4-sp-d16",
        float: "hard",
        libPath: "cortex-m4f",
      },
      "cortex-m7": {
        target: "thumbv7em-none-eabi",
        cpu: "cortex-m7",
        libPath: "cortex-m7",
      },
      "cortex-m7f": {
        target: "thumbv7em-none-eabihf",
        cpu: "cortex-m7",
        fpu: "fpv5-d16",
        float: "hard",
        libPath: "cortex-m7f",
      },
    };

    const archConfig =
      archConfigs[selectedFamily.architecture] || archConfigs["cortex-m3"];

    onSelect({
      platformId: selectedPlatform.id,
      familyId: selectedFamily.id,
      deviceId: selectedDevice.id,
      family: selectedFamily,
      device: selectedDevice,
      archConfig,
      frameworkId: selectedFramework?.frameworkId || "native",
    });
    onClose();
  }, [
    selectedPlatform,
    selectedFamily,
    selectedDevice,
    selectedFramework,
    onSelect,
    onClose,
  ]);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const canApply = selectedPlatform && selectedFamily && selectedDevice;

  // Get available families for selected platform
  const availableFamilies = selectedPlatform
    ? selectedPlatform.families
        .map((fid) => families.get(`${selectedPlatform.id}/${fid}`))
        .filter((f): f is PlatformFamily => f !== undefined)
    : [];

  const choice = (selected: boolean) =>
    `flex cursor-pointer flex-col items-start gap-2 rounded-panel border-2 p-3.5 text-left transition-colors ${
      selected
        ? "border-accent bg-accent/10"
        : "border-line bg-surface hover:border-accent"
    }`;

  const specChip =
    "rounded-control border border-accent/30 bg-accent/10 px-2 py-0.5 text-[0.7rem] font-medium text-accent";

  const frameworkIcon = (id: string) => {
    if (id === "native")
      return <Zap aria-hidden="true" className="size-4 text-accent" />;
    const tone =
      id === "arduino"
        ? "text-info"
        : id === "mbed"
          ? "text-warn"
          : id === "zephyr"
            ? "text-violet"
            : "text-ink-faint";
    return (
      <Circle aria-hidden="true" className={`size-4 fill-current ${tone}`} />
    );
  };

  const frameworkBadgeTone = (id: string) =>
    id === "native"
      ? "border-accent/40 bg-accent/15 text-accent"
      : id === "arduino"
        ? "border-info/40 bg-info/15 text-info"
        : id === "mbed"
          ? "border-warn/40 bg-warn/15 text-warn"
          : id === "zephyr"
            ? "border-violet/40 bg-violet/15 text-violet"
            : "border-line bg-surface-2 text-ink-muted";

  const sectionLabel = (text: string) => (
    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-accent">
      {text}
      <span className="h-px flex-1 bg-line" />
    </div>
  );

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="lg"
      title="Configure target platform"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleApply} disabled={!canApply}>
            Apply
          </Button>
        </>
      }
    >
      {loading && !registry && (
        <div className="flex flex-col items-center justify-center gap-3 p-10 text-ink-faint">
          <Loader2 aria-hidden="true" className="size-6 animate-spin" />
          <span>Loading platforms...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-control border border-danger/50 bg-danger/10 px-4 py-3 text-danger"
        >
          <span>{error}</span>
          <Button variant="danger" size="sm" onClick={loadRegistry}>
            Retry
          </Button>
        </div>
      )}

      {registry && (
        <>
          {/* Platform Selection */}
          <div className="mb-6">
            {sectionLabel("Platform")}
            <div className="flex flex-wrap gap-3">
              {registry.platforms.map((platform) => (
                <button
                  key={platform.id}
                  type="button"
                  data-ui="button"
                  aria-pressed={selectedPlatform?.id === platform.id}
                  className={`relative flex min-w-[130px] max-w-[160px] flex-1 flex-col items-center gap-2.5 rounded-panel border-2 px-3 py-4 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    selectedPlatform?.id === platform.id
                      ? "border-accent bg-accent/10"
                      : "border-line bg-surface enabled:cursor-pointer enabled:hover:border-accent"
                  }`}
                  onClick={() => handlePlatformSelect(platform)}
                  disabled={!platform.supported}
                >
                  {/*
                    These vendor marks stay as plain <img>: this app is a
                    static export with `images.unoptimized`, so next/image
                    performs no optimisation here, and it would additionally
                    require intrinsic width/height that would override the
                    CSS sizing of the icon box.
                  */}
                  <div
                    className={`flex size-10 items-center justify-center overflow-hidden rounded-control bg-surface-2 [&_img]:size-8 [&_img]:object-contain ${
                      platform.supported ? "" : "opacity-50 grayscale"
                    }`}
                  >
                    {platform.id === "stm32" && (
                      // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized: next/image adds no value and forces intrinsic dimensions
                      <img
                        src="/platforms/icons/st.ico"
                        alt="STMicroelectronics"
                      />
                    )}
                    {platform.id === "esp32" && (
                      // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized: next/image adds no value and forces intrinsic dimensions
                      <img
                        src="/platforms/icons/espressif.png"
                        alt="Espressif"
                      />
                    )}
                    {platform.id === "nrf" && (
                      // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized: next/image adds no value and forces intrinsic dimensions
                      <img
                        src="/platforms/icons/nordic.png"
                        alt="Nordic Semiconductor"
                      />
                    )}
                    {platform.id === "rp2040" && (
                      // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized: next/image adds no value and forces intrinsic dimensions
                      <img
                        src="/platforms/icons/raspberrypi.png"
                        alt="Raspberry Pi"
                      />
                    )}
                  </div>
                  <span className="font-mono text-sm font-medium text-ink">
                    {platform.name}
                  </span>
                  {platform.comingSoon && (
                    <span className="absolute right-1.5 top-1.5 rounded-control border border-warn/40 bg-warn/15 px-1.5 py-0.5 text-[0.6rem] font-semibold text-warn">
                      Soon
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Family Selection */}
          {selectedPlatform && (
            <div className="mb-6">
              {sectionLabel("Family")}
              {loading ? (
                <div className="p-3 text-sm text-ink-faint">
                  Loading families...
                </div>
              ) : availableFamilies.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {availableFamilies.map((family) => (
                    <button
                      key={family.id}
                      type="button"
                      data-ui="button"
                      aria-pressed={selectedFamily?.id === family.id}
                      className={`min-w-[200px] flex-1 ${choice(selectedFamily?.id === family.id)}`}
                      onClick={() => handleFamilySelect(family)}
                    >
                      <span className="font-mono text-[0.95rem] font-semibold text-ink">
                        {family.name}
                      </span>
                      <span className={specChip}>{family.architecture}</span>
                      <span className="text-xs text-ink-faint">
                        {family.devices.length} devices
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-5 text-center text-sm text-ink-faint">
                  No families available
                </div>
              )}
            </div>
          )}

          {/* Device Selection */}
          {selectedFamily && (
            <div className="mb-6">
              {sectionLabel("Device")}
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
                {selectedFamily.devices.map((device) => (
                  <button
                    key={device.id}
                    type="button"
                    data-ui="button"
                    aria-pressed={selectedDevice?.id === device.id}
                    className={choice(selectedDevice?.id === device.id)}
                    onClick={() => handleDeviceSelect(device)}
                  >
                    <span className="font-mono text-[0.95rem] font-semibold text-ink">
                      {device.name}
                    </span>
                    <span className="text-xs leading-snug text-ink-faint">
                      {device.description}
                    </span>
                    <div className="mt-1 flex gap-2">
                      <span className={specChip}>
                        {formatBytes(device.flash)} Flash
                      </span>
                      <span className={specChip}>
                        {formatBytes(device.ram)} RAM
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Framework Selection */}
          {selectedDevice &&
            selectedFamily?.frameworks &&
            selectedFamily.frameworks.length > 0 && (
              <div className="mb-6">
                {sectionLabel("Framework")}
                <div className="flex flex-wrap gap-3">
                  {selectedFamily.frameworks
                    .filter((f) => f.enabled)
                    .map((fw) => (
                      <button
                        key={fw.frameworkId}
                        type="button"
                        data-ui="button"
                        aria-pressed={
                          selectedFramework?.frameworkId === fw.frameworkId
                        }
                        className={`min-w-[200px] max-w-[300px] flex-1 ${choice(selectedFramework?.frameworkId === fw.frameworkId)}`}
                        onClick={() => handleFrameworkSelect(fw)}
                      >
                        <div className="flex items-center gap-2">
                          {frameworkIcon(fw.frameworkId)}
                          <span className="font-mono text-[0.95rem] font-semibold text-ink">
                            {fw.framework.name}
                          </span>
                        </div>
                        <span className="text-xs leading-snug text-ink-faint">
                          {fw.framework.description}
                        </span>
                        <span className="rounded-control bg-surface-2 px-1.5 py-0.5 text-[0.65rem] font-medium text-ink-faint">
                          v{fw.version}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            )}

          {/* Selection Summary */}
          {canApply && (
            <div className="mt-3 rounded-panel border border-accent/30 bg-accent/5 px-4 py-3.5">
              <div className="mb-2.5 flex flex-wrap items-center gap-2.5 text-sm text-ink-muted">
                <span>{selectedPlatform!.name}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 text-ink-faint"
                />
                <span>{selectedFamily!.name}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-3.5 text-ink-faint"
                />
                <span className="font-semibold text-accent">
                  {selectedDevice!.name}
                </span>
                {selectedFramework && (
                  <>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-3.5 text-ink-faint"
                    />
                    <span
                      className={`rounded-control border px-2 py-0.5 text-xs font-semibold ${frameworkBadgeTone(selectedFramework.frameworkId)}`}
                    >
                      {selectedFramework.framework.name}
                    </span>
                  </>
                )}
              </div>
              <div className="flex gap-4 text-xs text-ink-faint">
                <span>{formatBytes(selectedDevice!.flash)} Flash</span>
                <span>{formatBytes(selectedDevice!.ram)} RAM</span>
                <span>{selectedFamily!.architecture}</span>
              </div>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
