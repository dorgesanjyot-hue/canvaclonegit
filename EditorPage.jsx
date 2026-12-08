import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { fabric } from 'fabric';
import {
  Sparkles,
  LayoutTemplate,
  Type,
  Shapes,
  Upload,
  Palette,
  Undo2,
  Redo2,
  Download,
  Save,
  ArrowLeft,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Bold,
  Italic,
  Square,
  Circle,
  Triangle,
  ZoomIn,
  ZoomOut,
  Check,
  Wand2,
  AlignCenter,
  KeyRound,
  Presentation,
  Plus,
  Play,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Hash,
} from 'lucide-react';
import {
  SLIDE_LAYOUTS,
  TEMPLATES,
  filterTemplates,
  findTemplateByIdOrUid,
  getTemplateCategories,
} from '../data/templates';
import { getDesignById, saveUserDesign } from '../utils/storage';
import { exportSlidesToPptx } from '../utils/pptxExport';
import {
  AI_PROMPT_SUGGESTIONS,
  AI_THEMES,
  generateAiDesign,
  generateHeadlineIdeas,
  getSavedAiKey,
  magicRewriteText,
  saveAiKey,
} from '../utils/aiEngine';
import Logo from '../components/Logo';

const FONTS = ['Arial', 'Georgia', 'Courier New', 'Verdana', 'Times New Roman'];
const BG_SWATCHES = ['#ffffff', '#0f172a', '#1e1b4b', '#fef3c7', '#fce7f3', '#dcfce7', '#e0f2fe'];

const addSpecObjectsToCanvas = (canvas, objects = []) => {
  objects.forEach((item) => {
    if (item.type === 'i-text') {
      canvas.add(new fabric.IText(item.text, item));
    } else if (item.type === 'rect') {
      canvas.add(new fabric.Rect(item));
    } else if (item.type === 'circle') {
      canvas.add(new fabric.Circle(item));
    } else if (item.type === 'triangle') {
      canvas.add(new fabric.Triangle(item));
    }
  });
};

const renderSlideToDataUrl = (slide, width, height, multiplier = 1.5) => {
  return new Promise((resolve) => {
    const tempEl = document.createElement('canvas');
    const staticCanvas = new fabric.StaticCanvas(tempEl, {
      width,
      height,
      backgroundColor: slide.backgroundColor || '#ffffff',
    });

    const finalize = () => {
      staticCanvas.renderAll();
      const dataUrl = staticCanvas.toDataURL({ format: 'png', multiplier });
      staticCanvas.dispose();
      resolve(dataUrl);
    };

    if (slide.json) {
      staticCanvas.loadFromJSON(slide.json, finalize);
    } else {
      staticCanvas.setBackgroundColor(slide.backgroundColor || '#ffffff', () => {
        addSpecObjectsToCanvas(staticCanvas, slide.objects || []);
        finalize();
      });
    }
  });
};

