import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Maximize2, Minimize2, User } from 'lucide-react';
import './Chatbot.css';
import API_BASE_URL from '../config';

const Chatbot = () => {
  const [isOpen, setIsOpen]           = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [messages, setMessages]       = useState([
    { role: 'bot', text: 'Hi! I am Kimba, your college assistant. I can help you find faculty schedules and free slots. Ask me anything about the timetable dataset!' }
  ]);
  const [input, setInput]             = useState('');
  const [isLoading, setIsLoading]     = useState(false);

  const messagesEndRef  = useRef(null);

  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  // ── Send message ─────────────────────────────────────────────────────────
  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const userMessage = input.trim();
    if (!userMessage || isLoading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMessage }),
      });

      if (!response.ok) throw new Error('Failed to fetch response');

      const data = await response.json();
      const botText = data.response || "Sorry, I didn't understand that.";

      setMessages(prev => [...prev, { role: 'bot', text: botText }]);
    } catch (error) {
      console.error('Chat error:', error);
      const errText = 'Sorry, there was an error connecting to the backend.';
      setMessages(prev => [...prev, { role: 'bot', text: errText }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <div className="chatbot-wrapper">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={`chatbot-window ${isFullScreen ? 'fullscreen' : ''}`}
          >
            {/* ── Header ── */}
            <div className="chatbot-header">
              <div className="chatbot-header-left">
                <div className="chatbot-header-icon">
                  <img src="/kimba.png" alt="Kimba" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                </div>
                <div className="chatbot-header-text">
                  <h3>Kimba</h3>
                  <p>College Assistant</p>
                </div>
              </div>

              <div className="chatbot-header-actions">
                <button
                  className="chatbot-action-btn"
                  onClick={() => setIsFullScreen(!isFullScreen)}
                  title={isFullScreen ? 'Exit Fullscreen' : 'Fullscreen'}
                >
                  {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                </button>
                <button
                  className="chatbot-action-btn"
                  onClick={() => setIsOpen(false)}
                  title="Close Chat"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* ── Messages ── */}
            <div className="chatbot-messages">
              {messages.map((msg, index) => (
                <div key={index} className={`chat-bubble-container ${msg.role}`}>
                  <div className="chat-avatar">
                    {msg.role === 'bot' ? (
                       <img src="/kimba.png" alt="Kimba" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <User size={16} />
                    )}
                  </div>
                  <div className={`chat-bubble ${msg.role}`}>
                    {msg.text}
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {isLoading && (
                <div className="chat-bubble-container bot">
                  <div className="chat-avatar">
                    <img src="/kimba.png" alt="Kimba" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  </div>
                  <div className="chat-bubble bot typing-indicator">
                    <span></span><span></span><span></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* ── Input area ── */}
            <form onSubmit={handleSend} className="chatbot-input-area">
              <input
                type="text"
                className="chatbot-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Kimba anything..."
                disabled={isLoading}
              />
              <button
                type="submit"
                className="chatbot-send"
                disabled={!input.trim() || isLoading}
              >
                <Send size={18} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        className="chatbot-toggle"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        {isOpen ? <X size={24} /> : (
          <img src="/kimba.png" alt="Kimba" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
        )}
      </motion.button>
    </div>
  );
};

export default Chatbot;
