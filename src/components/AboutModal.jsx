import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Info, Shield, User } from 'lucide-react';
import Help from './Help.jsx';

export default function AboutModal({ onClose }) {
  const [tab, setTab] = useState('app');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content about-modal" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <div className="modal-header">
          <div className="brand-icon-wrapper" style={{ width: '40px', height: '40px' }}>
            <Info size={20} />
          </div>
          <div>
            <h3 className="modal-title" id="about-title">
              About Application &amp; Developer <Help id="about.modal" />
            </h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              GitHub Developer Power Suite &bull; Technical Overview &amp; Developer Profile
            </span>
          </div>
        </div>

        <div className="tab-navigation" role="tablist" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'app'}
            className={`tab-btn ${tab === 'app' ? 'active' : ''}`}
            onClick={() => setTab('app')}
          >
            <Shield size={16} /> Application &amp; Security Details
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'developer'}
            className={`tab-btn ${tab === 'developer' ? 'active' : ''}`}
            onClick={() => setTab('developer')}
          >
            <Briefcase size={16} /> About Developer
          </button>
        </div>

        <div className="modal-body">
          {tab === 'app' ? (
            <div>
              <div className="about-section-box">
                <h4 className="about-h4">
                  <Shield size={18} color="var(--primary)" /> GitHub Developer Power Suite Overview
                </h4>
                <p className="about-p">
                  An all-in-one GitHub Developer Power Suite for developers and data engineers. It simplifies bulk management of repository
                  visibility, branch protection, CI/CD workflow injection, security settings, topics, access control, pull request
                  descriptions and repository lifecycle - with a preview before every change and an undo history.
                </p>
              </div>

              <h4 style={{ fontSize: '0.95rem', margin: '1rem 0 0.5rem 0', color: 'var(--accent-text)' }}>
                🔒 Security &amp; Token Protection Architecture
              </h4>
              <div className="security-badge-grid">
                <div className="security-card">
                  <h4>
                    <CheckCircle2 size={16} color="var(--success)" /> 100% Client-Side Direct API
                  </h4>
                  <p>
                    All requests go directly from your browser to <code>https://api.github.com</code>. No intermediate servers or proxies.
                  </p>
                </div>
                <div className="security-card">
                  <h4>
                    <CheckCircle2 size={16} color="var(--success)" /> Token stays with you
                  </h4>
                  <p>
                    The token is kept in memory unless you tick &quot;Remember on this device&quot;. It is never logged or sent anywhere
                    except GitHub.
                  </p>
                </div>
                <div className="security-card">
                  <h4>
                    <CheckCircle2 size={16} color="var(--success)" /> Zero External Telemetry
                  </h4>
                  <p>
                    No analytics, tracking scripts, or background telemetry. A strict Content-Security-Policy limits network access to
                    GitHub.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="about-section-box">
                <div className="dev-profile-header">
                  <div className="dev-avatar">VP</div>
                  <div className="dev-title-block">
                    <h3>Vivek Pandey</h3>
                    <div className="dev-role">Data Engineering | Azure Databricks | PySpark | Cloud Specialist</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                      📍 Noida, Uttar Pradesh, India &bull; ✉️ vivekpandey.iimt@gmail.com
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: '0.75rem' }}>
                  {[
                    'Azure Databricks',
                    'PySpark',
                    'Databricks Lakehouse',
                    'Unity Catalog',
                    'Python',
                    'SQL',
                    'Kafka',
                    'AWS S3',
                    'Azure Key Vault',
                    'GitHub'
                  ].map((s) => (
                    <span key={s} className="skill-tag">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="about-section-box">
                <h4 className="about-h4" style={{ color: 'var(--accent-text)' }}>
                  <User size={16} /> Background Overview
                </h4>
                <p className="about-p">
                  Data &amp; Cloud Engineer specializing in Azure Databricks, PySpark, Databricks Lakehouse architectures, Python, SQL, and
                  cloud infrastructure. Passionate about high-performance streaming &amp; batch ETL pipelines, data automation workflows,
                  and privacy-first developer productivity tools.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
