import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Layers,
  Image as ImageIcon,
  Download,
  Wand2,
  Sparkles,
  CheckCircle2,
  Presentation,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import TemplateGallery from '../components/TemplateGallery';
import { DESIGN_PRESETS, TEMPLATES } from '../data/templates';

export default function HomePage({ user, onLogout }) {
  const navigate = useNavigate();
  const [heroAiPrompt, setHeroAiPrompt] = useState('');

  const handleOpenTemplate = (templateId) => {
    navigate(`/editor?template=${templateId}`);
  };

  const handleHeroAiSubmit = (e) => {
    e.preventDefault();
    if (!heroAiPrompt.trim()) return;
    navigate(`/editor?ai=${encodeURIComponent(heroAiPrompt.trim())}`);
  };

  return (
    <div className="page-shell">
      <Navbar user={user} onLogout={onLogout} />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-pill">
            <Sparkles size={14} /> Free Online Graphic Design Studio
          </div>
          <h1>
            What will you <span className="gradient-text">design</span> today?
          </h1>
          <p className="hero-subtitle">
            Create stunning social media posts, marketing banners, event posters, and presentations
            in minutes — right in your browser with drag-and-drop tools.
          </p>
          <form onSubmit={handleHeroAiSubmit} className="hero-ai-form">
            <Sparkles size={17} className="hero-ai-icon" />
            <input
              type="text"
              placeholder="Ask Magic AI: e.g. Coffee shop grand opening 30% off..."
              value={heroAiPrompt}
              onChange={(e) => setHeroAiPrompt(e.target.value)}
            />
            <button type="submit" className="btn btn-brand">
              Generate with AI
            </button>
          </form>

          <div className="hero-actions">
            <Link to={user ? '/dashboard' : '/signup'} className="btn btn-brand btn-lg">
              {user ? 'Go to Dashboard' : 'Start designing for free'} <ArrowRight size={18} />
            </Link>
            <button
              className="btn btn-outline-dark btn-lg"
              onClick={() => navigate('/editor')}
            >
              Try Editor Now
            </button>
            <button
              className="btn btn-outline-dark btn-lg"
              onClick={() =>
                navigate('/editor?mode=ppt&w=960&h=540&title=New%20Presentation')
              }
            >
              <Presentation size={18} /> Make a PPT
            </button>
          </div>
          <div className="hero-trust">
            <span>
              <CheckCircle2 size={15} /> No credit card needed
            </span>
            <span>
              <CheckCircle2 size={15} /> Instant PNG export
            </span>
            <span>
              <CheckCircle2 size={15} /> Save projects to your account
            </span>
          </div>
        </div>

        <div className="hero-preview">
          <div className="mockup-window">
            <div className="mockup-bar">
              <span />
              <span />
              <span />
            </div>
            <div className="mockup-body">
              <div className="mockup-sidebar">
                <div className="mockup-chip" />
                <div className="mockup-chip" />
                <div className="mockup-chip" />
                <div className="mockup-chip" />
              </div>
              <div className="mockup-canvas">
                <div className="mockup-badge">NEW COLLECTION</div>
                <h3>Design Without Limits</h3>
                <p>Edit text, shapes, photos & export in 1 click</p>
                <div className="mockup-cta">Publish Design</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Preset Sizes Strip */}
      <section className="section-block">
        <div className="section-header">
          <h2>Start with a popular canvas size</h2>
          <p>Pick a format to jump straight into the editor.</p>
        </div>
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

      {/* Templates Gallery */}
      <section id="templates" className="section-block section-tinted">
        <div className="section-header">
          <h2>Templates to kick-start your creativity</h2>
          <p>
            Search by name, category (Birthday, Presentation, Marketing), or unique Template ID
            (e.g. <code>TPL-105</code>).
          </p>
        </div>
        <TemplateGallery
          templates={TEMPLATES}
          onSelectTemplate={(tpl) => handleOpenTemplate(tpl.id)}
        />
      </section>

      {/* Features Section */}
      <section id="features" className="section-block">
        <div className="section-header">
          <h2>Everything you need to design faster</h2>
          <p>Built for creators, students, marketers, and teams.</p>
        </div>
        <div className="feature-grid">
          <div className="feature-card">
            <Wand2 className="feature-icon" size={26} />
            <h3>Drag-and-Drop Canvas</h3>
            <p>Move, resize, rotate, and layer text or shapes effortlessly with live guides.</p>
          </div>
          <div className="feature-card">
            <ImageIcon className="feature-icon" size={26} />
            <h3>Custom Photo Uploads</h3>
            <p>Upload your own photos and combine them with typography and vector elements.</p>
          </div>
          <div className="feature-card">
            <Layers className="feature-icon" size={26} />
            <h3>Project Dashboard</h3>
            <p>Sign up to save designs to your workspace, reopen them anytime, and stay organized.</p>
          </div>
          <div className="feature-card">
            <Presentation className="feature-icon" size={26} />
            <h3>Multi-Slide PPT Maker</h3>
            <p>Build full presentation decks, present in fullscreen, and export directly to .pptx.</p>
          </div>
          <div className="feature-card">
            <Download className="feature-icon" size={26} />
            <h3>High-Resolution Export</h3>
            <p>Download crisp 2× PNG graphics or PowerPoint decks ready for sharing.</p>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="cta-banner">
        <h2>Ready to create your first design?</h2>
        <p>Join CanvaClone for free and launch your workspace in seconds.</p>
        <div className="cta-banner-actions">
          <Link to={user ? '/dashboard' : '/signup'} className="btn btn-white btn-lg">
            {user ? 'Open My Projects' : 'Create Free Account'}
          </Link>
          {!user && (
            <Link to="/login" className="btn btn-outline-white btn-lg">
              Log in
            </Link>
          )}
        </div>
      </section>

      <footer className="site-footer">
        <span>© 2026 CanvaClone Studio. Built with React & Fabric.js.</span>
        <div className="footer-links">
          <Link to="/login">Log in</Link>
          <Link to="/signup">Sign up</Link>
          <Link to="/editor">Editor</Link>
        </div>
      </footer>
    </div>
  );
}
