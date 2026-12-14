import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CodeBlock({ title, language = 'sql', code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="code-panel">
      <div className="code-header">
        <span>
          {title} <span style={{ opacity: 0.55, marginLeft: 8 }}>[{language.toUpperCase()}]</span>
        </span>
        <button type="button" className="copy-btn" onClick={handleCopy}>
          {copied ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="code-body">
        <code>{code}</code>
      </pre>
    </div>
  );
}
