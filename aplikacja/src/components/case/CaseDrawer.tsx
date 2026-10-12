"use client";

/**
 * CaseDrawer — logika + struktura
 * Cały wygląd (kolory, animacje, spacing) → CaseDrawer.module.css
 */

import { useRef, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Check, Zap, Sparkles, User, Upload, FileText, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import styles from "./CaseDrawer.module.css";
import { useCaseContext } from "@/context/CaseContext";
import { BASE_PLANS, ADDONS } from "@/data/plans";
import { adresKreatoraZKoszyka } from "./koszyk-do-kreatora";
import { ROZSZERZENIA_PLIKOW_ZGLOSZENIA } from "@/components/form/pliki-zgloszenia";
import CenaNetto from "@/components/ui/CenaNetto";
import { kwotaZGroszami, rozbicieVat, STAWKA_VAT_PROC } from "@/lib/vat";

// Mapowanie iconId → komponent Lucide
const ICON_MAP = { zap: Zap, sparkles: Sparkles, user: User } as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CaseDrawer() {
  const router = useRouter();
  const {
    plan, selectedAddons, files, isDrawerOpen,
    totalZl, itemCount, overageCost,
    setPlan, toggleAddon, addFiles, removeFile, closeDrawer,
  } = useCaseContext();

  const [expandedAddon, setExpandedAddon] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((list: FileList | null) => {
    if (list) addFiles(Array.from(list));
  }, [addFiles]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleGoToForm = () => {
    closeDrawer();
    router.push(adresKreatoraZKoszyka());
  };

  const vat = rozbicieVat(totalZl * 100);

  return (
    <>
      {/* Overlay */}
      <div
        className={styles.overlay}
        data-open={String(isDrawerOpen)}
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className={styles.panel}
        data-open={String(isDrawerOpen)}
        role="dialog"
        aria-modal="true"
        aria-label="Twoja sprawa"
      >
        {/* ── Header ──────────────────────────────────────────── */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.title}>Twoja sprawa</span>
            {itemCount > 0 && (
              <span className={styles.badge}>{itemCount}</span>
            )}
          </div>
          <button className={styles.closeBtn} onClick={closeDrawer} aria-label="Zamknij">
            <X size={20} />
          </button>
        </div>

        {/* ── Scrollable body ──────────────────────────────────── */}
        <div className={styles.body}>

          {/* Pakiet bazowy */}
          <section className={styles.section}>
            <p className={styles.sectionLabel}>Pakiet bazowy</p>
            <div className={styles.planList}>
              {BASE_PLANS.map(p => {
                const isSelected = plan.id === p.id;
                const isGold = p.color === "gold";
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={styles.planBtn}
                    data-selected={String(isSelected)}
                    aria-pressed={isSelected}
                    data-gold={String(isGold)}
                    onClick={() => setPlan(p.id)}
                  >
                    <div className={styles.planRow}>
                      <div className={styles.planRowLeft}>
                        <div
                          className={styles.radio}
                          data-selected={String(isSelected)}
                          data-gold={String(isGold)}
                          aria-hidden="true"
                        >
                          {isSelected && <Check size={9} strokeWidth={3.5} />}
                        </div>
                        <div className={styles.planMeta}>
                          <div className={styles.planNameRow}>
                            <span className={styles.planName}>{p.name}</span>
                            {p.badge && (
                              <span
                                className={styles.planBadge}
                                data-gold={String(isGold)}
                              >
                                {p.badge}
                              </span>
                            )}
                          </div>
                          <p className={styles.planTagline}>
                            {p.tagline} · do {p.docLimit.pages} str. / {p.docLimit.mb} MB
                          </p>
                        </div>
                      </div>
                      <CenaNetto kwota={`${p.price} zł`} className={styles.planPrice} zlota={isGold} />
                    </div>

                    {/* Rozwinięte features po wyborze */}
                    {isSelected && (
                      <ul className={styles.planFeatures}>
                        {p.features.map(f => (
                          <li key={f} className={styles.planFeatureItem}>
                            <Check size={10} className={styles.planFeatureIcon} />
                            {f}
                          </li>
                        ))}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Opcje rozszerzające */}
          {plan.addonsAllowed.length > 0 && (
            <section className={styles.section}>
              <p className={styles.sectionLabel}>Opcje rozszerzające</p>
              <div className={styles.addonList}>
                {ADDONS.filter(a => plan.addonsAllowed.includes(a.id)).map(addon => {
                  const isSelected = selectedAddons.some(a => a.id === addon.id);
                  const isExpanded = expandedAddon === addon.id;
                  const Icon = ICON_MAP[addon.iconId];
                  return (
                    <div
                      key={addon.id}
                      className={styles.addonItem}
                      data-selected={String(isSelected)}
                    >
                      <div className={styles.addonRow}>
                        {/* Checkbox */}
                        <button
                          className={styles.addonCheckbox}
                          data-selected={String(isSelected)}
                          onClick={() => toggleAddon(addon.id)}
                          aria-pressed={isSelected}
                          aria-label={`${isSelected ? "Usuń" : "Dodaj"} ${addon.name}`}
                        >
                          {isSelected && <Check size={10} strokeWidth={3.5} />}
                        </button>

                        {/* Info */}
                        <button type="button" className={styles.addonInfo} onClick={() => toggleAddon(addon.id)} aria-pressed={isSelected}>
                          <div className={styles.addonNameRow}>
                            <Icon size={13} className={styles.addonIcon} />
                            <span className={styles.addonName}>{addon.name}</span>
                            <span className={styles.addonLabel}>{addon.label}</span>
                          </div>
                          <p className={styles.addonTagline}>{addon.tagline}</p>
                        </button>

                        {/* Price + expand */}
                        <div className={styles.addonRight}>
                          <CenaNetto kwota={`+${addon.price} zł`} className={styles.addonPrice} />
                          <button
                            className={styles.addonExpandBtn}
                            onClick={() => setExpandedAddon(isExpanded ? null : addon.id)}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? "Zwiń" : "Rozwiń"} opis: ${addon.name}`}
                          >
                            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </button>
                        </div>
                      </div>

                      {/* Szczegóły (rozwinięte) */}
                      {isExpanded && (
                        <ul className={styles.addonDetails}>
                          {addon.features.map(f => (
                            <li key={f} className={styles.addonDetailItem}>
                              <Check size={10} className={styles.addonDetailIcon} />
                              {f}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Dokumenty */}
          <section className={styles.section}>
            <p className={styles.sectionLabel}>Dokumenty</p>

            <div
              className={styles.dropZone}
              data-dragging={String(isDragging)}
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={e => {
                if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                e.preventDefault();
                fileInputRef.current?.click();
              }}
              role="button"
              tabIndex={0}
              aria-label="Dodaj pliki do sprawy (PDF, DOC, DOCX, JPG, PNG, do 20 MB)"
            >
              <Upload size={22} className={styles.dropZoneIcon} />
              <p className={styles.dropZoneText}>Przeciągnij pliki lub kliknij</p>
              <p className={styles.dropZoneHint}>PDF, DOC, DOCX, JPG, PNG · max 20 MB</p>
              <input
                ref={fileInputRef}
                aria-label="Dołącz plik do sprawy"
                type="file"
                multiple
                accept={ROZSZERZENIA_PLIKOW_ZGLOSZENIA}
                style={{ display: "none" }}
                onChange={e => handleFiles(e.target.files)}
              />
            </div>

            {files.length > 0 && (
              <ul className={styles.fileList}>
                {files.map((f, idx) => (
                  <li key={idx} className={styles.fileItem}>
                    <FileText size={15} className={styles.fileIcon} />
                    <div className={styles.fileInfo}>
                      <p className={styles.fileName}>{f.name}</p>
                      <p className={styles.fileSize}>{formatBytes(f.size)}</p>
                    </div>
                    <button
                      className={styles.fileRemove}
                      onClick={() => removeFile(idx)}
                      aria-label={`Usuń ${f.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

        </div>

        {/* ── Footer: Podsumowanie + CTA ──────────────────────── */}
        <div className={styles.footer}>
          <div className={styles.priceBreakdown}>
            <div className={styles.priceRow}>
              <span className={styles.priceLabel}>{plan.name}</span>
              <span className={styles.priceValue}>{plan.price} zł netto</span>
            </div>

            {selectedAddons.map(addon => (
              <div key={addon.id} className={styles.priceRow}>
                <span className={styles.priceLabel}>{addon.name}</span>
                <span className={styles.priceValue}>+{addon.price} zł netto</span>
              </div>
            ))}

            {overageCost > 0 && (
              <div className={`${styles.priceRow} ${styles.priceRowOverage}`}>
                <span>
                  <span className={styles.overageDot} />
                  Nadwyżka dokumentów
                </span>
                <span>+{overageCost} zł netto</span>
              </div>
            )}

            <div className={styles.priceRow}>
              <span className={styles.priceLabel}>Razem netto</span>
              <span className={styles.priceValue}>{kwotaZGroszami(vat.nettoGr)}</span>
            </div>
            <div className={styles.priceRow}>
              <span className={styles.priceLabel}>VAT {STAWKA_VAT_PROC}%</span>
              <span className={styles.priceValue}>{kwotaZGroszami(vat.vatGr)}</span>
            </div>
            <div className={styles.totalRow}>
              <span className={styles.totalLabel}>Do zapłaty (brutto)</span>
              <span className={styles.totalAmount}>{kwotaZGroszami(vat.bruttoGr)}</span>
            </div>
          </div>

          <button className={styles.ctaButton} onClick={handleGoToForm}>
            Złóż sprawę &rarr;
          </button>

          <p className={styles.backRow}>
            lub{" "}
            <button className={styles.backLink} onClick={closeDrawer}>
              wróć do zakupów
            </button>
          </p>
        </div>
      </div>
    </>
  );
}
