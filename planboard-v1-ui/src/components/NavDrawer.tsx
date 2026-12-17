'use client';

import Link from 'next/link';

interface NavItem {
  label: string;
  href: string;
  roles: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Plan', href: '/plans', roles: ['WORKSPACE_ADMIN', 'TEAM_MEMBER'] },
  { label: 'Task', href: '/tasks', roles: ['WORKSPACE_ADMIN', 'TEAM_MEMBER'] },
  { label: 'Milestone', href: '/milestones', roles: ['WORKSPACE_ADMIN', 'TEAM_MEMBER'] },
  { label: 'Progress', href: '/progress-dashboard', roles: ['WORKSPACE_ADMIN', 'TEAM_MEMBER'] },
  { label: 'Plan Sharing', href: '/plan-sharing', roles: ['WORKSPACE_ADMIN'] },
  { label: 'Discussion Thread', href: '/discussion-thread', roles: ['WORKSPACE_ADMIN', 'TEAM_MEMBER'] },
];

interface NavDrawerProps {
  role?: string;
  onSignOut?: () => void;
}

export function NavDrawer({ role, onSignOut }: NavDrawerProps) {
  const permittedItems = role
    ? NAV_ITEMS.filter((item) => item.roles.includes(role))
    : NAV_ITEMS;

  return (
    <nav
      aria-label="Main navigation"
      style={{
        width: '220px',
        minHeight: '100vh',
        backgroundColor: '#1e3a5f',
        padding: '24px 0',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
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
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, flex: 1 }}>
        {permittedItems.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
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
      {onSignOut && (
        <div style={{ padding: '16px 24px', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <button
            onClick={onSignOut}
            data-testid="sign-out-button"
            style={{
              width: '100%',
              padding: '10px',
              backgroundColor: 'transparent',
              color: 'rgba(255,255,255,0.75)',
              border: '1px solid rgba(255,255,255,0.3)',
              borderRadius: '4px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              fontFamily: 'Source Sans Pro, sans-serif',
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
