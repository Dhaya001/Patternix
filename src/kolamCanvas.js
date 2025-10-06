/*
Generative free-form Kolam-like canvas.
- Creates random nodes across the canvas
- Draws glowing dots and connects them progressively as user scrolls
- Parallax movement with scroll
*/
let ctx = null;
let canvas = null;
let nodes = [];
let connections = [];
let rafId = null;
let destroyed = false;

export function initKolamCanvas(canvasId) {
  canvas = document.getElementById(canvasId);
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  destroyed = false;
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('scroll', onScroll);
  generateNodes();
  prepareConnections();
  rafId = requestAnimationFrame(draw);
}

export function destroyKolamCanvas() {
  destroyed = true;
  window.removeEventListener('resize', resize);
  window.removeEventListener('scroll', onScroll);
  if (rafId) cancelAnimationFrame(rafId);
  canvas = null;
  ctx = null;
}

function resize() {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  if (ctx) ctx.setTransform(dpr,0,0,dpr,0,0);
}

function generateNodes() {
  nodes = [];
  const w = window.innerWidth;
  const h = window.innerHeight;
  const count = Math.floor((w*h)/50000) + 30; // density scales with screen area
  for (let i=0;i<count;i++) {
    const x = Math.random() * w;
    const y = Math.random() * (h*2); // allow some nodes offscreen for vertical depth
    const r = 1.5 + Math.random()*3.5;
    const pulse = 0.5 + Math.random()*1.5;
    nodes.push({x,y,r,pulse,phase:Math.random()*Math.PI*2});
  }
}

function prepareConnections() {
  connections = [];
  // Build k-nearest like connections
  const k = 3;
  for (let i=0;i<nodes.length;i++) {
    const n = nodes[i];
    // compute distances
    const dists = nodes.map((other, idx) => ({idx, dist: (n.x-other.x)**2 + (n.y-other.y)**2}));
    dists.sort((a,b)=>a.dist-b.dist);
    for (let j=1;j<=k;j++) {
      const otherIdx = dists[j].idx;
      // avoid duplicates
      const key = i<otherIdx ? `${i}-${otherIdx}` : `${otherIdx}-${i}`;
      if (!connections.find(c=>c.key===key)) {
        connections.push({a:i,b:otherIdx,key,progress:0});
      }
    }
  }
  // shuffle connections for a more organic drawing order
  for (let i=connections.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [connections[i],connections[j]] = [connections[j],connections[i]];
  }
}

let lastScrollProgress = 0;
function onScroll() {
  // compute progress 0..1 based on scroll position in document
  const scrollY = window.scrollY || window.pageYOffset;
  const max = Math.max(1, document.body.scrollHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, scrollY / max));
  lastScrollProgress = progress;
}

function draw(timestamp) {
  if (destroyed) return;
  if (!ctx) { rafId = requestAnimationFrame(draw); return; }
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const w = canvas.width / (window.devicePixelRatio||1);
  const h = canvas.height / (window.devicePixelRatio||1);

  // parallax offset based on scroll
  const parallaxY = (lastScrollProgress - 0.5) * 80;
  ctx.save();
  ctx.translate(0, parallaxY);

  // draw subtle background texture (soft radial gradients)
  const g = ctx.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'rgba(255,215,102,0.02)');
  g.addColorStop(1,'rgba(255,106,53,0.01)');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,w,h);

  // draw connections up to progress
  const total = connections.length;
  const toDraw = Math.floor(total * lastScrollProgress);

  // draw faint full network shadow for depth
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,215,102,0.03)';
  ctx.beginPath();
  for (let i=0;i<connections.length;i++){
    const c = connections[i];
    const a = nodes[c.a], b = nodes[c.b];
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  // draw active connecting lines
  for (let i=0;i<toDraw;i++) {
    const c = connections[i];
    const a = nodes[c.a], b = nodes[c.b];
    // progress per connection can be eased
    const localP = 1; // fully drawn
    const px = a.x + (b.x - a.x) * localP;
    const py = a.y + (b.y - a.y) * localP;
    // glowing stroke
    ctx.save();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(255,215,102,0.9)';
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(255,215,102,0.9)';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    // use quadratic curve for organic feel
    const cx = (a.x + b.x)/2 + (Math.sin(i)*30);
    const cy = (a.y + b.y)/2 + (Math.cos(i)*20);
    ctx.quadraticCurveTo(cx, cy, b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // draw nodes (dots) with pulsing glow
  const t = timestamp * 0.001;
  for (let i=0;i<nodes.length;i++) {
    const n = nodes[i];
    const pulse = 0.5 + 0.5*Math.sin(t*n.pulse + n.phase);
    const radius = n.r * (1 + pulse*0.6);
    // node glow
    ctx.save();
    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,215,102,' + (0.2 + pulse*0.4) + ')';
    ctx.shadowBlur = 12 * (0.6 + pulse*0.6);
    ctx.shadowColor = 'rgba(255,215,102,0.9)';
    ctx.arc(n.x, n.y, radius+2, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();

    // core dot
    ctx.beginPath();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.arc(n.x, n.y, n.r, 0, Math.PI*2);
    ctx.fill();
  }

  ctx.restore();
  rafId = requestAnimationFrame(draw);
}
