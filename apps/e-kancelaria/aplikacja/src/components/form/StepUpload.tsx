// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useCallback, useRef } from "react";
import { Upload, X, FileText, Camera, FileSearch, Info } from "lucide-react";
import { ROZSZERZENIA_PLIKOW_ZGLOSZENIA, wybierzPlikiZgloszenia } from "./pliki-zgloszenia";

interface UploadedFile {
  file: File;
  description: string;
}

interface StepUploadProps {
  files: UploadedFile[];
  onFilesChange: (files: UploadedFile[]) => void;
  /** Pliki wybrane z przestrzeni konta: są liczone razem z plikami sprawy. */
  plikowZKonta?: number;
}

/**
 * Krok dokumentów (audyt 30.05.2026): oznaczony jako opcjonalny, z podpowiedzią „Nie masz dokumentu?”,
 * przyciskiem zdjęcia z aparatu (capture="environment") i wyjaśnieniem, dlaczego dokument poprawia analizę.
 */
export default function StepUpload({ files, onFilesChange, plikowZKonta = 0 }: StepUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback(
    (newFiles: FileList | File[]) => {
      const zajete = [...files.map((f) => f.file), ...Array.from({ length: plikowZKonta }, () => ({ size: 0 }))];
      const { przyjete, bledy } = wybierzPlikiZgloszenia(zajete, Array.from(newFiles));
      setError(bledy.length ? bledy.join(" · ") : null);
      if (przyjete.length > 0) {
        onFilesChange([...files, ...przyjete.map((file) => ({ file, description: "" }))]);
      }
    },
    [files, onFilesChange, plikowZKonta]
  );

  const removeFile = (index: number) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  const updateDescription = (index: number, desc: string) => {
    const updated = [...files];
    updated[index] = { ...updated[index], description: desc };
    onFilesChange(updated);
  };

  return (
    <div>
      <div className="flex items-baseline gap-2 mb-1">
        <h2 className="text-xl md:text-2xl font-bold font-display">
          Wgraj dokumenty
        </h2>
        <span className="text-xs uppercase tracking-wide text-[var(--color-text-muted)] font-semibold">
          Opcjonalnie
        </span>
      </div>
      <p className="text-sm text-[var(--color-text-secondary)] mb-5">
        Pismo z sądu, umowa, wezwanie, korespondencja — wgranie dokumentów
        znacząco poprawia jakość analizy. Możesz też pominąć ten krok i opisać
        sprawę słownie.
      </p>

      {/* Wartość uploadu — buduje zaufanie do dlaczego warto */}
      <div className="mb-5 p-3 rounded-[var(--radius-input)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-brand-primary)]/15 flex items-start gap-2">
        <Info size={14} className="mt-0.5 shrink-0 text-[var(--color-brand-primary)]" />
        <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
          <strong className="text-[var(--color-text-primary)]">Dlaczego warto wgrać?</strong>{" "}
          Z dokumentem otrzymujesz konkretną analizę z odwołaniem do treści —
          bez dokumentu analiza opiera się tylko na Twoim opisie.
        </p>
      </div>

      {/* Mobile-first action buttons (przed drop zone) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-sm font-semibold hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-brand-subtle)] transition-colors"
        >
          <FileSearch size={16} className="text-[var(--color-brand-primary)]" />
          Wybierz z dysku
        </button>
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[var(--radius-button)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] text-sm font-semibold hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-brand-subtle)] transition-colors"
        >
          <Camera size={16} className="text-[var(--color-brand-primary)]" />
          Zrób zdjęcie telefonem
        </button>
      </div>

      <input
        ref={fileInputRef}
        aria-label="Wybierz pliki z dysku"
        type="file"
        multiple
        accept={ROZSZERZENIA_PLIKOW_ZGLOSZENIA}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        aria-label="Zrób zdjęcie dokumentu"
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Drop zone — secondary, dla desktop drag&drop */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`hidden sm:block border-2 border-dashed rounded-[var(--radius-card)] p-6 text-center cursor-pointer transition-colors ${
          dragOver
            ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]"
            : "border-[var(--color-border-default)] hover:border-[var(--color-brand-primary)]"
        }`}
      >
        <Upload
          size={24}
          className="mx-auto mb-2 text-[var(--color-text-muted)]"
        />
        <p className="text-xs text-[var(--color-text-muted)]">
          ...lub przeciągnij pliki tutaj &middot; PDF, JPG, PNG, DOC, DOCX, TXT &middot; max 20 MB
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[var(--color-error)] mt-2">{error}</p>
      )}

      {/* File counter & total size */}
      {files.length > 0 && (
        <div className="mt-3 flex items-center justify-between text-xs text-[var(--color-text-muted)]">
          <span>{files.length + plikowZKonta} plików</span>
          <span>
            {(files.reduce((s, f) => s + f.file.size, 0) / (1024 * 1024)).toFixed(1)} MB łącznie
          </span>
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="mt-4 space-y-3">
          {files.map((f, i) => (
            <div
              key={i}
              className="flex items-start gap-3 p-3 rounded-[var(--radius-input)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"
            >
              <FileText
                size={20}
                className="text-[var(--color-brand-primary)] mt-0.5 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{f.file.name}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {f.file.size < 1024 * 1024
                    ? `${(f.file.size / 1024).toFixed(0)} KB`
                    : `${(f.file.size / (1024 * 1024)).toFixed(1)} MB`}
                </p>
                <input
                  type="text"
                  aria-label="Opis dokumentu"
                  placeholder="Opis dokumentu (opcjonalnie)"
                  value={f.description}
                  onChange={(e) => updateDescription(i, e.target.value)}
                  className="mt-1 w-full px-2 py-1 text-xs rounded border border-[var(--color-border-subtle)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                />
              </div>
              <button
                onClick={() => removeFile(i)}
                className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-error)]"
                aria-label={`Usuń ${f.file.name}`}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Skip helper — wyraźna alternatywa dla użytkowników bez dokumentu */}
      {files.length === 0 && (
        <div className="mt-5 p-4 rounded-[var(--radius-input)] bg-[var(--color-bg-surface-2)] border border-[var(--color-border-subtle)]">
          <p className="text-xs text-[var(--color-text-secondary)] text-center">
            <strong className="text-[var(--color-text-primary)]">Nie masz dokumentu?</strong>{" "}
            Nic nie szkodzi — podaj niżej adres e-mail, zaznacz zgody i kliknij <span className="font-semibold text-[var(--color-brand-primary)]">„Wybierz pakiet”</span> u dołu strony. Sprawę opisałeś już słownie w poprzednim kroku.
          </p>
        </div>
      )}
    </div>
  );
}