export default function EditorPage({ user }) {
  const { designId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const canvasElRef = useRef(null);
  const fabricRef = useRef(null);
  const historyRef = useRef([]);
  const historyIdxRef = useRef(-1);
  const isRestoringRef = useRef(false);
  const fileInputRef = useRef(null);
  const sizeRef = useRef({ width: 800, height: 500 });
  const zoomRef = useRef(1);
  const slidesRef = useRef([]);
  const activeSlideIdxRef = useRef(0);

  const [currentDesignId, setCurrentDesignId] = useState(designId || null);
  const [projectTitle, setProjectTitle] = useState('Untitled Design');
  const [activeTab, setActiveTab] = useState('ai');
  const [selectedObj, setSelectedObj] = useState(null);
  const [objProps, setObjProps] = useState({
    fill: '#111827',
    fontSize: 32,
    fontFamily: 'Arial',
    fontWeight: 'normal',
    fontStyle: 'normal',
    opacity: 1,
  });
  const [zoom, setZoom] = useState(1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  // Template search & filter states
  const [tplSearch, setTplSearch] = useState('');
  const [tplCategory, setTplCategory] = useState('All');

  // PPT / Slides states
  const [isPptMode, setIsPptMode] = useState(false);
  const [slides, setSlides] = useState([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isExportingPpt, setIsExportingPpt] = useState(false);
  const [isPresenting, setIsPresenting] = useState(false);
  const [presentImages, setPresentImages] = useState([]);
  const [presentIdx, setPresentIdx] = useState(0);

  // AI states
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState('');
  const [headlineTopic, setHeadlineTopic] = useState('');
  const [headlineIdeas, setHeadlineIdeas] = useState([]);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => getSavedAiKey());

  const templateCategories = useMemo(() => getTemplateCategories(), []);
  const filteredTemplates = useMemo(
    () => filterTemplates(TEMPLATES, tplSearch, tplCategory),
    [tplSearch, tplCategory]
  );

  const updateSlidesState = (nextSlides, nextActiveIdx = activeSlideIdxRef.current) => {
    slidesRef.current = nextSlides;
    activeSlideIdxRef.current = nextActiveIdx;
    setSlides(nextSlides);
    setActiveSlideIdx(nextActiveIdx);
  };

  const syncHistoryButtons = () => {
    setCanUndo(historyIdxRef.current > 0);
    setCanRedo(historyIdxRef.current < historyRef.current.length - 1);
  };

  const saveHistory = () => {
    const canvas = fabricRef.current;
    if (!canvas || isRestoringRef.current) return;

    const snapshot = JSON.stringify(canvas.toJSON());
    const nextHistory = historyRef.current.slice(0, historyIdxRef.current + 1);
    nextHistory.push(snapshot);
    historyRef.current = nextHistory;
    historyIdxRef.current = nextHistory.length - 1;
    syncHistoryButtons();
  };

  const normalizeHexColor = (value) => {
    if (typeof value !== 'string') return '#111827';
    if (/^#[0-9a-fA-F]{6}$/.test(value)) return value;
    if (/^#[0-9a-fA-F]{3}$/.test(value)) {
      return `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`;
    }
    return '#111827';
  };

  const syncSelectedProps = (obj) => {
    if (!obj) {
      setSelectedObj(null);
      return;
    }
    setSelectedObj(obj);
    setObjProps({
      fill: normalizeHexColor(obj.fill),
      fontSize: obj.fontSize || 32,
      fontFamily: obj.fontFamily || 'Arial',
      fontWeight: obj.fontWeight || 'normal',
      fontStyle: obj.fontStyle || 'normal',
      opacity: obj.opacity ?? 1,
    });
  };

  const renderDesignObjects = (canvas, designSpec) => {
    isRestoringRef.current = true;
    const w = designSpec.width || sizeRef.current.width || 800;
    const h = designSpec.height || sizeRef.current.height || 500;
    sizeRef.current = { width: w, height: h };
    canvas.setZoom(1);
    canvas.setDimensions({ width: w, height: h });
    zoomRef.current = 1;
    setZoom(1);

    canvas.clear();
    canvas.setBackgroundColor(designSpec.backgroundColor || '#ffffff', () => {
      addSpecObjectsToCanvas(canvas, designSpec.objects || []);
      canvas.renderAll();
      isRestoringRef.current = false;
      setSelectedObj(null);
      saveHistory();
    });
  };

  const loadSlideOntoCanvas = (canvas, slide) => {
    if (!canvas || !slide) return;
    isRestoringRef.current = true;
    const w = sizeRef.current.width || 960;
    const h = sizeRef.current.height || 540;
    canvas.setZoom(1);
    canvas.setDimensions({ width: w, height: h });
    zoomRef.current = 1;
    setZoom(1);

    if (slide.json) {
      canvas.loadFromJSON(slide.json, () => {
        canvas.renderAll();
        isRestoringRef.current = false;
        setSelectedObj(null);
        historyRef.current = [JSON.stringify(canvas.toJSON())];
        historyIdxRef.current = 0;
        syncHistoryButtons();
      });
    } else {
      canvas.clear();
      canvas.setBackgroundColor(slide.backgroundColor || '#ffffff', () => {
        addSpecObjectsToCanvas(canvas, slide.objects || []);
        canvas.renderAll();
        isRestoringRef.current = false;
        setSelectedObj(null);
        historyRef.current = [JSON.stringify(canvas.toJSON())];
        historyIdxRef.current = 0;
        syncHistoryButtons();
      });
    }
  };

  const captureActiveSlideSnapshot = () => {
    const canvas = fabricRef.current;
    const currentList = slidesRef.current;
    const idx = activeSlideIdxRef.current;
    if (!canvas || !currentList[idx]) return currentList;

    const json = canvas.toJSON();
    const thumbnail = canvas.toDataURL({
      format: 'png',
      multiplier: 0.22 / (zoomRef.current || 1),
    });

    const updated = currentList.map((s, i) =>
      i === idx
        ? {
            ...s,
            backgroundColor: canvas.backgroundColor || s.backgroundColor || '#ffffff',
            json,
            thumbnail,
          }
        : s
    );
    slidesRef.current = updated;
    setSlides(updated);
    return updated;
  };

  const runAiDesignGeneration = async (promptText, canvasInstance = fabricRef.current) => {
    if (!canvasInstance || !promptText.trim()) return;
    setAiLoading(true);
    setAiStatus('Generating layout with Magic AI...');
    try {
      const result = await generateAiDesign(
        promptText,
        sizeRef.current.width,
        sizeRef.current.height
      );
      setProjectTitle(result.title || 'AI Design');
      renderDesignObjects(canvasInstance, {
        width: sizeRef.current.width,
        height: sizeRef.current.height,
        backgroundColor: result.backgroundColor,
        objects: result.objects,
      });
      setAiStatus(
        result.source === 'gemini-api'
          ? 'Generated live with Gemini AI!'
          : 'Generated with Built-in Magic AI!'
      );
    } catch {
      setAiStatus('Could not generate design. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    const saved = designId ? getDesignById(designId) : null;
    const templateParam = searchParams.get('template');
    const aiParam = searchParams.get('ai');
    const modeParam = searchParams.get('mode');
    const matchedTemplate = templateParam ? findTemplateByIdOrUid(templateParam) : null;

    const pptRequested =
      modeParam === 'ppt' ||
      Boolean(matchedTemplate?.isPresentation) ||
      Boolean(saved?.isPresentation || saved?.slides?.length);

    const paramW = Number(searchParams.get('w')) || (pptRequested ? 960 : 800);
    const paramH = Number(searchParams.get('h')) || (pptRequested ? 540 : 500);
    const paramTitle = searchParams.get('title');

    const initW = saved?.width || matchedTemplate?.width || paramW;
    const initH = saved?.height || matchedTemplate?.height || paramH;
    sizeRef.current = { width: initW, height: initH };
    setIsPptMode(pptRequested);

    if (saved) {
      setCurrentDesignId(saved.id);
      setProjectTitle(saved.title);
      setActiveTab(saved.isPresentation ? 'slides' : 'templates');
    } else if (matchedTemplate) {
      setCurrentDesignId(null);
      setProjectTitle(matchedTemplate.name);
      setActiveTab(matchedTemplate.isPresentation ? 'slides' : 'templates');
    } else if (aiParam) {
      setCurrentDesignId(null);
      setAiPrompt(aiParam);
      setActiveTab('ai');
    } else if (pptRequested) {
      setCurrentDesignId(null);
      setProjectTitle(paramTitle || 'New Presentation');
      setActiveTab('slides');
    } else if (paramTitle) {
      setCurrentDesignId(null);
      setProjectTitle(paramTitle);
    } else {
      setCurrentDesignId(null);
      setProjectTitle('Untitled Design');
    }

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: initW,
      height: initH,
      backgroundColor: '#ffffff',
      preserveObjectStacking: true,
    });

    fabricRef.current = canvas;
    historyRef.current = [];
    historyIdxRef.current = -1;
    zoomRef.current = 1;
    setZoom(1);

    if (saved?.slides?.length) {
      const normalizedSlides = saved.slides.map((s, idx) => ({
        ...s,
        id: s.id || `slide-${Date.now()}-${idx}`,
        name: s.name || `Slide ${idx + 1}`,
      }));
      updateSlidesState(normalizedSlides, 0);
      loadSlideOntoCanvas(canvas, normalizedSlides[0]);
    } else if (saved?.json) {
      updateSlidesState(
        [{ id: 'slide-1', name: 'Slide 1', backgroundColor: '#ffffff', json: saved.json }],
        0
      );
      isRestoringRef.current = true;
      canvas.loadFromJSON(saved.json, () => {
        canvas.renderAll();
        isRestoringRef.current = false;
        saveHistory();
      });
    } else if (matchedTemplate?.isPresentation && matchedTemplate.slides?.length) {
      const deckSlides = matchedTemplate.slides.map((s, idx) => ({
        ...s,
        id: s.id || `slide-${Date.now()}-${idx}`,
      }));
      updateSlidesState(deckSlides, 0);
      loadSlideOntoCanvas(canvas, deckSlides[0]);
    } else if (matchedTemplate) {
      updateSlidesState(
        [
          {
            id: 'slide-1',
            name: matchedTemplate.name,
            backgroundColor: matchedTemplate.backgroundColor || '#ffffff',
            objects: matchedTemplate.objects || [],
          },
        ],
        0
      );
      renderDesignObjects(canvas, matchedTemplate);
    } else if (aiParam) {
      updateSlidesState([{ id: 'slide-1', name: 'Slide 1', backgroundColor: '#ffffff', objects: [] }], 0);
      runAiDesignGeneration(aiParam, canvas);
    } else if (pptRequested) {
      const starterLayout = SLIDE_LAYOUTS[1];
      const initialSlide = {
        id: `slide-${Date.now()}`,
        name: 'Title Slide',
        backgroundColor: starterLayout.backgroundColor,
        objects: starterLayout.objects,
      };
      updateSlidesState([initialSlide], 0);
      loadSlideOntoCanvas(canvas, initialSlide);
    } else {
      updateSlidesState([{ id: 'slide-1', name: 'Slide 1', backgroundColor: '#ffffff', objects: [] }], 0);
      saveHistory();
    }

    const handleSelection = (e) => syncSelectedProps(e.selected?.[0] || canvas.getActiveObject());
    const handleClear = () => setSelectedObj(null);
    const handleChange = () => {
      syncSelectedProps(canvas.getActiveObject());
      saveHistory();
    };

    canvas.on('selection:created', handleSelection);
    canvas.on('selection:updated', handleSelection);
    canvas.on('selection:cleared', handleClear);
    canvas.on('object:modified', handleChange);
    canvas.on('object:added', saveHistory);
    canvas.on('object:removed', saveHistory);

    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const active = canvas.getActiveObject();
      if ((e.key === 'Delete' || e.key === 'Backspace') && active && !active.isEditing) {
        e.preventDefault();
        canvas.remove(active);
        canvas.discardActiveObject();
        canvas.requestRenderAll();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [designId, searchParams]);

  // Keyboard navigation during Fullscreen Present mode
  useEffect(() => {
    if (!isPresenting) return;
    const handlePresentKey = (e) => {
      if (e.key === 'Escape') {
        setIsPresenting(false);
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setPresentIdx((prev) => Math.min(presentImages.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPresentIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handlePresentKey);
    return () => window.removeEventListener('keydown', handlePresentKey);
  }, [isPresenting, presentImages.length]);

  const restoreHistory = (index) => {
    const canvas = fabricRef.current;
    if (!canvas || index < 0 || index >= historyRef.current.length) return;

    isRestoringRef.current = true;
    historyIdxRef.current = index;
    canvas.loadFromJSON(historyRef.current[index], () => {
      canvas.renderAll();
      isRestoringRef.current = false;
      setSelectedObj(null);
      syncHistoryButtons();
    });
  };

  const addText = (text, fontSize, fontWeight = 'normal') => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const node = new fabric.IText(text, {
      left: 100,
      top: 100,
      fontSize,
      fontWeight,
      fontFamily: 'Arial',
      fill: '#111827',
    });
    canvas.add(node);
    canvas.setActiveObject(node);
    canvas.requestRenderAll();
  };

  const addShape = (shapeType) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    let shape;
    if (shapeType === 'rect') {
      shape = new fabric.Rect({
        left: 140,
        top: 120,
        width: 150,
        height: 100,
        fill: '#7c3aed',
        rx: 8,
        ry: 8,
      });
    } else if (shapeType === 'circle') {
      shape = new fabric.Circle({ left: 160, top: 120, radius: 60, fill: '#ec4899' });
    } else {
      shape = new fabric.Triangle({ left: 160, top: 120, width: 130, height: 115, fill: '#06b6d4' });
    }
    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.requestRenderAll();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    const canvas = fabricRef.current;
    if (!file || !canvas) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      fabric.Image.fromURL(event.target.result, (img) => {
        img.scaleToWidth(260);
        img.set({ left: 120, top: 100 });
        canvas.add(img);
        canvas.setActiveObject(img);
        canvas.requestRenderAll();
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyTemplate = (template) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setProjectTitle(template.name);
    sizeRef.current = { width: template.width, height: template.height };

    if (template.isPresentation && template.slides?.length) {
      setIsPptMode(true);
      const deckSlides = template.slides.map((s, idx) => ({
        ...s,
        id: `${s.id || 'slide'}-${Date.now()}-${idx}`,
      }));
      updateSlidesState(deckSlides, 0);
      loadSlideOntoCanvas(canvas, deckSlides[0]);
      setActiveTab('slides');
    } else {
      setIsPptMode(false);
      updateSlidesState(
        [
          {
            id: `slide-${Date.now()}`,
            name: template.name,
            backgroundColor: template.backgroundColor || '#ffffff',
            objects: template.objects || [],
          },
        ],
        0
      );
      renderDesignObjects(canvas, template);
    }
  };

  /* ================= PPT / SLIDE MANAGEMENT ================= */
  const enablePptMode = () => {
    if (isPptMode) {
      setActiveTab('slides');
      return;
    }
    const updated = captureActiveSlideSnapshot();
    if (!updated.length) {
      const canvas = fabricRef.current;
      updateSlidesState(
        [
          {
            id: `slide-${Date.now()}`,
            name: 'Slide 1',
            backgroundColor: canvas?.backgroundColor || '#ffffff',
            json: canvas?.toJSON(),
          },
        ],
        0
      );
    }
    setIsPptMode(true);
    setActiveTab('slides');
  };

  const resizeTo16By9 = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    sizeRef.current = { width: 960, height: 540 };
    canvas.setZoom(1);
    canvas.setDimensions({ width: 960, height: 540 });
    zoomRef.current = 1;
    setZoom(1);
    canvas.requestRenderAll();
    captureActiveSlideSnapshot();
  };

  const handleSelectSlide = (idx) => {
    if (idx === activeSlideIdxRef.current) return;
    const canvas = fabricRef.current;
    if (!canvas) return;
    const updated = captureActiveSlideSnapshot();
    if (!updated[idx]) return;
    activeSlideIdxRef.current = idx;
    setActiveSlideIdx(idx);
    loadSlideOntoCanvas(canvas, updated[idx]);
  };

  const handleAddSlide = (layout = SLIDE_LAYOUTS[0]) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (!isPptMode) setIsPptMode(true);

    const updated = captureActiveSlideSnapshot();
    const newSlide = {
      id: `slide-${Date.now()}`,
      name: layout.name || `Slide ${updated.length + 1}`,
      backgroundColor: layout.backgroundColor || '#ffffff',
      objects: layout.objects || [],
    };
    const nextSlides = [...updated, newSlide];
    const nextIdx = nextSlides.length - 1;
    updateSlidesState(nextSlides, nextIdx);
    loadSlideOntoCanvas(canvas, newSlide);
  };

  const handleDuplicateSlide = (idx) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const updated = captureActiveSlideSnapshot();
    const target = updated[idx];
    if (!target) return;

    const copy = {
      ...target,
      id: `slide-${Date.now()}`,
      name: `${target.name || `Slide ${idx + 1}`} (Copy)`,
      json: target.json ? JSON.parse(JSON.stringify(target.json)) : undefined,
    };
    const nextSlides = [...updated.slice(0, idx + 1), copy, ...updated.slice(idx + 1)];
    const nextIdx = idx + 1;
    updateSlidesState(nextSlides, nextIdx);
    loadSlideOntoCanvas(canvas, copy);
  };

  const handleDeleteSlide = (idx) => {
    const canvas = fabricRef.current;
    const currentList = slidesRef.current;
    if (!canvas || currentList.length <= 1) return;

    const nextSlides = currentList.filter((_, i) => i !== idx);
    const nextIdx = Math.min(idx, nextSlides.length - 1);
    updateSlidesState(nextSlides, nextIdx);
    loadSlideOntoCanvas(canvas, nextSlides[nextIdx]);
  };

  const handleMoveSlide = (idx, direction) => {
    const targetIdx = idx + direction;
    const updated = captureActiveSlideSnapshot();
    if (targetIdx < 0 || targetIdx >= updated.length) return;

    const reordered = [...updated];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    updateSlidesState(reordered, targetIdx);
  };

  const renderAllSlideImages = async (multiplier = 1.5) => {
    const updated = captureActiveSlideSnapshot();
    const w = sizeRef.current.width || 960;
    const h = sizeRef.current.height || 540;
    const list = updated.length
      ? updated
      : [
          {
            id: 'slide-1',
            name: 'Slide 1',
            backgroundColor: fabricRef.current?.backgroundColor || '#ffffff',
            json: fabricRef.current?.toJSON(),
          },
        ];

    const images = await Promise.all(
      list.map((slide) => renderSlideToDataUrl(slide, w, h, multiplier))
    );
    return images;
  };

  const handleStartPresentation = async () => {
    const images = await renderAllSlideImages(1.5);
    setPresentImages(images);
    setPresentIdx(activeSlideIdxRef.current || 0);
    setIsPresenting(true);
  };

  const handleExportPptx = async () => {
    setIsExportingPpt(true);
    try {
      const images = await renderAllSlideImages(1.6);
      exportSlidesToPptx({
        title: projectTitle.trim() || 'Presentation',
        width: sizeRef.current.width || 960,
        height: sizeRef.current.height || 540,
        slideImages: images,
      });
    } finally {
      setIsExportingPpt(false);
    }
  };

  const setBackgroundColor = (color) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.setBackgroundColor(color, () => {
      canvas.requestRenderAll();
      saveHistory();
    });
  };

  const updateProp = (key, value) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;

    active.set(key, value);
    canvas.requestRenderAll();
    setObjProps((prev) => ({ ...prev, [key]: value }));
    saveHistory();
  };

  const handleMagicWrite = (mode) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active || active.type !== 'i-text') return;

    const updated = magicRewriteText(active.text, mode);
    active.set('text', updated);
    canvas.requestRenderAll();
    saveHistory();
    setAiStatus(`Applied Magic Write (${mode})!`);
  };

  const handleApplyHeadlineIdea = (headline) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active && active.type === 'i-text') {
      active.set('text', headline);
      canvas.requestRenderAll();
      saveHistory();
    } else {
      addText(headline, 36, 'bold');
    }
  };

  const handleApplyAiTheme = (theme) => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.setBackgroundColor(theme.bg, () => {
      const objs = canvas.getObjects();
      objs.forEach((obj, idx) => {
        if (obj.type === 'i-text') {
          obj.set('fill', idx % 2 === 0 ? theme.text : theme.subtext);
        } else if (obj.type === 'rect') {
          obj.set('fill', idx === 0 ? theme.card : theme.ctaBg);
        } else if (obj.type === 'circle' || obj.type === 'triangle') {
          obj.set('fill', idx % 2 === 0 ? theme.primary : theme.secondary);
        }
      });
      canvas.requestRenderAll();
      saveHistory();
      setAiStatus(`Restyled canvas with "${theme.name}" palette!`);
    });
  };

  const handleSmartCenter = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active) {
      canvas.centerObjectH(active);
      active.setCoords();
      canvas.requestRenderAll();
      saveHistory();
      setAiStatus('Centered selected element horizontally!');
      return;
    }

    canvas.getObjects().forEach((obj) => {
      if (obj.type === 'i-text') {
        canvas.centerObjectH(obj);
        obj.setCoords();
      }
    });
    canvas.requestRenderAll();
    saveHistory();
    setAiStatus('Auto-aligned text layers!');
  };

  const handleSaveApiKey = () => {
    saveAiKey(apiKeyInput);
    setAiStatus(apiKeyInput.trim() ? 'Gemini API key saved locally!' : 'Switched to Built-in AI.');
    setShowKeyBox(false);
  };

  const duplicateSelected = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;

    active.clone((cloned) => {
      cloned.set({ left: (cloned.left || 0) + 24, top: (cloned.top || 0) + 24 });
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      canvas.requestRenderAll();
    });
  };

  const deleteSelected = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!canvas || !active) return;

    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
  };

  const changeZoom = (nextZoom) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const clamped = Math.min(1.8, Math.max(0.4, Number(nextZoom.toFixed(2))));
    canvas.setZoom(clamped);
    canvas.setDimensions({
      width: sizeRef.current.width * clamped,
      height: sizeRef.current.height * clamped,
    });
    zoomRef.current = clamped;
    setZoom(clamped);
  };

  const handleSaveDesign = () => {
    if (!user) {
      navigate('/login');
      return;
    }

    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.discardActiveObject();
    canvas.renderAll();

    const updatedSlides = isPptMode ? captureActiveSlideSnapshot() : null;

    const thumbnail = canvas.toDataURL({
      format: 'png',
      multiplier: 0.45 / zoom,
    });

    const res = saveUserDesign({
      id: currentDesignId,
      userId: user.id,
      title: projectTitle.trim() || 'Untitled Design',
      width: sizeRef.current.width,
      height: sizeRef.current.height,
      json: canvas.toJSON(),
      thumbnail,
      slides: updatedSlides,
      isPresentation: isPptMode,
    });

    if (!res.ok) {
      setSavedNotice(res.error || 'Save failed');
      setTimeout(() => setSavedNotice(''), 3500);
      return;
    }

    setCurrentDesignId(res.design.id);
    if (!designId) {
      navigate(`/editor/${res.design.id}`, { replace: true });
    }
    setSavedNotice('Saved!');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  const exportPNG = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    canvas.discardActiveObject();
    canvas.renderAll();

    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: 2 / zoom,
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${projectTitle.toLowerCase().replace(/\s+/g, '-') || 'design'}.png`;
    link.click();
  };

  const isText = selectedObj?.type === 'i-text';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-group">
          <button
            className="btn btn-ghost"
            onClick={() => navigate(user ? '/dashboard' : '/')}
            title="Back"
          >
            <ArrowLeft size={16} /> {user ? 'Dashboard' : 'Home'}
          </button>
          <Logo size={28} light />
          <input
            className="title-input"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="Design title"
          />
          <button
            className="btn btn-ghost"
            disabled={!canUndo}
            onClick={() => restoreHistory(historyIdxRef.current - 1)}
            title="Undo"
          >
            <Undo2 size={16} />
          </button>
          <button
            className="btn btn-ghost"
            disabled={!canRedo}
            onClick={() => restoreHistory(historyIdxRef.current + 1)}
            title="Redo"
          >
            <Redo2 size={16} />
          </button>
        </div>

        <div className="topbar-group">
          <button className="btn btn-ghost" onClick={enablePptMode} title="Open PPT Slides Maker">
            <Presentation size={15} /> {isPptMode ? `PPT (${slides.length})` : 'PPT Mode'}
          </button>
          {isPptMode && (
            <>
              <button className="btn btn-ghost" onClick={handleStartPresentation} title="Present Fullscreen">
                <Play size={15} /> Present
              </button>
              <button
                className="btn btn-ghost"
                onClick={handleExportPptx}
                disabled={isExportingPpt}
                title="Download PowerPoint (.pptx)"
              >
                <Download size={15} /> {isExportingPpt ? 'Exporting...' : 'Export PPTX'}
              </button>
            </>
          )}
          <button className="btn btn-ghost" onClick={() => setActiveTab('ai')}>
            <Sparkles size={15} /> Magic AI
          </button>
          <button className="btn btn-ghost" onClick={handleSaveDesign}>
            {savedNotice ? <Check size={16} /> : <Save size={16} />}
            {savedNotice || (user ? 'Save Design' : 'Login to Save')}
          </button>
          <button className="btn btn-primary" onClick={exportPNG}>
            <Download size={16} /> Export PNG
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="rail">
          {[
            { id: 'ai', label: 'Magic AI', icon: Sparkles },
            { id: 'templates', label: 'Templates', icon: LayoutTemplate },
            { id: 'slides', label: 'PPT Slides', icon: Presentation },
            { id: 'text', label: 'Text', icon: Type },
            { id: 'shapes', label: 'Elements', icon: Shapes },
            { id: 'uploads', label: 'Uploads', icon: Upload },
            { id: 'background', label: 'Background', icon: Palette },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`rail-tab ${activeTab === id ? 'active' : ''} ${
                id === 'ai' ? 'rail-tab-ai' : ''
              }`}
              onClick={() => {
                if (id === 'slides') {
                  enablePptMode();
                } else {
                  setActiveTab(id);
                }
              }}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </aside>

        <aside className="drawer">
          {activeTab === 'ai' && (
            <div className="ai-drawer">
              <div className="ai-header">
                <h3>
                  <Sparkles size={15} /> Magic AI Studio
                </h3>
                <button
                  className="ai-key-toggle"
                  onClick={() => setShowKeyBox((v) => !v)}
                  title="Optional Gemini API key"
                >
                  <KeyRound size={13} /> {apiKeyInput ? 'API Connected' : 'API Key'}
                </button>
              </div>

              {showKeyBox && (
                <div className="ai-key-box">
                  <small>
                    Optional: Paste a Gemini API key for live cloud AI, or leave blank for built-in
                    AI.
                  </small>
                  <input
                    type="password"
                    placeholder="AIza..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                  />
                  <button className="btn btn-brand" onClick={handleSaveApiKey}>
                    Save Key
                  </button>
                </div>
              )}

              {aiStatus && <div className="ai-status">{aiStatus}</div>}

              {/* Prompt-to-Design */}
              <div className="ai-block">
                <label className="ai-label">Magic Design Generator</label>
                <textarea
                  className="ai-textarea"
                  rows={3}
                  placeholder="Describe your design (e.g. Coffee shop grand opening 30% off banner)"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                />
                <button
                  className="btn btn-ai-gradient"
                  disabled={aiLoading || !aiPrompt.trim()}
                  onClick={() => runAiDesignGeneration(aiPrompt)}
                >
                  <Wand2 size={15} /> {aiLoading ? 'Generating...' : 'Generate Design with AI'}
                </button>

                <div className="ai-chips">
                  {AI_PROMPT_SUGGESTIONS.slice(0, 3).map((sample) => (
                    <button
                      key={sample}
                      className="ai-chip"
                      onClick={() => {
                        setAiPrompt(sample);
                        runAiDesignGeneration(sample);
                      }}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>

              {/* Magic Write */}
              <div className="ai-block">
                <label className="ai-label">Magic Write (Selected Text)</label>
                {isText ? (
                  <div className="ai-write-grid">
                    <button className="ai-mini-btn" onClick={() => handleMagicWrite('punchy')}>
                      Make Punchy
                    </button>
                    <button className="ai-mini-btn" onClick={() => handleMagicWrite('professional')}>
                      Professional
                    </button>
                    <button className="ai-mini-btn" onClick={() => handleMagicWrite('expand')}>
                      Expand Text
                    </button>
                    <button className="ai-mini-btn" onClick={() => handleMagicWrite('cta')}>
                      Turn into CTA
                    </button>
                  </div>
                ) : (
                  <p className="ai-hint">Select any text on the canvas to rewrite it with AI.</p>
                )}

                <div className="ai-headline-row">
                  <input
                    type="text"
                    className="ai-input"
                    placeholder="Topic for headline ideas..."
                    value={headlineTopic}
                    onChange={(e) => setHeadlineTopic(e.target.value)}
                  />
                  <button
                    className="ai-mini-btn"
                    onClick={() => setHeadlineIdeas(generateHeadlineIdeas(headlineTopic))}
                  >
                    Ideas
                  </button>
                </div>
                {headlineIdeas.length > 0 && (
                  <div className="ai-chips">
                    {headlineIdeas.map((idea) => (
                      <button
                        key={idea}
                        className="ai-chip"
                        onClick={() => handleApplyHeadlineIdea(idea)}
                      >
                        + {idea}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* AI Color Restyle */}
              <div className="ai-block">
                <label className="ai-label">AI Smart Color Restyle</label>
                <div className="ai-theme-list">
                  {AI_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      className="ai-theme-btn"
                      onClick={() => handleApplyAiTheme(theme)}
                    >
                      <span
                        className="ai-theme-dots"
                        style={{
                          background: `linear-gradient(135deg, ${theme.bg} 50%, ${theme.primary} 50%)`,
                        }}
                      />
                      <span>{theme.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Smart Align */}
              <div className="ai-block">
                <button className="stack-btn" onClick={handleSmartCenter}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <AlignCenter size={15} /> AI Auto-Center Layout
                  </span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="drawer-templates">
              <h3>Search Templates</h3>
              <div className="drawer-search-wrap">
                <Search size={14} className="drawer-search-icon" />
                <input
                  type="text"
                  className="drawer-search-input"
                  placeholder="Name, birthday, ppt, or TPL-105..."
                  value={tplSearch}
                  onChange={(e) => setTplSearch(e.target.value)}
                />
                {tplSearch && (
                  <button
                    type="button"
                    className="drawer-search-clear"
                    onClick={() => setTplSearch('')}
                    aria-label="Clear template search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="drawer-cat-pills">
                {templateCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`drawer-cat-pill ${tplCategory === cat ? 'active' : ''}`}
                    onClick={() => setTplCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredTemplates.length === 0 ? (
                <p className="ai-hint">
                  No templates matched &ldquo;{tplSearch}&rdquo;. Try another keyword or ID like
                  TPL-105.
                </p>
              ) : (
                <div className="drawer-tpl-list">
                  {filteredTemplates.map((tpl) => (
                    <button
                      key={tpl.id}
                      className="drawer-tpl-card"
                      onClick={() => applyTemplate(tpl)}
                    >
                      <div className="drawer-tpl-preview" style={{ background: tpl.previewBg }}>
                        <span className="drawer-tpl-uid">
                          <Hash size={10} />
                          {tpl.uid}
                        </span>
                        {tpl.isPresentation && tpl.slides?.length > 1 && (
                          <span className="drawer-tpl-slides">{tpl.slides.length} slides</span>
                        )}
                      </div>
                      <div className="drawer-tpl-meta">
                        <strong>{tpl.name}</strong>
                        <span>
                          {tpl.category} • {tpl.width}×{tpl.height}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'slides' && (
            <div className="ai-drawer">
              <div className="ai-header">
                <h3>
                  <Presentation size={15} /> PPT Presentation
                </h3>
                <span className="ppt-count-pill">
                  {activeSlideIdx + 1} / {slides.length || 1}
                </span>
              </div>

              <div className="ppt-drawer-actions">
                <button
                  className="btn btn-ai-gradient"
                  onClick={handleStartPresentation}
                  title="Preview slideshow fullscreen"
                >
                  <Play size={15} /> Present Slideshow
                </button>
                <button
                  className="stack-btn"
                  onClick={handleExportPptx}
                  disabled={isExportingPpt}
                  style={{ marginBottom: 0, textAlign: 'center', fontWeight: 600 }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Download size={15} /> {isExportingPpt ? 'Building PPTX...' : 'Download .PPTX'}
                  </span>
                </button>
                {(sizeRef.current.width !== 960 || sizeRef.current.height !== 540) && (
                  <button
                    className="ai-mini-btn"
                    onClick={resizeTo16By9}
                    title="Resize canvas to standard 16:9 widescreen slide"
                  >
                    Resize to 16:9 (960 × 540)
                  </button>
                )}
              </div>

              <div className="ai-block">
                <label className="ai-label">Add New Slide Layout</label>
                {SLIDE_LAYOUTS.map((layout) => (
                  <button
                    key={layout.id}
                    className="stack-btn"
                    style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: 8 }}
                    onClick={() => handleAddSlide(layout)}
                  >
                    <Plus size={14} color="#a78bfa" />
                    <span>{layout.name}</span>
                  </button>
                ))}
              </div>

              <div className="ai-block">
                <label className="ai-label">Quick PPT Deck Templates</label>
                {TEMPLATES.filter((t) => t.isPresentation).map((tpl) => (
                  <button
                    key={tpl.id}
                    className="ai-chip"
                    onClick={() => applyTemplate(tpl)}
                  >
                    <strong>{tpl.uid}</strong> • {tpl.name} ({tpl.slides?.length} slides)
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'text' && (
            <div>
              <h3>Add Text</h3>
              <button className="stack-btn" onClick={() => addText('Add a heading', 42, 'bold')}>
                <strong style={{ fontSize: 18 }}>Add a heading</strong>
              </button>
              <button
                className="stack-btn"
                onClick={() => addText('Add a subheading', 28, 'bold')}
              >
                <span style={{ fontSize: 15, fontWeight: 600 }}>Add a subheading</span>
              </button>
              <button className="stack-btn" onClick={() => addText('Add body text', 18, 'normal')}>
                <span style={{ fontSize: 13 }}>Add a little bit of body text</span>
              </button>
            </div>
          )}

          {activeTab === 'shapes' && (
            <div>
              <h3>Shapes</h3>
              <div className="drawer-grid">
                <button className="item-card" onClick={() => addShape('rect')}>
                  <Square size={28} color="#a78bfa" />
                  Rectangle
                </button>
                <button className="item-card" onClick={() => addShape('circle')}>
                  <Circle size={28} color="#f472b6" />
                  Circle
                </button>
                <button className="item-card" onClick={() => addShape('triangle')}>
                  <Triangle size={28} color="#38bdf8" />
                  Triangle
                </button>
              </div>
            </div>
          )}

          {activeTab === 'uploads' && (
            <div>
              <h3>Upload Image</h3>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleImageUpload}
              />
              <button
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} /> Choose Image
              </button>
            </div>
          )}

          {activeTab === 'background' && (
            <div>
              <h3>Canvas Background</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {BG_SWATCHES.map((color) => (
                  <button
                    key={color}
                    onClick={() => setBackgroundColor(color)}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 8,
                      background: color,
                      border: '2px solid #475569',
                      cursor: 'pointer',
                    }}
                    title={color}
                  />
                ))}
                <input
                  type="color"
                  className="color-picker"
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  title="Custom background color"
                />
              </div>
            </div>
          )}
        </aside>

        <main className="canvas-column">
          <div className="property-bar">
            {selectedObj ? (
              <>
                {selectedObj.type !== 'image' && (
                  <input
                    type="color"
                    className="color-picker"
                    value={objProps.fill}
                    onChange={(e) => updateProp('fill', e.target.value)}
                    title="Color"
                  />
                )}

                {isText && (
                  <>
                    <select
                      className="prop-select"
                      value={objProps.fontFamily}
                      onChange={(e) => updateProp('fontFamily', e.target.value)}
                    >
                      {FONTS.map((font) => (
                        <option key={font} value={font}>
                          {font}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      className="prop-number"
                      style={{ width: 64 }}
                      min={8}
                      max={180}
                      value={objProps.fontSize}
                      onChange={(e) => updateProp('fontSize', Number(e.target.value) || 16)}
                    />
                    <button
                      className={`prop-btn ${objProps.fontWeight === 'bold' ? 'active' : ''}`}
                      onClick={() =>
                        updateProp('fontWeight', objProps.fontWeight === 'bold' ? 'normal' : 'bold')
                      }
                    >
                      <Bold size={14} />
                    </button>
                    <button
                      className={`prop-btn ${objProps.fontStyle === 'italic' ? 'active' : ''}`}
                      onClick={() =>
                        updateProp(
                          'fontStyle',
                          objProps.fontStyle === 'italic' ? 'normal' : 'italic'
                        )
                      }
                    >
                      <Italic size={14} />
                    </button>
                    <button
                      className="prop-btn active"
                      onClick={() => handleMagicWrite('punchy')}
                      title="Magic AI Rewrite"
                    >
                      <Sparkles size={13} /> Magic Rewrite
                    </button>
                  </>
                )}

                <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  Opacity
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={objProps.opacity}
                    onChange={(e) => updateProp('opacity', Number(e.target.value))}
                  />
                </label>

                <button
                  className="prop-btn"
                  onClick={() => {
                    fabricRef.current?.bringForward(selectedObj);
                    saveHistory();
                  }}
                >
                  <ArrowUp size={14} /> Forward
                </button>
                <button
                  className="prop-btn"
                  onClick={() => {
                    fabricRef.current?.sendBackwards(selectedObj);
                    saveHistory();
                  }}
                >
                  <ArrowDown size={14} /> Backward
                </button>
                <button className="prop-btn" onClick={duplicateSelected}>
                  <Copy size={14} /> Duplicate
                </button>
                <button className="prop-btn danger" onClick={deleteSelected}>
                  <Trash2 size={14} /> Delete
                </button>
              </>
            ) : (
              <span style={{ fontSize: 13, color: '#64748b' }}>
                Select an element to edit its properties, or use Magic AI / Templates / PPT Slides on
                the left!
              </span>
            )}
          </div>

          <div className="stage-scroll">
            <div className="canvas-wrapper">
              <canvas ref={canvasElRef} />
            </div>
          </div>

          {/* PPT Slide Filmstrip */}
          {isPptMode && (
            <div className="slide-strip">
              <div className="slide-strip-list">
                {slides.map((slide, idx) => {
                  const isActive = idx === activeSlideIdx;
                  return (
                    <div
                      key={slide.id}
                      className={`slide-thumb-card ${isActive ? 'active' : ''}`}
                      onClick={() => handleSelectSlide(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectSlide(idx);
                        }
                      }}
                    >
                      <div
                        className="slide-thumb-preview"
                        style={{ background: slide.backgroundColor || '#ffffff' }}
                      >
                        {slide.thumbnail ? (
                          <img src={slide.thumbnail} alt={slide.name || `Slide ${idx + 1}`} />
                        ) : (
                          <span className="slide-thumb-placeholder">
                            {slide.name || `Slide ${idx + 1}`}
                          </span>
                        )}
                        <span className="slide-num-badge">{idx + 1}</span>
                      </div>

                      {isActive && (
                        <div
                          className="slide-thumb-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            title="Move left"
                            disabled={idx === 0}
                            onClick={() => handleMoveSlide(idx, -1)}
                          >
                            <ChevronLeft size={12} />
                          </button>
                          <button
                            type="button"
                            title="Move right"
                            disabled={idx === slides.length - 1}
                            onClick={() => handleMoveSlide(idx, 1)}
                          >
                            <ChevronRight size={12} />
                          </button>
                          <button
                            type="button"
                            title="Duplicate slide"
                            onClick={() => handleDuplicateSlide(idx)}
                          >
                            <Copy size={12} />
                          </button>
                          <button
                            type="button"
                            title="Delete slide"
                            disabled={slides.length <= 1}
                            onClick={() => handleDeleteSlide(idx)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="slide-add-btn"
                  onClick={() => handleAddSlide(SLIDE_LAYOUTS[0])}
                  title="Add blank slide"
                >
                  <Plus size={18} />
                  <span>Add Slide</span>
                </button>
              </div>
            </div>
          )}

          <div className="zoom-footer">
            <span style={{ marginRight: 'auto', color: '#64748b' }}>
              Canvas: {sizeRef.current.width} × {sizeRef.current.height} px
              {isPptMode ? ` • Slide ${activeSlideIdx + 1} of ${slides.length}` : ''}
            </span>
            <button className="prop-btn" onClick={() => changeZoom(zoom - 0.1)}>
              <ZoomOut size={14} />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button className="prop-btn" onClick={() => changeZoom(zoom + 0.1)}>
              <ZoomIn size={14} />
            </button>
          </div>
        </main>
      </div>

      {/* Fullscreen Slideshow Presentation Modal */}
      {isPresenting && (
        <div className="present-overlay" role="dialog" aria-modal="true">
          <div className="present-topbar">
            <strong>
              {projectTitle} — Slide {presentIdx + 1} of {presentImages.length}
            </strong>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setIsPresenting(false)}
            >
              <X size={16} /> Exit (Esc)
            </button>
          </div>
          <div className="present-stage">
            <button
              type="button"
              className="present-nav-btn"
              disabled={presentIdx === 0}
              onClick={() => setPresentIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous slide"
            >
              <ChevronLeft size={26} />
            </button>
            <div className="present-slide-frame">
              {presentImages[presentIdx] && (
                <img
                  src={presentImages[presentIdx]}
                  alt={`Slide ${presentIdx + 1}`}
                />
              )}
            </div>
            <button
              type="button"
              className="present-nav-btn"
              disabled={presentIdx >= presentImages.length - 1}
              onClick={() => setPresentIdx((i) => Math.min(presentImages.length - 1, i + 1))}
              aria-label="Next slide"
            >
              <ChevronRight size={26} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
