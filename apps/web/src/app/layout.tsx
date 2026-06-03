import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'SoClean Agentic AI Content System',
  description: 'Control center for the SoClean autonomous marketing platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div style={{ display: 'flex', minHeight: '100vh' }}>
          
          {/* Glowing Sidebar */}
          <aside style={{
            width: '280px',
            backgroundColor: 'hsla(230, 25%, 8%, 0.8)',
            borderRight: '1px solid var(--border-color)',
            padding: '32px 24px',
            display: 'flex',
            flexDirection: 'column',
            position: 'fixed',
            height: '100vh',
            backdropFilter: 'blur(20px)',
            zIndex: 10
          }}>
            {/* Logo */}
            <div style={{ marginBottom: '40px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: 'var(--color-primary)',
                boxShadow: '0 0 12px var(--color-primary)'
              }}></div>
              <span className="text-gradient" style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.4rem',
                fontWeight: 700,
                letterSpacing: '-0.03em'
              }}>SoClean AI</span>
            </div>

            {/* Nav Menu */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1, overflowY: 'auto' }}>
              <Link href="/dashboard" className="nav-link">
                <span className="icon">📊</span> Dashboard
              </Link>
              <Link href="/brand-memory" className="nav-link">
                <span className="icon">🧠</span> Brand Memory
              </Link>
              <Link href="/products" className="nav-link">
                <span className="icon">📦</span> Products
              </Link>
              <Link href="/campaigns" className="nav-link">
                <span className="icon">📢</span> Campaigns
              </Link>
              <Link href="/content-calendar" className="nav-link">
                <span className="icon">📅</span> Content Calendar
              </Link>
              <Link href="/content-review" className="nav-link">
                <span className="icon">📝</span> Content Review
              </Link>
              <Link href="/agent-runs" className="nav-link">
                <span className="icon">🤖</span> Agent Runs
              </Link>
              <Link href="/performance" className="nav-link">
                <span className="icon">📈</span> Performance
              </Link>
              <Link href="/settings" className="nav-link">
                <span className="icon">⚙️</span> Settings
              </Link>
            </nav>

            {/* Connection Status Footnote */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px',
              borderRadius: '8px',
              background: 'hsla(230, 25%, 12%, 0.5)',
              fontSize: '0.8rem',
              color: 'var(--text-muted)'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: 'var(--color-primary)',
                boxShadow: '0 0 8px var(--color-primary)',
                display: 'inline-block'
              }}></span>
              API: Online & Refreshed
            </div>
          </aside>

          {/* Main Area */}
          <div style={{
            marginLeft: '280px',
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            minHeight: '100vh'
          }}>
            {/* Header bar */}
            <header style={{
              height: '70px',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 40px',
              background: 'hsla(230, 25%, 6%, 0.3)',
              backdropFilter: 'blur(8px)',
              position: 'sticky',
              top: 0,
              zIndex: 9
            }}>
              <div>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>SANDBOX SYSTEM</span>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>System Admin</span>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: '0.85rem'
                }}>SA</div>
              </div>
            </header>

            {/* Content Body */}
            <main style={{ padding: '40px', flexGrow: 1 }}>
              {children}
            </main>
          </div>
        </div>

        {/* Global inline overrides for navigation hover links */}
        <style dangerouslySetInnerHTML={{ __html: `
          .nav-link {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            color: var(--text-secondary);
            text-decoration: none;
            border-radius: 8px;
            font-family: var(--font-display);
            font-weight: 500;
            transition: var(--transition-smooth);
          }
          .nav-link:hover {
            color: var(--text-primary);
            background: hsla(230, 25%, 15%, 0.5);
            border-left: 3px solid var(--color-primary);
            padding-left: 13px;
          }
          .nav-link .icon {
            font-size: 1.1rem;
          }
        `}} />
      </body>
    </html>
  );
}
