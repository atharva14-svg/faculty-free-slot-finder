import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, User } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hi! I am Kimba. You can ask me any question about the college timetable, faculty schedules, subjects, or current locations. (Note: Your chat data is never stored).", sender: 'bot' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const userMessage = { id: Date.now(), text: inputValue, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/chat`, {
        message: userMessage.text
      });
      
      const botMessage = { id: Date.now() + 1, text: response.data.reply, sender: 'bot' };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = { id: Date.now() + 1, text: "Sorry, I couldn't reach the server.", sender: 'bot' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="chatbot-wrapper">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="chatbot-window"
            >
              <div className="chatbot-header">
                <div>
                  <h3>Kimba</h3>
                  <span className="chatbot-status">Online</span>
                </div>
                <button onClick={() => setIsOpen(false)} className="chatbot-close-btn">
                  <X size={20} />
                </button>
              </div>

              <div className="chatbot-messages">
                {messages.map((msg) => (
                  <div key={msg.id} className={`chat-bubble-container ${msg.sender}`}>
                    <div className="chat-avatar">
                      {msg.sender === 'bot' ? <img src="/kimba.png" alt="Kimba" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : <User size={16} />}
                    </div>
                    <div className={`chat-bubble ${msg.sender}`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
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

              <form onSubmit={handleSendMessage} className="chatbot-input">
                <input
                  type="text"
                  placeholder="Ask a question..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isLoading}
                />
                <button type="submit" disabled={isLoading || !inputValue.trim()}>
                  <Send size={18} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          className="chatbot-fab"
          onClick={() => setIsOpen(!isOpen)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {isOpen ? <X size={24} /> : <img src="/kimba.png" alt="Kimba" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />}
        </motion.button>
      </div>
    </>
  );
}
