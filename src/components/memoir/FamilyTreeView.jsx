import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Users, RefreshCcw, ZoomIn, ZoomOut, UserCheck, UserPlus, Save, X } from 'lucide-react';
import { hierarchy, tree as d3tree } from 'd3-hierarchy';
import { API } from '../../config';
import { CsrfService } from '../../services/csrf';

const buildTree = (members) => {
  const byId = new Map();
  members.forEach((member) => {
    byId.set(member.id, { ...member, children: [] });
  });

  const roots = [];
  byId.forEach((member) => {
    if (member.parentIds && member.parentIds.length > 0) {
      member.parentIds.forEach((parentId) => {
        const parent = byId.get(parentId);
        if (parent) parent.children.push(member);
      });
    } else {
      roots.push(member);
    }
  });

  return roots;
};

const FamilyTreeView = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [minYear, setMinYear] = useState(null);
  const [maxYear, setMaxYear] = useState(null);
  const [includeUnknown, setIncludeUnknown] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [draggingId, setDraggingId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [nodeOverrides, setNodeOverrides] = useState({});
  const [contextMenu, setContextMenu] = useState(null);
  const [dragTarget, setDragTarget] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [relationshipModal, setRelationshipModal] = useState(null);
  const svgRef = useRef(null);
  const canvasRef = useRef(null);
  const panStartRef = useRef({ x: 0, y: 0 });

  const loadMembers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API.URL}/api/memoir/family-tree`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load family tree.');
      }
      setMembers(data.members || []);
    } catch (err) {
      setError(err.message || 'Unable to load family tree.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const element = canvasRef.current;
    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      element.dataset.width = rect.width;
      element.dataset.height = rect.height;
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const yearRange = useMemo(() => {
    const years = members
      .map((member) => member.birthDate && new Date(member.birthDate).getFullYear())
      .filter(Boolean);
    if (!years.length) return null;
    return { min: Math.min(...years), max: Math.max(...years) };
  }, [members]);

  useEffect(() => {
    if (yearRange && minYear === null && maxYear === null) {
      setMinYear(yearRange.min);
      setMaxYear(yearRange.max);
    }
  }, [yearRange, minYear, maxYear]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return members.filter((member) => {
      const matchesQuery = !query || member.name.toLowerCase().includes(query);
      const birthYear = member.birthDate ? new Date(member.birthDate).getFullYear() : null;
      const withinYear =
        birthYear === null
          ? includeUnknown
          : (minYear === null || birthYear >= minYear) && (maxYear === null || birthYear <= maxYear);
      return matchesQuery && withinYear;
    });
  }, [members, search, minYear, maxYear, includeUnknown]);

  const tree = useMemo(() => buildTree(filteredMembers), [filteredMembers]);
  const layout = useMemo(() => {
    if (!tree.length) return null;
    const root = hierarchy({ name: 'Family', children: tree });
    const layoutTree = d3tree().nodeSize([120, 220]);
    layoutTree(root);
    const nodes = root.descendants().filter((node) => node.depth > 0);
    const links = root.links().filter((link) => link.target.depth > 0);
    const xValues = nodes.map((node) => node.x);
    const yValues = nodes.map((node) => node.y);
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    const minY = Math.min(...yValues);
    const maxY = Math.max(...yValues);
    return {
      nodes,
      links,
      width: maxY - minY + 300,
      height: maxX - minX + 240,
      offsetX: -minY + 150,
      offsetY: -minX + 120,
    };
  }, [tree]);

  const nodePositions = useMemo(() => {
    if (!layout) return new Map();
    const positions = new Map();
    layout.nodes.forEach((node) => {
      positions.set(node.data.id, {
        x: node.y,
        y: node.x,
        name: node.data.name,
        relationship: node.data.relationship,
      });
    });
    return positions;
  }, [layout]);

  const getNodePosition = (id) => {
    const override = nodeOverrides[id];
    if (override) return override;
    return nodePositions.get(id);
  };

  const collaborators = useMemo(
    () => members.filter((member) => member.hasAccepted),
    [members]
  );

  const focusNode = (id) => {
    if (!layout || !canvasRef.current) return;
    const node = getNodePosition(id);
    if (!node) return;
    const width = Number(canvasRef.current.dataset.width || 0);
    const height = Number(canvasRef.current.dataset.height || 0);
    const scale = view.scale;
    const offsetX = width / 2 - (node.x + layout.offsetX) * scale;
    const offsetY = height / 2 - (node.y + layout.offsetY) * scale;
    setView((prev) => ({ ...prev, x: offsetX, y: offsetY }));
  };

  const fitToScreen = () => {
    if (!layout || !canvasRef.current) return;
    const width = Number(canvasRef.current.dataset.width || 0);
    const height = Number(canvasRef.current.dataset.height || 0);
    if (!width || !height) return;
    const scale = Math.min(width / layout.width, height / layout.height) * 0.9;
    const x = (width - layout.width * scale) / 2;
    const y = (height - layout.height * scale) / 2;
    setView({ x, y, scale: Math.min(2.2, Math.max(0.6, scale)) });
  };

  useEffect(() => {
    fitToScreen();
  }, [layout]);

  const renderNode = (node, depth = 0) => (
    <div key={node.id} style={{ marginLeft: depth * 16, marginTop: 12 }}>
      <div style={styles.node}>
        <div>
          <p style={styles.nodeName}>{node.name}</p>
          <p style={styles.nodeMeta}>
            {node.relationship} · {node.isLiving ? 'Living' : 'In Memoriam'}
          </p>
        </div>
        {node.email && <span style={styles.nodeBadge}>Invitable</span>}
      </div>
      {node.children && node.children.length > 0 && (
        <div style={styles.children}>
          {node.children.map((child) => renderNode(child, depth + 1))}
        </div>
      )}
    </div>
  );

  const handleWheel = (event) => {
    event.preventDefault();
    const delta = Math.sign(event.deltaY) * -0.1;
    setView((prev) => {
      const nextScale = Math.min(2.2, Math.max(0.6, prev.scale + delta));
      return { ...prev, scale: nextScale };
    });
  };

  const handlePanStart = (event) => {
    if (event.button !== 0) return;
    setIsPanning(true);
    panStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePanMove = (event) => {
    if (draggingId) return;
    if (!isPanning) return;
    const dx = event.clientX - panStartRef.current.x;
    const dy = event.clientY - panStartRef.current.y;
    panStartRef.current = { x: event.clientX, y: event.clientY };
    setView((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
  };

  const handlePanEnd = () => setIsPanning(false);

  const handleNodePointerDown = (event, nodeId) => {
    event.stopPropagation();
    setDraggingId(nodeId);
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;
    const position = nodePositions.get(nodeId);
    if (!position) return;
    const pointerX = (event.clientX - svgRect.left - view.x) / view.scale;
    const pointerY = (event.clientY - svgRect.top - view.y) / view.scale;
    setDragOffset({ x: position.x - pointerX, y: position.y - pointerY });
  };

  const handleNodePointerMove = (event) => {
    if (!draggingId) return;
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;
    const pointerX = (event.clientX - svgRect.left - view.x) / view.scale;
    const pointerY = (event.clientY - svgRect.top - view.y) / view.scale;
    const base = nodePositions.get(draggingId);
    setNodeOverrides((prev) => ({
      ...prev,
      [draggingId]: {
        ...base,
        x: pointerX + dragOffset.x,
        y: pointerY + dragOffset.y,
      },
    }));
    
    // Check for potential drop target
    let targetId = null;
    nodePositions.forEach((_pos, id) => {
      if (id === draggingId) return;
      const pos = getNodePosition(id);
      if (!pos) return;
      const dist = Math.hypot(pos.x - pointerX, pos.y - pointerY);
      if (dist < 60) {
        targetId = id;
      }
    });
    setDragTarget(targetId);
  };

  const handleNodePointerUp = async (event) => {
    if (!draggingId) return;
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;
    const pointerX = (event.clientX - svgRect.left - view.x) / view.scale;
    const pointerY = (event.clientY - svgRect.top - view.y) / view.scale;
    let targetId = null;
    nodePositions.forEach((_pos, id) => {
      if (id === draggingId) return;
      const pos = getNodePosition(id);
      if (!pos) return;
      const dist = Math.hypot(pos.x - pointerX, pos.y - pointerY);
      if (dist < 60) {
        targetId = id;
      }
    });
    
    if (targetId) {
      setRelationshipModal({
        sourceId: draggingId,
        targetId: targetId,
        sourceName: members.find(m => m.id === draggingId)?.name || 'Unknown',
        targetName: members.find(m => m.id === targetId)?.name || 'Unknown'
      });
    }
    
    setDraggingId(null);
    setDragTarget(null);
    setNodeOverrides((prev) => {
      const next = { ...prev };
      delete next[draggingId];
      return next;
    });
  };

  const selectedMember = members.find((member) => member.id === selectedId) || null;

  const startEdit = (member) => {
    setEditDraft({
      name: member.name,
      relationship: member.relationship || '',
      email: member.email || '',
      birthDate: member.birthDate ? member.birthDate.slice(0, 10) : '',
      isLiving: member.isLiving,
      story: member.metadata?.story || '',
      parentIds: member.parentIds || []
    });
  };

  const handleContextMenu = (event, nodeId) => {
    event.preventDefault();
    event.stopPropagation();
    const member = members.find(m => m.id === nodeId);
    if (!member) return;
    
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;
    
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      nodeId: nodeId,
      nodeName: member.name
    });
  };

  const saveEdit = async () => {
    if (!selectedMember || !editDraft) return;
    setSaving(true);
    setSaveError('');
    try {
      const headers = await CsrfService.getHeaders();
      const response = await fetch(`${API.URL}/api/memoir/family-tree/${selectedMember.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          name: editDraft.name.trim(),
          relationship: editDraft.relationship.trim(),
          email: editDraft.email.trim(),
          birthDate: editDraft.birthDate || null,
          isLiving: editDraft.isLiving,
          metadata: { story: editDraft.story.trim() },
          parentIds: editDraft.parentIds || selectedMember.parentIds
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update member.');
      }
      setEditDraft(null);
      await loadMembers();
    } catch (err) {
      setSaveError(err.message || 'Failed to update member.');
    } finally {
      setSaving(false);
    }
  };

  const updateRelationship = async (sourceId, targetId, relationshipType) => {
    try {
      const headers = await CsrfService.getHeaders();
      let body = {};
      
      if (relationshipType === 'parent') {
        body = { parentIds: [targetId] };
      } else if (relationshipType === 'child') {
        const targetMember = members.find(m => m.id === targetId);
        const currentParents = targetMember?.parentIds || [];
        if (!currentParents.includes(sourceId)) {
          body = { parentIds: [...currentParents, sourceId] };
          await fetch(`${API.URL}/api/memoir/family-tree/${targetId}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              ...headers,
            },
            body: JSON.stringify(body),
          });
          await loadMembers();
          return;
        }
      } else if (relationshipType === 'spouse') {
        body = { relationship: 'Spouse', spouseId: targetId };
      } else if (relationshipType === 'sibling') {
        const targetMember = members.find(m => m.id === targetId);
        const targetParents = targetMember?.parentIds || [];
        if (targetParents.length > 0) {
          body = { parentIds: targetParents };
        }
      } else if (relationshipType === 'remove') {
        body = { parentIds: [] };
      }
      
      const response = await fetch(`${API.URL}/api/memoir/family-tree/${sourceId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(body),
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update relationship');
      }
      
      await loadMembers();
      setRelationshipModal(null);
    } catch (err) {
      setError(err.message || 'Failed to update relationship');
      setRelationshipModal(null);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.icon}>
          <Users size={20} />
        </div>
        <div>
          <h3 style={styles.title}>Family Tree</h3>
          <p style={styles.subtitle}>A living map of your lineage and loved ones.</p>
        </div>
        <div style={styles.toolbar}>
          <button type="button" style={styles.refreshButton} onClick={loadMembers}>
            <RefreshCcw size={14} />
            Refresh
          </button>
          <button type="button" style={styles.refreshButton} onClick={fitToScreen}>
            Fit
          </button>
          <button type="button" style={styles.iconButton} onClick={() => setView((prev) => ({ ...prev, scale: Math.min(prev.scale + 0.1, 2.2) }))}>
            <ZoomIn size={14} />
          </button>
          <button type="button" style={styles.iconButton} onClick={() => setView((prev) => ({ ...prev, scale: Math.max(prev.scale - 0.1, 0.6) }))}>
            <ZoomOut size={14} />
          </button>
        </div>
      </div>

      <div style={styles.filters}>
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name..."
          style={styles.search}
        />
        {yearRange && (
          <div style={styles.yearFilters}>
            <div style={styles.yearField}>
              <label>From</label>
              <input
                type="range"
                min={yearRange.min}
                max={yearRange.max}
                value={minYear ?? yearRange.min}
                onChange={(event) => setMinYear(Number(event.target.value))}
              />
              <span>{minYear ?? yearRange.min}</span>
            </div>
            <div style={styles.yearField}>
              <label>To</label>
              <input
                type="range"
                min={yearRange.min}
                max={yearRange.max}
                value={maxYear ?? yearRange.max}
                onChange={(event) => setMaxYear(Number(event.target.value))}
              />
              <span>{maxYear ?? yearRange.max}</span>
            </div>
            <label style={styles.checkbox}>
              <input
                type="checkbox"
                checked={includeUnknown}
                onChange={(event) => setIncludeUnknown(event.target.checked)}
              />
              Include unknown years
            </label>
          </div>
        )}
      </div>

      {loading && <p style={styles.statusText}>Loading family tree...</p>}
      {error && <p style={styles.error}>{error}</p>}

      {!loading && !error && tree.length === 0 && (
        <p style={styles.statusText}>No family members yet. Add someone to begin.</p>
      )}

      {!loading && !error && tree.length > 0 && (
        <div style={styles.canvas} ref={canvasRef}>
          {layout ? (
            <svg
              ref={svgRef}
              width={layout.width}
              height={layout.height}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              style={styles.svg}
              onWheel={handleWheel}
              onPointerDown={handlePanStart}
              onPointerMove={(event) => {
                handlePanMove(event);
                handleNodePointerMove(event);
              }}
              onPointerUp={(event) => {
                handlePanEnd();
                handleNodePointerUp(event);
              }}
              onPointerLeave={handlePanEnd}
              onClick={() => {
                setSelectedId(null);
                setEditDraft(null);
                setContextMenu(null);
              }}
            >
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
                </pattern>
                <radialGradient id="nodeGlow" r="0.6">
                  <stop offset="0%" stopColor="rgba(207,181,59,0.55)" />
                  <stop offset="100%" stopColor="rgba(207,181,59,0)" />
                </radialGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
              <g transform={`translate(${view.x + layout.offsetX}, ${view.y + layout.offsetY}) scale(${view.scale})`}>
                {layout.links.map((link, index) => (
                  <path
                    key={`link-${index}`}
                    d={`M${link.source.y},${link.source.x} C${link.source.y + 100},${link.source.x} ${link.target.y - 100},${link.target.x} ${link.target.y},${link.target.x}`}
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="2"
                    fill="none"
                  />
                ))}
                {layout.nodes.map((node) => {
                  const isSelected = selectedId === node.data.id;
                  const isHovered = hoverId === node.data.id;
                  const matchesSearch = search.trim() && node.data.name.toLowerCase().includes(search.trim().toLowerCase());
                  const displayX = getNodePosition(node.data.id)?.x ?? node.y;
                  const displayY = getNodePosition(node.data.id)?.y ?? node.x;
                  return (
                    <g
                      key={node.data.id}
                      transform={`translate(${displayX}, ${displayY})`}
                      onPointerDown={(event) => handleNodePointerDown(event, node.data.id)}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedId(node.data.id);
                        startEdit(node.data);
                      }}
                      onMouseEnter={() => setHoverId(node.data.id)}
                      onMouseLeave={() => setHoverId(null)}
                      style={{ cursor: 'grab' }}
                    >
                      <circle cx={0} cy={0} r={60} fill="url(#nodeGlow)" opacity={isSelected ? 0.6 : 0.3} />
                      <rect
                        x={-92}
                        y={-32}
                        width={184}
                        height={64}
                        rx={16}
                        fill={isSelected ? 'rgba(207,181,59,0.2)' : isHovered ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.45)'}
                        stroke={isSelected || matchesSearch ? 'rgba(207,181,59,0.8)' : 'rgba(255,255,255,0.1)'}
                      />
                      <circle cx={-64} cy={0} r={16} fill="rgba(207,181,59,0.2)" stroke="rgba(207,181,59,0.5)" />
                      <text x={-64} y={4} textAnchor="middle" fill="#cfb53b" fontSize="10" fontWeight="700">
                        {node.data.name?.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                      </text>
                      <text
                        x={0}
                        y={-6}
                        textAnchor="middle"
                        fill="#fff"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {node.data.name}
                      </text>
                      {node.data.relationship && (
                        <text x={0} y={14} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">
                          {node.data.relationship}
                        </text>
                      )}
                      {node.data.hasAccepted && (
                        <text x={70} y={-10} textAnchor="middle" fill="#4caf50" fontSize="10">
                          ●
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          ) : (
            <div style={styles.tree}>{tree.map((node) => renderNode(node))}</div>
          )}
          {hoverId && (
            <div style={styles.hoverCard}>
              {(() => {
                const member = members.find((entry) => entry.id === hoverId);
                if (!member) return null;
                return (
                  <>
                    <strong>{member.name}</strong>
                    <span>{member.relationship || 'Family'}</span>
                    <span>{member.email || 'No email'}</span>
                    <span>{member.metadata?.story || 'No story yet'}</span>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            background: 'var(--color-bg)',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            padding: '0.5rem',
            zIndex: 1000,
            minWidth: '200px'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ padding: '0.5rem', borderBottom: '1px solid var(--color-border)', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
            {contextMenu.nodeName}
          </div>
          <button
            style={styles.contextMenuItem}
            onClick={() => {
              setSelectedId(contextMenu.nodeId);
              const member = members.find(m => m.id === contextMenu.nodeId);
              if (member) startEdit(member);
              setContextMenu(null);
            }}
          >
            Edit Details
          </button>
          <button
            style={styles.contextMenuItem}
            onClick={() => {
              setEditMode(true);
              setContextMenu(null);
            }}
          >
            Edit Relationships
          </button>
          <button
            style={styles.contextMenuItem}
            onClick={() => {
              updateRelationship(contextMenu.nodeId, null, 'remove');
              setContextMenu(null);
            }}
          >
            Remove Relationships
          </button>
        </div>
      )}

      {/* Relationship Modal */}
      {relationshipModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setRelationshipModal(null)}
        >
          <div
            style={{
              background: 'var(--color-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: '16px',
              padding: '2rem',
              maxWidth: '400px',
              width: '90%',
              color: 'var(--color-text)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.2rem' }}>Set Relationship</h3>
            <p style={{ marginBottom: '1.5rem', opacity: 0.8 }}>
              How is <strong>{relationshipModal.sourceName}</strong> related to <strong>{relationshipModal.targetName}</strong>?
            </p>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <button
                style={styles.relationshipButton}
                onClick={() => updateRelationship(relationshipModal.sourceId, relationshipModal.targetId, 'parent')}
              >
                {relationshipModal.targetName} is parent of {relationshipModal.sourceName}
              </button>
              <button
                style={styles.relationshipButton}
                onClick={() => updateRelationship(relationshipModal.sourceId, relationshipModal.targetId, 'child')}
              >
                {relationshipModal.targetName} is child of {relationshipModal.sourceName}
              </button>
              <button
                style={styles.relationshipButton}
                onClick={() => updateRelationship(relationshipModal.sourceId, relationshipModal.targetId, 'spouse')}
              >
                {relationshipModal.targetName} is spouse of {relationshipModal.sourceName}
              </button>
              <button
                style={styles.relationshipButton}
                onClick={() => updateRelationship(relationshipModal.sourceId, relationshipModal.targetId, 'sibling')}
              >
                {relationshipModal.targetName} is sibling of {relationshipModal.sourceName}
              </button>
              <button
                style={{ ...styles.secondaryButton, marginTop: '0.5rem' }}
                onClick={() => setRelationshipModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={styles.sidePanel}>
        <div style={styles.panelCard}>
          <h4 style={styles.panelTitle}>Collaborators</h4>
          {collaborators.length === 0 && <p style={styles.statusText}>No active collaborators yet.</p>}
          {collaborators.map((member) => (
            <div key={member.id} style={styles.collabRow}>
              <UserCheck size={14} />
              <span>{member.name}</span>
            </div>
          ))}
        </div>

        <div style={styles.panelCard}>
          <h4 style={styles.panelTitle}>Profile</h4>
          {!selectedMember && <p style={styles.statusText}>Select a node to view details.</p>}
          {selectedMember && editDraft && (
            <div style={styles.profileForm}>
              <input
                style={styles.input}
                value={editDraft.name}
                onChange={(event) => setEditDraft((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Full name"
              />
              <input
                style={styles.input}
                value={editDraft.relationship}
                onChange={(event) => setEditDraft((prev) => ({ ...prev, relationship: event.target.value }))}
                placeholder="Relationship"
              />
              <input
                style={styles.input}
                value={editDraft.email}
                onChange={(event) => setEditDraft((prev) => ({ ...prev, email: event.target.value }))}
                placeholder="Email"
              />
              <input
                style={styles.input}
                type="date"
                value={editDraft.birthDate}
                onChange={(event) => setEditDraft((prev) => ({ ...prev, birthDate: event.target.value }))}
              />
              <label style={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={editDraft.isLiving}
                  onChange={(event) => setEditDraft((prev) => ({ ...prev, isLiving: event.target.checked }))}
                />
                Living
              </label>
              <textarea
                style={styles.textarea}
                rows={3}
                value={editDraft.story}
                onChange={(event) => setEditDraft((prev) => ({ ...prev, story: event.target.value }))}
                placeholder="Story note"
              />
              {saveError && <p style={styles.error}>{saveError}</p>}
              <div style={styles.profileActions}>
                <button type="button" style={styles.secondaryButton} onClick={() => setEditDraft(null)}>
                  <X size={14} /> Cancel
                </button>
                <button type="button" style={styles.primaryButton} onClick={saveEdit} disabled={saving}>
                  <Save size={14} /> {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
              <div style={{ marginTop: '1rem', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '0.8rem' }}>
                <strong>Quick Actions:</strong>
                <div style={{ marginTop: '0.25rem' }}>• Right-click any node for relationship options</div>
                <div>• Drag nodes to create new parent-child relationships</div>
                <div>• Green highlight shows valid drop targets</div>
              </div>
            </div>
          )}
          {selectedMember && !editDraft && (
            <div style={styles.profileActions}>
              <button type="button" style={styles.secondaryButton} onClick={() => startEdit(selectedMember)}>
                <UserPlus size={14} /> Edit
              </button>
              <button type="button" style={styles.primaryButton} onClick={() => focusNode(selectedMember.id)}>
                Focus
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  card: {
    background: 'var(--color-surface)',
    borderRadius: '16px',
    padding: '1.5rem',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '1rem',
  },
  toolbar: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  icon: {
    width: '42px',
    height: '42px',
    borderRadius: '12px',
    background: 'rgba(207,181,59,0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#cfb53b',
  },
  title: {
    margin: 0,
    fontSize: '1.1rem',
  },
  subtitle: {
    margin: 0,
    opacity: 0.7,
    fontSize: '0.85rem',
  },
  refreshButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.4rem 0.7rem',
    borderRadius: '999px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    fontSize: '0.75rem',
  },
  iconButton: {
    width: '32px',
    height: '32px',
    borderRadius: '999px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
  },
  filters: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '1rem',
  },
  search: {
    padding: '0.5rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  yearFilters: {
    display: 'grid',
    gap: '0.5rem',
  },
  yearField: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    fontSize: '0.8rem',
    opacity: 0.8,
  },
  checkbox: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.8rem',
    opacity: 0.7,
  },
  statusText: {
    opacity: 0.6,
    fontSize: '0.9rem',
  },
  error: {
    color: '#f87171',
  },
  tree: {
    marginTop: '1rem',
  },
  canvas: {
    marginTop: '1rem',
    overflow: 'auto',
    borderRadius: '12px',
    border: '1px dashed var(--color-border)',
    padding: '1rem',
    position: 'relative',
    minHeight: '380px',
  },
  svg: {
    display: 'block',
    minWidth: '100%',
  },
  hoverCard: {
    position: 'absolute',
    right: '16px',
    top: '16px',
    background: 'var(--color-surface-strong, rgba(0,0,0,0.75))',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '0.75rem 1rem',
    display: 'grid',
    gap: '0.25rem',
    fontSize: '0.75rem',
    maxWidth: '220px',
    pointerEvents: 'none',
  },
  sidePanel: {
    marginTop: '1.5rem',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1rem',
  },
  panelCard: {
    background: 'var(--color-surface)',
    borderRadius: '14px',
    padding: '1rem',
    border: '1px solid var(--color-border)',
  },
  panelTitle: {
    margin: '0 0 0.75rem',
    fontSize: '0.95rem',
  },
  collabRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.85rem',
    opacity: 0.8,
    marginBottom: '0.4rem',
  },
  profileForm: {
    display: 'grid',
    gap: '0.6rem',
  },
  input: {
    padding: '0.5rem 0.7rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  textarea: {
    padding: '0.5rem 0.7rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    resize: 'vertical',
  },
  profileActions: {
    display: 'flex',
    gap: '0.5rem',
  },
  primaryButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid rgba(207,181,59,0.4)',
    background: 'rgba(207,181,59,0.2)',
    color: '#cfb53b',
    cursor: 'pointer',
  },
  secondaryButton: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.4rem',
    padding: '0.5rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid var(--color-border)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    cursor: 'pointer',
  },
  node: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    borderRadius: '12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
  },
  nodeName: {
    margin: 0,
    fontWeight: 600,
  },
  nodeMeta: {
    margin: 0,
    fontSize: '0.8rem',
    opacity: 0.7,
  },
  nodeBadge: {
    fontSize: '0.7rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '999px',
    border: '1px solid rgba(207,181,59,0.35)',
    color: '#cfb53b',
  },
  children: {
    marginTop: '0.5rem',
    borderLeft: '1px dashed var(--color-border)',
    marginLeft: '1rem',
    paddingLeft: '0.5rem',
  },
  contextMenuItem: {
    display: 'block',
    width: '100%',
    padding: '0.5rem 0.75rem',
    background: 'transparent',
    border: 'none',
    color: 'var(--color-text)',
    textAlign: 'left',
    cursor: 'pointer',
    borderRadius: '8px',
    transition: 'background 0.2s',
    fontSize: '0.9rem',
    ':hover': {
      background: 'rgba(255,255,255,0.1)'
    }
  },
  relationshipButton: {
    padding: '0.75rem 1rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text)',
    borderRadius: '10px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.2s',
    fontSize: '0.9rem',
    ':hover': {
      background: 'rgba(207,181,59,0.1)',
      borderColor: 'rgba(207,181,59,0.3)'
    }
  },
  editModeButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.4rem 0.7rem',
    borderRadius: '999px',
    border: '1px solid rgba(207,181,59,0.5)',
    background: 'rgba(207,181,59,0.2)',
    color: '#cfb53b',
    cursor: 'pointer',
    fontSize: '0.75rem',
  },
};

export default FamilyTreeView;
