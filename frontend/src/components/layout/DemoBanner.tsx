import React from 'react'
import { RotateCcw } from 'lucide-react'
import { resetDemo } from '../../services/demoProductApi.ts'

export const DemoBanner: React.FC = () => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-white px-4 py-2.5 text-[13px] text-slate-600">
    <p>
      <span className="font-semibold text-dark-blue">Demo with sample data.</span> Try anything: changes are saved only
      in this browser.
    </p>
    <button
      type="button"
      onClick={resetDemo}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-primary transition-colors hover:bg-surface cursor-pointer"
    >
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      Reset demo
    </button>
  </div>
)
