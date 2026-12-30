// Big pill search bar with a popup that shows matching files as you type.
import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import FileTypeIcon from '../FileTypeIcon.jsx';
import { SearchIcon, CloseIcon } from '../Icons.jsx';
import useClickOutside from '../../hooks/useClickOutside.js';
import { getDriveFiles } from '../../services/driveService.js';
import { friendlyType } from '../../utils/fileTypes.js';
import { formatShortDate } from '../../utils/format.js';

export default function DriveSearch({ value, onSubmit, onOpenFolder }) {
  const [text, setText] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(-1); // keyboard-highlighted row
  const ref = useRef(null);
  const requestId = useRef(0);

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  // Keep the box in sync when the page clears the search (e.g. menu click).
  useEffect(() => setText(value || ''), [value]);

  // Fetch suggestions 300 ms after the user stops typing.
  useEffect(() => {
    const term = text.trim();
    if (!term) {
      setResults([]);
      setError('');
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    const id = ++requestId.current;
    const t = setTimeout(async () => {
      try {
        const data = await getDriveFiles({ search: term, pageSize: 8 });
        if (id !== requestId.current) return;
        setResults(data.files);
        setError('');
      } catch (err) {
        if (id === requestId.current) setError(err.message);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(() => setActive(-1), [results]);

  const choose = (file) => {
    setOpen(false);
    if (file.isFolder) {
      onOpenFolder(file);
    } else if (file.webViewLink) {
      window.open(file.webViewLink, '_blank', 'noreferrer');
    }
  };

  const submit = () => {
    setOpen(false);
    onSubmit(text.trim());
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && results[active]) choose(results[active]);
      else submit();
    }
  };

  const showPopup = open && text.trim();

  return (
    <div ref={ref} className="relative">
      <div
        className={`flex items-center gap-3 px-4 py-2.5 transition-shadow ${
          showPopup
            ? 'rounded-t-3xl bg-white shadow-lg ring-1 ring-slate-200'
            : 'rounded-full bg-slate-100 focus-within:bg-white focus-within:shadow-md focus-within:ring-1 focus-within:ring-slate-200'
        }`}
      >
        <SearchIcon width={20} height={20} className="shrink-0 text-slate-500" />
        <input
          type="text"
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          maxLength={100}
          placeholder="Search in Drive"
          className="w-full bg-transparent text-base text-slate-800 placeholder:text-slate-500 focus:outline-none"
          aria-label="Search in Drive"
          role="combobox"
          aria-expanded={Boolean(showPopup)}
        />
        {text && (
          <button
            onClick={() => { setText(''); onSubmit(''); }}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-200"
            aria-label="Clear search"
          >
            <CloseIcon width={18} height={18} />
          </button>
        )}
      </div>

      {showPopup && (
        <div className="absolute inset-x-0 top-full z-40 overflow-hidden rounded-b-3xl border-t border-slate-200 bg-white pb-2 shadow-lg ring-1 ring-slate-200">
          {loading && results.length === 0 && (
            <p className="px-5 py-4 text-sm text-slate-500">Searching…</p>
          )}
          {error && <p className="px-5 py-4 text-sm text-red-700">❌ {error}</p>}
          {!loading && !error && results.length === 0 && (
            <p className="px-5 py-4 text-sm text-slate-500">No files found for “{text.trim()}”.</p>
          )}

          {results.map((file, i) => (
            <button
              key={file.id}
              onClick={() => choose(file)}
              onMouseEnter={() => setActive(i)}
              className={`flex w-full items-center gap-4 px-5 py-2.5 text-left ${active === i ? 'bg-slate-100' : ''}`}
            >
              <FileTypeIcon mimeType={file.mimeType} size={20} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-slate-800">{highlight(file.name, text.trim())}</p>
                <p className="truncate text-xs text-slate-500">
                  {friendlyType(file.mimeType)}
                  {file.owner && ` · ${file.ownedByMe ? 'Me' : file.owner}`}
                </p>
              </div>
              <span className="shrink-0 text-xs text-slate-500">{formatShortDate(file.modifiedTime)}</span>
            </button>
          ))}

          {results.length > 0 && (
            <button
              onClick={submit}
              className="mt-1 w-full border-t border-slate-100 px-5 pt-3 pb-1 text-left text-sm font-medium text-indigo-600 hover:underline"
            >
              See all results for “{text.trim()}” →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Bold the part of the name that matches the search text.
function highlight(name, term) {
  const i = name.toLowerCase().indexOf(term.toLowerCase());
  if (!term || i < 0) return name;
  return (
    <>
      {name.slice(0, i)}
      <span className="font-semibold">{name.slice(i, i + term.length)}</span>
      {name.slice(i + term.length)}
    </>
  );
}
