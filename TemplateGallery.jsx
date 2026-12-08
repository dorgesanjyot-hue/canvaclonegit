import { useMemo, useState } from 'react';
import { Search, X, Copy, Check, Presentation, Hash } from 'lucide-react';
import { filterTemplates, getTemplateCategories } from '../data/templates';

export default function TemplateGallery({
  templates,
  onSelectTemplate,
  buttonLabel = 'Use Template',
  compact = false,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [copiedUid, setCopiedUid] = useState('');

  const categories = useMemo(() => getTemplateCategories(), []);
  const filtered = useMemo(
    () => filterTemplates(templates, searchQuery, selectedCategory),
    [templates, searchQuery, selectedCategory]
  );

  const handleCopyId = (e, uid) => {
    e.stopPropagation();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(uid).catch(() => {});
    }
    setCopiedUid(uid);
    setTimeout(() => setCopiedUid(''), 1500);
  };

  return (
    <div className="template-browser">
      <div className="template-search-bar">
        <div className="template-search-input-wrap">
          <Search size={17} className="template-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates by name, keyword, or unique ID (e.g. TPL-105, Birthday, PPT)..."
            aria-label="Search templates"
          />
          {searchQuery && (
            <button
              type="button"
              className="template-search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div className="template-count-badge">
          Showing <strong>{filtered.length}</strong> of {templates.length}
        </div>
      </div>

      <div className="template-category-pills" role="tablist" aria-label="Template categories">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat === 'Presentation' && <Presentation size={13} />}
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>
            No templates matched <strong>&ldquo;{searchQuery || selectedCategory}&rdquo;</strong>.
            Try searching by a unique ID like <code>TPL-105</code> or reset filters.
          </p>
          <button
            type="button"
            className="btn btn-outline-dark"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className={compact ? 'template-grid template-grid-compact' : 'template-grid'}>
          {filtered.map((tpl) => {
            const isCopied = copiedUid === tpl.uid;
            return (
              <div key={tpl.id} className="template-card">
                <div
                  className="template-cover"
                  style={{ background: tpl.previewBg }}
                  onClick={() => onSelectTemplate(tpl)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTemplate(tpl);
                    }
                  }}
                >
                  <div className="template-cover-top">
                    <span className="template-tag">{tpl.category}</span>
                    <button
                      type="button"
                      className="template-uid-pill"
                      onClick={(e) => handleCopyId(e, tpl.uid)}
                      title={`Unique Template ID: ${tpl.uid} (click to copy)`}
                    >
                      <Hash size={11} />
                      {tpl.uid}
                      {isCopied ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  </div>

                  <div className="template-cover-bottom">
                    {tpl.isPresentation && tpl.slides?.length > 1 && (
                      <span className="template-ppt-badge">
                        <Presentation size={12} /> {tpl.slides.length} Slides
                      </span>
                    )}
                    <span
                      className="template-title"
                      style={{ color: tpl.darkText ? '#0f172a' : '#ffffff' }}
                    >
                      {tpl.name}
                    </span>
                  </div>
                </div>

                <div className="template-footer">
                  <div>
                    <strong>{tpl.name}</strong>
                    <small>
                      ID: <code>{tpl.uid}</code> • {tpl.width} × {tpl.height}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-brand"
                    onClick={() => onSelectTemplate(tpl)}
                  >
                    {buttonLabel}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
