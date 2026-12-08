import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, FolderOpen, Clock, Sparkles, Presentation } from 'lucide-react';
import Navbar from '../components/Navbar';
import TemplateGallery from '../components/TemplateGallery';
import { DESIGN_PRESETS, TEMPLATES } from '../data/templates';
import { deleteUserDesign, getUserDesigns } from '../utils/storage';

export default function DashboardPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [designs, setDesigns] = useState([]);
  const [aiPrompt, setAiPrompt] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    setDesigns(getUserDesigns(user.id));
  }, [user, navigate]);

  const handleDelete = (designId) => {
    if (!user) return;
    deleteUserDesign(designId, user.id);
    setDesigns(getUserDesigns(user.id));
  };

  if (!user) return null;

  return (
    <div className="page-shell">
      <Navbar user={user} onLogout={onLogout} />

      <main className="dash-container">
        {/* Welcome Banner */}
        <section className="dash-banner">
          <div>
            <span className="dash-pill">
              <Sparkles size={14} /> Creative Workspace
            </span>
            <h1>Welcome back, {user.name}</h1>
            <p>Start a fresh canvas, pick a template, or continue editing your saved designs.</p>
          </div>
          <div className="dash-banner-actions">
            <button
              className="btn btn-white btn-lg"
              onClick={() => navigate('/editor')}
            >
              <Plus size={18} /> Create a design
            </button>
            <button
              className="btn btn-outline-white btn-lg"
              onClick={() =>
                navigate('/editor?mode=ppt&w=960&h=540&title=New%20Presentation')
              }
            >
              <Presentation size={18} /> Create PPT Deck
            </button>
          </div>
        </section>

        {/* Quick Presets */}
        <section className="dash-section">
          <h2>Generate with Magic AI</h2>
          <form
            className="hero-ai-form"
            style={{ maxWidth: '100%' }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!aiPrompt.trim()) return;
              navigate(`/editor?ai=${encodeURIComponent(aiPrompt.trim())}`);
            }}
          >
            <Sparkles size={17} className="hero-ai-icon" />
            <input
              type="text"
              placeholder="Describe a poster, sale banner, or social post for Magic AI to build..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <button type="submit" className="btn btn-brand">
              Generate Design
            </button>
          </form>
        </section>

        {/* Quick Presets */}
        <section className="dash-section">
          <h2>Create new design</h2>
          <div className="preset-grid">
            {DESIGN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                className="preset-card"
                onClick={() =>
                  navigate(
                    `/editor?w=${preset.width}&h=${preset.height}&title=${encodeURIComponent(preset.name)}${
                      preset.mode ? `&mode=${preset.mode}` : ''
                    }`
                  )
                }
              >
                <div className="preset-thumb">{preset.badge}</div>
                <div className="preset-meta">
                  <strong>{preset.name}</strong>
                  <span>
                    {preset.width} × {preset.height} px
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Saved User Designs */}
        <section className="dash-section">
          <div className="dash-section-head">
            <h2>Your saved designs ({designs.length})</h2>
          </div>

          {designs.length === 0 ? (
            <div className="empty-state">
              <p>You haven&apos;t saved any designs yet.</p>
              <button className="btn btn-brand" onClick={() => navigate('/editor')}>
                <Plus size={16} /> Start your first design
              </button>
            </div>
          ) : (
            <div className="saved-grid">
              {designs.map((design) => (
                <div key={design.id} className="saved-card">
                  <div
                    className="saved-thumb"
                    onClick={() => navigate(`/editor/${design.id}`)}
                  >
                    {design.thumbnail ? (
                      <img src={design.thumbnail} alt={design.title} />
                    ) : (
                      <span>No preview</span>
                    )}
                  </div>
                  <div className="saved-info">
                    <strong title={design.title}>{design.title}</strong>
                    <div className="saved-meta-row">
                      <span className="saved-date">
                        <Clock size={12} /> {new Date(design.updatedAt).toLocaleDateString()}
                      </span>
                      {design.isPresentation && design.slides?.length > 0 && (
                        <span className="saved-ppt-pill">
                          <Presentation size={11} /> {design.slides.length} slides
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="saved-actions">
                    <button
                      className="btn btn-brand"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => navigate(`/editor/${design.id}`)}
                    >
                      <FolderOpen size={14} /> Open
                    </button>
                    <button
                      className="btn btn-light-danger"
                      onClick={() => handleDelete(design.id)}
                      title="Delete design"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Starter Templates */}
        <section className="dash-section">
          <h2>Browse &amp; search templates</h2>
          <TemplateGallery
            templates={TEMPLATES.filter((t) => t.id !== 'blank')}
            onSelectTemplate={(tpl) => navigate(`/editor?template=${tpl.id}`)}
            buttonLabel="Use"
          />
        </section>
      </main>
    </div>
  );
}
