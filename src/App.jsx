import React, { useState, useEffect } from 'react';
import { createClient, createAccount } from 'genlayer-js';
import { studionet } from 'genlayer-js/chains';
import { privateKeyToAccount } from 'viem/accounts';
import './App.css';

// Read env variables
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '0x2c458a7ad5519c34c47875e3256E901ca009577b';

function App() {
  // Account & Client state
  const [account, setAccount] = useState(null);
  const [privateKey, setPrivateKey] = useState('');
  const [client, setClient] = useState(null);
  const [address, setAddress] = useState('');

  // Negotiation state
  const [negId, setNegId] = useState('deal-' + Math.floor(Math.random() * 1000));
  const [searchNegId, setSearchNegId] = useState('');
  const [buyerMandate, setBuyerMandate] = useState('');
  const [sellerMandate, setSellerMandate] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  
  // Current active negotiation session data
  const [activeSession, setActiveSession] = useState(null);
  
  // App UI states
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Initialize random account on load
  useEffect(() => {
    try {
      const randomAccount = createAccount();
      setAccount(randomAccount);
      setAddress(randomAccount.address);
      
      const newClient = createClient({
        chain: studionet,
        account: randomAccount,
      });
      setClient(newClient);
    } catch (e) {
      console.error('Failed to initialize GenLayer SDK:', e);
      setErrorMsg('Could not initialize GenLayer JS SDK. Make sure the package is loaded properly.');
    }
  }, []);

  // Update account using private key
  const handleImportPrivateKey = (e) => {
    e.preventDefault();
    if (!privateKey.startsWith('0x') || privateKey.length !== 66) {
      setErrorMsg('Private key must be a 66-character hex string starting with 0x.');
      return;
    }
    try {
      const customAccount = privateKeyToAccount(privateKey);
      setAccount(customAccount);
      setAddress(customAccount.address);
      
      const newClient = createClient({
        chain: studionet,
        account: customAccount,
      });
      setClient(newClient);
      setSuccessMsg('Successfully loaded account from private key.');
      setErrorMsg('');
    } catch (err) {
      setErrorMsg('Failed to load private key. Ensure it is a valid hex private key.');
    }
  };

  // Load Preset Mandates
  const loadPresets = () => {
    setBuyerMandate(
      'Tôi là agent mua quảng cáo. Ngân sách tối đa 5000 USD. Muốn CPM (giá mỗi 1000 lượt hiển thị) dưới 10 USD. Đối tượng nhắm mục tiêu là dev công nghệ. Ưu tiên chốt hợp đồng nhanh gọn.'
    );
    setSellerMandate(
      'Tôi là agent bán inventory quảng cáo trên các trang tin tức công nghệ lớn. Giá sàn CPM mong muốn là 8 USD. Ưu tiên hợp đồng dài hạn (cam kết tối thiểu 3 tháng). Có thể giảm giá CPM nếu tổng ngân sách lớn hơn hoặc bằng 4000 USD.'
    );
    setReferenceUrl('https://en.wikipedia.org/wiki/Cost_per_mille');
    setSuccessMsg('Presets loaded. Feel free to customize them!');
  };

  // 1. Create Negotiation Session
  const handleCreateNegotiation = async (e) => {
    e.preventDefault();
    if (!client) return;
    if (!buyerMandate || !sellerMandate || !referenceUrl) {
      setErrorMsg('All fields (Buyer Mandate, Seller Mandate, and Reference URL) are required.');
      return;
    }

    setIsLoading(true);
    setLoadingStep(1);
    setLoadingMessage('Preparing initialization transaction...');
    setErrorMsg('');
    setSuccessMsg('');

    try {
      setLoadingStep(2);
      setLoadingMessage('Sending transaction to GenVM...');
      
      const txHash = await client.writeContract({
        address: CONTRACT_ADDRESS,
        functionName: 'create_negotiation',
        args: [negId, buyerMandate, sellerMandate, referenceUrl],
        value: 0
      });

      setLoadingStep(3);
      setLoadingMessage('Waiting for transaction block finalization...');
      
      const receipt = await client.waitForTransactionReceipt({
        hash: txHash
      });

      setLoadingStep(4);
      setLoadingMessage('Querying contract for the initialized session...');
      
      const response = await client.readContract({
        address: CONTRACT_ADDRESS,
        functionName: 'get_negotiation',
        args: [negId]
      });

      const session = JSON.parse(response);
      setActiveSession(session);
      setSuccessMsg(`Negotiation "${negId}" successfully initialized!`);
    } catch (err) {
      console.error(err);
      setErrorMsg(`Transaction failed: ${err.message || 'Unknown error occurred.'}`);
    } finally {
      setIsLoading(false);
      setLoadingStep(0);
      setLoadingMessage('');
    }
  };

  // 2. Negotiate Round
  const handleNegotiateRound = async () => {
    if (!client || !activeSession) return;
    
    setIsLoading(true);
    setLoadingStep(1);
    setLoadingMessage(`Submitting negotiate round for ${activeSession.turn}...`);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      setLoadingStep(2);
      setLoadingMessage(`AI Agent (${activeSession.turn}) reading market context via web.render...`);
      
      const txHash = await client.writeContract({
        address: CONTRACT_ADDRESS,
        functionName: 'negotiate_round',
        args: [activeSession.id],
        value: 0
      });

      setLoadingStep(3);
      setLoadingMessage('Running consensus. LLM formulating action proposal...');
      
      const receipt = await client.waitForTransactionReceipt({
        hash: txHash
      });

      setLoadingStep(4);
      setLoadingMessage('Finalizing results and fetching updated negotiation log...');
      
      const response = await client.readContract({
        address: CONTRACT_ADDRESS,
        functionName: 'get_negotiation',
        args: [activeSession.id]
      });

      const session = JSON.parse(response);
      setActiveSession(session);
      
      const lastRound = session.rounds[session.rounds.length - 1];
      if (lastRound) {
        setSuccessMsg(`Round completed! Agent proposed action: ${lastRound.action}`);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(`Negotiation round transaction failed: ${err.message || 'Unknown error.'}`);
    } finally {
      setIsLoading(false);
      setLoadingStep(0);
      setLoadingMessage('');
    }
  };

  // 3. Search / Load existing Negotiation
  const handleLoadNegotiation = async (e) => {
    e.preventDefault();
    if (!client) return;
    if (!searchNegId.trim()) {
      setErrorMsg('Please input a valid Negotiation ID to search.');
      return;
    }

    setIsLoading(true);
    setLoadingStep(1);
    setLoadingMessage('Fetching negotiation state from GenLayer network...');
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await client.readContract({
        address: CONTRACT_ADDRESS,
        functionName: 'get_negotiation',
        args: [searchNegId]
      });

      if (response === '{}' || !response) {
        setErrorMsg(`Negotiation session "${searchNegId}" was not found on the contract.`);
        setActiveSession(null);
      } else {
        const session = JSON.parse(response);
        setActiveSession(session);
        setSuccessMsg(`Negotiation "${searchNegId}" loaded successfully!`);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(`Failed to load negotiation: ${err.message}`);
    } finally {
      setIsLoading(false);
      setLoadingStep(0);
      setLoadingMessage('');
    }
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="logo-container">
          <div className="logo-icon">C</div>
          <div>
            <h1 className="logo-text">Concord</h1>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              GenLayer Intelligent Multi-Agent Negotiation
            </p>
          </div>
        </div>
        <div className="network-badge">
          <span className="dot-pulse"></span>
          <span>GenLayer Studionet</span>
        </div>
      </header>

      {/* Contract & Account Info */}
      <section className="card card-glow" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', alignItems: 'center' }}>
          <div>
            <h4 style={{ color: 'var(--primary)', marginBottom: '0.25rem' }}>Contract Address</h4>
            <code style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{CONTRACT_ADDRESS}</code>
          </div>
          <div>
            <h4 style={{ color: 'var(--secondary)', marginBottom: '0.25rem' }}>Your Wallet Address</h4>
            <code style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{address || 'Connecting...'}</code>
          </div>
        </div>
      </section>

      {/* Notifications */}
      {errorMsg && (
        <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)', marginBottom: '1.5rem', padding: '1rem' }}>
          <p style={{ margin: 0, color: '#f87171', fontWeight: 600, fontSize: '0.9rem' }}>⚠️ {errorMsg}</p>
        </div>
      )}
      {successMsg && (
        <div className="card" style={{ borderLeft: '4px solid var(--success)', background: 'rgba(16, 185, 129, 0.05)', marginBottom: '1.5rem', padding: '1rem' }}>
          <p style={{ margin: 0, color: '#34d399', fontWeight: 600, fontSize: '0.9rem' }}>✓ {successMsg}</p>
        </div>
      )}

      {/* Main Grid */}
      <div className="dashboard-grid">
        
        {/* Left Sidebar */}
        <aside className="sidebar">
          {/* Create Session Form */}
          <div className="card">
            <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem' }}>
              Create Negotiation
              <button onClick={loadPresets} className="preset-btn">Load Preset Mandates</button>
            </h3>
            
            <form onSubmit={handleCreateNegotiation}>
              <div className="form-group">
                <label className="form-label">Negotiation ID</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={negId} 
                  onChange={(e) => setNegId(e.target.value)} 
                  disabled={isLoading}
                  placeholder="e.g. deal-abc"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Buyer Mandate (Natural Language)</label>
                <textarea 
                  rows="3" 
                  className="form-textarea" 
                  value={buyerMandate} 
                  onChange={(e) => setBuyerMandate(e.target.value)}
                  disabled={isLoading}
                  placeholder="What does the buyer want?"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Seller Mandate (Natural Language)</label>
                <textarea 
                  rows="3" 
                  className="form-textarea" 
                  value={sellerMandate} 
                  onChange={(e) => setSellerMandate(e.target.value)}
                  disabled={isLoading}
                  placeholder="What does the seller want?"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reference Web URL (Market Data)</label>
                <input 
                  type="url" 
                  className="form-input" 
                  value={referenceUrl} 
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  disabled={isLoading}
                  placeholder="https://..."
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={isLoading}>
                🚀 Initialize Session
              </button>
            </form>
          </div>

          {/* Load Session Form */}
          <div className="card">
            <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-glass)', paddingBottom: '0.5rem' }}>Load Session</h3>
            <form onSubmit={handleLoadNegotiation}>
              <div className="form-group">
                <label className="form-label">Enter Negotiation ID</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={searchNegId} 
                    onChange={(e) => setSearchNegId(e.target.value)}
                    disabled={isLoading}
                    placeholder="e.g. deal-001"
                  />
                  <button type="submit" className="btn btn-secondary" disabled={isLoading}>
                    Load
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Ephemeral Key Import */}
          <div className="card">
            <h3 style={{ marginBottom: '0.5rem', fontSize: '1rem' }}>Developer Settings</h3>
            <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Optionally use a funded private key to sign. If empty, a random ephemeral account is used.
            </p>
            <form onSubmit={handleImportPrivateKey} className="key-settings">
              <input 
                type="password" 
                className="form-input" 
                style={{ fontSize: '0.75rem', padding: '0.5rem' }}
                value={privateKey} 
                onChange={(e) => setPrivateKey(e.target.value)}
                placeholder="0x... (32-byte hex)"
                disabled={isLoading}
              />
              <button type="submit" className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.75rem' }} disabled={isLoading}>
                Use Custom Key
              </button>
            </form>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="card negotiation-panel">
          {activeSession ? (
            <>
              {/* Active Session Header */}
              <div className="panel-header">
                <div>
                  <h2 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    Session: <span style={{ color: 'var(--primary)' }}>{activeSession.id}</span>
                  </h2>
                  <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Referencing: <a href={activeSession.reference_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>{activeSession.reference_url}</a>
                  </p>
                </div>
                
                {/* Status Badges */}
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {activeSession.status === 'ACTIVE' && (
                    <>
                      <span className="badge badge-warning">Active Turn: {activeSession.turn}</span>
                      <span className="dot-pulse" style={{ backgroundColor: 'var(--warning)', boxShadow: '0 0 8px var(--warning)' }}></span>
                    </>
                  )}
                  {activeSession.status === 'DEAL' && (
                    <span className="badge badge-success">✓ DEAL MET</span>
                  )}
                  {activeSession.status === 'BROKEN' && (
                    <span className="badge badge-danger">✗ BROKEN</span>
                  )}
                  {activeSession.status === 'TIMEOUT' && (
                    <span className="badge badge-danger">⏰ TIMEOUT</span>
                  )}
                </div>
              </div>

              {/* Loader with custom steps */}
              {isLoading && (
                <div className="loader-wrapper">
                  <div className="radar-spinner"></div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Processing Transaction...</h3>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{loadingMessage}</p>
                  
                  <div className="loader-steps">
                    <div className={`loader-step ${loadingStep >= 1 ? 'completed' : ''} ${loadingStep === 1 ? 'active' : ''}`}>
                      <div className="loader-step-dot"></div>
                      <span>1. Prepare Transaction Data</span>
                    </div>
                    <div className={`loader-step ${loadingStep >= 2 ? 'completed' : ''} ${loadingStep === 2 ? 'active' : ''}`}>
                      <div className="loader-step-dot"></div>
                      <span>2. Deploy Transaction to GenVM</span>
                    </div>
                    <div className={`loader-step ${loadingStep >= 3 ? 'completed' : ''} ${loadingStep === 3 ? 'active' : ''}`}>
                      <div className="loader-step-dot"></div>
                      <span>3. AI Web rendering & LLM prompt execution</span>
                    </div>
                    <div className={`loader-step ${loadingStep >= 4 ? 'completed' : ''} ${loadingStep === 4 ? 'active' : ''}`}>
                      <div className="loader-step-dot"></div>
                      <span>4. Consensus Verification & State Update</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Show Final terms if deal reached */}
              {activeSession.status === 'DEAL' && activeSession.final_terms && (
                <div className="certificate" style={{ marginBottom: '1.5rem' }}>
                  <div className="certificate-seal">✓</div>
                  <h3 className="certificate-title">Trade Agreement Finalized</h3>
                  <p className="certificate-subtitle">Both agents negotiated and reached consensus on the following terms:</p>
                  <div className="certificate-terms">
                    <pre>{JSON.stringify(activeSession.final_terms, null, 2)}</pre>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Verified by GenLayer consensus mechanism.
                  </p>
                </div>
              )}

              {/* Timeline Rounds */}
              <div className="rounds-container">
                <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                  Negotiation History ({activeSession.rounds.length} rounds)
                </h4>
                
                {activeSession.rounds.length === 0 ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '150px', color: 'var(--text-muted)' }}>
                    No negotiations have started yet. Click the button below to execute the first round.
                  </div>
                ) : (
                  activeSession.rounds.map((round, idx) => (
                    <div key={idx} className={`round-card ${round.party.toLowerCase()}`}>
                      <div className="round-card-header">
                        <span className={`round-party ${round.party.toLowerCase()}`}>
                          {round.party === 'BUYER' ? '🔵 Buyer Agent' : '🟣 Seller Agent'}
                        </span>
                        <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>
                          Action: {round.action}
                        </span>
                      </div>
                      <p className="round-message">
                        "{round.message || 'No commentary provided.'}"
                      </p>
                      {round.terms && Object.keys(round.terms).length > 0 && (
                        <div className="round-terms">
                          <div className="terms-title">Proposed Terms</div>
                          <div className="terms-grid">
                            {Object.entries(round.terms).map(([key, val]) => (
                              <div key={key} className="term-item">
                                <span className="term-label">{key}</span>
                                <span className="term-value">
                                  {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Action trigger */}
              {activeSession.status === 'ACTIVE' && (
                <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    It's currently the <strong style={{ color: activeSession.turn === 'BUYER' ? 'var(--primary)' : 'var(--secondary)' }}>{activeSession.turn}</strong>'s turn to make a move.
                  </span>
                  <button 
                    onClick={handleNegotiateRound} 
                    className="btn btn-primary"
                    disabled={isLoading}
                  >
                    ⚡ Execute Agent Turn ({activeSession.turn})
                  </button>
                </div>
              )}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '1rem', color: 'var(--text-secondary)', padding: '3rem' }}>
              <div style={{ fontSize: '3rem' }}>🤖</div>
              <h3 style={{ margin: 0 }}>No Negotiation Session Active</h3>
              <p style={{ margin: 0, textAlign: 'center', fontSize: '0.9rem', maxWidth: '350px' }}>
                Use the sidebar to initialize a new negotiation session or load an existing one by ID from the GenLayer blockchain.
              </p>
            </div>
          )}
        </main>

      </div>
    </div>
  );
}

export default App;
