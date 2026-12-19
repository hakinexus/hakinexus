export function ArchitectureDiagram({
  variant,
}: {
  variant: 'kinetik' | 'lattice' | 'trace' | 'vault';
}) {
  const diagrams: Record<
    typeof variant,
    { label: string; nodes: { x: number; y: number; w: number; h: number; title: string; sub: string; accent?: boolean }[]; lines: string[] }
  > = {
    kinetik: {
      label: 'kinetik wait-free ring buffer pipeline',
      nodes: [
        { x: 24, y: 66, w: 148, h: 68, title: 'Ingest Thread', sub: 'varint encode' },
        { x: 224, y: 50, w: 192, h: 100, title: 'SPSC Ring Buffer', sub: '64B padded cursors', accent: true },
        { x: 468, y: 66, w: 148, h: 68, title: 'Wasm Linear Mem', sub: 'zero-copy view' },
        { x: 668, y: 66, w: 148, h: 68, title: 'Frame Inspector', sub: '60 fps drain' },
      ],
      lines: ['M172 100H224', 'M416 100H468', 'M616 100H668'],
    },
    lattice: {
      label: 'lattice-db columnar scan architecture',
      nodes: [
        { x: 24, y: 66, w: 152, h: 68, title: 'CRC32 WAL', sub: 'coalesced fsync' },
        { x: 228, y: 66, w: 164, h: 68, title: 'Row Group (64k)', sub: 'immutable segments', accent: true },
        { x: 444, y: 34, w: 168, h: 56, title: 'Zone Map', sub: 'min / max skip' },
        { x: 444, y: 112, w: 168, h: 56, title: 'Bloom Index', sub: 'point pruning' },
        { x: 664, y: 66, w: 152, h: 68, title: 'Vectorized Scan', sub: 'predicate pushdown' },
      ],
      lines: ['M176 100H228', 'M392 90L444 62', 'M392 110L444 140', 'M612 62L664 90', 'M612 140L664 110'],
    },
    trace: {
      label: 'trace-kit deterministic layout engine',
      nodes: [
        { x: 24, y: 66, w: 156, h: 68, title: 'OTLP Stream', sub: 'typed parser' },
        { x: 236, y: 66, w: 176, h: 68, title: 'Float64 Layout', sub: 'precomputed bounds', accent: true },
        { x: 468, y: 66, w: 164, h: 68, title: 'Window Culling', sub: 'O(visible spans)' },
        { x: 684, y: 66, w: 132, h: 68, title: 'Flame Canvas', sub: 'keyboard scrub' },
      ],
      lines: ['M180 100H236', 'M412 100H468', 'M632 100H684'],
    },
    vault: {
      label: 'vaultd envelope encryption request path',
      nodes: [
        { x: 24, y: 66, w: 152, h: 68, title: 'Client Lease', sub: 'short-lived token' },
        { x: 228, y: 66, w: 164, h: 68, title: 'HMAC Audit Log', sub: 'append before read', accent: true },
        { x: 444, y: 66, w: 168, h: 68, title: 'KMS Envelope', sub: 'AES-256-GCM unwrap' },
        { x: 664, y: 66, w: 152, h: 68, title: 'Scoped Payload', sub: 'constant-time auth' },
      ],
      lines: ['M176 100H228', 'M392 100H444', 'M612 100H664'],
    },
  };

  const d = diagrams[variant];

  return (
    <figure className="my-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 overflow-x-auto thin-scroll">
      <svg
        viewBox="0 0 840 200"
        className="w-full min-w-[620px] h-auto"
        role="img"
        aria-label={d.label}
      >
        <defs>
          <marker
            id={`arrow-${variant}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 5 L 0 9" fill="none" stroke="var(--text-muted)" strokeWidth="1.2" />
          </marker>
        </defs>

        {d.lines.map((path, idx) => (
          <path
            key={idx}
            d={path}
            fill="none"
            stroke="var(--border-active)"
            strokeWidth="1.25"
            markerEnd={`url(#arrow-${variant})`}
          />
        ))}

        {d.nodes.map((node) => (
          <g key={node.title}>
            <rect
              x={node.x}
              y={node.y}
              width={node.w}
              height={node.h}
              rx={4}
              fill="var(--bg-elevated)"
              stroke={node.accent ? 'var(--accent-live)' : 'var(--border-active)'}
              strokeWidth="1"
            />
            <text
              x={node.x + node.w / 2}
              y={node.y + node.h / 2 - 5}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="12.5"
              fontWeight="500"
              fontFamily="var(--font-sans)"
            >
              {node.title}
            </text>
            <text
              x={node.x + node.w / 2}
              y={node.y + node.h / 2 + 14}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="10.5"
              fontFamily="var(--font-mono)"
            >
              {node.sub}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 font-mono text-[11px] text-[var(--text-muted)] text-center">
        Figure 1 — {d.label}
      </figcaption>
    </figure>
  );
}
