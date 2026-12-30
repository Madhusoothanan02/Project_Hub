import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { PAGE_THEMES } from '../../config/pages.ts';
import type { PageId } from '../../types.ts';

interface PageHeaderProps {
  pageId: PageId;
  title?: string;
  subtitle?: string;
  breadcrumbs: Array<{ label: string; page?: PageId }>;
  onNavigate: (page: PageId) => void;
  onBack?: () => void;
  action?: ReactNode;
}

export function PageHeader({
  pageId,
  title,
  subtitle,
  breadcrumbs,
  onNavigate,
  onBack,
  action,
}: PageHeaderProps) {
  const theme = PAGE_THEMES[pageId];
  return (
    <section className={`bg-gradient-to-r ${theme.gradient} text-white`}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="flex flex-wrap items-center gap-3 text-xs text-blue-100/90">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-2.5 py-1 font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((crumb, idx) => (
              <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-white/50" />}
                {crumb.page ? (
                  <button
                    type="button"
                    onClick={() => onNavigate(crumb.page!)}
                    className="cursor-pointer transition-colors hover:text-white whitespace-nowrap"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className="font-medium text-white whitespace-nowrap">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        </div>

        <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
              {title || theme.title}
            </h1>
            <p className="mt-2 font-subtitle text-sm leading-relaxed text-blue-100 sm:text-base">
              {subtitle || theme.subtitle}
            </p>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </div>
    </section>
  );
}
