'use client';

import Link from 'next/link';

const NAV_ITEMS = [
  { label: 'Plan', href: '/plans' },
  { label: 'Task', href: '/tasks' },
  { label: 'Milestone', href: '/milestones' },
  { label: 'Progress', href: '/progress' },
  { label: 'Plan Sharing', href: '/plan-sharing' },
  { label: 'Discussion Thread', href: '/discussion-thread' },
];

export function NavDrawer() {
  return (
    <nav
      aria-label="Main navigation"
      style={{
        width: '220px',
        minHeight: '100vh',
        backgroundColor: '#1e3a5f',
        padding: '24px 0',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: '0 24px 24px',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
          marginBottom: '16px',
        }}
      >
        <span
          style={{
            fontFamily: 'Lato, sans-serif',
            fontSize: '20px',
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '-0.3px',
          }}
        >
          PlanBoard
        </span>
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {NAV_ITEMS.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              data-testid={`nav-${item.label.toLowerCase()}`}
              style={{
                display: 'block',
                padding: '12px 24px',
                color: 'rgba(255,255,255,0.75)',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: 500,
                fontFamily: 'Source Sans Pro, sans-serif',
                transition: 'color 0.15s, background-color 0.15s',
              }}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
