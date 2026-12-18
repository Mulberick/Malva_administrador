import React, { useMemo, useState } from 'react';
import { formatMoney, formatMonthLabel, monthKey } from '../utils/formatters.js';

export default function MesesTab({ pagosMeses, onToggleCuota, hasPendingQueue }) {
  const [filter, setFilter] = useState('pendientes');
  const [selectedMonth, setSelectedMonth] = useState('todos');

  const months = useMemo(() => {
    const set = new Set();
    (pagosMeses || []).forEach((c) => {
      const mk = monthKey(c.fecha_cobro);
      if (mk) set.add(mk);
    });
    return Array.from(set).sort();
  }, [pagosMeses]);

  const rows = useMemo(() => {
    return (pagosMeses || [])
      .filter((c) => {
        if (filter === 'pendientes' && c.pagada) return false;
        if (filter === 'pagadas' && !c.pagada) return false;
        if (selectedMonth !== 'todos' && monthKey(c.fecha_cobro) !== selectedMonth) return false;
        return true;
      })
      .sort((a, b) => String(a.fecha_cobro || '').localeCompare(String(b.fecha_cobro || '')));
  }, [pagosMeses, filter, selectedMonth]);

  const pendingTotal = rows
    .filter((c) => !c.pagada)
    .reduce((s, c) => s + Number(c.monto_cuota || 0), 0);

  return (
    <section id="tab-meses" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Pagos a Meses</h2>
        <div className="filter-inline">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="pendientes">Solo pendientes</option>
            <option value="pagadas">Solo pagadas</option>
            <option value="todas">Todas</option>
          </select>
          <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
            <option value="todos">Todos los meses</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Calendario de cuotas</h3>
          <span className="muted">
            Pendiente en vista: <strong>{formatMoney(pendingTotal)}</strong>
          </span>
        </div>

        <div className="table-wrap desktop-only-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha cobro</th>
                <th>Tipo</th>
                <th>Concepto</th>
                <th>Responsable</th>
                <th>Cuota</th>
                <th>Monto</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {!rows.length ? (
                <tr>
                  <td colSpan={8} className="muted">
                    No hay cuotas en esta vista.
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id_cuota}>
                    <td>{c.fecha_cobro}</td>
                    <td>{c.tipo}</td>
                    <td>{c.concepto}</td>
                    <td>{c.responsable}</td>
                    <td>{c.numero_cuota}</td>
                    <td>
                      <strong>{formatMoney(c.monto_cuota)}</strong>
                    </td>
                    <td>
                      <span className={`badge ${c.pagada ? 'badge-venta' : 'badge-warn'}`}>
                        {c.pagada ? 'Pagada' : 'Pendiente'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        disabled={hasPendingQueue}
                        onClick={() => onToggleCuota(c)}
                      >
                        {c.pagada ? 'Desmarcar' : '✓ Pagada'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="ingredients-cards mobile-only-cards">
          {!rows.length ? (
            <p className="muted">No hay cuotas en esta vista.</p>
          ) : (
            rows.map((c) => (
              <div key={c.id_cuota} className="ing-card">
                <div className="ing-card-top">
                  <strong>{c.concepto}</strong>
                  <strong>{formatMoney(c.monto_cuota)}</strong>
                </div>
                <div className="ing-card-meta">
                  <span>
                    {c.fecha_cobro} · {c.numero_cuota} · {c.responsable}
                  </span>
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    disabled={hasPendingQueue}
                    onClick={() => onToggleCuota(c)}
                  >
                    {c.pagada ? 'Pagada' : '✓ Marcar'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
