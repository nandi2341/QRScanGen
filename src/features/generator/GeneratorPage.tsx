import React, { useState } from 'react';
import { ContentTypeForm } from './ContentTypeForm';
import { CodePreview } from './CodePreview';
import { QrStylePicker } from './QrStylePicker';
import { TemplateManager } from './TemplateManager';
import { BatchGenerator } from './BatchGenerator';

export const GeneratorPage: React.FC = () => {
  const [mode, setMode] = useState<'single' | 'batch'>('single');

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div role="group" aria-label="Generator mode" className="flex w-full max-w-sm gap-1 rounded-2xl border border-slate-800 bg-slate-900 p-1">
        <button
          type="button"
          aria-pressed={mode === 'single'}
          onClick={() => setMode('single')}
          className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            mode === 'single' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Single code
        </button>
        <button
          type="button"
          aria-pressed={mode === 'batch'}
          onClick={() => setMode('batch')}
          className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            mode === 'batch' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Batch from CSV
        </button>
      </div>

      {mode === 'single' ? (
        <>
          <TemplateManager />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <ContentTypeForm />
              <QrStylePicker />
            </div>

            <div>
              <CodePreview />
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-6">
          <QrStylePicker />
          <BatchGenerator />
        </div>
      )}
    </div>
  );
};

export default GeneratorPage;
