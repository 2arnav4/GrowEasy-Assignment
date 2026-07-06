'use client';
import React from 'react';

const NAV_ITEMS = [
  { icon: '📊', label: 'Dashboard', active: false },
  { icon: '✨', label: 'Generate Leads', active: false },
  { icon: '👥', label: 'Manage Leads', active: false },
  { icon: '💬', label: 'Engage Leads', active: false },
];

const CONTROL_ITEMS = [
  { icon: '👤', label: 'Team Members', active: false },
  { icon: '📥', label: 'Lead Sources', active: true },
  { icon: '🔗', label: 'Ad Accounts', active: false },
  { icon: '💬', label: 'WhatsApp Account', active: false },
  { icon: '📞', label: 'Tele Calling', active: false },
  { icon: '🏷️', label: 'CRM Fields', active: false },
  { icon: '🔌', label: 'API Center', active: false },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🌱</div>
        <div>
          <div className="sidebar-logo-text">GrowEasy</div>
          <div className="sidebar-logo-sub">CRM Platform</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {/* Main nav */}
        <div className="sidebar-section">
          <div className="sidebar-section-label">Main</div>
          {NAV_ITEMS.map((item) => (
            <div
              key={item.label}
              className={`sidebar-item${item.active ? ' active' : ''}`}
            >
              <span className="sidebar-item-icon">{item.icon}</span>
              {item.label}
            </div>
          ))}
        </div>

        {/* Control Center */}
        <div className="sidebar-section" style={{ marginTop: 8 }}>
          <div className="sidebar-section-label">Control Center</div>
          {CONTROL_ITEMS.map((item) => (
            <div
              key={item.label}
              className={`sidebar-item${item.active ? ' active' : ''}`}
            >
              <span className="sidebar-item-icon">{item.icon}</span>
              {item.label}
            </div>
          ))}
        </div>
      </nav>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">AS</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">Arnav Singla</div>
            <div className="sidebar-user-role">Admin</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
