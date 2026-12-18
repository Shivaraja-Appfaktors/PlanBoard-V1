import { NavDrawer } from '@/src/components/NavDrawer';

export default function WorkspaceHomePage() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <NavDrawer />
      <main
        style={{
          flex: 1,
          padding: '32px',
          backgroundColor: '#f8f7f4',
        }}
      >
        <h1
          style={{
            fontFamily: 'Lato, sans-serif',
            fontSize: '24px',
            fontWeight: 700,
            color: '#1e3a5f',
            marginBottom: '8px',
          }}
        >
          Workspace
        </h1>
        <p
          style={{
            fontFamily: 'Source Sans Pro, sans-serif',
            color: '#9ca3af',
            fontSize: '14px',
          }}
        >
          Select an area from the navigation to get started.
        </p>
      </main>
    </div>
  );
}
