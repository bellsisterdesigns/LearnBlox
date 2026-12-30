export function ColosseumBackdrop({ impact = false }: { impact?: boolean }) {
  return (
    <svg className="world-backdrop" viewBox="0 0 360 210" aria-hidden="true">
      <rect width="360" height="210" fill="#4fc3f7" />
      <rect y="0" width="360" height="28" fill="#29b6f6" />
      {[18, 58, 98, 138, 178, 218, 258, 298, 338].map((x) => (
        <g key={x}>
          <rect x={x} y="36" width="16" height="22" fill="#90a4ae" />
          <rect x={x + 3} y="40" width="4" height="4" fill="#fff59d" />
          <rect x={x + 9} y="40" width="4" height="4" fill="#ffe0b2" />
        </g>
      ))}
      <rect y="58" width="360" height="18" fill="#78909c" />
      <rect y="76" width="360" height="16" fill="#607d8b" />
      <rect y="150" width="360" height="60" fill="#8d6e63" />
      <rect y="150" width="360" height="8" fill="#a1887f" />
      <rect x="24" y="8" width="10" height="28" fill="#cfd8dc" />
      <rect x="326" y="8" width="10" height="28" fill="#cfd8dc" />
      <rect x="16" y="4" width="26" height="10" fill="#fff59d" />
      <rect x="318" y="4" width="26" height="10" fill="#fff59d" />
      <rect x="40" y="168" width="8" height="8" fill="#ffe082" opacity="0.7" />
      <rect x="300" y="176" width="6" height="6" fill="#fff" opacity="0.6" />
      {impact ? <rect x="120" y="168" width="120" height="8" fill="#ffeb3b" opacity="0.7" /> : null}
    </svg>
  )
}

export function EraBackdrop({ eraId }: { eraId: string }) {
  return (
    <svg className="world-backdrop" viewBox="0 0 360 200" aria-hidden="true">
      {eraId === 'egypt' ? <Egypt /> : null}
      {eraId === 'knights' ? <Knights /> : null}
      {eraId === 'revolution' ? <Revolution /> : null}
      {eraId === 'west' ? <West /> : null}
      {eraId === 'moon' ? <Moon /> : null}
    </svg>
  )
}

function Egypt() {
  return (
    <g>
      <rect width="360" height="200" fill="#ffe082" />
      <rect y="140" width="360" height="60" fill="#d7a15a" />
      <polygon points="70,140 120,62 170,140" fill="#f9a825" />
      <polygon points="150,140 210,48 270,140" fill="#ffb300" />
      <rect x="28" y="108" width="10" height="32" fill="#6d4c41" />
      <rect x="18" y="96" width="30" height="14" fill="#43a047" />
      <rect x="310" y="112" width="10" height="28" fill="#6d4c41" />
      <rect x="300" y="100" width="30" height="14" fill="#43a047" />
    </g>
  )
}

function Knights() {
  return (
    <g>
      <rect width="360" height="200" fill="#90caf9" />
      <rect y="142" width="360" height="58" fill="#7cb342" />
      <rect x="118" y="70" width="124" height="72" fill="#90a4ae" />
      <rect x="108" y="52" width="28" height="90" fill="#78909c" />
      <rect x="224" y="52" width="28" height="90" fill="#78909c" />
      <rect x="150" y="96" width="24" height="46" fill="#5d4037" />
      <rect x="168" y="40" width="8" height="22" fill="#c62828" />
      <rect x="176" y="40" width="22" height="12" fill="#e53935" />
    </g>
  )
}

function Revolution() {
  return (
    <g>
      <rect width="360" height="200" fill="#bbdefb" />
      <rect y="146" width="360" height="54" fill="#8d6e63" />
      <rect x="110" y="78" width="140" height="68" fill="#efebe9" />
      <rect x="150" y="50" width="60" height="28" fill="#d7ccc8" />
      <rect x="168" y="108" width="24" height="38" fill="#5d4037" />
      <rect x="48" y="118" width="8" height="28" fill="#5d4037" />
      <rect x="42" y="108" width="20" height="12" fill="#ffcc80" />
      <rect x="300" y="118" width="8" height="28" fill="#5d4037" />
      <rect x="294" y="108" width="20" height="12" fill="#ffcc80" />
    </g>
  )
}

function West() {
  return (
    <g>
      <rect width="360" height="200" fill="#ffcc80" />
      <rect y="144" width="360" height="56" fill="#a1887f" />
      <polygon points="20,144 70,78 120,144" fill="#8d6e63" />
      <polygon points="250,144 300,70 350,144" fill="#6d4c41" />
      <rect x="130" y="96" width="100" height="48" fill="#6d4c41" />
      <rect x="148" y="84" width="64" height="14" fill="#5d4037" />
      <rect x="168" y="112" width="22" height="32" fill="#3e2723" />
    </g>
  )
}

function Moon() {
  return (
    <g>
      <rect width="360" height="200" fill="#212121" />
      <rect y="140" width="360" height="60" fill="#9e9e9e" />
      <rect x="40" y="156" width="36" height="12" fill="#757575" />
      <rect x="250" y="164" width="48" height="14" fill="#616161" />
      <rect x="286" y="28" width="36" height="36" fill="#4fc3f7" />
      <rect x="294" y="36" width="12" height="10" fill="#81c784" />
    </g>
  )
}

export function TimePortal() {
  return (
    <svg className="time-portal-art" viewBox="0 0 80 80" aria-hidden="true">
      <rect x="8" y="8" width="64" height="64" fill="#7c4dff" />
      <rect x="18" y="18" width="44" height="44" fill="#311b92" />
      <rect x="28" y="28" width="24" height="24" fill="#ea80fc" />
      <rect x="36" y="12" width="8" height="8" fill="#fff59d" />
    </svg>
  )
}

