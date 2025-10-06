import React, { useEffect, useRef, useState } from 'react';

export default function App() {
  const fileInputRef = useRef();
  const [previewSrc, setPreviewSrc] = useState(null);
  const [modalContent, setModalContent] = useState(null);

  useEffect(() => {
    import('./kolamCanvas').then(module => {
      module.initKolamCanvas('kolamCanvas');
    }).catch(err => {
      console.error('Failed to load kolam canvas', err);
    });

    return () => {
      import('./kolamCanvas').then(m => m.destroyKolamCanvas()).catch(()=>{});
    };
  }, []);

  const handleTakePicture = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      setModalContent(
        <CameraModal
          stream={s}
          onCapture={(dataUrl) => {
            s.getTracks().forEach(t=>t.stop());
            setPreviewSrc(dataUrl);
            setModalContent(null);
            setTimeout(()=> showAnalysis('✨ Magical capture complete! Patternix is analyzing your Kolam...'), 300);
          }}
          onClose={() => {
            s.getTracks().forEach(t=>t.stop());
            setModalContent(null);
          }}
        />
      );
    } catch (err) {
      showError('Camera access denied or not supported on this device.');
    }
  };

  const handleUpload = () => {
    fileInputRef.current.value = null;
    fileInputRef.current.click();
  };

  const onFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPreviewSrc(ev.target.result);
      setModalContent(null);
      setTimeout(()=> showAnalysis('🎨 Upload successful! Patternix is decoding the intricate patterns...'), 300);
    };
    reader.readAsDataURL(file);
  };

  const showAnalysis = (msg) => {
    setModalContent(
      <MessageModal title="Analysis" message={msg} onClose={() => setModalContent(null)} />
    );
  };

  const showError = (msg) => {
    setModalContent(
      <MessageModal title="Error" message={msg} onClose={() => setModalContent(null)} />
    );
  };

  return (
    <div className="app-root">
      <canvas id="kolamCanvas" style={{position:'fixed', inset:0, zIndex:-2}}></canvas>
      <div className="animated-bg"></div>
      <div className="kolam-overlay"></div>

      <nav className="navbar navbar-expand-lg navbar-custom fixed-top">
        <div className="container">
          <a className="navbar-brand" href="#home">Patternix</a>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item"><a className="nav-link active" href="#home">Home</a></li>
              <li className="nav-item"><a className="nav-link" href="#features">Features</a></li>
              <li className="nav-item"><a className="nav-link" href="#try-ai">Try AI</a></li>
              <li className="nav-item"><a className="nav-link" href="#contact">Contact</a></li>
            </ul>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <h1 className="hero-title">
              Patternix — <span className="highlight">Where Art Meets Intelligence</span>
            </h1>
            <p className="hero-subtitle">
              Preserve and analyze traditional Kolam patterns with a modern, black-themed interface inspired by ancient art.
            </p>

            <div className="action-buttons">
              <button className="btn btn-modern btn-primary-modern" onClick={handleTakePicture}>
                <i className="fas fa-camera-retro"></i> Take Picture
              </button>

              <button className="btn btn-modern btn-secondary-modern" onClick={handleUpload}>
                <i className="fas fa-cloud-upload-alt"></i> Upload Picture
              </button>
            </div>

            <input ref={fileInputRef} type="file" accept="image/*" style={{display:'none'}} onChange={onFileChange} />
          </div>

          <div className="preview-area">
            {previewSrc ? (
              <div className="preview-card glass-card">
                <img src={previewSrc} alt="preview" className="preview-img" />
                <div className="preview-actions" style={{display:'flex', gap:10}}>
                  <button className="btn btn-sm btn-outline-light" onClick={() => setPreviewSrc(null)}>Remove</button>
                  <button className="btn btn-sm btn-primary" onClick={() => showAnalysis('🚀 Sent to backend (placeholder). Replace /api/analyze with your Flask endpoint.')}>Send to Server</button>
                </div>
              </div>
            ) : (
              <div className="empty-preview glass-card">
                <i className="fas fa-image fa-3x"></i>
                <p>No image yet. Use Take Picture or Upload Picture.</p>
              </div>
            )}
          </div>

          <div className="scroll-indicator"><i className="fas fa-chevron-down"></i></div>
        </section>

        <section className="feature-section" id="features">
          <div className="container">
            <div className="row g-4">
              <div className="col-md-4">
                <div className="feature-card">
                  <div className="feature-icon"><i className="fas fa-brain"></i></div>
                  <h3 className="feature-title">AI Recognition</h3>
                  <p className="feature-text">Advanced ML models (placeholder) to identify Kolam structures, symmetry and motifs.</p>
                </div>
              </div>
              <div className="col-md-4">
                <div className="feature-card">
                  <div className="feature-icon"><i className="fas fa-palette"></i></div>
                  <h3 className="feature-title">Pattern Analysis</h3>
                  <p className="feature-text">Mathematical breakdown, symmetry detection and cultural metadata (future).</p>
                </div>
              </div>
              <div className="col-md-4">
                <div className="feature-card">
                  <div className="feature-icon"><i className="fas fa-heart"></i></div>
                  <h3 className="feature-title">Cultural Heritage</h3>
                  <p className="feature-text">Preserve and celebrate Kolam patterns for education and research.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div style={{height:1200}}></div>
      </main>

      <footer className="footer-custom">
        <div className="container">
          <p className="footer-text">© 2025 Patternix. Bridging tradition and technology.</p>
        </div>
      </footer>

      {modalContent}
    </div>
  );
}

// Camera modal component
function CameraModal({ stream, onCapture, onClose }) {
  const videoRef = useRef();

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream]);

  const capture = () => {
    const v = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth || 1280;
    canvas.height = v.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg');
    onCapture(dataUrl);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>✨ Patternix Camera</h2>
        <video ref={videoRef} className="camera-video" playsInline autoPlay muted />
        <div className="modal-buttons" style={{display:'flex', gap:12, justifyContent:'center', marginTop:14}}>
          <button className="btn btn-lg btn-primary" onClick={capture}><i className="fas fa-camera-retro"></i> Capture</button>
          <button className="btn btn-lg btn-outline-light" onClick={onClose}><i className="fas fa-times"></i> Close</button>
        </div>
      </div>
    </div>
  );
}

// Message modal
function MessageModal({ title, message, onClose }) {
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>{title}</h2>
        <p style={{whiteSpace:'pre-wrap'}}>{message}</p>
        <div style={{marginTop:20}}>
          <button className="btn btn-lg btn-primary" onClick={onClose}>Continue</button>
        </div>
      </div>
    </div>
  );
}
