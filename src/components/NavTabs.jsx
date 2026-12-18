import React from 'react';
import { NAV_TABS } from '../utils/constants.js';

export default function NavTabs({ activeTab, onChangeTab, badges }) {
  return (
    <nav className="tabs" role="tablist" aria-label="Secciones principales">
      {NAV_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        const badgeCount = badges?.[tab.id] || 0;
        const isWarn = tab.id === 'ingredientes' || tab.id === 'historial';
        return (
          <button
            key={tab.id}
            type="button"
            className={`tab-btn ${isActive ? 'active' : ''}`}
            data-tab={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChangeTab(tab.id)}
          >
            <span className="tab-ico">{tab.icon}</span>
            <span className="tab-lbl">{tab.label}</span>
            {badgeCount > 0 && (
              <span className={`tab-badge ${isWarn ? 'tab-badge-warn' : ''}`}>
                {badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