export function LaunchpadBackdrop({ launching }: { launching: boolean }) {
  return (
    <svg className="world-backdrop" viewBox="0 0 360 220" aria-hidden="true">
      <rect width="360" height="220" fill="#0d1333" />
      {[20, 60, 100, 150, 200, 250, 300, 340].map((x, i) => (
        <rect key={x} x={x} y={12 + (i % 3) * 10} width="3" height="3" fill="#fff" />
      ))}
      <rect y="176" width="360" height="44" fill="#455a64" />
      <rect x="40" y="70" width="16" height="106" fill="#90a4ae" />
      <rect x="56" y="86" width="36" height="8" fill="#78909c" />
      <rect x="150" y="168" width="60" height="12" fill="#cfd8dc" />
      {launching ? (
        <g>
          <rect x="164" y="188" width="10" height="18" fill="#eceff1" />
          <rect x="180" y="192" width="12" height="16" fill="#cfd8dc" />
          <rect x="198" y="186" width="10" height="20" fill="#b0bec5" />
        </g>
      ) : null}
    </svg>
  )
}

export function StarMap({ visited }: { visited: string[] }) {
  const planets = [
    { id: 'mercury', x: 70, color: '#b0bec5' },
    { id: 'venus', x: 100, color: '#ffcc80' },
    { id: 'earth', x: 132, color: '#4fc3f7' },
    { id: 'mars', x: 164, color: '#ef6c57' },
    { id: 'jupiter', x: 204, color: '#ffb74d' },
    { id: 'saturn', x: 246, color: '#ffe082' },
    { id: 'uranus', x: 286, color: '#80deea' },
    { id: 'neptune', x: 324, color: '#5c6bc0' },
  ]
  return (
    <svg className="star-map" viewBox="0 0 360 70" data-testid="star-map" aria-hidden="true">
      <rect width="360" height="70" fill="#0d1333" />
      <rect x="28" y="26" width="18" height="18" fill="#ffca28" />
      <rect x="40" y="34" width="300" height="3" fill="#3949ab" />
      {planets.map((planet) => (
        <rect
          key={planet.id}
          x={planet.x}
          y="26"
          width={planet.id === 'jupiter' || planet.id === 'saturn' ? 16 : 12}
          height={planet.id === 'jupiter' || planet.id === 'saturn' ? 16 : 12}
          fill={planet.color}
          opacity={visited.includes(planet.id) ? 1 : 0.45}
        />
      ))}
    </svg>
  )
}

export function NeonArenaBackdrop() {
  return (
    <svg className="world-backdrop" viewBox="0 0 360 210" aria-hidden="true">
      <rect width="360" height="210" fill="#0d1333" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={`h${i}`} x="0" y={40 + i * 16} width="360" height="2" fill="#311b92" />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={`v${i}`} x={i * 30} y="40" width="2" height="170" fill="#1a237e" />
      ))}
      <rect x="20" y="18" width="80" height="16" fill="#7c4dff" />
      <rect x="260" y="18" width="80" height="16" fill="#00e5ff" />
      <rect x="48" y="118" width="28" height="36" fill="#5c6bc0" />
      <rect x="284" y="118" width="28" height="36" fill="#5c6bc0" />
      {[30, 70, 110, 250, 290, 330].map((x) => (
        <rect key={x} x={x} y="28" width="12" height="14" fill="#80deea" />
      ))}
    </svg>
  )
}

export function ScienceStageBackdrop({ awakening }: { awakening: boolean }) {
  return (
    <svg className="world-backdrop" viewBox="0 0 360 210" aria-hidden="true">
      <rect width="360" height="210" fill={awakening ? '#4a148c' : '#1a1030'} />
      <rect y="150" width="360" height="60" fill="#3e2723" />
      <rect x="40" y="168" width="50" height="8" fill="#5d4037" />
      <rect x="250" y="176" width="60" height="8" fill="#4e342e" />
      <rect x="24" y="70" width="18" height="80" fill="#7c4dff" />
      <rect x="318" y="70" width="18" height="80" fill="#40c4ff" />
      <rect x="28" y="58" width="10" height="12" fill="#ea80fc" />
      <rect x="322" y="58" width="10" height="12" fill="#80d8ff" />
    </svg>
  )
}

export function BlockyRocket({ launching }: { launching: boolean }) {
  return (
    <svg className={`blocky-rocket-art ${launching ? 'liftoff' : ''}`} viewBox="0 0 70 120" data-testid="blocky-rocket" aria-label="Blocky rocket">
      <rect x="22" y="8" width="26" height="18" fill="#eceff1" />
      <rect x="18" y="26" width="34" height="52" fill="#90caf9" />
      <rect x="24" y="36" width="22" height="14" fill="#e3f2fd" />
      <rect x="8" y="62" width="12" height="18" fill="#78909c" />
      <rect x="50" y="62" width="12" height="18" fill="#78909c" />
      <rect x="24" y="78" width="22" height="16" fill="#ff7043" />
      {launching ? <rect x="28" y="94" width="14" height="20" fill="#ffeb3b" /> : null}
    </svg>
  )
}

export function BlockySpectator({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 32" className="blocky-spectator" aria-hidden="true">
      <rect x="6" y="2" width="12" height="10" fill="#ffe0b2" />
      <rect x="8" y="5" width="3" height="3" fill="#1a237e" />
      <rect x="13" y="5" width="3" height="3" fill="#1a237e" />
      <rect x="5" y="12" width="14" height="12" fill={color} />
      <rect x="6" y="24" width="5" height="7" fill="#37474f" />
      <rect x="13" y="24" width="5" height="7" fill="#37474f" />
    </svg>
  )
}
