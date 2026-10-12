import type { AnalysisLayer } from "@/types";

interface AnalysisLayersProps {
  layers: AnalysisLayer[];
}

export default function AnalysisLayers({ layers }: AnalysisLayersProps) {
  return (
    <div className="mb-8">
      <h3
        className="text-lg font-semibold mb-4 font-display"
      >
        Warstwy analizy
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {layers.map((layer, i) => (
          <div
            key={`${layer.name}-${i}`}
            className="p-4 rounded-[var(--radius-card)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]"
          >
            <h4 className="text-sm font-semibold text-[var(--color-brand-primary)] mb-2">
              {layer.name}
            </h4>
            <p className="text-xs text-[var(--color-text-muted)]">
              {(Array.isArray(layer.items) ? layer.items : []).join(" · ")}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
