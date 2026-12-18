import React, { useMemo, useState } from 'react';
import { formatMoney, formatMonthLabel, monthKey } from '../utils/formatters.js';

const COLORS = ['#4D1D20', '#266941', '#B26A1D', '#A63434', '#7A4B3A', '#3B6E8C', '#8E6C88', '#4F772D'];

export default function DashboardTab({ movimientos }) {
  const [period, setPeriod] = useState('todos');
  const [catType, setCatType] = useState('Gasto');
  const [ventasMode, setVentasMode] = useState('monto');

  const periodOptions = useMemo(() => {
    const years = new Set();
    const months = new Set();
    (movimientos || []).forEach((m) => {
      const f = String(m.fecha || '');
      if (f.length >= 4) years.add(f.slice(0, 4));
      if (f.length >= 7) months.add(f.slice(0, 7));
    });
    return {
      years: Array.from(years).sort().reverse(),
      months: Array.from(months).sort().reverse(),
    };
  }, [movimientos]);

  const filtered = useMemo(() => {
    return (movimientos || []).filter((m) => {
      if (period === 'todos') return true;
      if (/^\d{4}$/.test(period)) return String(m.fecha || '').startsWith(period);
      return monthKey(m.fecha) === period;
    });
  }, [movimientos, period]);

  const kpis = useMemo(() => {
    let ventas = 0;
    let gastos = 0;
    let muestras = 0;
    let reembolsos = 0;
    filtered.forEach((m) => {
      const amt = Number(m.monto_total || 0);
      if (m.tipo === 'Venta') ventas += amt;
      else if (m.tipo === 'Gasto') gastos += amt;
      else if (m.tipo === 'Muestra' || m.tipo === 'Merma') muestras += amt;
      if (m.estado === 'Por reembolsar') reembolsos += amt;
    });
    return { ventas, gastos, muestras, balance: ventas - gastos, reembolsos };
  }, [filtered]);

  const catBreakdown = useMemo(() => {
    const map = {};
    filtered
      .filter((m) =>
        catType === 'Muestra' ? m.tipo === 'Muestra' || m.tipo === 'Merma' : m.tipo === catType
      )
      .forEach((m) => {
        const key = m.categoria || 'Sin categoría';
        map[key] = (map[key] || 0) + Number(m.monto_total || 0);
      });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filtered, catType]);

  const topStores = useMemo(() => {
    const map = {};
    filtered
      .filter((m) => m.tipo === 'Gasto' && m.tienda)
      .forEach((m) => {
        const k = m.tienda.trim();
        map[k] = (map[k] || 0) + Number(m.monto_total || 0);
      });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [filtered]);

  const ventasByProd = useMemo(() => {
    const map = {};
    filtered
      .filter((m) => m.tipo === 'Venta')
      .forEach((m) => {
        const key = String(m.concepto || 'Venta').startsWith('Pedido:') ? 'Envíos / Pedidos' : m.concepto || 'Otro';
        const val = ventasMode === 'cantidad' ? Math.max(1, Number(m.cantidad || 1)) : Number(m.monto_total || 0);
        map[key] = (map[key] || 0) + val;
      });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [filtered, ventasMode]);

  const monthlyBars = useMemo(() => {
    const map = {};
    filtered.forEach((m) => {
      const mk = monthKey(m.fecha);
      if (!mk) return;
      if (!map[mk]) map[mk] = { mk, ventas: 0, gastos: 0 };
      if (m.tipo === 'Venta') map[mk].ventas += Number(m.monto_total || 0);
      else if (m.tipo === 'Gasto') map[mk].gastos += Number(m.monto_total || 0);
    });
    return Object.values(map).sort((a, b) => a.mk.localeCompare(b.mk));
  }, [filtered]);

  const maxBar = Math.max(1, ...monthlyBars.flatMap((b) => [b.ventas, b.gastos]));
  const totalCat = catBreakdown.reduce((s, [, v]) => s + v, 0);
  const totalVentasProd = ventasByProd.reduce((s, [, v]) => s + v, 0);

  return (
    <section id="tab-dashboard" className="tab-panel active">
      <div className="panel-toolbar">
        <h2>Resumen</h2>
        <div className="filter-inline">
          <label htmlFor="dashMonthFilter">Periodo:</label>
          <select
            id="dashMonthFilter"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="todos">Todos los años</option>
            {periodOptions.years.length > 0 && (
              <optgroup label="Por año">
                {periodOptions.years.map((y) => (
                  <option key={y} value={y}>
                    Año {y}
                  </option>
                ))}
              </optgroup>
            )}
            {periodOptions.months.length > 0 && (
              <optgroup label="Por mes">
                {periodOptions.months.map((m) => (
                  <option key={m} value={m}>
                    {formatMonthLabel(m)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Ventas</span>
          <strong className="kpi-value" style={{ color: 'var(--venta)' }}>
            {formatMoney(kpis.ventas)}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Gastos</span>
          <strong className="kpi-value" style={{ color: 'var(--gasto)' }}>
            {formatMoney(kpis.gastos)}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Balance neto</span>
          <strong
            className="kpi-value"
            style={{ color: kpis.balance >= 0 ? 'var(--venta)' : 'var(--gasto)' }}
          >
            {formatMoney(kpis.balance)}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Muestras / Merma</span>
          <strong className="kpi-value" style={{ color: 'var(--warn)' }}>
            {formatMoney(kpis.muestras)}
          </strong>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Ventas vs. Gastos por mes</h3>
        </div>
        {!monthlyBars.length ? (
          <p className="muted">Sin datos en este periodo.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', minHeight: 190, paddingTop: 18 }}>
              {monthlyBars.map((b) => (
                <div key={b.mk} style={{ minWidth: 82, textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'flex-end', height: 140 }}>
                    <div
                      title={`Ventas: ${formatMoney(b.ventas)}`}
                      style={{
                        width: 28,
                        height: `${Math.max(4, (b.ventas / maxBar) * 130)}px`,
                        background: 'var(--venta)',
                        borderRadius: '6px 6px 0 0',
                      }}
                    />
                    <div
                      title={`Gastos: ${formatMoney(b.gastos)}`}
                      style={{
                        width: 28,
                        height: `${Math.max(4, (b.gastos / maxBar) * 130)}px`,
                        background: 'var(--gasto)',
                        borderRadius: '6px 6px 0 0',
                      }}
                    />
                  </div>
                  <div className="small-note" style={{ marginTop: 6 }}>
                    <strong>{formatMonthLabel(b.mk)}</strong>
                  </div>
                  <div className="muted" style={{ fontSize: '0.72rem' }}>
                    {formatMoney(b.ventas)} / {formatMoney(b.gastos)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-header">
            <h3>Desglose por categoría</h3>
            <select
              className="select-compact"
              value={catType}
              onChange={(e) => setCatType(e.target.value)}
            >
              <option value="Gasto">Gastos</option>
              <option value="Venta">Ventas</option>
              <option value="Muestra">Muestras / Merma</option>
            </select>
          </div>
          {!catBreakdown.length ? (
            <p className="muted">Sin movimientos.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {catBreakdown.map(([name, val], idx) => {
                const pct = totalCat > 0 ? (val / totalCat) * 100 : 0;
                return (
                  <div key={name}>
                    <div className="price-line">
                      <strong>{name}</strong>
                      <span>
                        {formatMoney(val)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div style={{ height: 10, background: '#ECE0CE', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: COLORS[idx % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Ventas por producto</h3>
            <select
              className="select-compact"
              value={ventasMode}
              onChange={(e) => setVentasMode(e.target.value)}
            >
              <option value="monto">Por ganancia ($)</option>
              <option value="cantidad">Por cantidad</option>
            </select>
          </div>
          {!ventasByProd.length ? (
            <p className="muted">Sin ventas en este periodo.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {ventasByProd.map(([name, val], idx) => {
                const pct = totalVentasProd > 0 ? (val / totalVentasProd) * 100 : 0;
                return (
                  <div key={name}>
                    <div className="price-line">
                      <strong>{name}</strong>
                      <span>
                        {ventasMode === 'cantidad' ? `${val} pza` : formatMoney(val)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div style={{ height: 10, background: '#ECE0CE', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: COLORS[(idx + 1) % COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Top 10 tiendas donde más se gastó</h3>
        </div>
        {!topStores.length ? (
          <p className="muted">Aún no hay gastos con tienda registrada.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topStores.map(([store, amt], idx) => (
              <div key={store} className="pendiente-item">
                <span>
                  <strong>#{idx + 1}</strong> {store}
                </span>
                <strong>{formatMoney(amt)}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
