import aboutContent from '../about/ABOUT.md?raw';
import { RenderMarkdown } from '@/ui/components/RenderMarkdown';

export function AboutPage() {
  return (
    <div className="bg-surface rounded-2xl border border-line p-5 md:p-8">
      <RenderMarkdown content={aboutContent} />
    </div>
  );
}
