import { useState } from 'react';
import { Cpu, Database, Globe, Layers, Shield, Smartphone, Sparkles, Wifi, Wrench } from 'lucide-react';
import type { ProjectCategory } from '../../types.ts';

interface ProjectArtworkProps {
  title: string;
  category: ProjectCategory;
  imageUrl?: string;
  accentColor?: string;
  className?: string;
}

const CATEGORY_VISUALS: Record<
  ProjectCategory,
  { from: string; to: string; icon: typeof Cpu }
> = {
  AI: { from: '#0b1b36', to: '#1d4ed8', icon: Sparkles },
  'Machine Learning': { from: '#1e1b4b', to: '#4f46e5', icon: Database },
  Web: { from: '#082f49', to: '#0284c7', icon: Globe },
  App: { from: '#500724', to: '#db2777', icon: Smartphone },
  IoT: { from: '#042f2e', to: '#0d9488', icon: Wifi },
  Cybersecurity: { from: '#0f172a', to: '#0369a1', icon: Shield },
  'Data Science': { from: '#064e3b', to: '#0f766e', icon: Database },
  Cloud: { from: '#172554', to: '#2563eb', icon: Layers },
  Robotics: { from: '#0b1b36', to: '#1e40af', icon: Cpu },
  Hardware: { from: '#451a03', to: '#b45309', icon: Wrench },
  'Final Year': { from: '#1e3a8a', to: '#0284c7', icon: Layers },
};

export function ProjectArtwork({
  title,
  category,
  imageUrl,
  className = 'aspect-[4/3]',
}: ProjectArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const visual = CATEGORY_VISUALS[category] || CATEGORY_VISUALS.Web;
  const Icon = visual.icon;

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 text-white ${className}`}
      style={{
        background: `linear-gradient(135deg, ${visual.from} 0%, ${visual.to} 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 320 220"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        fill="none"
      >
        <circle cx="270" cy="40" r="88" stroke="white" strokeWidth="1" />
        <circle cx="270" cy="40" r="54" stroke="white" strokeWidth="1" strokeDasharray="4 6" />
        <path d="M0 168 L90 120 L180 156 L320 88" stroke="white" strokeWidth="1.2" />
        <path d="M0 198 L120 148 L220 182 L320 126" stroke="white" strokeWidth="0.8" />
        <circle cx="90" cy="120" r="3.5" fill="white" />
        <circle cx="180" cy="156" r="3.5" fill="white" />
        <circle cx="220" cy="182" r="2.5" fill="white" />
      </svg>

      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
        <Icon className="h-5 w-5 text-white" />
      </div>

      <div className="relative">
        <p className="font-subtitle text-xs font-medium tracking-wide text-blue-100">
          {category} Blueprint
        </p>
        <p className="mt-1 line-clamp-2 font-heading text-base font-semibold leading-snug text-white">
          {title}
        </p>
      </div>
    </div>
  );
}
