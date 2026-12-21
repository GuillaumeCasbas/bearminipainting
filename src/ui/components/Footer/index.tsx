import { appVersion } from '@/ui/version';

export function Footer() {
  return (
    <footer className="mt-10 pt-4 text-center text-sm text-muted shrink-0">
      <p>MiniPaint {appVersion}</p>
    </footer>
  );
}
