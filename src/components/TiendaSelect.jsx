import React, { useMemo, useRef, useState } from 'react';

export default function TiendaSelect({
  value,
  onChange,
  options = [],
  placeholder = "Ej. Sam's Club, Teresita...",
  id,
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = String(value || '').trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, value]);

  const exactExists = useMemo(() => {
    const q = String(value || '').trim().toLowerCase();
    return Boolean(q && options.some((opt) => opt.toLowerCase() === q));
  }, [options, value]);

  const handleSelect = (opt) => {
    onChange(opt);
    setOpen(false);
  };

  return (
    <div style={{ position: 'relative' }}>
      <div className="inline-input-btn-row" style={{ gap: 6 }}>
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
          placeholder={placeholder}
          autoComplete="off"
        />
        <button
          type="button"
          className="btn-outline btn-sm"
          style={{ minWidth: 44, padding: '8px 10px' }}
          aria-label="Mostrar tiendas y proveedores"
          onMouseDown={(e) => {
            e.preventDefault();
            if (open) {
              setOpen(false);
            } else {
              setOpen(true);
              inputRef.current?.focus();
            }
          }}
        >
          ▾
        </button>
      </div>

      {open && (filtered.length > 0 || (value.trim() && !exactExists) || options.length === 0) && (
        <div
          role="listbox"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 40,
            maxHeight: 230,
            overflowY: 'auto',
            background: '#FFFDF9',
            border: '2px solid #C9B298',
            borderRadius: 10,
            boxShadow: '0 10px 26px rgba(77, 29, 32, 0.16)',
            padding: 4,
          }}
        >
          {filtered.map((opt) => (
            <button
              key={opt}
              type="button"
              role="option"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(opt);
              }}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 8,
                border: 'none',
                background:
                  String(value || '').trim().toLowerCase() === opt.toLowerCase()
                    ? '#F3E6E3'
                    : 'transparent',
                color: '#241213',
                fontWeight: 600,
                fontSize: '0.96rem',
                cursor: 'pointer',
              }}
            >
              🏪 {opt}
            </button>
          ))}

          {value.trim() && !exactExists && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(value.trim());
              }}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 8,
                border: 'none',
                background: '#FAF4EA',
                color: '#4D1D20',
                fontWeight: 700,
                fontSize: '0.94rem',
                cursor: 'pointer',
                borderTop: filtered.length > 0 ? '1px solid #E2D3BE' : 'none',
              }}
            >
              ＋ Usar nueva: &ldquo;{value.trim()}&rdquo;
            </button>
          )}

          {options.length === 0 && !value.trim() && (
            <div className="muted small-note" style={{ padding: '10px 12px' }}>
              Escribe el nombre de la tienda para guardarla como opción.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
