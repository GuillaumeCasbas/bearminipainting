import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProjectStore } from '@/ui/stores/projectStore';
import { Modal } from '@/ui/components/Modal';

export function SettingsPage() {
  const { exportData, importData, addToast } = useProjectStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const buildExportFilename = (): string => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    return `minipaint-export-${date}.json`;
  };

  const handleExport = async () => {
    try {
      const rawData = await exportData();
      const blob = new Blob([rawData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = buildExportFilename();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      addToast('success', 'Data exported successfully');
    } catch {
      addToast('error', 'Failed to export data');
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setPendingFile(file);
  };

  const cancelImport = () => {
    setPendingFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const readFile = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });

  const confirmImport = async () => {
    if (!pendingFile) return;
    setIsImporting(true);
    try {
      const rawData = await readFile(pendingFile);
      const success = await importData(rawData);
      if (success) {
        addToast('success', 'Data imported successfully');
      }
    } catch {
      addToast('error', 'Failed to import data');
    } finally {
      setIsImporting(false);
      cancelImport();
    }
  };

  return (
    <div>
      <nav className="text-base mb-4" aria-label="Breadcrumb">
        <ol className="list-none p-0 inline-flex">
          <li className="flex items-center">
            <Link to="/" className="font-medium text-project hover:underline">
              Projects
            </Link>
            <span className="mx-2 text-muted">{'>'}</span>
          </li>
          <li>
            <span className="text-muted">Settings</span>
          </li>
        </ol>
      </nav>

      <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink mb-6">Settings</h1>

      {/* Export section */}
      <section className="bg-surface rounded-2xl border border-line p-5 mb-4">
        <h2 className="text-xl font-bold tracking-tight text-ink mb-2">Export data</h2>
        <p className="text-base text-muted mb-4">
          Download all your painting data (projects, units and todos) as a JSON file, so you can
          keep a backup or restore it on another device or browser.
        </p>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center min-h-11 px-4 rounded-lg text-base font-semibold text-white bg-ink hover:bg-stone-800 transition-colors"
        >
          Export data
        </button>
      </section>

      {/* Import section */}
      <section className="bg-surface rounded-2xl border border-line p-5">
        <h2 className="text-xl font-bold tracking-tight text-ink mb-2">Import data</h2>
        <p className="text-base text-muted mb-4">
          Restore your painting data from a previously exported JSON backup file.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Choose a JSON file to import"
          onChange={handleFileChange}
          className="block w-full text-sm text-gray-500 file:mr-4 file:min-h-11 file:px-4 file:rounded-lg file:border-0 file:text-base file:font-semibold file:bg-project-soft file:text-project hover:file:bg-blue-100"
        />
      </section>

      {/* Import confirmation modal */}
      <Modal isOpen={pendingFile !== null} onClose={cancelImport} title="Confirm import">
        <p className="text-gray-700 mb-2">
          You are about to import <span className="font-medium">{pendingFile?.name}</span>.
        </p>
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <p className="text-sm text-red-700">
            Warning: ALL your current data will be replaced by the file's data. This action cannot
            be undone.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={isImporting}
            onClick={confirmImport}
            className="min-h-11 px-4 rounded-lg bg-danger text-base font-semibold text-white hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Replace all data
          </button>
          <button
            type="button"
            disabled={isImporting}
            onClick={cancelImport}
            className="min-h-11 px-4 rounded-lg border border-line bg-surface text-base font-medium text-ink hover:bg-ground disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
}
